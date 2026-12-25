import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@/components/oasis-3d/runtime';
import { ToySaud3D } from '@/components/characters/ToySaud3D';
import { costumeForLevel } from '@/constants/playerCostumes';

/** While ≥ 0, the market intro drives the bus: Saud rides in, the bus stops, he steps off (seconds). */
export const BUS_ARRIVAL = { t: -1 };
/** Where Saud steps off: matches the market start position. */
export const BUS_ARRIVAL_END = { x: -1.5, z: 18.6 };
export const BUS_ARRIVAL_DONE = 12.5;

/**
 * Al-Ahsa city bus in the colours of the town's green buses (bright green roof and skirt,
 * dark teal body with a green swoosh, black glazing). No logos or lettering are reproduced.
 * It drives along the street, stops at the bus stop by the souk and opens its doors.
 */
const GREEN = '#5DC43A', TEAL = '#17495A', GLASS = '#14191D';

function Bus() {
  const L = 12, W = 2.55, H = 3.1;
  return <group>
    {/* body: teal, green skirt + roof, black window band */}
    <mesh position={[0, 1.25, 0]} castShadow><boxGeometry args={[L, 1.3, W]} /><meshStandardMaterial color={TEAL} roughness={0.35} metalness={0.2} /></mesh>
    <mesh position={[0, 0.5, 0]} castShadow><boxGeometry args={[L, 0.5, W + 0.02]} /><meshStandardMaterial color={GREEN} roughness={0.4} /></mesh>
    <mesh position={[0, 2.35, 0]}><boxGeometry args={[L - 0.1, 0.95, W - 0.02]} /><meshStandardMaterial color={GLASS} roughness={0.05} metalness={0.6} /></mesh>
    <mesh position={[0, 2.95, 0]} castShadow><boxGeometry args={[L, 0.28, W]} /><meshStandardMaterial color={GREEN} roughness={0.4} /></mesh>
    <mesh position={[-1, 3.22, 0]} castShadow><boxGeometry args={[3.6, 0.3, 1.7]} /><meshStandardMaterial color={GREEN} roughness={0.4} /></mesh>
    {/* green swoosh rising along both sides */}
    {[-1, 1].map(s => <mesh key={s} position={[1.6, 1.0, s * (W / 2 + 0.012)]} rotation={[0, 0, 0.09]}><boxGeometry args={[7, 0.32, 0.02]} /><meshStandardMaterial color={GREEN} roughness={0.4} /></mesh>)}
    {/* black front with lights */}
    <mesh position={[L / 2 + 0.02, 1.7, 0]}><boxGeometry args={[0.06, 2.6, W - 0.1]} /><meshStandardMaterial color={GLASS} roughness={0.08} metalness={0.5} /></mesh>
    {[-0.85, 0.85].map(z => <mesh key={z} position={[L / 2 + 0.06, 0.75, z]}><boxGeometry args={[0.04, 0.22, 0.45]} /><meshStandardMaterial color="#F4F4EE" emissive="#EDEAD8" emissiveIntensity={0.6} /></mesh>)}
    <mesh position={[L / 2 + 0.05, 2.85, 0]}><boxGeometry args={[0.04, 0.26, 1.6]} /><meshStandardMaterial color="#1A1A1A" emissive="#E8781E" emissiveIntensity={0.5} /></mesh>
    {/* mirrors on arms */}
    {[-1, 1].map(s => <group key={s} position={[L / 2 + 0.35, 2.4, s * (W / 2 + 0.1)]}>
      <mesh><boxGeometry args={[0.12, 0.5, 0.18]} /><meshStandardMaterial color="#111" /></mesh>
    </group>)}
    {/* wheels */}
    {[[3.6, 1], [3.6, -1], [-3.4, 1], [-3.4, -1]].map(([x, s], i) => <mesh key={i} position={[x, 0.5, s * (W / 2 - 0.15)]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.5, 0.5, 0.32, 18]} /><meshStandardMaterial color="#151515" roughness={0.9} />
    </mesh>)}
    {[[3.6, 1], [3.6, -1], [-3.4, 1], [-3.4, -1]].map(([x, s], i) => <mesh key={`h${i}`} position={[x, 0.5, s * (W / 2 + 0.02)]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.28, 0.28, 0.02, 14]} /><meshStandardMaterial color="#B8BBBE" metalness={0.8} roughness={0.3} />
    </mesh>)}
  </group>;
}

