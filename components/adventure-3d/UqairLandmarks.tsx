import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useTextureSet } from '@/components/assets/loaders';
import { ENVIRONMENT_ASSETS } from '@/assets/environment';
import { GrassField, Shrubs, type Tuft } from '@/components/oasis-3d/Vegetation';
import { RealRocks, type RockPlacement } from './RealRocks';
import { archWallGeometry } from './Architecture';

// Uqair landmarks rebuilt from published descriptions (Okaz, Saudipedia, Al-Jazirah):
// - Customs: two parts across a courtyard; one is six arcades under a pointed roof on sea-stone columns
//   (goods were stored there before clearance), the other a two-storey administration block.
// - Fardah: an open unloading quay plus a lower semicircular part in the water for mooring and wave-breaking.
// - Fort / Emirate palace: arched entrance flanked by two turrets over 6 m, each with six arched windows
//   with coloured-glass triangles and decorated wooden shutters behind iron bars.
// - Abu Zahmul tower stands by a large arak tree (هو برج «الراكة»).

const PLASTER = '#E9DFCC', SEA_STONE = '#A99F88', TEAK = '#6A4A2E', SHADE = '#5B4A38';

/** The six-arcade customs storehouse with a pointed timber roof, standing along the sea. */
export function CustomsArcades({ x, z, rot = 0 }: { x: number; z: number; rot?: number }) {
  const len = 6 * 2.2, depth = 4.2, h = 3.4;
  const front = useMemo(() => archWallGeometry(len, h, 0.35, Array.from({ length: 6 }, (_, i) => ({ x: -len / 2 + 1.1 + i * 2.2, w: 1.5, h: 2.8 })), true), [len]);
  const roof = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-depth / 2 - 0.4, 0); s.lineTo(0, 1.7); s.lineTo(depth / 2 + 0.4, 0); s.lineTo(-depth / 2 - 0.4, 0);
    return new THREE.ExtrudeGeometry(s, { depth: len + 0.6, bevelEnabled: false });
  }, [len]);
  return <group position={[x, 0, z]} rotation={[0, rot, 0]}>
    <mesh geometry={front} position={[0, 0, depth / 2 - 0.35]} castShadow receiveShadow><meshStandardMaterial color={PLASTER} roughness={1} /></mesh>
    {/* sea-stone columns between the arches */}
    {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[-len / 2 + 0.2 + i * 2.2 - (i === 6 ? 0.4 : 0), h / 2, depth / 2 + 0.05]} castShadow>
      <boxGeometry args={[0.55, h, 0.55]} /><meshStandardMaterial color={SEA_STONE} roughness={1} />
    </mesh>)}
    <mesh position={[0, h / 2, -depth / 2]} castShadow receiveShadow><boxGeometry args={[len, h, 0.35]} /><meshStandardMaterial color={PLASTER} roughness={1} /></mesh>
    {[-1, 1].map(s => <mesh key={s} position={[s * len / 2, h / 2, 0]} castShadow><boxGeometry args={[0.35, h, depth]} /><meshStandardMaterial color={PLASTER} roughness={1} /></mesh>)}
    <mesh position={[0, 1.4, 0]}><boxGeometry args={[len - 0.4, 2.8, depth - 0.8]} /><meshStandardMaterial color={SHADE} roughness={1} /></mesh>
    {/* pointed (gabled) roof with exposed rafters */}
    <mesh geometry={roof} position={[len / 2 + 0.3, h, 0]} rotation={[0, -Math.PI / 2, 0]} castShadow><meshStandardMaterial color="#B9AA8E" roughness={1} /></mesh>
    {Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[-len / 2 + 0.6 + i * 1.08, h + 0.02, depth / 2 + 0.3]}><boxGeometry args={[0.1, 0.1, 0.5]} /><meshStandardMaterial color={TEAK} roughness={0.9} /></mesh>)}
    {/* goods waiting for clearance in the arcades */}
    {[-4.4, -2.2, 1.1, 3.3].map((px, i) => <group key={px} position={[px, 0, 1.2]}>
      <mesh position={[0, 0.3, 0]} castShadow><boxGeometry args={[0.7, 0.6, 0.7]} /><meshStandardMaterial color={i % 2 ? '#9C7244' : '#8A6239'} roughness={0.9} /></mesh>
      <mesh position={[0.5, 0.25, -0.2]} castShadow><cylinderGeometry args={[0.28, 0.32, 0.5, 10]} /><meshStandardMaterial color="#CDBB97" roughness={1} /></mesh>
    </group>)}
  </group>;
}

