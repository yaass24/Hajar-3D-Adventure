import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@/components/oasis-3d/runtime';
import { ToySaud3D } from '@/components/characters/ToySaud3D';
import { DUO_CART, DUO_HANDLES, DUO_TABLE, Slot } from '@/shared/duo';
import { RemotePose } from '@/hooks/useDuoRoom';
import { HeroChoice, validHero } from '@/constants/heroChoice';
export const choiceOf = (p?: { hero: string; outfit: string }): HeroChoice => validHero(p?.hero, p?.outfit);

/** Player colours: a ring under the feet and a marker over the head so each player is easy to tell apart. */
export const SLOT_COLOR: Record<Slot, string> = { p1: '#E0A526', p2: '#2E9BD6' };
export const SLOT_COSTUME: Record<Slot, string> = { p1: 'farmer', p2: 'explorer' };

/** The partner, smoothly following the positions the server relays. */
export function DuoPartner({ slot, pose, choice }: { slot: Slot; pose: React.MutableRefObject<Partial<Record<Slot, RemotePose>>>; choice?: HeroChoice }) {
  const g = useRef<THREE.Group>(null), walking = useRef(false), marker = useRef<THREE.Mesh>(null);
  useFrame((state, dt) => {
    const p = pose.current[slot], o = g.current;
    if (!p || !o) { if (o) o.visible = false; return; }
    o.visible = true;
    const k = 1 - Math.exp(-dt * 12);
    o.position.x += (p.x - o.position.x) * k; o.position.z += (p.z - o.position.z) * k;
    let dy = p.yaw - o.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); o.rotation.y += dy * k;
    walking.current = p.moving;
    if (marker.current) marker.current.position.y = 2.15 + Math.sin(state.clock.elapsedTime * 3) * 0.06;
  });
  return <group ref={g} visible={false}>
    <ToySaud3D costume={SLOT_COSTUME[slot]} walking={walking} choice={choice ?? { hero: 'saud', outfit: 'stage' }} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}><ringGeometry args={[0.42, 0.52, 32]} /><meshBasicMaterial color={SLOT_COLOR[slot]} /></mesh>
    <mesh ref={marker} position={[0, 2.15, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.13, 0.26, 4]} /><meshBasicMaterial color={SLOT_COLOR[slot]} /></mesh>
  </group>;
}

/** Your own colour ring (Saud is drawn by the scene). */
export function DuoSelfRing({ slot, engine }: { slot: Slot; engine: React.RefObject<{ x: number; z: number }> }) {
  const m = useRef<THREE.Mesh>(null);
  useFrame(() => { const e = engine.current; if (m.current && e) m.current.position.set(e.x, 0.03, e.z); });
  return <mesh ref={m} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.42, 0.52, 32]} /><meshBasicMaterial color={SLOT_COLOR[slot]} /></mesh>;
}

const BIN_COLORS = { tamr: '#5A3219', fresh: '#9A5A24', reject: '#7B7468' } as const;

/** The sorting table with the crate and three bins, and the cart both players lift together. */
export function DuoOasisProps({ crate, bins, lifted }: { crate: number; bins: { tamr: number; fresh: number; reject: number }; lifted: Partial<Record<Slot, boolean>> }) {
  return <group>
    <group position={[DUO_TABLE.x, 0, DUO_TABLE.z]}>
      <mesh position={[0, 0.8, 0]} castShadow receiveShadow><boxGeometry args={[2.2, 0.08, 1.0]} /><meshStandardMaterial color="#8C6A45" roughness={0.85} /></mesh>
      {[[-1, -0.42], [1, -0.42], [-1, 0.42], [1, 0.42]].map(([x, z], i) => <mesh key={i} position={[x, 0.4, z]}><boxGeometry args={[0.08, 0.8, 0.08]} /><meshStandardMaterial color="#6E5032" /></mesh>)}
      {/* palm-frond crate of unsorted bunches */}
      <mesh position={[0, 1.0, 0]}><boxGeometry args={[0.7, 0.32, 0.5]} /><meshStandardMaterial color="#C9A86A" roughness={0.95} /></mesh>
      {Array.from({ length: crate }, (_, i) => <mesh key={i} position={[-0.2 + (i % 2) * 0.4, 1.2, -0.1 + Math.floor(i / 2) * 0.2]}><sphereGeometry args={[0.13, 10, 8]} /><meshStandardMaterial color="#7A4A22" /></mesh>)}
      {(['tamr', 'fresh', 'reject'] as const).map((b, i) => <group key={b} position={[-0.75 + i * 0.75, 0, 0.85]}>
        <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.3, 0.24, 0.5, 14]} /><meshStandardMaterial color="#B78F50" roughness={0.95} /></mesh>
        <mesh position={[0, 0.52, 0]}><cylinderGeometry args={[0.3, 0.3, 0.03, 14]} /><meshStandardMaterial color={BIN_COLORS[b]} /></mesh>
        {Array.from({ length: Math.min(8, bins[b]) }, (_, j) => <mesh key={j} position={[Math.sin(j * 2.3) * 0.14, 0.56 + Math.floor(j / 4) * 0.08, Math.cos(j * 2.3) * 0.14]}><sphereGeometry args={[0.08, 8, 6]} /><meshStandardMaterial color={BIN_COLORS[b]} /></mesh>)}
      </group>)}
    </group>
    <group position={[DUO_CART.x, 0, DUO_CART.z]}>
      <mesh position={[0, 0.7, 0]} castShadow><boxGeometry args={[1.2, 0.4, 0.9]} /><meshStandardMaterial color="#7A5534" roughness={0.9} /></mesh>
      {[-0.5, 0.5].map(z => <mesh key={z} position={[0, 0.35, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.32, 0.32, 0.08, 16]} /><meshStandardMaterial color="#4A3220" /></mesh>)}
      {Array.from({ length: Math.min(6, bins.tamr) }, (_, i) => <mesh key={i} position={[-0.35 + (i % 3) * 0.35, 1.0, -0.18 + Math.floor(i / 3) * 0.36]}><sphereGeometry args={[0.15, 10, 8]} /><meshStandardMaterial color="#5A3219" /></mesh>)}
    </group>
    {(['p1', 'p2'] as Slot[]).map(s => <group key={s} position={[DUO_HANDLES[s].x, 0, DUO_HANDLES[s].z]}>
      <mesh position={[0, 0.75, 0]}><cylinderGeometry args={[0.04, 0.04, 0.6, 8]} /><meshStandardMaterial color="#5A3D25" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}><ringGeometry args={[0.45, 0.6, 32]} /><meshBasicMaterial color={lifted[s] ? '#3FB36B' : SLOT_COLOR[s]} transparent opacity={0.85} /></mesh>
    </group>)}
  </group>;
}
