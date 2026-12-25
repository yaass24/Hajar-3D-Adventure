import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { Asset } from 'expo-asset';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { AssetModule, TextureSetModules } from './assetTypes';

/**
 * Loading of bundled glTF 2.0 models, HDR skies and PBR textures.
 *
 * Uses only loaders that ship inside the `three` package already in the project (GLTFLoader,
 * MeshoptDecoder — WebAssembly embedded, no extra files to host — RGBELoader, TextureLoader),
 * so no new npm dependency is added.
 *
 * Platform support: the web build (all browsers, iPhone / iPad Safari, Android Chrome) loads the
 * assets. In the native Expo app these loaders would need DOM image decoding that Expo GL does not
 * provide, so `assetsSupported()` is false there and every caller falls back to the existing
 * procedural model. A native path (decoding GLB textures through expo-asset files) is listed as
 * open work in ASSET_PIPELINE.md before an App Store build.
 */
export function assetsSupported() {
  return Platform.OS === 'web' && typeof window !== 'undefined' && typeof document !== 'undefined';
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

const gltfCache = new Map<string, Promise<GLTF>>();
export function loadGLB(module: AssetModule): Promise<GLTF> {
  const uri = uriOf(module);
  let p = gltfCache.get(uri);
  if (!p) {
    p = loader().then(l => l.loadAsync(uri));
    gltfCache.set(uri, p);
    p.catch(() => gltfCache.delete(uri));
  }
  return p;
}

/** Loads a GLB; null while loading, on failure, or where assets are not supported. */
export function useGLB(module: AssetModule | undefined): GLTF | null {
  const [gltf, setGltf] = useState<GLTF | null>(null);
  useEffect(() => {
    if (!module || !assetsSupported()) return;
    let alive = true;
    loadGLB(module).then(g => { if (alive) setGltf(g); }).catch(e => { if (__DEV__) console.warn('[assets] model failed', e); });
    return () => { alive = false; };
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

/** One colour texture with alpha (foliage cards); clamped, mipmapped, sRGB. */
export function useImageTexture(module: AssetModule | undefined): THREE.Texture | null {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    if (!module || !assetsSupported()) return;
    let alive = true;
    new THREE.TextureLoader().loadAsync(uriOf(module)).then(t => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      if (alive) setTex(t); else t.dispose();
    }).catch(e => { if (__DEV__) console.warn('[assets] texture failed', e); });
    return () => { alive = false; };
  }, [module]);
  useEffect(() => () => { tex?.dispose(); }, [tex]);
  return tex;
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
