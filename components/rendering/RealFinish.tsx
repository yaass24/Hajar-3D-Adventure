import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Realistic surface finish for hand-built architecture: after mount it walks its children and gives
 * light plaster/stone colours a lime-plaster texture, and dark brown colours a wood-grain texture.
 * Colours are kept (the textures sit around white), so the scene keeps its palette; only flat
 * surfaces gain the trowel marks, stains and grain of real buildings. Textures are 256 px, shared.
 */

let plasterTex: THREE.Texture | null = null, woodTex: THREE.Texture | null = null, stoneTex: THREE.Texture | null = null;

function noiseCanvas(size: number, draw: (img: ImageData, rnd: () => number) => void) {
  const data = new Uint8Array(size * size * 4);
  const img = { data, width: size, height: size } as unknown as ImageData;
  let s = 1234567;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  draw(img, rnd);
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** Tileable value noise. */
function valueNoise(size: number, cells: number, rnd: () => number) {
  const g = Array.from({ length: cells * cells }, () => rnd());
  const at = (x: number, y: number) => g[((y % cells + cells) % cells) * cells + ((x % cells + cells) % cells)];
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = x / size * cells, fy = y / size * cells, ix = Math.floor(fx), iy = Math.floor(fy);
    const tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = at(ix, iy), b = at(ix + 1, iy), c = at(ix, iy + 1), d = at(ix + 1, iy + 1);
    out[y * size + x] = a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  return out;
}

function getPlaster() {
  return plasterTex ??= noiseCanvas(256, (img, rnd) => {
    const big = valueNoise(256, 4, rnd), mid = valueNoise(256, 16, rnd), fine = valueNoise(256, 64, rnd);
    for (let i = 0; i < 256 * 256; i++) {
      const y = Math.floor(i / 256);
      // trowel patches, fine grit and faint rain streaks running down
      const streak = Math.sin(i % 256 * 0.9 + big[i] * 6) > 0.96 ? -10 * (y / 256) : 0;
      const v = 236 + (big[i] - 0.5) * 22 + (mid[i] - 0.5) * 14 + (fine[i] - 0.5) * 10 + streak;
      img.data[i * 4] = v; img.data[i * 4 + 1] = v - 2; img.data[i * 4 + 2] = v - 6; img.data[i * 4 + 3] = 255;
    }
  });
}

function getWood() {
  return woodTex ??= noiseCanvas(256, (img, rnd) => {
    const warp = valueNoise(256, 8, rnd), fine = valueNoise(256, 64, rnd);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const i = y * 256 + x;
      const ring = Math.sin((x + warp[i] * 40) * 0.35) * 0.5 + 0.5;
      const v = 205 + ring * 38 + (fine[i] - 0.5) * 18;
      img.data[i * 4] = v; img.data[i * 4 + 1] = v - 4; img.data[i * 4 + 2] = v - 10; img.data[i * 4 + 3] = 255;
    }
  });
}

function getStone() {
  return stoneTex ??= noiseCanvas(256, (img, rnd) => {
    const big = valueNoise(256, 8, rnd), fine = valueNoise(256, 48, rnd);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const i = y * 256 + x;
      // coursed sea-stone: irregular blocks with darker joints
      const row = Math.floor(y / 32), off = row % 2 ? 24 : 0;
      const jy = y % 32 < 2, jx = (x + off + Math.floor(big[i] * 10)) % 48 < 2;
      const v = (jy || jx ? 170 : 226) + (big[i] - 0.5) * 30 + (fine[i] - 0.5) * 22;
      img.data[i * 4] = v; img.data[i * 4 + 1] = v - 3; img.data[i * 4 + 2] = v - 9; img.data[i * 4 + 3] = 255;
    }
  });
}

type Kind = 'plaster' | 'wood' | 'stone' | null;
function classify(c: THREE.Color): Kind {
  const hsl = { h: 0, s: 0, l: 0 }; c.getHSL(hsl, THREE.SRGBColorSpace);
  const hue = hsl.h * 360;
  if (hsl.l > 0.55 && hsl.s < 0.5 && (hue < 60 || hsl.s < 0.08)) return 'plaster';
  if (hsl.l < 0.42 && hsl.l > 0.08 && hue > 10 && hue < 45 && hsl.s > 0.18) return 'wood';
  if (hsl.l >= 0.42 && hsl.l <= 0.55 && hsl.s < 0.35 && hue < 60) return 'stone';
  return null;
}

/** Applies the finish once (and again a moment later, for children that load late). */
export function RealFinish({ children, scale = 1, stone = false, merged = true }: { children: React.ReactNode; scale?: number; stone?: boolean; merged?: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useEffect(() => {
    const cache = new Map<THREE.Material, THREE.Material>();
    const apply = () => ref.current?.traverse(o => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || mesh.userData.finished || (mesh as unknown as THREE.InstancedMesh).isInstancedMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat || Array.isArray(mat) || !(mat as THREE.MeshStandardMaterial).isMeshStandardMaterial || mat.map || mat.transparent || (mat.vertexColors && !merged)) return;
      let next = cache.get(mat) as THREE.MeshStandardMaterial | undefined;
      if (!next) {
        const kind: Kind = mat.vertexColors ? 'plaster' : classify(mat.color);
        const tex = kind === 'plaster' ? (stone ? getStone() : getPlaster()) : kind === 'wood' ? getWood() : kind === 'stone' ? getStone() : null;
        if (!tex) { mesh.userData.finished = true; return; }
        next = mat.clone(); next.map = tex; next.roughness = Math.max(mat.roughness, 0.92);
        if (kind === 'wood') next.roughness = 0.8;
        cache.set(mat, next);
      }
      mesh.material = next;
      // planar box-style UVs: scale so 1 texture tile ≈ 2 m
      mesh.userData.finished = true;
      const g = mesh.geometry as THREE.BufferGeometry;
      if (g && !g.userData.finishUV && g.attributes.position) {
        g.computeBoundingBox();
        const b = g.boundingBox!, size = new THREE.Vector3(); b.getSize(size);
        const uv = g.getAttribute('uv') as THREE.BufferAttribute | undefined;
        if (Math.max(size.x, size.y, size.z) > 0.6 || !uv) {
          const pos = g.getAttribute('position'), nor = g.getAttribute('normal');
          const out = new Float32Array(pos.count * 2), k = 0.5 * scale;
          for (let i = 0; i < pos.count; i++) {
            const nx = Math.abs(nor ? nor.getX(i) : 0), ny = Math.abs(nor ? nor.getY(i) : 1), nz = Math.abs(nor ? nor.getZ(i) : 0);
            const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
            if (ny >= nx && ny >= nz) { out[i * 2] = x * k; out[i * 2 + 1] = z * k; }
            else if (nx >= nz) { out[i * 2] = z * k; out[i * 2 + 1] = y * k; }
            else { out[i * 2] = x * k; out[i * 2 + 1] = y * k; }
          }
          g.setAttribute('uv', new THREE.BufferAttribute(out, 2));
          g.userData.finishUV = true;
        }
      }
    });
    apply();
    const t = setTimeout(apply, 1500);
    return () => clearTimeout(t);
  }, []);
  return <group ref={ref}>{children}</group>;
}
