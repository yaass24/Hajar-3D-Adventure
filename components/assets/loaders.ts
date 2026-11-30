import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import { ensureNativeGlobals, imageSize, NativeTexturePlugin } from './nativeGltf';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { AssetModule, TextureSetModules } from './assetTypes';

/**
 * Loading of bundled glTF 2.0 models, HDR skies and PBR textures, using only loaders inside `three`.
 *
 * - Web: GLTFLoader + MeshoptDecoder (WebAssembly), RGBELoader, TextureLoader.
 * - Native iOS / Android: models only. Each library model has a native variant (no meshopt, PNG/JPEG
 *   textures; see scripts/assets/import-models.mjs) that is read from the bundle with expo-file-system
 *   and parsed with NativeTexturePlugin (textures go to Expo GL as local files). HDR skies and scanned
 *   texture sets stay web-only (`assetsSupported()`); native keeps the painted sky and procedural ground.
 */
export function assetsSupported() {
  return Platform.OS === 'web' && typeof window !== 'undefined' && typeof document !== 'undefined';
}

/** Rigged / static GLB models load on every platform (web and native). */
export function modelsSupported() {
  return Platform.OS !== 'web' || assetsSupported();
}

function uriOf(module: AssetModule): string {
  if (typeof module === 'object' && 'uri' in module) return module.uri;
  return Asset.fromModule(module as number | string).uri;
}

let gltfLoader: Promise<GLTFLoader> | null = null;
/**
 * The meshopt decoder instantiates WebAssembly as soon as its module is evaluated. Hermes (the
 * native iOS / Android JS engine) has no WebAssembly, so it is imported lazily and only on web.
 */
function loader() {
  if (!gltfLoader) {
    gltfLoader = import('three/examples/jsm/libs/meshopt_decoder.module.js').then(({ MeshoptDecoder }) => {
      const l = new GLTFLoader();
      l.setMeshoptDecoder(MeshoptDecoder);
      return l;
    });
  }
  return gltfLoader;
}

/**
 * Shared model cache with reference counting.
 * - Every mounted user of a model holds a reference (useGLB); the parsed GLTF is shared.
 * - When the last user unmounts, GPU resources are disposed after a grace period, so a model reused by
 *   the next stage (or a remount) is not reloaded, while a finished stage's models are freed.
 * - `preloadModels` warms the cache in the background without holding a reference.
 */
const gltfCache = new Map<string, Promise<GLTF>>();
const refs = new Map<string, number>();
const purgeTimers = new Map<string, ReturnType<typeof setTimeout>>();
export const ASSET_STATS = { loads: 0, cacheHits: 0, disposed: 0, failed: 0, loadMs: {} as Record<string, number>, errors: [] as string[] };
function noteError(where: string, e: unknown) {
  const msg = `${where}: ${e instanceof Error ? e.message : String(e)}`.slice(0, 300);
  if (ASSET_STATS.errors.length < 20) ASSET_STATS.errors.push(msg);
  console.warn(`[assets] ${msg}`);
}
let graceMs = 4000;
/** Grace period before an unused model is disposed (tests set 0). */
export function setModelGraceMs(ms: number) { graceMs = ms; }

export function loadGLB(module: AssetModule): Promise<GLTF> {
  const uri = uriOf(module);
  let p = gltfCache.get(uri);
  if (p) { ASSET_STATS.cacheHits++; return p; }
  const t0 = Date.now();
  ASSET_STATS.loads++;
  p = (Platform.OS === 'web' ? loader().then(l => l.loadAsync(uri)) : loadGLBNative(module, uri))
    .then(g => { ASSET_STATS.loadMs[uri.split('/').pop()!.split('?')[0]] = Date.now() - t0; return g; });
  gltfCache.set(uri, p);
  p.catch(e => { ASSET_STATS.failed++; noteError(`load ${uri.slice(-60)}`, e); gltfCache.delete(uri); });
  return p;
}

/** Background preloading (e.g. the next stage's models while the current stage is played). */
export function preloadModels(modules: (AssetModule | undefined)[]) {
  if (!modelsSupported()) return;
  for (const m of modules) {
    if (!m) continue;
    const uri = uriOf(m);
    loadGLB(m).then(() => { if (!refs.get(uri)) schedulePurge(uri); }).catch(() => {});
  }
}

function disposeScene(g: GLTF) {
  const seen = new Set<object>();
  const free = (x: { dispose(): void } | null | undefined) => { if (x && !seen.has(x)) { seen.add(x); x.dispose(); } };
  g.scene.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    free(mesh.geometry);
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      for (const v of Object.values(m)) if (v && (v as THREE.Texture).isTexture) free(v as THREE.Texture);
      free(m);
    }
  });
}

function schedulePurge(uri: string) {
  clearTimeout(purgeTimers.get(uri));
  purgeTimers.set(uri, setTimeout(() => {
    purgeTimers.delete(uri);
    if (refs.get(uri)) return;
    const p = gltfCache.get(uri);
    gltfCache.delete(uri);
    p?.then(g => { disposeScene(g); ASSET_STATS.disposed++; }).catch(() => {});
  }, graceMs));
}

function acquire(uri: string) { refs.set(uri, (refs.get(uri) ?? 0) + 1); clearTimeout(purgeTimers.get(uri)); purgeTimers.delete(uri); }
function release(uri: string) {
  const n = (refs.get(uri) ?? 1) - 1;
  if (n > 0) { refs.set(uri, n); return; }
  refs.delete(uri);
  schedulePurge(uri);
}

