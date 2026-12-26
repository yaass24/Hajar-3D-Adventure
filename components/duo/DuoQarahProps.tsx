import React from 'react';
import { QARAH_SPOTS, QarahDuoState, Slot } from '@/shared/duo';
import { SLOT_COLOR } from './DuoOasisProps';

/** Levers in each cave, the two stones by the gnomon, the two code panels by the book, and a glow on each lit wall. */
export function DuoQarahProps({ q }: { q: QarahDuoState }) {
  return <group>
    {(['p1', 'p2'] as Slot[]).map(s => {
      const L = QARAH_SPOTS.lever[s], S = QARAH_SPOTS.stone[s], P = QARAH_SPOTS.panel[s];
      const pulled = !!q.levers[s], pressed = q.chamber || q.press[s] !== undefined, entered = !!q.entered[s];
      return <group key={s}>
        <group position={[L.x, 0, L.z]}>
          <mesh position={[0, 0.45, 0]}><boxGeometry args={[0.4, 0.9, 0.4]} /><meshStandardMaterial color="#8E6A4A" roughness={0.95} /></mesh>
          <mesh position={[0, 1.05, 0]} rotation={[0, 0, pulled ? -0.9 : 0.5]}><cylinderGeometry args={[0.04, 0.04, 0.8, 8]} /><meshStandardMaterial color="#3B2A1E" /></mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}><ringGeometry args={[0.6, 0.72, 32]} /><meshBasicMaterial color={pulled ? '#3FB36B' : SLOT_COLOR[s]} /></mesh>
        </group>
        <group position={[S.x, 0, S.z]}>
          <mesh position={[0, pressed ? 0.06 : 0.14, 0]}><cylinderGeometry args={[0.5, 0.55, 0.28, 18]} /><meshStandardMaterial color={q.chamber ? '#C9A24E' : '#B08A63'} roughness={0.9} /></mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}><ringGeometry args={[0.62, 0.74, 32]} /><meshBasicMaterial color={q.chamber ? '#3FB36B' : SLOT_COLOR[s]} /></mesh>
        </group>
        <group position={[P.x, 0, P.z]}>
          <mesh position={[0, 0.7, 0]} rotation={[-0.3, 0, 0]}><boxGeometry args={[0.8, 0.5, 0.08]} /><meshStandardMaterial color={entered ? '#3FB36B' : q.chamber ? '#E8D3A2' : '#7A6450'} emissive={q.chamber && !entered ? '#B8862E' : '#000000'} emissiveIntensity={0.3} /></mesh>
          <mesh position={[0, 0.3, 0.05]}><boxGeometry args={[0.12, 0.6, 0.12]} /><meshStandardMaterial color="#5A4636" /></mesh>
        </group>
      </group>;
    })}
    {/* the carved walls light up once the partner pulls their lever */}
    <pointLight position={[-9.6, 2.2, 5]} intensity={q.levers.p2 ? 6 : 0} distance={6} color="#FFD58A" />
    <pointLight position={[9.6, 2.2, -2]} intensity={q.levers.p1 ? 6 : 0} distance={6} color="#FFD58A" />
  </group>;
}

/** Ibrahim Palace: a ring at each tour place; stamped ones turn green. */
export function DuoPalaceProps({ places, stamped }: { places: readonly { x: number; z: number }[]; stamped: number }) {
  return <group>{places.map((p, i) => <group key={i} position={[p.x, 0, p.z]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}><ringGeometry args={[1.9, 2.2, 40]} /><meshBasicMaterial color={i < stamped ? '#3FB36B' : '#F2C230'} transparent opacity={0.8} /></mesh>
    <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.22, 0.28, 1.0, 12]} /><meshStandardMaterial color="#C9B28A" roughness={0.9} /></mesh>
  </group>)}</group>;
}
