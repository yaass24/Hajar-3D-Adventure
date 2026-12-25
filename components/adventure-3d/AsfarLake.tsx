import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@/components/oasis-3d/runtime';
import { useTextureSet } from '@/components/assets/loaders';
import { ENVIRONMENT_ASSETS } from '@/assets/environment';
import { GrassField, Shrubs, type Tuft } from '@/components/oasis-3d/Vegetation';
import { Kit, Merged, useMerged } from './Architecture';
import { SkyDome } from './SkyDome';

// Al-Asfar Lake as in the aerial photos: a wide dark-blue lake held by sand dunes,
// with a thick belt of green reeds along the whole shore and reed islands in the water.
// No boardwalk: birds are watched from the sandy shore.

const LAKE_Z = -16;
/** Shore radius (metres) at angle t, lake-local. */
const shoreR = (t: number) => 15 + Math.sin(t * 3) * 1.6 + Math.cos(t * 5) * 0.9;
const SX = 1.7, SZ = 0.82;
const shorePoint = (t: number, extra = 0): [number, number] => {
  const r = shoreR(t) + extra;
  return [Math.cos(t) * r * SX, LAKE_Z - Math.sin(t) * r * SZ];
};
const rnd = (seed: number) => { let r = seed * 9301 + 49297; return () => { r = (r * 9301 + 49297) % 233280; return r / 233280; }; };

function useLakeVegetation() {
  return useMemo(() => {
    const r = rnd(5);
    const tufts: Tuft[] = [], shrubs: { x: number; z: number; s: number; r: number }[] = [];
    // Reed belt: dense tall reeds in a band 0–2.6 m inside the shoreline.
    for (let i = 0; i < 1400; i++) {
      const t = r() * Math.PI * 2, [x, z] = shorePoint(t, -0.2 - r() * 2.6);
      if (Math.abs(x) > 40) continue;
      tufts.push({ x, z, s: 2.6 + r() * 1.8, r: r() * 6.28, kind: r() < 0.7 ? 'd' : 'c' });
    }
    // Low grass where the reeds meet the sand.
    for (let i = 0; i < 260; i++) {
      const t = r() * Math.PI * 2, [x, z] = shorePoint(t, 0.3 + r() * 1.6);
      if (Math.abs(x) > 40) continue;
      tufts.push({ x, z, s: 0.9 + r() * 0.8, r: r() * 6.28, kind: r() < 0.5 ? 'a' : 'b' });
    }
    // Tamarisk-like bushes along the belt and on the dune feet.
    for (let i = 0; i < 34; i++) {
      const t = r() * Math.PI * 2, [x, z] = shorePoint(t, -1.6 + r() * 1.4);
      if (Math.abs(x) > 40) continue;
      shrubs.push({ x, z, s: 0.7 + r() * 0.6, r: r() * 6.28 });
    }
    // Reed islands in the water, like the photo.
    [[-14, -27], [-9, -28.5], [6, -29], [16, -26.5], [22, -24]].forEach(([cx, cz], k) => {
      for (let i = 0; i < 40; i++) {
        const a = r() * 6.28, d = Math.sqrt(r()) * (1.6 + (k % 2));
        tufts.push({ x: cx + Math.cos(a) * d * 1.8, z: cz + Math.sin(a) * d * 0.6, s: 2.2 + r() * 1.4, r: r() * 6.28, kind: 'd' });
      }
    });
    return { tufts, shrubs };
  }, []);
}

function Ground() {
  const sand = useTextureSet(ENVIRONMENT_ASSETS.ground_sand_real, 30);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#E3C792', roughness: 1 }), []);
  // The scanned albedo is dark; keep the bright dune colour and borrow only the sand ripples (normal map).
  if (sand?.normalMap && mat.normalMap !== sand.normalMap) { mat.normalMap = sand.normalMap; mat.normalScale.set(0.7, 0.7); mat.needsUpdate = true; }
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -14]} receiveShadow material={mat}>
    <planeGeometry args={[140, 120]} />
  </mesh>;
}

