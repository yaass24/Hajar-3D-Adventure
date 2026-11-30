// Native model path test (runs in CI with Node): parses the importer's native variant exactly as the
// iOS / Android app does — GLTFLoader without meshopt, textures through NativeTexturePlugin.
//   HAJAR_NATIVE_GLB=/path/to/native.glb npx tsx scripts/nativeGltf.test.ts
import fs from 'node:fs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as THREE from 'three';
import { ensureNativeGlobals, imageSize, NativeTexturePlugin } from '../components/assets/nativeGltf';

let failed = 0;
const assert = (c: boolean, m: string) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) failed++; };
const file = process.env.HAJAR_NATIVE_GLB!;
const bytes = fs.readFileSync(file);
const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;

// Inspect the JSON chunk.
const jsonLen = bytes.readUInt32LE(12);
const json = JSON.parse(bytes.subarray(20, 20 + jsonLen).toString('utf8'));
const used: string[] = json.extensionsUsed ?? [];
assert(!used.includes('EXT_meshopt_compression'), `no meshopt (Hermes has no WebAssembly); extensions: ${used.join(', ') || 'none'}`);
assert(!used.includes('KHR_draco_mesh_compression'), 'no draco');
const mimes = (json.images ?? []).map((i: { mimeType?: string }) => i.mimeType);
assert(mimes.every((m: string) => m === 'image/png' || m === 'image/jpeg'), `textures are PNG/JPEG: ${mimes.join(', ')}`);

// Reproduce React Native's globals: a navigator without userAgent (this crashed GLTFLoader on Android).
Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true, writable: true });
ensureNativeGlobals();
assert(typeof (globalThis as { navigator: { userAgent?: string } }).navigator.userAgent === 'string', 'navigator.userAgent shimmed for GLTFLoader');

const written: { uri: string; mime: string }[] = [];
const loader = new GLTFLoader().register(p => new NativeTexturePlugin(p, async (data, mime, key) => {
  const uri = `/tmp/${key}.${mime === 'image/png' ? 'png' : 'jpg'}`;
  fs.writeFileSync(uri, data);
  written.push({ uri, mime });
  return { uri, ...(imageSize(data) ?? { width: 0, height: 0 }) };
}, 'test'));
const gltf = await loader.parseAsync(buffer, '');
let meshes = 0, textured = 0, bad = 0;
gltf.scene.traverse(o => {
  const m = o as THREE.Mesh;
  if (!m.isMesh) return;
  meshes++;
  const mat = m.material as THREE.MeshStandardMaterial;
  const t = mat.map;
  if (t) {
    textured++;
    const img = t.image as { data?: { localUri?: string }; width: number; height: number };
    if (!img?.data?.localUri || !(img.width > 0) || t.colorSpace !== THREE.SRGBColorSpace) bad++;
  }
});
assert(meshes > 0, `parsed ${meshes} meshes`);
assert(written.length === (json.images ?? []).length, `${written.length} textures written to local files`);
assert(textured > 0 ? bad === 0 : true, `base-colour textures carry {localUri}, size and sRGB (${textured} textured meshes)`);
const box = new THREE.Box3().setFromObject(gltf.scene);
assert(Number.isFinite(box.max.y - box.min.y) && box.max.y > box.min.y, `bounding box valid (quantized positions decoded): height ${(box.max.y - box.min.y).toFixed(2)}`);
if (failed) process.exit(1);
