import { HeroChoice, useHero } from '@/constants/heroChoice';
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

/**
 * The approved cast. Every person in the game is one of these looks, all in Hasawi dress:
 *   سعود and سارة (the explorers, chosen on the characters screen), نخول (the date mascot, Chibi3D),
 *   الجد (grandfather, journey guide), المرشد (guide at heritage sites), المزارع (farmer),
 *   العامل (factory / craft worker), النوخذة (ship captain at Uqair), الأم (mother).
 * Older role names map onto these so nothing in a stage changes.
 */
const GRANDFATHER: ToyLook = { robe: '#F2EFE8', bisht: '#6E4A2A', head: 'ghutra', beard: '#EDEBE6', cane: true, skin: '#B98762' };
const GUIDE: ToyLook = { robe: '#F2EFE8', bisht: '#B38B5D', head: 'shemagh', beard: '#2A1F18', skin: '#B07A52' };
const FARMER: ToyLook = { robe: '#F2EFE8', lower: '#2F4E8C', head: 'shemagh', beard: '#2A1F18', skin: '#A9754E' };
const WORKER: ToyLook = { robe: '#F2EFE8', head: 'ghutra', beard: '#1E1712', apron: '#7A5233', skin: '#B88560' };
const NOKHATHA: ToyLook = { robe: '#F2EFE8', lower: '#2F4E8C', head: 'turban', beard: '#1E1712', sash: '#3B6FB6', skin: '#A9754E' };
const MOTHER: ToyLook = { robe: '#141313', head: 'hijab', bisht: '#0E0D0C' };
const SARA: ToyLook = { robe: '#141313', head: 'hijab', scale: 0.9, bisht: '#0E0D0C' };
const NPC_LOOKS: Record<NpcKind, ToyLook> = {
  grandfather: GRANDFATHER, elder: GUIDE, host: GUIDE, merchant: GUIDE, tailor: WORKER,
  nokhatha: NOKHATHA, farmer: FARMER, craftsman: WORKER, worker: WORKER,
  friend: { robe: '#F2EFE8', head: 'ghutra' }, girl: SARA, mother: MOTHER,
};

/** The approved cast, in lineup order, for the cast screen. Nakhool is drawn separately (Chibi3D). */
export const APPROVED_CAST: { key: string; name: string; role: string; look: ToyLook }[] = [
  { key: 'grandfather', name: 'الجد', role: 'يرافقك في الرحلة', look: GRANDFATHER },
  { key: 'saud', name: 'سعود', role: 'المستكشف', look: { robe: '#F2EFE8', head: 'ghutra' } },
  { key: 'sara', name: 'سارة', role: 'المستكشفة', look: SARA },
  { key: 'guide', name: 'المرشد', role: 'في المواقع التاريخية', look: GUIDE },
  { key: 'farmer', name: 'المزارع', role: 'في الواحة والمزارع', look: FARMER },
  { key: 'worker', name: 'العامل', role: 'في المصنع والحِرف', look: WORKER },
  { key: 'nokhatha', name: 'النوخذة', role: 'في ميناء العقير', look: NOKHATHA },
];

/** The chosen explorer's look: Saud follows the stage costume unless an outfit was chosen; the girl keeps her embroidered dress. */
export function heroLookFor(choice: HeroChoice, costume: string): ToyLook {
  // the explorer wears an abaya and shayla (the mother's established look), slightly smaller than the adults
  if (choice.hero === 'girl') return { ...SARA, bisht: choice.outfit === 'abayaGold' ? '#3A2A1C' : '#0E0D0C' }; // bisht-cut abaya: open cloak with gold zari edges
  if (choice.outfit === 'stage') return SAUD(costume);
  if (choice.outfit === 'bisht') return { robe: '#F2EFE8', head: 'ghutra', bisht: '#1E1A16' };
  if (choice.outfit === 'shemagh') return { robe: '#F2EFE8', head: 'shemagh' };
  return { robe: '#F2EFE8', head: 'ghutra' };
}

/** The playable explorer. Without `choice` it shows the player's saved choice (the character screen). */
export function ToySaud3D({ walking, costume = 'farmer', action, choice }: {
  walking: React.RefObject<boolean> | boolean; costume?: string; action?: ToyAction; choice?: HeroChoice;
}) {
  const saved = useHero();
  return <RealPerson3D look={heroLookFor(choice ?? saved, costume)} walking={walking} action={action} />;
}

export function ToyNpc3D({ kind, walking = false, action }: { kind: NpcKind; walking?: boolean; action?: string }) {
  const a: ToyAction = action === 'talk' ? 'talk' : action === 'wave' ? 'wave' : 'idle';
  return <RealPerson3D look={NPC_LOOKS[kind]} walking={walking} action={a} />;
}