/** Glass folding doors on the kerb side (+z), opening as `open` goes 0 → 1. */
function Doors({ open }: { open: React.MutableRefObject<number> }) {
  const a = useRef<THREE.Group>(null), b = useRef<THREE.Group>(null);
  useFrame(() => {
    const o = open.current;
    if (a.current) a.current.position.x = 4.55 + o * 0.55;
    if (b.current) b.current.position.x = -0.1 - o * 0.55;
  });
  return <group position={[0, 0, 1.29]}>
    {[a, b].map((r, i) => <group key={i} ref={r} position={[i ? -0.1 : 4.55, 0, 0]}>
      <mesh position={[0, 1.55, 0]}><boxGeometry args={[0.55, 2.3, 0.04]} /><meshStandardMaterial color="#2A3238" roughness={0.05} metalness={0.5} transparent opacity={0.85} /></mesh>
      <mesh position={[0, 1.55, 0.02]}><boxGeometry args={[0.6, 2.36, 0.01]} /><meshStandardMaterial color={GREEN} wireframe /></mesh>
    </group>)}
  </group>;
}

function BusStop({ x, z, rot = 0 }: { x: number; z: number; rot?: number }) {
  return <group position={[x, 0, z]} rotation={[0, rot, 0]}>
    <mesh position={[0, 2.5, 0]} castShadow><boxGeometry args={[4, 0.12, 1.8]} /><meshStandardMaterial color="#E9E6DF" roughness={0.6} /></mesh>
    {[-1.85, 1.85].map(px => <mesh key={px} position={[px, 1.25, -0.7]}><boxGeometry args={[0.1, 2.5, 0.1]} /><meshStandardMaterial color="#5C6166" /></mesh>)}
    <mesh position={[0, 1.4, -0.75]}><boxGeometry args={[3.7, 2, 0.04]} /><meshStandardMaterial color="#9FB7B9" transparent opacity={0.35} roughness={0.05} /></mesh>
    <mesh position={[0, 0.5, -0.4]}><boxGeometry args={[3, 0.08, 0.45]} /><meshStandardMaterial color="#8C6A45" roughness={0.8} /></mesh>
    {/* green stop sign on its pole */}
    <mesh position={[2.6, 1.4, 0.6]}><cylinderGeometry args={[0.05, 0.05, 2.8, 8]} /><meshStandardMaterial color="#9EA3A8" metalness={0.6} /></mesh>
    <mesh position={[2.6, 2.5, 0.6]}><boxGeometry args={[0.06, 0.9, 0.45]} /><meshStandardMaterial color={GREEN} roughness={0.5} /></mesh>
  </group>;
}

/**
 * The bus arrives from the west along the street at z, pulls up at the stop (stopX), opens its doors,
 * waits, then (every cycle) leaves to the east — a living street in front of Al-Qaisariya.
 */
export function CityBusRoute({ z, stopX, from = 90, to = -90 }: { z: number; stopX: number; from?: number; to?: number }) {
  const bus = useRef<THREE.Group>(null), open = useRef(0), rider = useRef<THREE.Group>(null), walker = useRef<THREE.Group>(null), walking = useRef(false);
  useFrame(({ clock }) => {
    const arrival = BUS_ARRIVAL.t >= 0;
    // arrival: 0–8 s drive in, doors open at 8.5, Saud steps off 9–12.5
    const T = 34, t = arrival ? Math.min(BUS_ARRIVAL.t * (9 / 8), 21) : clock.elapsedTime % T;
    // 0–9 s drive in (easing), 9–22 s stopped with doors open, 22–34 s drive away
    let x: number;
    if (t < 9) { const e = t / 9; x = from + (stopX - from) * (1 - (1 - e) * (1 - e)); }
    else if (t < 22) x = stopX;
    else { const e = (t - 22) / 12; x = stopX + (to - stopX) * e * e; }
    open.current = t > 10 && t < 21 ? Math.min(1, (t - 10) * 2, (21 - t) * 2) : 0;
    if (bus.current) bus.current.position.set(x, 0, z);
    const at = BUS_ARRIVAL.t;
    if (rider.current) rider.current.visible = arrival && at < 9;
    if (walker.current) {
      const k = Math.max(0, Math.min(1, (at - 9) / 3.5));
      walker.current.visible = arrival && at >= 9 && at < BUS_ARRIVAL_DONE;
      // from the front door down to the kerb and on towards the souk gate
      const sx = stopX - 4.55, sz = z - 1.4;
      walker.current.position.set(sx + (BUS_ARRIVAL_END.x - sx) * k, 0, sz + (BUS_ARRIVAL_END.z - sz) * k);
      walker.current.rotation.y = Math.atan2(BUS_ARRIVAL_END.x - sx, BUS_ARRIVAL_END.z - sz);
      walking.current = k > 0 && k < 1;
    }
  });
  return <group>
    {/* heading west: the door side faces the souk */}
    <group ref={bus} rotation={[0, Math.PI, 0]}><Bus /><Doors open={open} />
      {/* Saud riding, seen through the windows */}
      <group ref={rider} position={[2.6, 0.55, -0.6]} rotation={[0, Math.PI / 2, 0]} visible={false}><ToySaud3D costume={costumeForLevel('market')} walking={false} /></group>
    </group>
    <group ref={walker} visible={false}><ToySaud3D costume={costumeForLevel('market')} walking={walking} /></group>
    <BusStop x={stopX - 8.5} z={z - 3.2} />
  </group>;
}