/** Two-storey customs administration block with a projecting wooden balcony and shuttered windows. */
export function CustomsAdmin({ x, z, rot = 0 }: { x: number; z: number; rot?: number }) {
  return <group position={[x, 0, z]} rotation={[0, rot, 0]}>
    <mesh position={[0, 3, 0]} castShadow receiveShadow><boxGeometry args={[7, 6, 4.4]} /><meshStandardMaterial color={PLASTER} roughness={1} /></mesh>
    <mesh position={[0, 3.05, 2.22]}><boxGeometry args={[7.1, 0.18, 0.12]} /><meshStandardMaterial color="#C9B48E" roughness={1} /></mesh>
    {[-2.4, -0.8, 0.8, 2.4].map(px => <group key={px}>
      <mesh position={[px, 1.3, 2.21]}><boxGeometry args={[0.95, 2.1, 0.06]} /><meshStandardMaterial color={TEAK} roughness={0.85} /></mesh>
      <mesh position={[px, 4.4, 2.21]}><boxGeometry args={[0.8, 1.3, 0.06]} /><meshStandardMaterial color="#4E6B6A" roughness={0.8} /></mesh>
      {[-0.2, 0, 0.2].map(b => <mesh key={b} position={[px + b, 4.4, 2.26]}><boxGeometry args={[0.03, 1.2, 0.03]} /><meshStandardMaterial color="#2B2B2B" /></mesh>)}
    </group>)}
    <mesh position={[0, 3.25, 2.75]} castShadow><boxGeometry args={[3, 0.12, 1]} /><meshStandardMaterial color={TEAK} roughness={0.85} /></mesh>
    {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[-1.4 + i * 0.35, 3.7, 3.2]}><boxGeometry args={[0.06, 0.8, 0.06]} /><meshStandardMaterial color={TEAK} /></mesh>)}
    {Array.from({ length: 9 }, (_, i) => <mesh key={`p${i}`} position={[-3.2 + i * 0.8, 6.25, 2.1]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.3, 0.3, 0.2]} /><meshStandardMaterial color={PLASTER} /></mesh>)}
  </group>;
}

/** Fardah: open unloading quay and a lower semicircular platform reaching into the water. */
export function Fardah({ x, z, rot = 0 }: { x: number; z: number; rot?: number }) {
  return <group position={[x, 0, z]} rotation={[0, rot, 0]}>
    <mesh position={[0, -0.05, 0]} receiveShadow castShadow><boxGeometry args={[6, 0.3, 2.2]} /><meshStandardMaterial color={SEA_STONE} roughness={1} /></mesh>
    <mesh position={[0, -0.32, -1.1]} receiveShadow castShadow><cylinderGeometry args={[3, 3, 0.36, 40, 1, false, Math.PI / 2, Math.PI]} /><meshStandardMaterial color="#978E78" roughness={1} /></mesh>
    {[-2.2, 0, 2.2].map(px => <mesh key={px} position={[px, 0.25, -0.9]}><cylinderGeometry args={[0.12, 0.15, 0.4, 8]} /><meshStandardMaterial color="#5E513F" roughness={1} /></mesh>)}
  </group>;
}

/** Arched-window turret (over 6 m) as at the fort entrance. */
export function FortTurret({ x, z }: { x: number; z: number }) {
  const h = 6.6;
  return <group position={[x, 0, z]}>
    <mesh position={[0, h / 2, 0]} castShadow receiveShadow><cylinderGeometry args={[1.05, 1.2, h, 28]} /><meshStandardMaterial color={PLASTER} roughness={1} /></mesh>
    {Array.from({ length: 6 }, (_, i) => {
      const a = (i % 3) / 3 * Math.PI * 2 + 0.4, y = i < 3 ? 2.2 : 4.6;
      return <group key={i} position={[Math.cos(a) * 1.13, y, Math.sin(a) * 1.13]} rotation={[0, -a + Math.PI / 2, 0]}>
        <mesh><boxGeometry args={[0.5, 0.9, 0.06]} /><meshStandardMaterial color="#4E3A26" roughness={0.9} /></mesh>
        <mesh position={[0, 0.6, 0]}><circleGeometry args={[0.25, 12, 0, Math.PI]} /><meshStandardMaterial color={['#B5463A', '#3E6FA8', '#D8B24A'][i % 3]} emissive={['#5A1E18', '#1B3554', '#6A561F'][i % 3]} side={2} /></mesh>
      </group>;
    })}
    <mesh position={[0, h + 0.1, 0]}><cylinderGeometry args={[1.15, 1.15, 0.2, 28]} /><meshStandardMaterial color="#D9CBB1" roughness={1} /></mesh>
    {Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 1.05, h + 0.4, Math.sin(a) * 1.05]} rotation={[0, -a, Math.PI / 4]}><boxGeometry args={[0.28, 0.28, 0.2]} /><meshStandardMaterial color={PLASTER} /></mesh>; })}
  </group>;
}

