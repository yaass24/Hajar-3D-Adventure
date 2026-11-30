import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useGraphics } from '@/hooks/useGraphics';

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
