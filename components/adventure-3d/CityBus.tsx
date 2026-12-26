import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@/components/oasis-3d/runtime';
import { ToySaud3D } from '@/components/characters/ToySaud3D';
import { costumeForLevel } from '@/constants/playerCostumes';

/** While ≥ 0, the market intro drives the bus: Saud rides in, the bus stops, he steps off (seconds). */
export const BUS_ARRIVAL = { t: -1 };
/** Where Saud steps off: matches the market start position. */
export const BUS_ARRIVAL_END = { x: -1.5, z: 18.6 };
export const BUS_ARRIVAL_DONE = 22;

/**
 * Al-Ahsa city bus in the colours of the town's green buses (bright green roof and skirt,
 * dark teal body with a green swoosh, black glazing). No logos or lettering are reproduced.
 * It drives along the street, stops at the bus stop by the souk and opens its doors.
 */
const GREEN = '#5DC43A', TEAL = '#17495A', GLASS = '#14191D';

function Bus() {
  const L = 12, W = 2.55;
  const FLOOR = 0.72, ROOF = 2.8;
  // seats in pairs on both sides of the aisle, facing forward (+x)
  const seats: [number, number][] = [];
  for (let x = -5.1; x <= 3.2; x += 0.95) [-1.02, -0.6, 0.6, 1.02].forEach(z => { if (!(z > 0 && (Math.abs(x - 4.55) < 0.9 || Math.abs(x + 0.1) < 0.9))) seats.push([x, z]); });
  return <group>
    {/* hollow body: floor, side panels, glass band, roof — so the interior shows through the windows */}
    <mesh position={[0, FLOOR - 0.04, 0]} receiveShadow><boxGeometry args={[L - 0.1, 0.08, W - 0.08]} /><meshStandardMaterial color="#3F454B" roughness={0.9} /></mesh>
    {Array.from({ length: 20 }, (_, i) => <mesh key={`st${i}`} position={[-5.7 + i * 0.6, FLOOR + 0.002, 0]}><boxGeometry args={[0.03, 0.004, 0.6]} /><meshStandardMaterial color="#C9C24A" /></mesh>)}
    {[-1, 1].map(s => <mesh key={`sk${s}`} position={[0, 0.5, s * (W / 2 - 0.02)]} castShadow><boxGeometry args={[L, 0.5, 0.06]} /><meshStandardMaterial color={GREEN} roughness={0.4} /></mesh>)}
    <mesh position={[0, 0.45, 0]}><boxGeometry args={[L - 0.2, 0.4, W - 0.2]} /><meshStandardMaterial color="#1E2124" /></mesh>
    {[-1, 1].map(s => <mesh key={`sp${s}`} position={[0, 1.31, s * (W / 2 - 0.03)]} castShadow><boxGeometry args={[L, 1.18, 0.06]} /><meshStandardMaterial color={TEAL} roughness={0.35} metalness={0.2} /></mesh>)}
    {[-1, 1].map(s => <mesh key={`in${s}`} position={[0, 1.31, s * (W / 2 - 0.07)]}><boxGeometry args={[L - 0.2, 1.1, 0.02]} /><meshStandardMaterial color="#B9BDB8" roughness={0.6} /></mesh>)}
    {[-1, 1].map(s => <mesh key={`gl${s}`} position={[0, 2.34, s * (W / 2 - 0.02)]}><boxGeometry args={[L - 0.1, 0.95, 0.03]} /><meshStandardMaterial color="#2C3A40" roughness={0.05} metalness={0.3} transparent opacity={0.28} depthWrite={false} /></mesh>)}
    {[-1, 1].flatMap(s => Array.from({ length: 9 }, (_, i) => <mesh key={`pl${s}${i}`} position={[-5.9 + i * 1.475, 2.34, s * (W / 2 - 0.03)]}><boxGeometry args={[0.1, 0.97, 0.06]} /><meshStandardMaterial color="#1A1F22" /></mesh>))}
    <mesh position={[0, 2.95, 0]} castShadow><boxGeometry args={[L, 0.28, W]} /><meshStandardMaterial color={GREEN} roughness={0.4} /></mesh>
    <mesh position={[0, ROOF - 0.01, 0]}><boxGeometry args={[L - 0.2, 0.03, W - 0.14]} /><meshStandardMaterial color="#E4E6E2" roughness={0.7} /></mesh>
    <mesh position={[-1, 3.22, 0]} castShadow><boxGeometry args={[3.6, 0.3, 1.7]} /><meshStandardMaterial color={GREEN} roughness={0.4} /></mesh>
    {/* green swoosh rising along both sides */}
    {[-1, 1].map(s => <mesh key={s} position={[1.6, 1.0, s * (W / 2 + 0.012)]} rotation={[0, 0, 0.09]}><boxGeometry args={[7, 0.32, 0.02]} /><meshStandardMaterial color={GREEN} roughness={0.4} /></mesh>)}
    {/* front: windscreen, dashboard and driver's seat; rear wall */}
    <mesh position={[L / 2 - 0.01, 1.3, 0]}><boxGeometry args={[0.04, 1.2, W - 0.1]} /><meshStandardMaterial color={GLASS} roughness={0.1} metalness={0.4} /></mesh>
    <mesh position={[L / 2 + 0.02, 2.3, 0]}><boxGeometry args={[0.03, 1.0, W - 0.1]} /><meshStandardMaterial color="#2C3A40" transparent opacity={0.3} roughness={0.05} depthWrite={false} /></mesh>
    <mesh position={[L / 2 - 0.4, 1.2, 0]}><boxGeometry args={[0.6, 0.5, W - 0.2]} /><meshStandardMaterial color="#202426" roughness={0.8} /></mesh>
    <mesh position={[L / 2 - 1.0, 1.15, -0.7]}><boxGeometry args={[0.5, 0.12, 0.5]} /><meshStandardMaterial color="#2A2E30" /></mesh>
    <mesh position={[L / 2 - 0.8, 1.6, -0.7]} rotation={[0, 0, 1.2]}><torusGeometry args={[0.2, 0.025, 8, 20]} /><meshStandardMaterial color="#111" /></mesh>
    <mesh position={[L / 2 - 1.5, 1.75, 0]}><boxGeometry args={[0.05, 2.1, W - 0.1]} /><meshStandardMaterial color="#9EA4A6" transparent opacity={0.35} depthWrite={false} /></mesh>
    <mesh position={[-L / 2 + 0.02, 1.75, 0]}><boxGeometry args={[0.06, 2.1, W - 0.05]} /><meshStandardMaterial color={TEAL} roughness={0.4} /></mesh>
    <mesh position={[-L / 2 - 0.01, 2.3, 0]}><boxGeometry args={[0.02, 0.7, 1.9]} /><meshStandardMaterial color={GLASS} roughness={0.05} metalness={0.6} /></mesh>
    {[-0.85, 0.85].map(z => <mesh key={z} position={[L / 2 + 0.06, 0.75, z]}><boxGeometry args={[0.04, 0.22, 0.45]} /><meshStandardMaterial color="#F4F4EE" emissive="#EDEAD8" emissiveIntensity={0.6} /></mesh>)}
    {[-0.95, 0.95].map(z => <mesh key={`t${z}`} position={[-L / 2 - 0.04, 0.85, z]}><boxGeometry args={[0.04, 0.3, 0.3]} /><meshStandardMaterial color="#5A0E0E" emissive="#C0201A" emissiveIntensity={0.5} /></mesh>)}
    <mesh position={[L / 2 + 0.05, 2.85, 0]}><boxGeometry args={[0.04, 0.26, 1.6]} /><meshStandardMaterial color="#1A1A1A" emissive="#E8781E" emissiveIntensity={0.5} /></mesh>
    {/* seats: teal fabric cushions on grey frames */}
    {seats.map(([x, z], i) => <group key={`seat${i}`} position={[x, FLOOR, z]}>
      <mesh position={[0, 0.43, 0]}><boxGeometry args={[0.44, 0.1, 0.4]} /><meshStandardMaterial color="#25586B" roughness={0.9} /></mesh>
      <mesh position={[-0.2, 0.75, 0]} rotation={[0, 0, -0.08]}><boxGeometry args={[0.08, 0.6, 0.4]} /><meshStandardMaterial color="#25586B" roughness={0.9} /></mesh>
      <mesh position={[0, 0.2, 0]}><boxGeometry args={[0.06, 0.4, 0.06]} /><meshStandardMaterial color="#8A8F93" metalness={0.6} /></mesh>
      <mesh position={[-0.2, 1.08, 0]}><boxGeometry args={[0.06, 0.06, 0.38]} /><meshStandardMaterial color="#C9C24A" metalness={0.3} /></mesh>
    </group>)}
    {/* yellow grab poles and ceiling rails */}
    {[-4.2, -2.3, -0.4, 1.5, 3.3].flatMap(x => [-0.36, 0.36].map(z => <mesh key={`p${x}${z}`} position={[x, (FLOOR + ROOF) / 2, z]}><cylinderGeometry args={[0.022, 0.022, ROOF - FLOOR, 8]} /><meshStandardMaterial color="#E2C21E" metalness={0.4} roughness={0.35} /></mesh>))}
    {[-0.36, 0.36].map(z => <mesh key={`r${z}`} position={[-0.5, 2.48, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.02, 0.02, 9.6, 8]} /><meshStandardMaterial color="#C8CCCE" metalness={0.7} roughness={0.3} /></mesh>)}
    {/* ceiling light strips + a warm cabin light */}
    {[-0.55, 0.55].map(z => <mesh key={`l${z}`} position={[-0.5, ROOF - 0.04, z]}><boxGeometry args={[9.5, 0.03, 0.14]} /><meshStandardMaterial color="#FFFFFF" emissive="#F4F1E6" emissiveIntensity={1} /></mesh>)}
    <pointLight position={[0, 2.4, 0]} intensity={5} distance={9} decay={1.4} color="#FFF4E0" />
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
/** The ride timeline (seconds): board down the street, ride to the souk, step off at the gate. */
export const BUS_RIDE = { board: { x: 20 }, boardWait: 5, boardIn: 8.5, depart: 9.5, arrive: 18, alight: 18.5, end: 22 };
const STOP_X = 2, ROAD_Z = 25;
/** Bus x along the street at ride time t (it heads west, from the far east end of the street). */
export function busRideX(t: number) {
  const R = BUS_RIDE, b = R.board.x;
  if (t < R.boardWait) { const e = t / R.boardWait; return 70 + (b - 70) * (1 - (1 - e) * (1 - e)); }
  if (t < R.depart) return b;
  if (t < R.arrive) { const e = (t - R.depart) / (R.arrive - R.depart); const s = e * e * (3 - 2 * e); return b + (STOP_X - b) * s; }
  return STOP_X;
}
const lerp = (a: number, b: number, k: number) => a + (b - a) * Math.max(0, Math.min(1, k));

export function CityBusRoute({ z = ROAD_Z, stopX = STOP_X, from = 90, to = -90 }: { z?: number; stopX?: number; from?: number; to?: number }) {
  const bus = useRef<THREE.Group>(null), open = useRef(0), rider = useRef<THREE.Group>(null), walker = useRef<THREE.Group>(null), walking = useRef(false);
  useFrame(({ clock }) => {
    const ride = BUS_ARRIVAL.t >= 0, at = BUS_ARRIVAL.t, R = BUS_RIDE;
    let x: number;
    if (ride) {
      x = busRideX(at);
      const doorA = Math.min(1, (at - R.boardWait) * 2, (R.depart - 0.2 - at) * 2), doorB = Math.min(1, (at - R.arrive) * 2);
      open.current = Math.max(0, at > R.boardWait && at < R.depart ? doorA : 0, at > R.arrive ? doorB : 0);
    } else {
      // street life: arrive, wait with doors open, drive away
      const T = 34, t = clock.elapsedTime % T;
      if (t < 9) { const e = t / 9; x = from + (stopX - from) * (1 - (1 - e) * (1 - e)); }
      else if (t < 22) x = stopX;
      else { const e = (t - 22) / 12; x = stopX + (to - stopX) * e * e; }
      open.current = t > 10 && t < 21 ? Math.min(1, (t - 10) * 2, (21 - t) * 2) : 0;
    }
    if (bus.current) bus.current.position.set(x, 0, z);
    if (rider.current) rider.current.visible = ride && at >= R.boardIn && at < R.alight;
    if (walker.current) {
      const door = (bx: number) => [bx - 4.55, z - 1.45] as const;
      const waitX = R.board.x - 4.55, waitZ = z - 3.6;
      walker.current.visible = ride && (at < R.boardIn || (at >= R.alight && at < R.end));
      let px = waitX, pz = waitZ, face = Math.PI; walking.current = false;
      if (at < R.boardIn) {
        // waiting at the far stop, then walking up to the front door and stepping in
        const k = (at - (R.boardWait + 0.6)) / (R.boardIn - R.boardWait - 0.6);
        const [dx, dz] = door(R.board.x);
        px = lerp(waitX, dx, k); pz = lerp(waitZ, dz, k); face = 0; walking.current = k > 0 && k < 1;
        if (k <= 0) face = 0.3;
      } else if (at >= R.alight) {
        const k = (at - R.alight) / (R.end - R.alight);
        const [dx, dz] = door(stopX);
        px = lerp(dx, BUS_ARRIVAL_END.x, k); pz = lerp(dz, BUS_ARRIVAL_END.z, k);
        face = Math.atan2(BUS_ARRIVAL_END.x - dx, BUS_ARRIVAL_END.z - dz); walking.current = k > 0 && k < 1;
      }
      walker.current.position.set(px, 0, pz); walker.current.rotation.y = face;
    }
  });
  return <group>
    {/* heading west: the door side faces the souk */}
    <group ref={bus} rotation={[0, Math.PI, 0]}><Bus /><Doors open={open} />
      {/* Saud riding, standing by a grab pole (seen from inside the cabin and through the windows) */}
      <group ref={rider} position={[-0.75, 0.72, 0.2]} rotation={[0, -Math.PI / 2 + 0.6, 0]} visible={false}><ToySaud3D costume={costumeForLevel('market')} walking={false} /></group>
    </group>
    <group ref={walker} visible={false}><ToySaud3D costume={costumeForLevel('market')} walking={walking} /></group>
    <BusStop x={stopX - 8.5} z={z - 3.2} />
    {/* the stop down the street where Saud boards */}
    <BusStop x={BUS_RIDE.board.x - 6} z={z - 3.2} />
  </group>;
}

/** Camera for the bus ride at time t: alongside the bus outside, and inside the cabin while Saud rides. */
export function busCameraPose(t: number, z = ROAD_Z): { position: [number, number, number]; target: [number, number, number]; inside: boolean } {
  const R = BUS_RIDE, x = busRideX(t);
  if (t >= R.boardIn + 0.2 && t < R.alight - 0.1) {
    // bus heads west (rotated π): local (lx, ly, lz) → world (x − lx, ly, z − lz)
    return { position: [x + 2.9, 1.78, z + 0.15], target: [x - 1.6, 1.35, z - 0.75], inside: true };
  }
  const bx = Math.min(Math.max(x, -2), 20);
  return { position: [bx + 1.5, 3.6, 14.2], target: [bx - 3.2, 1.4, 24.6], inside: false };
}