/** Sandy ground with real sand ripples, shore rocks, beach grass and the arak tree by Abu Zahmul. */
export function UqairNature() {
  const sand = useTextureSet(ENVIRONMENT_ASSETS.ground_sand_real, 18);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#E6D1A8', roughness: 1 }), []);
  if (sand?.normalMap && mat.normalMap !== sand.normalMap) { mat.normalMap = sand.normalMap; mat.normalScale.set(0.6, 0.6); mat.needsUpdate = true; }
  const veg = useMemo(() => {
    let s = 3; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const tufts: Tuft[] = [];
    for (let i = 0; i < 160; i++) {
      const x = -24 + r() * 48, z = -26 + r() * 40;
      // keep the walkable yard, buildings and water clear
      if (Math.abs(x) < 12.5 && z > -12 && z < 12) continue;
      if (x > 7 && z < -1) continue;
      tufts.push({ x, z, s: 0.8 + r() * 0.9, r: r() * 6.3, kind: (['a', 'b', 'c'] as const)[Math.floor(r() * 3)] });
    }
    return tufts;
  }, []);
  const rocks: RockPlacement[] = useMemo(() => [
    { kind: 'mid1', x: 15.6, z: -9.8, size: 0.9 }, { kind: 'mid2', x: 8.4, z: -10.4, size: 0.7 }, { kind: 'small', x: 9.2, z: -9.6, size: 0.5 },
    { kind: 'mid3', x: 16.4, z: -4.2, size: 0.8 }, { kind: 'small', x: 16, z: -2.6, size: 0.45 },
    { kind: 'big1', x: -14.2, z: -12.5, size: 1.2 }, { kind: 'mid1', x: -20.5, z: -17.5, size: 1 },
  ], []);
  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.125, -6]} receiveShadow material={mat}><planeGeometry args={[70, 60]} /></mesh>
    <GrassField tufts={veg} />
    {/* the large arak tree that gave Abu Zahmul its other name, "Burj Al-Raka" */}
    <Shrubs items={[{ x: -13.2, z: -13.4, s: 2.6, r: 0.4 }, { x: -12.2, z: -14.6, s: 2.1, r: 1.7 }, { x: -13.6, z: -15.2, s: 1.9, r: 2.6 }]} />
    <RealRocks placements={rocks} />
  </group>;
}

/** Fishing spot on the shore by the jetty: a rod resting on a stand, a bucket and a low stool. */
export const UQAIR_FISH_SPOT = { x: 7.4, z: -0.6 };
export function FishingSpot() {
  const { x, z } = UQAIR_FISH_SPOT;
  return <group position={[x, 0, z]}>
    <mesh position={[0.5, 0.45, -0.3]} rotation={[0.9, 0.5, 0]}><cylinderGeometry args={[0.015, 0.025, 2.6, 6]} /><meshStandardMaterial color="#3B2A1E" /></mesh>
    <mesh position={[0.4, 0.25, 0]}><cylinderGeometry args={[0.03, 0.03, 0.5, 6]} /><meshStandardMaterial color="#5E513F" /></mesh>
    <mesh position={[-0.4, 0.2, 0.2]} castShadow><cylinderGeometry args={[0.2, 0.16, 0.4, 14, 1, true]} /><meshStandardMaterial color="#2F6B8A" side={2} /></mesh>
    <mesh position={[-0.1, 0.18, 0.6]} castShadow><boxGeometry args={[0.4, 0.36, 0.4]} /><meshStandardMaterial color="#8A6240" /></mesh>
  </group>;
}
