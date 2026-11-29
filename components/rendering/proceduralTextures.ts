import * as THREE from 'three';

/**
 * Original procedural PBR texture sets (base colour + normal + roughness), generated on the device.
 * No image files, no network, no third-party artwork: every pixel comes from the noise functions
 * below, so the textures are covered by the project's own licence (see ASSET_LICENSES.md).
 *
 * All textures tile seamlessly (the noise lattice wraps), have mipmaps, and are cached per
 * kind + size: one copy is shared by every mesh that uses it.
 */

export type SurfaceKind = 'sand' | 'soil' | 'path' | 'bark' | 'water' | 'mud';

export interface SurfaceSet {
  map: THREE.DataTexture | null;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture | null;
}

/* ---------- tileable value noise ---------- */

function hash(ix: number, iy: number, seed: number) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Value noise in [0, 1] on a lattice of `period` cells that wraps, so the result tiles. */
function noise(x: number, y: number, period: number, seed: number) {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const fx = smooth(x - x0), fy = smooth(y - y0);
  const w = (v: number) => ((v % period) + period) % period;
  const a = hash(w(x0), w(y0), seed), b = hash(w(x0 + 1), w(y0), seed);
  const c = hash(w(x0), w(y0 + 1), seed), d = hash(w(x0 + 1), w(y0 + 1), seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/** Smooth, non-repeating 2D value noise in [0, 1] for placing things in world space. */
export function worldNoise(x: number, z: number, seed = 0) {
  return noise(x, z, 1 << 20, seed);
}

/** Fractal noise; u, v in [0, 1) tile at the texture edge. */
function fbm(u: number, v: number, baseCells: number, octaves: number, seed: number) {
  let sum = 0, amp = 0.5, norm = 0, cells = baseCells;
  for (let o = 0; o < octaves; o++) {
    sum += noise(u * cells, v * cells, cells, seed + o * 17) * amp;
    norm += amp; amp *= 0.5; cells *= 2;
  }
  return sum / norm;
}

/* ---------- surface recipes: height (0..1), colour (linear-ish sRGB 0..255), roughness (0..1) ---------- */

type Sample = { h: number; r: number; g: number; b: number; rough: number };

function sample(kind: SurfaceKind, u: number, v: number): Sample {
  switch (kind) {
    case 'sand': {
      // Wind ripples bent by low-frequency noise, fine grain on top, broad tonal patches.
      const warp = fbm(u, v, 3, 3, 11) * 6;
      const ripple = Math.sin((v * 22 + warp) * Math.PI * 2) * 0.5 + 0.5;
      const grain = fbm(u, v, 64, 2, 23);
      const patch = fbm(u, v, 2, 3, 5);
      const h = ripple * 0.55 + grain * 0.45;
      const tone = (patch - 0.5) * 26 + (ripple - 0.5) * 10 + (grain - 0.5) * 18;
      return { h, r: 207 + tone, g: 182 + tone * 0.95, b: 138 + tone * 0.8, rough: 0.93 + (grain - 0.5) * 0.08 };
    }
    case 'soil': {
      // Irrigated farm earth: darker, clumpy, with moist patches.
      const clods = fbm(u, v, 12, 4, 31);
      const moist = fbm(u, v, 3, 3, 37);
      const speck = hash(Math.floor(u * 256), Math.floor(v * 256), 41) > 0.93 ? 14 : 0;
      const tone = (clods - 0.5) * 34 - moist * 22 + speck;
      return { h: clods, r: 128 + tone, g: 98 + tone * 0.9, b: 68 + tone * 0.75, rough: 0.8 + clods * 0.18 - moist * 0.15 };
    }
    case 'path': {
      // Packed earth footpath with small embedded pebbles.
      const base = fbm(u, v, 8, 4, 53);
      const cell = hash(Math.floor(u * 48), Math.floor(v * 48), 59);
      const lu = (u * 48) % 1 - 0.5, lv = (v * 48) % 1 - 0.5;
      const pebble = cell > 0.82 ? Math.max(0, 1 - Math.hypot(lu, lv) * 3) : 0;
      const tone = (base - 0.5) * 22 + pebble * 18;
      return { h: base * 0.6 + pebble * 0.6, r: 214 + tone, g: 196 + tone, b: 160 + tone * 0.9, rough: 0.92 - pebble * 0.25 };
    }
    case 'mud': {
      // Wet channel bank: dark, smoother, slightly glossy.
      const base = fbm(u, v, 10, 4, 71);
      const tone = (base - 0.5) * 26;
      return { h: base, r: 112 + tone, g: 92 + tone, b: 66 + tone * 0.8, rough: 0.55 + base * 0.25 };
    }
    case 'bark': {
      // Date palm trunk: staggered rows of cut frond bases (الكرب) with fibre between them.
      const rows = 6, cols = 4;
      const row = Math.floor(v * rows);
      const shift = row % 2 ? 0.5 : 0;
      const cu = (u * cols + shift) % 1, cv = (v * rows) % 1;
      // Diamond-shaped base, raised in the middle, falling to dark fibrous grooves.
      const diamond = 1 - (Math.abs(cu - 0.5) * 1.35 + Math.abs(cv - 0.55) * 1.6);
      const base = Math.max(0, Math.min(1, diamond * 1.6));
      const fibre = fbm(u, v * 0.25, 48, 2, 83);
      const streak = Math.sin(u * Math.PI * 2 * 90 + fibre * 6) * 0.5 + 0.5;
      const h = base * 0.75 + fibre * 0.15 + streak * 0.1 * (1 - base);
      const groove = 1 - base;
      const weather = fbm(u, v, 4, 3, 89);
      const tone = base * 34 - groove * 30 + (fibre - 0.5) * 18 + (weather - 0.5) * 20;
      return { h, r: 118 + tone, g: 90 + tone * 0.9, b: 62 + tone * 0.75, rough: 0.82 + groove * 0.15 };
    }
    case 'water': {
      // Normal-only ripple field, scrolled over time by the water material.
      const a = fbm(u, v, 6, 4, 97), b = fbm(u + 0.37, v * 1.3, 10, 3, 101);
      return { h: a * 0.7 + b * 0.3, r: 0, g: 0, b: 0, rough: 0 };
    }
  }
}

const NORMAL_STRENGTH: Record<SurfaceKind, number> = { sand: 2.2, soil: 3.2, path: 2.6, bark: 5.5, water: 2.4, mud: 2.4 };

/** Global anisotropy cap, set once the renderer is known (SceneRendering). */
let anisotropyCap = 1;
const cache = new Map<string, SurfaceSet>();

function configure(texture: THREE.DataTexture, srgb: boolean) {
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = anisotropyCap;
  texture.needsUpdate = true;
  return texture;
}

/** Shared, cached texture set. Do not dispose the result: the cache owns it (see releaseSurfaces). */
export function surfaceTextures(kind: SurfaceKind, size: number): SurfaceSet {
  const key = `${kind}:${size}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const n = size * size;
  const heights = new Float32Array(n);
  const color = kind === 'water' ? null : new Uint8Array(n * 4);
  const rough = kind === 'water' ? null : new Uint8Array(n * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const s = sample(kind, x / size, y / size), i = y * size + x;
    heights[i] = s.h;
    if (color && rough) {
      color[i * 4] = clamp255(s.r); color[i * 4 + 1] = clamp255(s.g); color[i * 4 + 2] = clamp255(s.b); color[i * 4 + 3] = 255;
      const r = clamp255(s.rough * 255);
      // three.js reads roughness from the green channel.
      rough[i * 4] = r; rough[i * 4 + 1] = r; rough[i * 4 + 2] = r; rough[i * 4 + 3] = 255;
    }
  }
  const normals = new Uint8Array(n * 4), k = NORMAL_STRENGTH[kind] * size / 256;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const at = (xx: number, yy: number) => heights[((yy + size) % size) * size + ((xx + size) % size)];
    const dx = (at(x + 1, y) - at(x - 1, y)) * k, dy = (at(x, y + 1) - at(x, y - 1)) * k;
    const len = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
    normals[i] = clamp255((-dx / len * 0.5 + 0.5) * 255);
    normals[i + 1] = clamp255((-dy / len * 0.5 + 0.5) * 255);
    normals[i + 2] = clamp255((1 / len * 0.5 + 0.5) * 255);
    normals[i + 3] = 255;
  }
  const set: SurfaceSet = {
    map: color ? configure(new THREE.DataTexture(color, size, size, THREE.RGBAFormat), true) : null,
    normalMap: configure(new THREE.DataTexture(normals, size, size, THREE.RGBAFormat), false),
    roughnessMap: rough ? configure(new THREE.DataTexture(rough, size, size, THREE.RGBAFormat), false) : null,
  };
  cache.set(key, set);
  return set;
}

function clamp255(v: number) { return Math.max(0, Math.min(255, Math.round(v))); }

/** Raise the anisotropic filtering of every cached texture to what the renderer and tier allow. */
export function setAnisotropy(value: number) {
  anisotropyCap = Math.max(1, value);
  cache.forEach(set => [set.map, set.normalMap, set.roughnessMap].forEach(t => {
    if (t && t.anisotropy !== anisotropyCap) { t.anisotropy = anisotropyCap; t.needsUpdate = true; }
  }));
}

const releaseHooks = new Set<() => void>();
/** Register a cache (geometry, materials) that should be freed together with the textures. */
export function onSurfacesReleased(fn: () => void) { releaseHooks.add(fn); }

/** Free every cached texture (called when a stage canvas unmounts, so stages do not pile up in memory). */
export function releaseSurfaces() {
  releaseHooks.forEach(fn => fn());
  cache.forEach(set => { set.map?.dispose(); set.normalMap.dispose(); set.roughnessMap?.dispose(); });
  cache.clear();
}

/**
 * Clone of a cached texture with its own repeat. The clone shares the pixel data (image) with
 * the original, so it costs no extra memory on the CPU side.
 */
export function withRepeat<T extends THREE.Texture | null>(texture: T, x: number, y = x): T {
  if (!texture) return texture;
  const t = texture.clone();
  t.repeat.set(x, y);
  t.needsUpdate = true;
  return t as T;
}
