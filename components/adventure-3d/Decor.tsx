import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useGraphics } from '@/hooks/useGraphics';
import { Palm3D } from '@/components/oasis-3d/models';

/**
 * Shared, instanced environment decoration (Update 1). One draw call per decoration type,
 * density follows the graphics level, deterministic placement (same scene every visit).
 */

/** Small grass tuft: five tapered blades fanned out, merged into one geometry. */
let tuftGeo: THREE.BufferGeometry | null = null;
function tuftGeometry() {
  if (tuftGeo) return tuftGeo;
  const blades: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const b = new THREE.ConeGeometry(0.035, 0.32 + (i % 3) * 0.07, 3, 1);
    b.translate(0, (0.32 + (i % 3) * 0.07) / 2, 0);
    b.rotateZ(((i - 2) / 2) * 0.45);
    b.rotateY((i / 5) * Math.PI * 2);
    blades.push(b.toNonIndexed());
  }
  tuftGeo = mergeGeometries(blades)!;
  tuftGeo.computeVertexNormals();
  return tuftGeo;
}

export interface ScatterArea { x0: number; x1: number; z0: number; z1: number; count: number; avoid?: { x: number; z: number; r: number }[] }

function scatter(areas: ScatterArea[], density: number, seed: number) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const out: { x: number; z: number; rot: number; k: number; tone: number }[] = [];
  for (const a of areas) {
    const n = Math.round(a.count * density);
    for (let i = 0; i < n; i++) {
      const x = a.x0 + rnd() * (a.x1 - a.x0), z = a.z0 + rnd() * (a.z1 - a.z0);
      if (a.avoid?.some(v => Math.hypot(x - v.x, z - v.z) < v.r)) continue;
      out.push({ x, z, rot: rnd() * Math.PI * 2, k: 0.7 + rnd() * 0.7, tone: rnd() });
    }
  }
  return out;
}

const TUFT_GREENS = ['#659D32', '#7DB23A', '#A8CD45', '#5E8F2E'];

/** Instanced grass tufts over lawn areas (walk-through decoration, no colliders). */
export function GrassTufts({ areas, seed = 7 }: { areas: ScatterArea[]; seed?: number }) {
  const profile = useGraphics();
  const density = profile.tier === 'low' ? 0.35 : profile.tier === 'medium' ? 0.7 : 1;
  const items = useMemo(() => scatter(areas, density, seed), [areas, density, seed]);
  const ref = useRef<THREE.InstancedMesh>(null);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), []);
  useEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    const o = new THREE.Object3D(), c = new THREE.Color();
    items.forEach((it, i) => {
      o.position.set(it.x, 0, it.z); o.rotation.set(0, it.rot, 0); o.scale.setScalar(it.k); o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(TUFT_GREENS[Math.floor(it.tone * TUFT_GREENS.length)]));
    });
    m.count = items.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items]);
  if (!items.length) return null;
  return <instancedMesh ref={ref} args={[tuftGeometry(), material, items.length]} receiveShadow />;
}

/* ---------------- shrubs ---------------- */

let shrubGeo: THREE.BufferGeometry | null = null;
function shrubGeometry() {
  if (shrubGeo) return shrubGeo;
  // three soft lumps: rounded low-poly bush in the Nakhool style
  const parts = [[0, 0.22, 0, 0.26], [0.18, 0.16, 0.06, 0.18], [-0.16, 0.15, -0.05, 0.17]].map(([x, y, z, r]) => {
    const g = new THREE.IcosahedronGeometry(r, 1);
    g.scale(1, 0.82, 1); g.translate(x, y, z);
    return g.toNonIndexed();
  });
  shrubGeo = mergeGeometries(parts)!;
  shrubGeo.computeVertexNormals();
  return shrubGeo;
}

const SHRUB_TONES = { oasis: ['#659D32', '#7DB23A', '#4F8A2A'], desert: ['#8FA45A', '#A3AD66', '#7E9550'], flower: ['#659D32', '#5E8F2E', '#7DB23A'] };

/** Instanced rounded shrubs (sage greens for desert stages, bright greens for oasis areas). */
export function Shrubs({ areas, tone = 'desert', seed = 11, scale = 1 }: { areas: ScatterArea[]; tone?: keyof typeof SHRUB_TONES; seed?: number; scale?: number }) {
  const profile = useGraphics();
  const density = profile.tier === 'low' ? 0.5 : profile.tier === 'medium' ? 0.8 : 1;
  const items = useMemo(() => scatter(areas, density, seed), [areas, density, seed]);
  const ref = useRef<THREE.InstancedMesh>(null);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }), []);
  useEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    const o = new THREE.Object3D(), c = new THREE.Color(), tones = SHRUB_TONES[tone];
    items.forEach((it, i) => {
      o.position.set(it.x, 0, it.z); o.rotation.set(0, it.rot, 0); o.scale.setScalar(it.k * scale); o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(tones[Math.floor(it.tone * tones.length)]));
    });
    m.count = items.length; m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items, tone, scale]);
  if (!items.length) return null;
  return <instancedMesh ref={ref} args={[shrubGeometry(), material, items.length]} castShadow={profile.tier !== 'low'} receiveShadow />;
}

