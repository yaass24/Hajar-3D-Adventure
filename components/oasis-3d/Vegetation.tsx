import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useImageTexture } from '@/components/assets/loaders';

/**
 * Real-texture vegetation (Poly Haven, CC0): grass clumps and shrub leaves cut from the scanned atlases
 * and drawn on crossed cards. Every variant is one instanced draw call, so hundreds of tufts are cheap.
 */
const GRASS = {
  a: { tex: require('@/assets/environment/vegetation/grass_a.png'), w: 0.9, h: 0.5 },
  b: { tex: require('@/assets/environment/vegetation/grass_b.png'), w: 0.85, h: 0.43 },
  c: { tex: require('@/assets/environment/vegetation/grass_c.png'), w: 0.5, h: 0.52 },
  d: { tex: require('@/assets/environment/vegetation/grass_d.png'), w: 0.24, h: 0.55 },
} as const;
const LEAVES = require('@/assets/environment/vegetation/leaves.png');

export type GrassKind = keyof typeof GRASS;
export type Tuft = { x: number; z: number; s: number; r: number; kind: GrassKind };

function crossedCard(w: number, h: number) {
  // two vertical quads at 90°, base on the ground; the textures are bottom-aligned in a square
  const a = new THREE.PlaneGeometry(w, w).translate(0, w / 2, 0);
  const b = a.clone().rotateY(Math.PI / 2);
  const g = new THREE.BufferGeometry();
  const merge = (geos: THREE.BufferGeometry[]) => {
    const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [];
    let off = 0;
    for (const x of geos) {
      pos.push(...x.getAttribute('position').array); uv.push(...x.getAttribute('uv').array);
      nor.push(...Array.from({ length: x.getAttribute('position').count }, () => [0, 1, 0]).flat());
      idx.push(...Array.from(x.index!.array, i => i + off)); off += x.getAttribute('position').count;
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); // up-facing normals light cards like the ground
    g.setIndex(idx);
  };
  merge([a, b]); a.dispose(); b.dispose();
  g.scale(1, h / w * 1.0, 1);
  return g;
}

function GrassKindMesh({ kind, tufts }: { kind: GrassKind; tufts: Tuft[] }) {
  const spec = GRASS[kind];
  const map = useImageTexture(spec.tex);
  const ref = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => crossedCard(spec.w, spec.w), [spec.w]);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1, color: '#FFFFFF', emissive: new THREE.Color('#2E3A1C'), emissiveIntensity: 0.6 }), []);
  useLayoutEffect(() => { material.map = map; material.needsUpdate = true; }, [map, material]);
  useLayoutEffect(() => {
    const mesh = ref.current; if (!mesh) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    tufts.forEach((t, i) => {
      q.setFromEuler(e.set(0, t.r, 0));
      m.compose(new THREE.Vector3(t.x, 0, t.z), q, new THREE.Vector3(t.s, t.s, t.s));
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [tufts, map]);
  useLayoutEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  if (!map || !tufts.length) return null;
  return <instancedMesh ref={ref} args={[geometry, material, tufts.length]} userData={{ noCast: true }} />;
}

export function GrassField({ tufts }: { tufts: Tuft[] }) {
  const by = useMemo(() => (Object.keys(GRASS) as GrassKind[]).map(k => [k, tufts.filter(t => t.kind === k)] as const), [tufts]);
  return <>{by.map(([k, list]) => <GrassKindMesh key={k} kind={k} tufts={list} />)}</>;
}

/** A leafy shrub: ~140 real leaf cards scattered over a rounded volume, one instanced mesh for all shrubs. */
function shrubGeometry(seed = 3) {
  let s = seed;
  const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
  for (let i = 0; i < 140; i++) {
    const th = rand() * Math.PI * 2, ph = Math.acos(1 - rand() * 1.15), r = 0.45 + rand() * 0.2;
    n.set(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)).normalize();
    v.copy(n).multiply(new THREE.Vector3(r, r * 0.85, r)).add(new THREE.Vector3(0, 0.42, 0));
    right.set(-Math.sin(th), 0, Math.cos(th)).applyAxisAngle(n, rand() * Math.PI);
    up.crossVectors(n, right).normalize();
    const size = 0.13 + rand() * 0.09, q = Math.floor(rand() * 4), u0 = (q % 2) * 0.5, v0 = q < 2 ? 0.5 : 0;
    const base = pos.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      pos.push(v.x + (right.x * a + up.x * b) * size, v.y + (right.y * a + up.y * b) * size, v.z + (right.z * a + up.z * b) * size);
      uv.push(u0 + (a + 1) * 0.25, v0 + (b + 1) * 0.25);
      nor.push(n.x, n.y, n.z);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

export function Shrubs({ items }: { items: { x: number; z: number; s: number; r: number }[] }) {
  const map = useImageTexture(LEAVES);
  const ref = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => shrubGeometry(), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, color: '#B9C79E' }), []);
  useLayoutEffect(() => { material.map = map; material.needsUpdate = true; }, [map, material]);
  useLayoutEffect(() => {
    const mesh = ref.current; if (!mesh) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    items.forEach((t, i) => { q.setFromEuler(new THREE.Euler(0, t.r, 0)); m.compose(new THREE.Vector3(t.x, 0, t.z), q, new THREE.Vector3(t.s, t.s, t.s)); mesh.setMatrixAt(i, m); });
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
  }, [items, map]);
  useLayoutEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  if (!map || !items.length) return null;
  return <instancedMesh ref={ref} args={[geometry, material, items.length]} castShadow receiveShadow />;
}

/** Scatter helper: tufts and shrubs placed with a seeded jitter, skipping anywhere `blocked` says. */
export function scatterVegetation(opts: { x0: number; x1: number; z0: number; z1: number; step: number; blocked: (x: number, z: number) => boolean; seed?: number; shrubEvery?: number }) {
  let s = opts.seed ?? 11;
  const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const kinds: GrassKind[] = ['a', 'b', 'c', 'a', 'b', 'd'];
  const tufts: Tuft[] = [], shrubs: { x: number; z: number; s: number; r: number }[] = [];
  let n = 0;
  for (let x = opts.x0; x <= opts.x1; x += opts.step) for (let z = opts.z0; z <= opts.z1; z += opts.step) {
    const px = x + (rand() - 0.5) * opts.step * 0.9, pz = z + (rand() - 0.5) * opts.step * 0.9;
    if (opts.blocked(px, pz)) continue;
    if (opts.shrubEvery && ++n % opts.shrubEvery === 0) shrubs.push({ x: px, z: pz, s: 0.8 + rand() * 0.7, r: rand() * 6.3 });
    else tufts.push({ x: px, z: pz, s: 0.7 + rand() * 0.8, r: rand() * 6.3, kind: kinds[Math.floor(rand() * kinds.length)] });
  }
  return { tufts, shrubs };
}
