import * as THREE from 'three';
import type { GLTFParser } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Native (iOS / Android, Hermes + Expo GL) glTF support, kept free of React Native imports so it can
 * be unit-tested in Node (scripts/nativeGltf.test.mjs).
 *
 * Why it is needed: on native, three's GLTFLoader decodes embedded textures through Blob URLs and
 * HTMLImageElement / ImageBitmap, which do not exist, and meshopt decoding needs WebAssembly, which
 * Hermes lacks. The importer therefore writes a native variant of every model (no meshopt, PNG/JPEG
 * textures, KHR_mesh_quantization which GLTFLoader decodes in plain JS), and this plugin replaces
 * GLTFLoader's texture step: each embedded image is written to a cache file and handed to Expo GL as
 * `{ localUri }`, the same native upload path used by ExpoTextureLoader (components/oasis-3d/runtime.native.ts).
 */

export interface WrittenImage { uri: string; width: number; height: number }
/** Writes encoded image bytes to a local file and returns its URI and pixel size. */
export type ImageWriter = (bytes: Uint8Array, mimeType: string, key: string) => Promise<WrittenImage>;

const FILTERS: Record<number, THREE.TextureFilter> = {
  9728: THREE.NearestFilter, 9729: THREE.LinearFilter, 9984: THREE.NearestMipmapNearestFilter,
  9985: THREE.LinearMipmapNearestFilter, 9986: THREE.NearestMipmapLinearFilter, 9987: THREE.LinearMipmapLinearFilter,
};
const WRAPS: Record<number, THREE.Wrapping> = { 33071: THREE.ClampToEdgeWrapping, 33648: THREE.MirroredRepeatWrapping, 10497: THREE.RepeatWrapping };

/** Pixel size from a PNG or JPEG header (no decoding). */
export function imageSize(b: Uint8Array): { width: number; height: number } | null {
  if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    return { width: v.getUint32(16), height: v.getUint32(20) };
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const marker = b[i + 1];
      const len = (b[i + 2] << 8) | b[i + 3];
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { height: (b[i + 5] << 8) | b[i + 6], width: (b[i + 7] << 8) | b[i + 8] };
      }
      i += 2 + len;
    }
  }
  return null;
}

function base64ToBytes(b64: string) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = b64.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const n = (chars.indexOf(clean[i]) << 18) | (chars.indexOf(clean[i + 1]) << 12) | ((chars.indexOf(clean[i + 2]) & 63) << 6) | (chars.indexOf(clean[i + 3]) & 63);
    out[o++] = (n >> 16) & 255;
    if (clean[i + 2] !== undefined) out[o++] = (n >> 8) & 255;
    if (clean[i + 3] !== undefined) out[o++] = n & 255;
  }
  return out.subarray(0, o);
}

/**
 * Globals GLTFLoader expects but React Native lacks:
 * - navigator.userAgent (GLTFParser calls userAgent.indexOf: crashed every native load on Android),
 * - TextDecoder (GLB JSON chunk) on engines without one.
 */
export function ensureNativeGlobals() {
  const nav = (globalThis as { navigator?: { userAgent?: string } }).navigator;
  if (nav && typeof nav.userAgent !== 'string') {
    try { Object.defineProperty(nav, 'userAgent', { value: 'ReactNative', configurable: true }); } catch { /* frozen navigator */ }
  } else if (!nav) {
    (globalThis as { navigator?: unknown }).navigator = { userAgent: 'ReactNative' };
  }
  ensureTextDecoder();
}

/** Minimal UTF-8 TextDecoder for engines without one (GLTFLoader decodes the GLB JSON chunk with it). */
export function ensureTextDecoder() {
  const g = globalThis as { TextDecoder?: unknown };
  if (typeof g.TextDecoder !== 'undefined') return;
  g.TextDecoder = class {
    decode(input?: ArrayBuffer | ArrayBufferView) {
      if (!input) return '';
      const b = input instanceof ArrayBuffer ? new Uint8Array(input) : new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
      let s = '';
      for (let i = 0; i < b.length;) {
        const c = b[i++];
        let cp = c;
        if (c >= 0xf0) cp = ((c & 7) << 18) | ((b[i++] & 63) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
        else if (c >= 0xe0) cp = ((c & 15) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
        else if (c >= 0xc0) cp = ((c & 31) << 6) | (b[i++] & 63);
        s += String.fromCodePoint(cp);
      }
      return s;
    }
  };
}

/** GLTFLoader plugin: loads embedded textures through `write` instead of Blob URLs / DOM images. */
export class NativeTexturePlugin {
  name = 'HAJAR_native_textures';
  constructor(private parser: GLTFParser, private write: ImageWriter, private cacheKey: string) {}

  loadTexture(textureIndex: number): Promise<THREE.Texture> | null {
    const json = this.parser.json as {
      textures: { source?: number; sampler?: number; name?: string }[];
      images: { bufferView?: number; uri?: string; mimeType?: string; name?: string }[];
      samplers?: { magFilter?: number; minFilter?: number; wrapS?: number; wrapT?: number }[];
    };
    const def = json.textures[textureIndex];
    if (def.source === undefined) return null;
    const img = json.images[def.source];
    const bytesP: Promise<Uint8Array> = img.bufferView !== undefined
      ? this.parser.getDependency('bufferView', img.bufferView).then((buf: ArrayBuffer) => new Uint8Array(buf))
      : img.uri?.startsWith('data:') ? Promise.resolve(base64ToBytes(img.uri.split(',')[1] ?? '')) : Promise.reject(new Error(`external texture not supported on native: ${img.uri}`));
    return bytesP.then(async bytes => {
      const mime = img.mimeType ?? (bytes[0] === 0x89 ? 'image/png' : 'image/jpeg');
      if (mime !== 'image/png' && mime !== 'image/jpeg') throw new Error(`${mime} textures are not supported on native; re-import the model`);
      const file = await this.write(bytes, mime, `${this.cacheKey}-${def.source}`);
      const size = file.width > 0 && file.height > 0 ? file : imageSize(bytes);
      if (!size) throw new Error('texture has no readable size');
      const texture = new THREE.Texture();
      // Expo GL uploads `{ localUri }` natively during texImage2D (see ExpoTextureLoader).
      texture.image = { data: { localUri: file.uri }, width: size.width, height: size.height } as unknown as HTMLImageElement;
      Object.assign(texture, { isDataTexture: true });
      texture.flipY = false;
      texture.name = def.name || img.name || '';
      const s = def.sampler !== undefined ? json.samplers?.[def.sampler] ?? {} : {};
      texture.magFilter = (FILTERS[s.magFilter ?? 9729] ?? THREE.LinearFilter) as THREE.MagnificationTextureFilter;
      texture.minFilter = (FILTERS[s.minFilter ?? 9987] ?? THREE.LinearMipmapLinearFilter) as THREE.MinificationTextureFilter;
      texture.wrapS = WRAPS[s.wrapS ?? 10497] ?? THREE.RepeatWrapping;
      texture.wrapT = WRAPS[s.wrapT ?? 10497] ?? THREE.RepeatWrapping;
      texture.needsUpdate = true;
      return texture;
    });
  }
}