export function AsfarLake() {
  const lake = useMemo(() => {
    const s = new THREE.Shape();
    for (let i = 0; i <= 96; i++) {
      const t = (i / 96) * Math.PI * 2, r = shoreR(t);
      const x = Math.cos(t) * r * SX, y = Math.sin(t) * r * SZ;
      if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
    }
    return s;
  }, []);
  const veg = useLakeVegetation();
  const g = useMerged((k: Kit) => {
    const r = rnd(77);
    // Smooth sand dunes rising behind and beside the lake (never between the player and the water).
    for (let i = 0; i < 22; i++) {
      const a = Math.PI * (0.02 + 0.96 * i / 21), d = 26 + r() * 8;
      const x = Math.cos(a) * d * 1.75, z = LAKE_Z - Math.sin(a) * d * 0.9;
      k.add(new THREE.SphereGeometry(9 + r() * 5, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? '#E8CD95' : '#E2C287', [x, -0.6, z], [0, r() * 3, 0], [1.9, 0.42 + r() * 0.22, 1.1]);
    }
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      k.add(new THREE.SphereGeometry(8 + r() * 3, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), '#E6C990', [side * (30 + i * 4), -0.6, 6 - i * 7], [0, r() * 3, 0], [1.2, 0.4 + r() * 0.2, 1.8]);
    }
    // Reserve sign by the entrance and the shore sign about the oasis water.
    for (const x of [-2.6, -1.4]) k.box(0.12, 1.4, 0.12, '#5A4430', [x, 0.7, 5.5]);
    k.box(1.5, 0.8, 0.08, '#2F6B5E', [-2, 1.5, 5.5]);
    for (const x of [5.9, 7.1]) k.box(0.12, 1.4, 0.12, '#5A4430', [x, 0.7, -0.6]);
    k.box(1.5, 0.8, 0.08, '#2F5F6B', [6.5, 1.5, -0.6]);
    // Shore viewpoint: a binocular post on the sand facing the water.
    k.cyl(0.08, 0.1, 1.1, '#4A4A4A', [0, 0.55, -1.6], [0, 0, 0], 8);
    k.box(0.36, 0.14, 0.14, '#2E2E2E', [0, 1.15, -1.6]);
    for (const x of [-0.1, 0.1]) k.cyl(0.06, 0.06, 0.26, '#1E1E1E', [x, 1.15, -1.75], [Math.PI / 2, 0, 0], 8);
  }, []);
  const water = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (water.current) (water.current.material as THREE.MeshStandardMaterial).color.setHSL(0.57, 0.55, 0.23 + Math.sin(clock.elapsedTime * 0.5) * 0.01);
  });
  return <group>
    <Ground />
    <Merged geometry={g} roughness={1} />
    <mesh ref={water} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, LAKE_Z]} receiveShadow>
      <shapeGeometry args={[lake]} /><meshStandardMaterial color="#1F4F72" roughness={0.08} metalness={0.3} />
    </mesh>
    <GrassField tufts={veg.tufts} />
    <Shrubs items={veg.shrubs} />
    <LakeBirds />
    <SkyDome preset="day" sunAz={0.2} />
  </group>;
}

/** Water birds resting on the lake and a flock passing over it. */
function LakeBirds() {
  const flock = useRef<THREE.Group>(null);
  const wings = useRef<(THREE.Group | null)[]>([]);
  const resting = useMemo(() => { const r = rnd(9); return Array.from({ length: 14 }, () => [(r() - 0.5) * 34, LAKE_Z + (r() - 0.6) * 14, r() * 6] as const); }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (flock.current) { flock.current.position.set(Math.sin(t * 0.1) * 18, 10 + Math.sin(t * 0.5) * 0.5, LAKE_Z + Math.cos(t * 0.1) * 6); flock.current.rotation.y = -t * 0.1 + Math.PI / 2; }
    wings.current.forEach((w, i) => { if (w) w.rotation.z = Math.sin(t * 6 + i) * 0.5; });
  });
  return <group>
    {resting.map(([x, z, a], i) => <group key={i} position={[x, 0.1, z]} rotation={[0, a, 0]}>
      <mesh castShadow><sphereGeometry args={[0.26, 10, 8]} /><meshStandardMaterial color={i % 3 ? '#3F3A33' : '#EDEAE2'} roughness={0.8} /></mesh>
      <mesh position={[0.24, 0.2, 0]}><sphereGeometry args={[0.11, 8, 6]} /><meshStandardMaterial color={i % 3 ? '#22252A' : '#D9D6CE'} /></mesh>
      <mesh position={[0.36, 0.19, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.03, 0.12, 5]} /><meshStandardMaterial color={i % 3 ? '#D8D2C2' : '#E3A13A'} /></mesh>
    </group>)}
    <group ref={flock}>{Array.from({ length: 9 }, (_, i) => <group key={i} position={[(i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.9, 0, Math.ceil(i / 2) * 0.8]}>
      <mesh><coneGeometry args={[0.07, 0.45, 5]} /><meshStandardMaterial color="#F1EEE6" /></mesh>
      <group ref={w => { wings.current[i] = w; }}>
        {[1, -1].map(s => <mesh key={s} position={[s * 0.28, 0, 0]}><boxGeometry args={[0.55, 0.02, 0.16]} /><meshStandardMaterial color="#E8E3D8" /></mesh>)}
      </group>
    </group>)}</group>
  </group>;
}
