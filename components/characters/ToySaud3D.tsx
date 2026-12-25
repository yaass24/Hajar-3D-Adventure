import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { useFrame } from '@/components/oasis-3d/runtime';
import type { NpcKind } from './Chibi3D';

/** What one character wears and looks like, in the chunky "toy" 3D style (like a Blender short). */
export type ToyLook = {
  robe: string;                 // thobe / abaya / dress colour
  lower?: string;               // izar wrapped from the waist down
  bisht?: string;               // open cloak with gold trim
  head: 'ghutra' | 'shemagh' | 'turban' | 'hijab' | 'hair' | 'braids';
  beard?: string;               // beard colour
  hair?: string;
  skin?: string;
  scale?: number;
  cane?: boolean;
  sash?: string;
  apron?: string;
};

export type ToyAction = 'harvest' | 'wave' | 'talk' | 'idle';

const SAUD = (costume: string): ToyLook => ({
  robe: '#F2EFE8', head: 'ghutra',
  lower: costume === 'farmer' ? '#2F4E8C' : undefined,
  bisht: costume === 'formal' ? '#1E1A16' : undefined,
});

const NPC_LOOKS: Record<NpcKind, ToyLook> = {
  grandfather: { robe: '#F2EFE8', bisht: '#8B5A2B', head: 'ghutra', beard: '#EDEBE6', cane: true, skin: '#B98762' },
  elder: { robe: '#F2EFE8', bisht: '#2F5D9E', head: 'ghutra', beard: '#D9D6CF', skin: '#B98762' },
  nokhatha: { robe: '#F2EFE8', lower: '#2F4E8C', head: 'turban', beard: '#1E1712', sash: '#3B6FB6', skin: '#A9754E' },
  farmer: { robe: '#F2EFE8', lower: '#2F4E8C', head: 'shemagh', beard: '#2A1F18', skin: '#B07A52' },
  friend: { robe: '#F2EFE8', head: 'hair', hair: '#1E1712' },
  girl: { robe: '#C9302A', head: 'braids', hair: '#1E1712', scale: 0.82 },
  mother: { robe: '#141313', head: 'hijab' },
  host: { robe: '#F2EFE8', head: 'ghutra', beard: '#1E1712' },
  craftsman: { robe: '#F2EFE8', head: 'shemagh', beard: '#2A1F18', apron: '#7A5233' },
  tailor: { robe: '#F2EFE8', head: 'ghutra', beard: '#9A938A', sash: '#E2BE52', skin: '#BE8A62' },
  merchant: { robe: '#F2EFE8', bisht: '#9C7A52', head: 'shemagh', beard: '#1E1712', skin: '#B07A52' },
  worker: { robe: '#4F79AE', head: 'hair', hair: '#1E1712', apron: '#F2EFE8' },
};

export function ToySaud3D({ walking, costume = 'farmer', action }: {
  walking: React.RefObject<boolean> | boolean; costume?: string; action?: ToyAction;
}) {
  return <ToyPerson3D look={SAUD(costume)} walking={walking} action={action} />;
}

export function ToyNpc3D({ kind, walking = false, action }: { kind: NpcKind; walking?: boolean; action?: string }) {
  const a: ToyAction = action === 'talk' ? 'talk' : action === 'wave' ? 'wave' : 'idle';
  return <ToyPerson3D look={NPC_LOOKS[kind]} walking={walking} action={a} />;
}