/**
 * Realistic proportions (about 7 heads tall, a 1.55–1.7 m adult): one smooth lathe for the thobe,
 * abaya or dress, natural-size head, arms reaching mid-thigh. Same looks as the toy cast.
 */
/** Resample a lathe profile along a smooth curve, so cloth and bodies read as soft folds instead of flat bands. */
const soft = (pts: number[][], n = 64) => new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getSpacedPoints(n);

export function RealPerson3D({ look, walking, action }: { look: ToyLook; walking: React.RefObject<boolean> | boolean; action?: ToyAction }) {
  const body = useRef<THREE.Group>(null), armL = useRef<THREE.Group>(null), armR = useRef<THREE.Group>(null), head = useRef<THREE.Group>(null);
  const phase = useRef(0), blend = useRef(0), t = useRef(Math.random() * 10);
  const abaya = look.head === 'hijab', dress = look.head === 'braids';
  const geo = useMemo(() => {
    const flare = abaya ? 0.25 : dress ? 0.27 : 0.215;
    const robe = new THREE.LatheGeometry(soft([
      [0, 0.06], [flare, 0.06], [flare - 0.01, 0.3], [0.19, 0.62], [0.182, 0.86], [0.205, 1.02], [0.225, 1.15], [0.215, 1.24], [0.17, 1.3], [0.07, 1.34], [0, 1.34],
    ], 72), 72);
    const hood = (top: number, closed: boolean) => new THREE.LatheGeometry(soft([
      [0, top], [0.07, top - 0.005], [0.11, top - 0.03], [0.125, top - 0.08], [0.132, top - 0.14], [0.152, top - 0.22], [0.19, top - 0.3], [0.212, top - 0.36], [0.218, top - 0.4],
    ], 72), 72, closed ? Math.PI * 0.16 : Math.PI * 0.2, closed ? Math.PI * 1.68 : Math.PI * 1.6);
    const bw = abaya ? 0.265 : 0.222;
    const bisht = new THREE.LatheGeometry(soft([[bw, 0.08], [bw - 0.02, 0.4], [abaya ? 0.215 : 0.222, 0.6], [0.21, 1.0], [0.228, 1.2], [0.2, 1.28]], 72), 72, Math.PI * 0.22, Math.PI * 1.56);
    return { robe, ghutra: hood(1.6, false), hijab: hood(1.61, true), bisht, arm: new THREE.CapsuleGeometry(0.05, 0.44, 12, 28), tail: new THREE.PlaneGeometry(0.075, 0.34, 1, 6),
      wrap: new THREE.LatheGeometry(soft([[0.07, 1.4], [0.082, 1.34], [0.11, 1.3], [0.16, 1.268], [0.2, 1.24], [0.222, 1.2], [0.226, 1.17]], 72), 72) };
  }, [abaya, dress]);
  const m = useMemo(() => {
    const std = (color: string, roughness = 0.75, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
    return {
      robe: std(look.robe, 0.85), lower: std(look.lower ?? look.robe), skin: std(look.skin ?? '#C99A72', 0.6),
      white: std('#F6F4EF', 0.85, { side: THREE.DoubleSide }), red: std('#B8322E', 0.85, { side: THREE.DoubleSide }),
      hijab: std('#141313', 0.85, { side: THREE.DoubleSide }), agal: std('#141210', 0.5), eye: std('#2A1E16', 0.3),
      eyeW: std('#F4F0E8', 0.3), brow: std(look.hair ?? '#1E1712', 0.7), lip: std('#9A5B47', 0.6), seam: std('#DCD6CB', 0.8),
      bisht: std(look.bisht ?? '#1F1B17', 0.75, { side: THREE.DoubleSide }), gold: std('#C9A24A', 0.35, { metalness: 0.6 }),
      hair: std(look.hair ?? '#1E1712', 0.6), beard: std(look.beard ?? '#1E1712', 0.8), sash: std(look.sash ?? '#3B6FB6'),
      apron: std(look.apron ?? '#7A5233', 0.85), wood: std('#6B3F1F', 0.7), shoe: std(abaya ? '#1C1A18' : '#6B4A2E', 0.8),
    };
  }, [look, abaya]);
  useFrame((_, delta) => {
    t.current += delta;
    const moving = typeof walking === 'boolean' ? walking : !!walking.current;
    blend.current += ((moving ? 1 : 0) - blend.current) * Math.min(1, delta * 8);
    phase.current += delta * 7.5 * blend.current;
    const s = Math.sin(phase.current) * blend.current;
    if (body.current) body.current.position.y = Math.abs(Math.sin(phase.current)) * 0.022 * blend.current;
    if (head.current) head.current.rotation.y = Math.sin(t.current * 0.7) * 0.08 * (1 - blend.current);
    const raise = action === 'harvest' ? -2.4 : action === 'wave' ? -2.5 : action === 'talk' ? -0.7 - Math.max(0, Math.sin(t.current * 3)) * 0.3 : 0;
    if (armL.current) armL.current.rotation.x = look.cane ? -0.3 : s * 0.45;
    if (armR.current) { armR.current.rotation.x = raise || -s * 0.45; armR.current.rotation.z = action === 'wave' ? -0.3 + Math.sin(t.current * 7) * 0.25 : 0; }
  });
  const bisht = !!look.bisht, man = !abaya && !dress;
  return <group scale={(look.scale ?? 1) * 0.94}>
    <group ref={body}>
      <mesh geometry={geo.robe} material={m.robe} castShadow />
      {look.lower ? <mesh position={[0, 0.43, 0]} material={m.lower} castShadow><cylinderGeometry args={[0.188, 0.222, 0.74, 40]} /></mesh> : null}
      {look.apron ? <mesh position={[0, 0.62, 0.185]} material={m.apron}><boxGeometry args={[0.3, 0.7, 0.015]} /></mesh> : null}
      {look.sash ? <mesh position={[0, 0.95, 0]} rotation={[0, 0, 0.55]} material={m.sash}><torusGeometry args={[0.2, 0.022, 8, 32]} /></mesh> : null}
      {bisht ? <>
        <mesh geometry={geo.bisht} material={m.bisht} castShadow />
        {[-1, 1].map(side => <mesh key={side} position={[Math.sin(side * Math.PI * 0.22) * (abaya ? 0.235 : 0.225), abaya ? 0.68 : 0.7, Math.cos(Math.PI * 0.22) * (abaya ? 0.235 : 0.225)]} rotation={[abaya ? -0.05 : 0, 0, 0]} material={m.gold}><boxGeometry args={[abaya ? 0.03 : 0.022, abaya ? 1.2 : 1.1, 0.012]} /></mesh>)}
      </> : null}
      <mesh position={[0, 1.36, 0]} material={m.skin}><cylinderGeometry args={[0.045, 0.05, 0.08, 20]} /></mesh>
      {man ? <>
        {/* thobe collar and front placket with buttons */}
        <mesh position={[0, 1.335, 0]} material={m.robe}><torusGeometry args={[0.058, 0.012, 8, 24]} /></mesh>
        <mesh position={[0, 1.18, 0.218]} rotation={[-0.12, 0, 0]} material={m.seam}><boxGeometry args={[0.03, 0.26, 0.006]} /></mesh>
        {[1.26, 1.19, 1.12].map(y => <mesh key={y} position={[0, y, 0.224]} material={m.seam}><sphereGeometry args={[0.006, 8, 6]} /></mesh>)}
        {/* shoulders */}
        {[-1, 1].map(side => <mesh key={side} position={[side * 0.19, 1.22, 0]} scale={[1, 0.8, 0.9]} material={bisht ? m.bisht : m.robe} castShadow><sphereGeometry args={[0.07, 32, 24]} /></mesh>)}
      </> : null}
      <group ref={head}>
        <mesh position={[0, 1.47, 0.005]} scale={[0.097, 0.122, 0.108]} material={m.skin} castShadow><sphereGeometry args={[1, 64, 48]} /></mesh>
        {/* jaw and cheeks: the face narrows to the chin instead of being a plain egg */}
        <mesh position={[0, 1.425, 0.02]} scale={[0.08, 0.07, 0.088]} material={m.skin}><sphereGeometry args={[1, 48, 32]} /></mesh>
        {[-1, 1].map(side => <mesh key={`ck${side}`} position={[side * 0.05, 1.45, 0.07]} scale={[0.032, 0.03, 0.03]} material={m.skin}><sphereGeometry args={[1, 24, 16]} /></mesh>)}
        {[-1, 1].map(side => <group key={side} position={[side * 0.036, 1.488, 0.094]}>
          <mesh scale={[1.25, 0.8, 0.6]} material={m.eyeW}><sphereGeometry args={[0.016, 14, 10]} /></mesh>
          <mesh position={[0, 0, 0.007]} material={m.eye}><sphereGeometry args={[0.009, 12, 10]} /></mesh>
          <mesh position={[0, 0.024, 0.006]} rotation={[0, 0, side * -0.12]} material={m.brow}><boxGeometry args={[0.04, 0.008, 0.012]} /></mesh>
        </group>)}
        {/* nose bridge and tip, mouth */}
        <mesh position={[0, 1.462, 0.106]} rotation={[0.25, 0, 0]} scale={[0.6, 1.4, 0.8]} material={m.skin}><sphereGeometry args={[0.016, 12, 10]} /></mesh>
        <mesh position={[0, 1.42, 0.098]} scale={[1, 0.35, 0.5]} material={m.lip}><sphereGeometry args={[0.02, 14, 8]} /></mesh>
        {look.beard ? <mesh position={[0, 1.39, 0.06]} scale={[0.085, 0.06, 0.07]} material={m.beard}><sphereGeometry args={[1, 20, 14]} /></mesh> : null}
        {look.head === 'ghutra' || look.head === 'shemagh' ? <>
          <mesh geometry={geo.ghutra} material={look.head === 'shemagh' ? m.red : m.white} castShadow />
          {/* the cloth covers the whole crown; only the face shows under the agal */}
          <mesh position={[0, 1.47, 0.005]} scale={[0.114, 0.14, 0.124]} material={look.head === 'shemagh' ? m.red : m.white} castShadow><sphereGeometry args={[1, 72, 40, 0, Math.PI * 2, 0, 0.95]} /></mesh>
          {[1.555, 1.535].map(y => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.agal}><torusGeometry args={[0.112, 0.012, 10, 40]} /></mesh>)}

        </> : null}
        {look.head === 'hijab' ? <>
          {/* round wrapped hijab: snug over the crown, an oval opening for the face, then wrapped under the chin over the neck and shoulders */}
          <mesh position={[0, 1.47, 0.005]} scale={[0.116, 0.142, 0.126]} material={m.hijab} castShadow><sphereGeometry args={[1, 72, 40, 0, Math.PI * 2, 0, 0.62]} /></mesh>
          <mesh position={[0, 1.47, 0.005]} scale={[0.116, 0.142, 0.126]} material={m.hijab} castShadow><sphereGeometry args={[1, 72, 40, Math.PI / 2 + 0.7, Math.PI * 2 - 1.4, 0.6, Math.PI - 0.6]} /></mesh>
          <mesh geometry={geo.wrap} material={m.hijab} castShadow />
        </> : null}
        {look.head === 'turban' ? <>
          <mesh position={[0, 1.55, 0]} scale={[1, 0.6, 1]} material={m.white}><torusGeometry args={[0.095, 0.045, 12, 30]} /></mesh>
          <mesh position={[0, 1.57, 0]} material={m.red}><sphereGeometry args={[0.095, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
        </> : null}
        {look.head === 'hair' || look.head === 'braids' ? <>
          <mesh position={[0, 1.5, -0.01]} scale={[0.106, 0.11, 0.112]} material={m.hair}><sphereGeometry args={[1, 56, 32, 0, Math.PI * 2, 0, Math.PI * 0.55]} /></mesh>
          {look.head === 'braids' ? [-1, 1].map(side => <mesh key={side} position={[side * 0.085, 1.36, -0.04]} material={m.hair}><capsuleGeometry args={[0.022, 0.16, 6, 10]} /></mesh>) : null}
        </> : null}
      </group>
      {[-1, 1].map(side => <group key={side} ref={side < 0 ? armL : armR} position={[side * 0.215, 1.23, 0]}>
        <mesh position={[0, -0.27, 0]} geometry={geo.arm} material={bisht ? m.bisht : m.robe} castShadow />
        <mesh position={[0, -0.535, 0]} material={bisht ? m.bisht : m.robe}><cylinderGeometry args={[0.058, 0.052, 0.06, 16]} /></mesh>
        <mesh position={[0, -0.585, 0.005]} scale={[0.042, 0.058, 0.03]} material={m.skin}><sphereGeometry args={[1, 16, 12]} /></mesh>
        <mesh position={[side * -0.03, -0.575, 0.025]} rotation={[0.4, 0, side * 0.5]} material={m.skin}><capsuleGeometry args={[0.011, 0.03, 4, 8]} /></mesh>
        {look.cane && side < 0 ? <mesh position={[0, -0.72, 0.05]} material={m.wood}><cylinderGeometry args={[0.016, 0.016, 0.9, 10]} /></mesh> : null}
      </group>)}
      {[-1, 1].map(side => <mesh key={side} position={[side * 0.075, 0.025, 0.04]} material={m.shoe} castShadow><boxGeometry args={[0.085, 0.04, 0.24]} /></mesh>)}
    </group>
  </group>;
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
