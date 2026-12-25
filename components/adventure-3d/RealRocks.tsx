import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGLB } from '@/components/assets/loaders';

/** Scanned desert rocks — "Desert | Rocks | Stones | Pack" by Erroratten (Sketchfab), CC BY 4.0. */
const ROCK_PACK = require('@/assets/models/desert.rocks.glb');

export type RockKind = 'big1' | 'big2' | 'big3' | 'mid1' | 'mid2' | 'mid3' | 'small';
export type RockPlacement = { kind: RockKind; x: number; z: number; size: number; rot?: number; y?: number };

const NAME: Record<RockKind, string> = {
  big1: 'Big_rock_1', big2: 'Big_rock_2', big3: 'Big_rock_3',
  mid1: 'Midle_rock_1', mid2: 'Midle_rock_2', mid3: 'Midle_rock_3', small: 'Small_rock_2',
};

type Part = { geometry: THREE.BufferGeometry; material: THREE.Material };

/** One rock per kind, baked to its world transform, sat on the ground, centred and scaled to 1 m tall. */
function extract(scene: THREE.Object3D) {
  scene.updateMatrixWorld(true);
  const parts: Partial<Record<RockKind, Part>> = {};
  (Object.keys(NAME) as RockKind[]).forEach(kind => {
    let found: THREE.Mesh | undefined;
    scene.traverse(o => { if (!found && (o as THREE.Mesh).isMesh && o.name.includes(NAME[kind])) found = o as THREE.Mesh; });
    if (!found) return;
    const g = found.geometry.clone();
    g.applyMatrix4(found.matrixWorld);
    g.computeBoundingBox();
    const b = g.boundingBox!;
    const h = Math.max(b.max.y - b.min.y, 0.001);
    g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
    g.scale(1 / h, 1 / h, 1 / h);
    const m = (found.material as THREE.MeshStandardMaterial).clone();
    m.roughness = 0.95; m.metalness = 0;
    parts[kind] = { geometry: g, material: m };
  });
  return parts;
}

function RockInstances({ part, items }: { part: Part; items: RockPlacement[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const mesh = ref.current; if (!mesh) return;
    const o = new THREE.Object3D();
    items.forEach((p, i) => {
      o.position.set(p.x, (p.y ?? 0) - p.size * 0.06, p.z);
      o.rotation.set(0, p.rot ?? (p.x * 1.7 + p.z * 0.9), 0);
      o.scale.setScalar(p.size);
      o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items, part]);
  return <instancedMesh ref={ref} args={[part.geometry, part.material, items.length]} castShadow receiveShadow />;
}

/** Real scanned rocks, instanced per kind. Renders nothing until the pack has loaded. */
export function RealRocks({ placements }: { placements: RockPlacement[] }) {
  const gltf = useGLB(ROCK_PACK);
  const parts = useMemo(() => gltf ? extract(gltf.scene) : null, [gltf]);
  const byKind = useMemo(() => {
    const m: Partial<Record<RockKind, RockPlacement[]>> = {};
    placements.forEach(p => { (m[p.kind] ??= []).push(p); });
    return m;
  }, [placements]);
  if (!parts) return null;
  return <group>
    {(Object.keys(byKind) as RockKind[]).map(k => parts[k] ? <RockInstances key={k} part={parts[k]!} items={byKind[k]!} /> : null)}
  </group>;
}

/** Deterministic scatter of rocks in a ring band, skipping a blocked test. */
export function scatterRocks(seed: number, count: number, area: { x0: number; x1: number; z0: number; z1: number }, kinds: RockKind[], size: [number, number], blocked?: (x: number, z: number) => boolean): RockPlacement[] {
  const out: RockPlacement[] = [];
  const rnd = (i: number) => { const s = Math.sin(seed * 91.7 + i * 12.9898) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; out.length < count && i < count * 8; i++) {
    const x = area.x0 + rnd(i * 3) * (area.x1 - area.x0), z = area.z0 + rnd(i * 3 + 1) * (area.z1 - area.z0);
    if (blocked?.(x, z)) continue;
    out.push({ kind: kinds[Math.floor(rnd(i * 3 + 2) * kinds.length)], x, z, size: size[0] + rnd(i * 5) * (size[1] - size[0]) });
  }
  return out;
}