/* ---------------- bunting ---------------- */

const FLAG_COLORS = ['#F5C344', '#2F6B4F', '#C9302A', '#F0DCC0', '#24B5BD'];

/** A string of small triangular flags hung between two points (celebration decor, no colliders). */
export function Bunting({ from, to, sag = 0.5, flags = 14 }: { from: [number, number, number]; to: [number, number, number]; sag?: number; flags?: number }) {
  const { line, items } = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const items: { p: THREE.Vector3; yaw: number; color: string }[] = [];
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const yaw = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2;
    for (let i = 0; i <= 24; i++) { const t = i / 24; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; pts.push(p); }
    for (let i = 1; i < flags; i++) { const t = i / flags; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; items.push({ p, yaw, color: FLAG_COLORS[i % FLAG_COLORS.length] }); }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#5A3A22' }));
    return { line, items };
  }, [from, to, sag, flags]);
  useEffect(() => () => { line.geometry.dispose(); (line.material as THREE.Material).dispose(); }, [line]);
  return <group>
    <primitive object={line} />
    {items.map((f, i) => <mesh key={i} position={[f.p.x, f.p.y - 0.17, f.p.z]} rotation={[0, f.yaw, Math.PI]} geometry={flagGeometry()}>
      <meshStandardMaterial color={f.color} roughness={0.8} side={THREE.DoubleSide} />
    </mesh>)}
  </group>;
}
let flagGeo: THREE.BufferGeometry | null = null;
function flagGeometry() {
  if (flagGeo) return flagGeo;
  const s = new THREE.Shape(); s.moveTo(-0.13, -0.17); s.lineTo(0.13, -0.17); s.lineTo(0, 0.17); s.closePath();
  flagGeo = new THREE.ShapeGeometry(s);
  return flagGeo;
}

/* ---------------- floor guide ---------------- */

/**
 * Painted floor route between stations (factory): segments to finished stations turn green,
 * the next one is gold, later ones stay pale. Shows the production order at a glance.
 */
export function FloorGuide({ points, doneCount }: { points: [number, number][]; doneCount: number }) {
  const segs = useMemo(() => points.slice(1).map((p, i) => {
    const a = points[i], dx = p[0] - a[0], dz = p[1] - a[1], len = Math.hypot(dx, dz);
    return { x: (a[0] + p[0]) / 2, z: (a[1] + p[1]) / 2, len, yaw: Math.atan2(dx, dz), arrows: Math.max(1, Math.floor(len / 1.6)), a, dx, dz };
  }), [points]);
  return <group>
    {segs.map((s, i) => {
      const color = i < doneCount ? '#4E9A57' : i === doneCount ? '#F5C344' : '#D9CBB0';
      return <group key={i}>
        <mesh rotation={[-Math.PI / 2, 0, s.yaw]} position={[s.x, 0.021, s.z]} receiveShadow>
          <planeGeometry args={[0.46, s.len]} /><meshStandardMaterial color={color} roughness={0.6} emissive={color} emissiveIntensity={0.18} />
        </mesh>
        {Array.from({ length: s.arrows }, (_, k) => {
          const t = (k + 0.5) / s.arrows;
          return <mesh key={k} rotation={[-Math.PI / 2, 0, s.yaw + Math.PI]} position={[s.a[0] + s.dx * t, 0.024, s.a[1] + s.dz * t]} geometry={arrowGeometry()}>
            <meshStandardMaterial color={i <= doneCount ? '#FFFFFF' : '#CDBFA4'} roughness={0.7} />
          </mesh>;
        })}
      </group>;
    })}
  </group>;
}

let arrowGeo: THREE.BufferGeometry | null = null;
/** Chevron pointing along +y in shape space (the walking direction after placement). */
function arrowGeometry() {
  if (arrowGeo) return arrowGeo;
  const s = new THREE.Shape();
  s.moveTo(0, 0.22); s.lineTo(0.22, -0.06); s.lineTo(0.1, -0.06); s.lineTo(0, 0.07); s.lineTo(-0.1, -0.06); s.lineTo(-0.22, -0.06); s.closePath();
  arrowGeo = new THREE.ShapeGeometry(s);
  return arrowGeo;
}

/** Date palm in a lime-plaster planter (add a matching collider of about 0.5 m half-width). */
export function PlanterPalm({ x, z, height = 3.4, seed = 0 }: { x: number; z: number; height?: number; seed?: number }) {
  return <group position={[x, 0, z]}>
    <mesh position={[0, 0.24, 0]} castShadow receiveShadow><boxGeometry args={[0.95, 0.48, 0.95]} /><meshStandardMaterial color="#EDE0C8" roughness={0.95} /></mesh>
    <mesh position={[0, 0.49, 0]}><boxGeometry args={[0.8, 0.03, 0.8]} /><meshStandardMaterial color="#8A6A45" roughness={1} /></mesh>
    <group position={[0, 0.48, 0]}><Palm3D height={height} seed={seed} lush sway /></group>
  </group>;
}