/** Models currently cached (loaded or loading). */
export function cachedModelCount() { return gltfCache.size; }

/** Reads a local file: new expo-file-system API, then fetch() as a fallback (release builds keep assets in the APK / app bundle). */
async function readBytes(localUri: string): Promise<Uint8Array> {
  try { return await new File(localUri).bytes(); } catch (e) { noteError(`File.bytes ${localUri.slice(0, 80)}`, e); }
  const res = await fetch(localUri);
  return new Uint8Array(await res.arrayBuffer());
}

/** Native: read the bundled GLB file and parse it with textures routed through local files. */
async function loadGLBNative(module: AssetModule, uri: string): Promise<GLTF> {
  ensureNativeGlobals();
  const asset = typeof module === 'object' && 'uri' in module ? null : await Asset.fromModule(module as number | string).downloadAsync();
  const localUri = asset?.localUri ?? uri;
  const bytes = await readBytes(localUri);
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const key = `hajar-${(asset?.hash ?? String(bytes.byteLength)).slice(0, 16)}`;
  const writeImage = async (data: Uint8Array, mime: string, name: string) => {
    const file = new File(Paths.cache, `${name}.${mime === 'image/png' ? 'png' : 'jpg'}`);
    if (!file.exists) { file.create(); file.write(data); }
    const size = imageSize(data) ?? { width: 0, height: 0 };
    return { uri: file.uri, ...size };
  };
  const l = new GLTFLoader().register(parser => new NativeTexturePlugin(parser, writeImage, key));
  return l.parseAsync(buffer, '');
}

/** Loads a GLB (shared, reference-counted); null while loading, on failure, or where models are not supported. */
export function useGLB(module: AssetModule | undefined): GLTF | null {
  const [gltf, setGltf] = useState<GLTF | null>(null);
  useEffect(() => {
    if (!module || !modelsSupported()) return;
    let alive = true;
    const uri = uriOf(module);
    acquire(uri);
    loadGLB(module).then(g => { if (alive) setGltf(g); }).catch(() => { /* recorded in ASSET_STATS.errors */ });
    return () => { alive = false; release(uri); setGltf(null); };
  }, [module]);
  return gltf;
}

/** Independent copy of a (possibly skinned) model scene, safe to animate separately. */
export function cloneModel(gltf: GLTF) {
  return cloneSkinned(gltf.scene);
}

const hdrCache = new Map<string, Promise<THREE.DataTexture>>();
export function useHDR(module: AssetModule | undefined): THREE.DataTexture | null {
  const [tex, setTex] = useState<THREE.DataTexture | null>(null);
  useEffect(() => {
    if (!module || !assetsSupported()) return;
    let alive = true;
    const uri = uriOf(module);
    let p = hdrCache.get(uri);
    if (!p) { p = new RGBELoader().loadAsync(uri); hdrCache.set(uri, p); p.catch(() => hdrCache.delete(uri)); }
    p.then(t => { t.mapping = THREE.EquirectangularReflectionMapping; if (alive) setTex(t); }).catch(e => { if (__DEV__) console.warn('[assets] hdr failed', e); });
    return () => { alive = false; };
  }, [module]);
  return tex;
}

export interface LoadedTextureSet { map?: THREE.Texture; normalMap?: THREE.Texture; roughnessMap?: THREE.Texture }

/** Scanned PBR texture set with a given repeat; null until loaded or where unsupported. */
export function useTextureSet(set: TextureSetModules | undefined, repeat: number, anisotropy = 4): LoadedTextureSet | null {
  const [loaded, setLoaded] = useState<LoadedTextureSet | null>(null);
  useEffect(() => {
    if (!set || !assetsSupported()) return;
    let alive = true;
    const tl = new THREE.TextureLoader();
    const load = (m: AssetModule | undefined, srgb: boolean) => (m ? tl.loadAsync(uriOf(m)).then(t => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat, repeat);
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = anisotropy;
      return t;
    }) : Promise.resolve(undefined));
    Promise.all([load(set.albedo, true), load(set.normal, false), load(set.rough, false)])
      .then(([map, normalMap, roughnessMap]) => { if (alive) setLoaded({ map, normalMap, roughnessMap }); else [map, normalMap, roughnessMap].forEach(t => t?.dispose()); })
      .catch(e => { if (__DEV__) console.warn('[assets] textures failed', e); });
    return () => { alive = false; };
  }, [set, repeat, anisotropy]);
  useEffect(() => () => { loaded?.map?.dispose(); loaded?.normalMap?.dispose(); loaded?.roughnessMap?.dispose(); }, [loaded]);
  return loaded;
}

/** Height-normalising scale and ground offset for a model scene (feet / base on y = 0). */
export function fitToHeight(object: THREE.Object3D, height: number) {
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const scale = size.y > 0 ? height / size.y : 1;
  return { scale, yOffset: -box.min.y * scale, footprint: Math.max(size.x, size.z) * scale };
}

/** Every mesh of a model with its transform relative to the model root (for instancing). */
export function meshParts(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const parts: { geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[]; matrix: THREE.Matrix4 }[] = [];
  root.traverse(o => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !(o as THREE.SkinnedMesh).isSkinnedMesh) parts.push({ geometry: m.geometry, material: m.material, matrix: inv.clone().multiply(m.matrixWorld) });
  });
  return parts;
}