export function ToyPerson3D({ look, walking, action }: {
  look: ToyLook; walking: React.RefObject<boolean> | boolean; action?: ToyAction;
}) {
  const root = useRef<THREE.Group>(null), head = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null), armR = useRef<THREE.Group>(null);
  const footL = useRef<THREE.Mesh>(null), footR = useRef<THREE.Mesh>(null);
  const phase = useRef(0), blend = useRef(0), t = useRef(Math.random() * 10);

  const g = useMemo(() => ({
    torso: new RoundedBoxGeometry(0.5, 0.48, 0.32, 5, 0.09),
    skirt: new RoundedBoxGeometry(0.54, 0.5, 0.36, 5, 0.1),
    arm: new RoundedBoxGeometry(0.15, 0.44, 0.16, 4, 0.065),
    hand: new RoundedBoxGeometry(0.12, 0.12, 0.12, 4, 0.05),
    foot: new RoundedBoxGeometry(0.15, 0.09, 0.24, 4, 0.04),
    brow: new RoundedBoxGeometry(0.075, 0.022, 0.03, 2, 0.01),
    collar: new THREE.CylinderGeometry(0.095, 0.105, 0.06, 28, 1, true),
    ghutra: new THREE.LatheGeometry([
      [0.0, 0.3], [0.12, 0.29], [0.2, 0.25], [0.235, 0.17], [0.245, 0.06], [0.26, -0.06], [0.31, -0.16], [0.32, -0.18],
    ].map(([x, y]) => new THREE.Vector2(x, y)), 40, Math.PI * 0.22, Math.PI * 1.56),
    hijab: new THREE.LatheGeometry([
      [0.0, 0.27], [0.13, 0.26], [0.21, 0.21], [0.235, 0.1], [0.235, -0.04], [0.22, -0.14], [0.3, -0.22], [0.34, -0.25],
    ].map(([x, y]) => new THREE.Vector2(x, y)), 40, Math.PI * 0.27, Math.PI * 1.46),
    bisht: new RoundedBoxGeometry(0.58, 0.92, 0.38, 5, 0.1),
    beard: new RoundedBoxGeometry(0.3, 0.17, 0.12, 4, 0.06),
  }), []);

  const m = useMemo(() => {
    const std = (color: string, roughness = 0.6, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness, ...extra });
    return {
      robe: std(look.robe, 0.7), lower: std(look.lower ?? look.robe, 0.75), skin: std(look.skin ?? '#C68E64', 0.55),
      dark: std('#2B211B', 0.5), agal: std('#141210', 0.45), eyeW: std('#FFFFFF', 0.25), pupil: std('#22160F', 0.2),
      shoe: std(look.head === 'hijab' ? '#1C1A18' : '#5E3E26', 0.65),
      bisht: std(look.bisht ?? '#1E1A16', 0.7, { side: THREE.DoubleSide }), gold: std('#C9A24A', 0.35, { metalness: 0.6 }),
      button: std('#D8D2C4', 0.4), white: std('#F6F4EF', 0.8, { side: THREE.DoubleSide }),
      red: std('#C2312C', 0.8, { side: THREE.DoubleSide }), hijab: std('#141313', 0.8, { side: THREE.DoubleSide }),
      hair: std(look.hair ?? '#1E1712', 0.6), beard: std(look.beard ?? '#1E1712', 0.7),
      sash: std(look.sash ?? '#3B6FB6', 0.7), apron: std(look.apron ?? '#7A5233', 0.8), wood: std('#6B3F1F', 0.7),
    };
  }, [look]);

  useFrame((_, delta) => {
    t.current += delta;
    const moving = typeof walking === 'boolean' ? walking : !!walking.current;
    blend.current += ((moving ? 1 : 0) - blend.current) * Math.min(1, delta * 8);
    phase.current += delta * 8 * blend.current;
    const s = Math.sin(phase.current) * blend.current;
    if (root.current) {
      root.current.position.y = Math.abs(Math.sin(phase.current)) * 0.035 * blend.current + Math.sin(t.current * 2) * 0.006;
      root.current.rotation.z = s * 0.03;
    }
    if (head.current) head.current.rotation.y = Math.sin(t.current * 0.7) * 0.08 * (1 - blend.current);
    const raise = action === 'harvest' ? -2.5 : action === 'wave' ? -2.7 : action === 'talk' ? -0.9 - Math.max(0, Math.sin(t.current * 3)) * 0.35 : 0;
    if (armL.current) armL.current.rotation.x = look.cane ? -0.35 : s * 0.6;
    if (armR.current) {
      armR.current.rotation.x = raise || -s * 0.6;
      armR.current.rotation.z = action === 'wave' ? -0.25 + Math.sin(t.current * 7) * 0.25 : 0;
    }
    if (footL.current) footL.current.position.z = 0.03 + s * 0.09;
    if (footR.current) footR.current.position.z = 0.03 - s * 0.09;
  });

  const bisht = !!look.bisht, abaya = look.head === 'hijab', dress = look.head === 'braids';
  const man = !abaya && !dress;
  return <group scale={look.scale ?? 1}>
    <group ref={root}>
      <mesh ref={footL} geometry={g.foot} material={m.shoe} position={[-0.11, 0.045, 0.03]} castShadow />
      <mesh ref={footR} geometry={g.foot} material={m.shoe} position={[0.11, 0.045, 0.03]} castShadow />
      <mesh geometry={g.skirt} material={look.lower ? m.lower : m.robe} position={[0, 0.33, 0]} scale={abaya || dress ? [1.06, 1, 1.06] : 1} castShadow />
      <mesh geometry={g.torso} material={m.robe} position={[0, 0.74, 0]} castShadow />
      {look.apron ? <mesh position={[0, 0.5, 0.185]} material={m.apron}><boxGeometry args={[0.36, 0.62, 0.02]} /></mesh> : null}
      {look.sash ? <mesh position={[0, 0.74, 0]} rotation={[0, 0, 0.6]} material={m.sash}><torusGeometry args={[0.3, 0.035, 10, 32]} /></mesh> : null}
      {bisht ? <>
        <mesh geometry={g.bisht} material={m.bisht} position={[0, 0.54, -0.02]} scale={[1, 1, 0.96]} castShadow />
        {[-1, 1].map(side => <mesh key={side} position={[side * 0.1, 0.62, 0.17]} material={m.gold}>
          <boxGeometry args={[0.03, 0.82, 0.02]} />
        </mesh>)}
        <mesh position={[0, 0.6, 0.165]} material={m.robe}><boxGeometry args={[0.17, 0.86, 0.02]} /></mesh>
      </> : null}
      {man ? <>
        <mesh geometry={g.collar} material={m.robe} position={[0, 1.0, 0]} />
        {[0.93, 0.86, 0.79].map(y => <mesh key={y} position={[0, y, bisht ? 0.178 : 0.163]} material={m.button}>
          <sphereGeometry args={[0.013, 10, 8]} />
        </mesh>)}
      </> : null}
      {[-1, 1].map(side => <group key={side} ref={side < 0 ? armL : armR} position={[side * 0.335, 0.93, 0]}>
        <mesh geometry={g.arm} material={bisht ? m.bisht : m.robe} position={[0, -0.21, 0]} castShadow />
        <mesh geometry={g.hand} material={m.skin} position={[0, -0.47, 0.01]} castShadow />
        {look.cane && side < 0 ? <mesh position={[0, -0.75, 0.06]} material={m.wood}><cylinderGeometry args={[0.022, 0.022, 0.9, 10]} /></mesh> : null}
      </group>)}
      <group ref={head} position={[0, 1.24, 0]}>
        <mesh material={m.skin} scale={[0.2, 0.225, 0.2]} castShadow><sphereGeometry args={[1, 40, 32]} /></mesh>
        <mesh material={m.skin} position={[0, -0.13, 0.04]} scale={[0.14, 0.09, 0.14]}><sphereGeometry args={[1, 28, 20]} /></mesh>
        {[-1, 1].map(side => <group key={side} position={[side * 0.072, 0.02, 0.172]}>
          <mesh material={m.eyeW} scale={[0.036, 0.042, 0.02]}><sphereGeometry args={[1, 20, 16]} /></mesh>
          <mesh material={m.pupil} position={[0, -0.004, 0.016]} scale={[0.02, 0.024, 0.01]}><sphereGeometry args={[1, 16, 12]} /></mesh>
          <mesh geometry={g.brow} material={look.beard && look.beard > '#C' ? m.beard : m.dark} position={[0, 0.065, 0.01]} rotation={[0, 0, side * -0.12]} />
        </group>)}
        <mesh material={m.skin} position={[0, -0.035, 0.205]} scale={[0.032, 0.045, 0.035]}><sphereGeometry args={[1, 16, 12]} /></mesh>
        {look.beard ? <>
          <mesh geometry={g.beard} material={m.beard} position={[0, -0.15, 0.09]} />
          <mesh material={m.beard} position={[0, -0.085, 0.19]} scale={[0.07, 0.016, 0.02]}><sphereGeometry args={[1, 16, 8]} /></mesh>
          <mesh material={m.dark} position={[0, -0.12, 0.155]} scale={[0.035, 0.01, 0.01]}><sphereGeometry args={[1, 12, 8]} /></mesh>
        </> : <mesh material={m.dark} position={[0, -0.11, 0.18]} scale={[0.045, 0.012, 0.01]}><sphereGeometry args={[1, 16, 8]} /></mesh>}
        {look.head !== 'hijab' ? [-1, 1].map(side => <mesh key={side} material={m.skin} position={[side * 0.2, 0, 0]} scale={[0.03, 0.05, 0.035]}><sphereGeometry args={[1, 12, 10]} /></mesh>) : null}
        {look.head === 'ghutra' || look.head === 'shemagh' ? <>
          <mesh geometry={g.ghutra} material={look.head === 'shemagh' ? m.red : m.white} castShadow />
          {[0.215, 0.185].map(y => <mesh key={y} position={[0, y, -0.005]} rotation={[Math.PI / 2, 0, 0]} material={m.agal}>
            <torusGeometry args={[0.2, 0.018, 12, 40]} />
          </mesh>)}
        </> : null}
        {look.head === 'turban' ? <>
          <mesh position={[0, 0.15, 0]} material={m.white} scale={[1, 0.62, 1]}><torusGeometry args={[0.17, 0.08, 14, 32]} /></mesh>
          <mesh position={[0, 0.2, 0]} material={m.red}><sphereGeometry args={[0.16, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
        </> : null}
        {look.head === 'hijab' ? <mesh geometry={g.hijab} material={m.hijab} castShadow /> : null}
        {look.head === 'hair' || look.head === 'braids' ? <>
          <mesh position={[0, 0.06, -0.02]} material={m.hair} scale={[0.212, 0.2, 0.205]}><sphereGeometry args={[1, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.55]} /></mesh>
          {look.head === 'braids' ? [-1, 1].map(side => <mesh key={side} position={[side * 0.17, -0.18, -0.05]} material={m.hair}>
            <capsuleGeometry args={[0.04, 0.22, 6, 12]} />
          </mesh>) : null}
        </> : null}
      </group>
    </group>
  </group>;
}
