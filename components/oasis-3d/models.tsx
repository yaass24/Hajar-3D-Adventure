import { libraryModel } from '@/components/assets/library';
import { useGLB } from '@/components/assets/loaders';
import { ScatteredModel } from '@/components/assets/AssetComponents';
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from './runtime';
import { makePalmCrown, makeTexture } from './materials';
import { BunchKind, mulberry32 } from '@/constants/oasisWorld';
import { HasawiOutfit3D } from './HasawiOutfit3D';
import { MAIN_MENU_COSTUME, PLAYER_COSTUMES, PlayerCostumeKey } from '@/constants/playerCostumes';
import { palette as P } from '@/constants/colors';

export function GroundShadow({ size = 1 }: { size?: number }) {
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]} scale={[size, size, size]}>
    <circleGeometry args={[0.6, 18]} /><meshBasicMaterial color="#4A4325" transparent opacity={0.15} depthWrite={false} />
  </mesh>;
}

export function Basket3D({ limes = false, count = 0 }: { limes?: boolean; count?: number }) {
  const tex = useMemo(() => makeTexture('wicker'), []);
  useEffect(() => () => tex.dispose(), [tex]);
  return <group>
    <mesh><cylinderGeometry args={[0.29, 0.2, 0.17, 20, 1, true]} /><meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={1} /></mesh>
    <mesh position={[0, -0.075, 0]}><cylinderGeometry args={[0.21, 0.21, 0.025, 20]} /><meshStandardMaterial map={tex} /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}><torusGeometry args={[0.285, 0.022, 5, 24]} /><meshStandardMaterial color="#B99860" /></mesh>
    {Array.from({ length: Math.min(12, count * 2) }, (_, i) => <mesh key={i} position={[Math.sin(i * 2.4) * (0.07 + i * 0.009), 0.07 + (i % 3) * 0.025, Math.cos(i * 2.4) * 0.13]} scale={limes ? [1, 1, 1] : [0.7, 1, 0.7]}>
      <sphereGeometry args={[limes ? 0.055 : 0.045, 7, 5]} /><meshStandardMaterial color={limes ? '#518633' : '#89501E'} roughness={0.6} />
    </mesh>)}
  </group>;
}

export type PalmFoliageColors = { primary: string; highlight: string };

/**
 * Chunky low-poly date palm in the HAJAR art style: stacked faceted trunk blocks and broad,
 * flat-shaded fronds that droop outward. One merged mesh for fronds, one instanced mesh for blocks.
 */
function makeChunkyFronds(primary: THREE.Color, highlight: THREE.Color, count = 9) {
  const pos: number[] = [], col: number[] = [];
  const push = (p: number[], c: THREE.Color) => { pos.push(...p); col.push(c.r, c.g, c.b); };
  for (let f = 0; f < count; f++) {
    const a = f * Math.PI * 2 / count + (f % 2) * 0.18;
    const len = 2.5 + (f % 3) * 0.35, lift = 0.55 + (f % 2) * 0.25;
    const c = f % 2 ? highlight : primary;
    const dark = c.clone().multiplyScalar(0.82);
    const steps = 6;
    const at = (t: number, side: number) => {
      // zig-zag leaflet edge: wide in the middle, pointed at the tip, droops with distance
      const w = Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.62 * (side === 0 ? 0 : 1) * (t > 0.92 ? 0.3 : 1);
      const out = len * t, y = lift * Math.sin(t * Math.PI * 0.6) - t * t * 1.35;
      const px = Math.sin(a) * out + Math.cos(a) * w * side, pz = Math.cos(a) * out - Math.sin(a) * w * side;
      return [px, y + (side === 0 ? 0.08 : 0), pz];
    };
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps, t1 = (i + 1) / steps, tm = (t0 + t1) / 2;
      for (const side of [-1, 1]) {
        const shade = side < 0 ? c : dark;
        push(at(t0, 0), shade); push(at(tm, side), shade); push(at(t1, 0), shade);
        push(at(t0, 0), shade); push(at(t0 + 0.02, side), shade); push(at(tm, side), shade);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Every stage palm uses the real date-palm model once it is bundled and loaded; the chunky palm meanwhile. */
export function Palm3D(props: { height?: number; seed?: number; sway?: boolean; lush?: boolean; foliageColors?: PalmFoliageColors; crownScale?: number }) {
  const module = libraryModel('oasis.palm-mature');
  const gltf = useGLB(module);
  const { height = 6, seed = 0 } = props;
  if (gltf) return <ScatteredModel module={module} placements={[{ x: 0, z: 0, rot: seed * 2.3, scale: height * 1.05 + 0.6 }]} height={1} wind={props.sway ? 0.06 : 0} />;
  return <ProceduralPalm3D {...props} />;
}

function ProceduralPalm3D({ height = 6, seed = 0, sway = false, lush = false, foliageColors, crownScale = 1 }: {
  height?: number;
  seed?: number;
  sway?: boolean;
  lush?: boolean;
  foliageColors?: PalmFoliageColors;
  crownScale?: number;
}) {
  const fronds = useMemo(() => makeChunkyFronds(
    new THREE.Color(foliageColors?.primary ?? (lush ? '#5FA032' : '#4E8E2C')),
    new THREE.Color(foliageColors?.highlight ?? (lush ? '#8CC63F' : '#79B43A')),
  ), [foliageColors?.primary, foliageColors?.highlight, lush]);
  const blocks = useRef<THREE.InstancedMesh>(null);
  const canopy = useRef<THREE.Group>(null);
  const seg = 0.42, count = Math.max(4, Math.round(height / seg));
  useEffect(() => {
    const m = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const s = 1 - i * (0.32 / count);
      m.position.set(Math.sin(i * 0.9 + seed) * 0.02, seg * 0.5 + i * seg, Math.cos(i * 1.3 + seed) * 0.02);
      m.rotation.set(0, i * 0.4 + seed, 0);
      m.scale.set(s, 1, s); m.updateMatrix();
      blocks.current?.setMatrixAt(i, m.matrix);
      blocks.current?.setColorAt(i, c.set(i % 2 ? '#9A5E2E' : '#B07038'));
    }
    if (blocks.current) {
      blocks.current.instanceMatrix.needsUpdate = true;
      if (blocks.current.instanceColor) blocks.current.instanceColor.needsUpdate = true;
      (blocks.current.material as THREE.Material).needsUpdate = true;
    }
  }, [count, seed]);
  useEffect(() => () => fronds.dispose(), [fronds]);
  useFrame(({ clock }) => {
    if (!sway || !canopy.current) return;
    const t = clock.elapsedTime * 0.62 + seed;
    canopy.current.rotation.z = Math.sin(t) * 0.02;
    canopy.current.rotation.x = Math.cos(t * 0.83) * 0.014;
  });
  const top = count * seg;
  return <group rotation={[0, seed, 0]}>
    <GroundShadow size={1.5} />
    <instancedMesh ref={blocks} args={[undefined, undefined, count]} castShadow>
      <cylinderGeometry args={[0.3, 0.36, seg * 0.96, 7]} />
      <meshStandardMaterial roughness={0.95} flatShading />
    </instancedMesh>
    <group ref={canopy} position={[0, top, 0]}>
      <mesh scale={[0.45, 0.35, 0.45]}><dodecahedronGeometry args={[0.7, 0]} /><meshStandardMaterial color="#6E4A26" flatShading roughness={1} /></mesh>
      <mesh geometry={fronds} scale={crownScale} castShadow><meshStandardMaterial vertexColors side={THREE.DoubleSide} flatShading roughness={0.75} /></mesh>
      {lush ? [0, 2.1, 4.2].map(a => <group key={a} rotation={[0, a + seed, 0]} position={[0, -0.25, 0]}>
        <mesh position={[0.42, -0.25, 0]}><boxGeometry args={[0.2, 0.36, 0.2]} /><meshStandardMaterial color="#9B5523" flatShading roughness={0.8} /></mesh>
        <mesh position={[0.5, -0.5, 0.08]}><boxGeometry args={[0.18, 0.3, 0.18]} /><meshStandardMaterial color="#B5652A" flatShading roughness={0.8} /></mesh>
      </group>) : null}
    </group>
  </group>;
}

function makeDrapedBishtSleeve() {
  const geometry = new THREE.CylinderGeometry(0.105, 0.17, 0.48, 16, 5, true);
  const positions = geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
    const radius = Math.hypot(x, z);
    if (radius === 0) continue;
    const angle = Math.atan2(z, x);
    const hem = Math.max(0, Math.min(1, (0.24 - y) / 0.48));
    const folds = (Math.sin(angle * 6 + 0.35) * 0.012 + Math.sin(angle * 10) * 0.004) * hem;
    const scale = (radius + folds) / radius;
    positions.setXYZ(i, x * scale, y, z * scale);
  }
  geometry.computeVertexNormals();
  return geometry;
}

const STAGE_COLORS: Record<string, string[]> = {
  kimri: ['#6F9A3A', '#7FA845'], khalal: ['#E0B53A', '#D3A22C'], rutab: ['#8E4F1F', '#D9A62E', '#A4622A'],
  tamr: ['#5A3219', '#6E3818', '#4C2A15'], damaged: ['#3D261A', '#94613B'],
};
export function DateCluster({ kind, stage }: { kind: BunchKind; stage?: string }) {
  const fruit = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = new THREE.Object3D();
    for (let i = 0; i < 19; i++) {
      m.position.set(Math.sin(i * 2.4) * 0.17 * (1 - i / 28), -i * 0.025, Math.cos(i * 2.4) * 0.17 * (1 - i / 28));
      m.scale.set(0.75, 1.25, 0.75); m.updateMatrix(); fruit.current?.setMatrixAt(i, m.matrix);
      const pal = stage ? STAGE_COLORS[stage] : null;
      if (stage === 'kimri') { m.scale.set(0.55, 0.9, 0.55); m.updateMatrix(); fruit.current?.setMatrixAt(i, m.matrix); }
      fruit.current?.setColorAt(i, new THREE.Color(pal ? pal[i % pal.length] : kind === 'ripe' ? (i % 3 ? '#9E5D24' : '#6E3818') : kind === 'unripe' ? '#B3B741' : (i % 2 ? '#3D261A' : '#94613B')));
    }
    if (fruit.current) { fruit.current.instanceMatrix.needsUpdate = true; if (fruit.current.instanceColor) fruit.current.instanceColor.needsUpdate = true; }
  }, [kind, stage]);
  return <group>
    <mesh position={[0, 0.15, 0]}><cylinderGeometry args={[0.018, 0.018, 0.4, 5]} /><meshStandardMaterial color="#BA9651" /></mesh>
    <instancedMesh ref={fruit} args={[undefined, undefined, 19]}><sphereGeometry args={[0.075, 7, 5]} /><meshStandardMaterial roughness={stage === 'khalal' ? 0.3 : stage === 'tamr' ? 0.75 : kind === 'ripe' ? 0.4 : 0.9} /></instancedMesh>
  </group>;
}

function Footwear3D({ style }: { style?: 'traditional-sandals' | 'closed-work' }) {
  if (style === 'traditional-sandals') return <group>
    <mesh position={[0, -0.595, 0.045]}><boxGeometry args={[0.145, 0.035, 0.25]} /><meshStandardMaterial color="#8F6846" roughness={1} /></mesh>
    {[-0.005, 0.08].map(z => <mesh key={z} position={[0, -0.555, z]}><boxGeometry args={[0.14, 0.025, 0.04]} /><meshStandardMaterial color="#765337" roughness={1} /></mesh>)}
  </group>;
  if (style === 'closed-work') return <group>
    <mesh position={[0, -0.585, 0.045]} scale={[0.9, 0.78, 1.35]}><sphereGeometry args={[0.078, 8, 6]} /><meshStandardMaterial color="#4D4B43" roughness={0.95} /></mesh>
    <mesh position={[0, -0.62, 0.045]}><boxGeometry args={[0.145, 0.025, 0.21]} /><meshStandardMaterial color="#363732" roughness={1} /></mesh>
  </group>;
  return <mesh position={[0, -0.58, 0.045]} scale={[1, 0.45, 1.6]}>
    <sphereGeometry args={[0.1, 7, 5]} /><meshStandardMaterial color="#4F3C2B" />
  </mesh>;
}

/** Shared elongated citrus leaf: pointed oval with a folded midrib (4 tris), built once. */
let leafGeo: THREE.BufferGeometry | null = null;
function citrusLeaf() {
  if (leafGeo) return leafGeo;
  const L = 1, W = 0.36, fold = 0.08;
  const base = [0, 0, 0], tip = [0, 0, L], left = [-W, fold, L * 0.42], right = [W, fold, L * 0.42], mid = [0, -fold * 0.5, L * 0.45];
  const v = [...base, ...left, ...mid, ...mid, ...left, ...tip, ...base, ...mid, ...right, ...mid, ...tip, ...right];
  leafGeo = new THREE.BufferGeometry();
  leafGeo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  leafGeo.computeVertexNormals();
  return leafGeo;
}

export function Citrus3D({ seed, kanar = false, fruitCount = 10 }: { seed: number; kanar?: boolean; fruitCount?: number }) {
  const leaves = useRef<THREE.InstancedMesh>(null);
  const fruit = useRef<THREE.InstancedMesh>(null);
  const leafGeometry = useMemo(citrusLeaf, []);
  // Short, wide, layered dome canopy (lime) or taller looser crown (kanar / sidr).
  const shape = kanar ? { cx: 0, cy: 2.35, rx: 1.75, ry: 1.25, leaves: 520 } : { cx: 0, cy: 1.65, rx: 1.35, ry: 0.95, leaves: 620 };
  const data = useMemo(() => {
    const rand = mulberry32(seed);
    const palette = kanar ? ['#5E7A43', '#6E8A4C', '#4E6A38', '#7C9452'] : ['#2F5E2A', '#3A7032', '#467E36', '#5A8F3E', '#27502A', '#6A9A44'];
    const leafList = Array.from({ length: shape.leaves }, (_, i) => {
      // layered shells: outer bright, inner darker for depth
      const layer = i % 3, shell = layer === 0 ? 0.62 : layer === 1 ? 0.84 : 1.0;
      const a = rand() * Math.PI * 2, u = rand() * 1.75 - 0.75;
      const ring = Math.sqrt(Math.max(0, 1 - u * u));
      const tuft = 1 + Math.sin(a * 5 + seed) * 0.07 + Math.sin(u * 6 + a * 3) * 0.05;
      const dir = new THREE.Vector3(Math.sin(a) * ring, u, Math.cos(a) * ring);
      const x = shape.cx + dir.x * shape.rx * shell * tuft, y = shape.cy + dir.y * shape.ry * shell * tuft, z = dir.z * shape.rx * shell * tuft;
      const colorIdx = layer === 0 ? 4 % palette.length : Math.floor(rand() * palette.length);
      return { x, y, z, dir, twist: rand() * Math.PI * 2, s: (kanar ? 0.15 : 0.17) * (0.8 + rand() * 0.45), color: palette[colorIdx] };
    });
    const fruitList = Array.from({ length: Math.max(0, fruitCount) }, (_, i) => {
      // limes hang on the visible outer surface, biased to the mid/lower band at eye level
      const a = i * 2.39996 + rand() * 0.5, u = -0.55 + rand() * 0.85;
      const ring = Math.sqrt(1 - u * u), out = 1.05;
      return {
        x: shape.cx + Math.sin(a) * ring * shape.rx * out, y: shape.cy + u * shape.ry * out - 0.04, z: Math.cos(a) * ring * shape.rx * out, rot: rand() * Math.PI,
        color: kanar ? (i % 3 === 0 ? '#A97537' : i % 3 === 1 ? '#B9A23F' : '#8A9A38') : ['#7FB539', '#6FA82F', '#94C44A', '#5E9A2B', '#A3C952'][i % 5],
      };
    });
    return { leafList, fruitList };
  }, [seed, kanar, fruitCount, shape.cx, shape.cy, shape.rx, shape.ry, shape.leaves]);

  useEffect(() => {
    const m = new THREE.Object3D(), c = new THREE.Color(), up = new THREE.Vector3(0, 0, 1);
    data.leafList.forEach((p, i) => {
      m.position.set(p.x, p.y, p.z);
      // leaf points outward + slightly down, random twist around its own axis
      const out = p.dir.clone().add(new THREE.Vector3(0, -0.35, 0)).normalize();
      m.quaternion.setFromUnitVectors(up, out); m.rotateZ(p.twist);
      m.scale.setScalar(p.s); m.updateMatrix();
      leaves.current?.setMatrixAt(i, m.matrix); leaves.current?.setColorAt(i, c.set(p.color));
    });
    if (leaves.current) { leaves.current.instanceMatrix.needsUpdate = true; if (leaves.current.instanceColor) leaves.current.instanceColor.needsUpdate = true; }
    data.fruitList.forEach((p, i) => {
      m.position.set(p.x, p.y, p.z); m.quaternion.identity(); m.rotation.set(0.2, p.rot, 0.15);
      m.scale.set(1, kanar ? 1 : 1.12, 1); m.updateMatrix();
      fruit.current?.setMatrixAt(i, m.matrix); fruit.current?.setColorAt(i, c.set(p.color));
    });
    if (fruit.current) { fruit.current.count = data.fruitList.length; fruit.current.instanceMatrix.needsUpdate = true; if (fruit.current.instanceColor) fruit.current.instanceColor.needsUpdate = true; }
  }, [data, kanar]);

  const branches = useMemo(() => {
    const rand = mulberry32(seed + 7), list: { p: [number, number, number]; r: [number, number, number]; len: number }[] = [];
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + rand() * 0.4, tilt = 0.55 + rand() * 0.35, len = (kanar ? 1.5 : 1.05) + rand() * 0.3, base = kanar ? 1.2 : 0.75;
      list.push({ p: [Math.sin(a) * Math.sin(tilt) * len / 2, base + Math.cos(tilt) * len / 2, Math.cos(a) * Math.sin(tilt) * len / 2], r: [Math.cos(a) * tilt, 0, -Math.sin(a) * tilt], len });
    }
    return list;
  }, [seed, kanar]);
  const trunkH = kanar ? 1.4 : 0.9;
  const fruitR = kanar ? 0.06 : 0.1;
  return <group scale={kanar ? [1.05, 1.1, 1.05] : [1, 1, 1]}>
    <GroundShadow size={kanar ? 2.6 : 2.2} />
    <mesh position={[0, trunkH / 2, 0]}><cylinderGeometry args={[0.09, 0.16, trunkH, 8]} /><meshStandardMaterial color="#6F5A44" roughness={1} /></mesh>
    {branches.map((b, i) => <mesh key={i} position={b.p} rotation={b.r}><cylinderGeometry args={[0.03, 0.065, b.len, 6]} /><meshStandardMaterial color="#76604A" roughness={1} /></mesh>)}
    {/* dark inner canopy volume closes gaps between leaves */}
    <mesh position={[shape.cx, shape.cy, 0]} scale={[shape.rx * 0.8, shape.ry * 0.78, shape.rx * 0.8]}><icosahedronGeometry args={[1, 2]} /><meshStandardMaterial color={kanar ? '#45603A' : '#24461F'} roughness={1} flatShading /></mesh>
    <instancedMesh ref={leaves} args={[leafGeometry, undefined, data.leafList.length]}><meshStandardMaterial side={THREE.DoubleSide} roughness={0.55} metalness={0.02} /></instancedMesh>
    <instancedMesh ref={fruit} args={[undefined, undefined, Math.max(1, data.fruitList.length)]}><sphereGeometry args={[fruitR, 10, 8]} /><meshStandardMaterial roughness={0.42} emissive={kanar ? '#000000' : '#1C3008'} emissiveIntensity={0.25} /></instancedMesh>
  </group>;
}

export function Person3D({
  farmer = false,
  walking = false,
  harvest = 0,
  time = 0,
  dates = 0,
  limes = 0,
  action = 'idle',
  playerOutfit = false,
  costume = MAIN_MENU_COSTUME,
  skinTone,
  skinHighlight,
  faceFill = false,
  drapedBisht = false,
}: {
  playerOutfit?: boolean;
  costume?: PlayerCostumeKey;
  farmer?: boolean;
  walking?: boolean;
  harvest?: number;
  time?: number;
  dates?: number;
  limes?: number;
  action?: 'idle' | 'harvest' | 'talk' | 'craft' | 'wave';
  skinTone?: string;
  skinHighlight?: string;
  faceFill?: boolean;
  drapedBisht?: boolean;
}) {
  const body = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null), rightArm = useRef<THREE.Group>(null), leftLeg = useRef<THREE.Group>(null), rightLeg = useRef<THREE.Group>(null);
  const cloth = useMemo(() => makeTexture('izar'), []), scarf = useMemo(() => makeTexture('scarf'), []);
  const drapedSleeve = useMemo(() => drapedBisht ? makeDrapedBishtSleeve() : null, [drapedBisht]);
  const outfit = PLAYER_COSTUMES[costume];
  useEffect(() => () => { cloth.dispose(); scarf.dispose(); drapedSleeve?.dispose(); }, [cloth, scarf, drapedSleeve]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, swing = walking ? Math.sin(t * 9) * 0.55 : 0;
    const sincePick = Date.now() / 1000 - harvest;
    const pick = harvest && sincePick < 1 ? Math.sin(Math.max(0, sincePick) * Math.PI) * 1.8 : 0;
    if (leftLeg.current) leftLeg.current.rotation.x = swing;
    if (rightLeg.current) rightLeg.current.rotation.x = -swing;
    if (body.current) body.current.rotation.x = action === 'harvest' ? Math.max(0, Math.sin(t * 2.5)) * 0.08 : Math.sin(t * 1.6) * 0.008;
    if (leftArm.current) leftArm.current.rotation.x = walking ? -swing * 0.7 : farmer ? -0.65 + Math.sin(t * 0.8) * 0.07 : action === 'craft' ? -0.8 : Math.sin(t * 1.6) * 0.025;
    if (rightArm.current) {
      rightArm.current.rotation.x = action === 'harvest' ? -0.8 - Math.max(0, Math.sin(t * 2.5)) * 1.35 : action === 'craft' ? -0.9 + Math.sin(t * 5) * 0.18 : action === 'talk' ? -0.4 + Math.sin(t * 2) * 0.12 : walking ? swing * 0.7 - pick : -pick;
      rightArm.current.rotation.z = action === 'wave' ? 2.15 + Math.sin(t * 4.4) * 0.18 : 0;
    }
  });
  const skin = skinTone ?? '#BA865D';
  const skinHighlightColor = skinHighlight ?? skin;
  return <group ref={body}>
    <GroundShadow />
    {faceFill ? <pointLight position={[0, 1.65, 0.58]} color="#FFE2C8" intensity={0.75} distance={4.4} decay={2} /> : null}
    {[-1, 1].map((side, i) => <group key={side} ref={i ? rightLeg : leftLeg} position={[side * 0.105, 0.65, 0]}>
      <mesh position={[0, -0.3, 0]}><capsuleGeometry args={[0.072, 0.43, 4, 7]} /><meshStandardMaterial color={farmer ? '#D3C4A8' : playerOutfit ? outfit.fabricColor : '#7B6546'} /></mesh>
      <Footwear3D style={playerOutfit ? outfit.footwear : undefined} />
    </group>)}
    {!playerOutfit ? <mesh position={[0, 1.02, 0]}><cylinderGeometry args={[0.25, 0.22, 0.7, 10]} /><meshStandardMaterial color="#F2EBDD" roughness={1} /></mesh> : null}
    {playerOutfit && !farmer ? <HasawiOutfit3D costume={costume} walking={walking} action={action === 'wave' ? 'idle' : action} harvest={harvest} farmerScarfTexture={scarf} farmerWrapTexture={cloth} drapedBisht={drapedBisht} /> : null}
    {playerOutfit && !farmer ? null : farmer ? <mesh position={[0, 0.53, 0]}><cylinderGeometry args={[0.24, 0.29, 0.65, 14]} /><meshStandardMaterial map={cloth} roughness={1} /></mesh> : <group>
      <mesh position={[0, 1.08, 0]}><cylinderGeometry args={[0.268, 0.25, 0.54, 12]} /><meshStandardMaterial color="#355E3B" roughness={1} /></mesh>
      <mesh position={[0, 1.08, 0.255]}><boxGeometry args={[0.13, 0.52, 0.025]} /><meshStandardMaterial color="#F2EBDD" roughness={1} /></mesh>
    </group>}
    {[-1, 1].map((side, i) => <group key={side} ref={i ? rightArm : leftArm} position={[side * 0.27, 1.25, 0]}>
      {playerOutfit && !farmer && outfit.bisht && drapedBisht && drapedSleeve ? <>
        <mesh geometry={drapedSleeve} position={[0, -0.21, 0]}><meshStandardMaterial color="#171615" roughness={0.98} side={THREE.DoubleSide} /></mesh>
        <group position={[0, -0.43, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh><torusGeometry args={[0.168, 0.012, 4, 18]} /><meshStandardMaterial color="#C99431" metalness={0.35} roughness={0.55} /></mesh>
          <mesh><torusGeometry args={[0.156, 0.006, 4, 18]} /><meshStandardMaterial color="#E7DFD0" metalness={0.18} roughness={0.6} /></mesh>
        </group>
      </> : playerOutfit && !farmer && outfit.shortSleeves ? <>
        <mesh position={[0, -0.12, 0]}><capsuleGeometry args={[0.075, 0.13, 4, 7]} /><meshStandardMaterial color={outfit.fabricColor} roughness={1} /></mesh>
        <mesh position={[0, -0.35, 0.01]}><capsuleGeometry args={[0.064, 0.19, 4, 7]} /><meshStandardMaterial color={skin} roughness={0.9} /></mesh>
      </> : <mesh position={[0, -0.23, 0]}><capsuleGeometry args={[0.075, 0.34, 4, 7]} /><meshStandardMaterial color={playerOutfit ? outfit.fabricColor : '#EEE6D6'} roughness={1} /></mesh>}
      {playerOutfit && !farmer && outfit.bisht && !drapedBisht ? <>
        <mesh position={[0, -0.23, 0.014]}><capsuleGeometry args={[0.088, 0.34, 4, 8]} /><meshStandardMaterial color="#101010" roughness={0.96} /></mesh>
        <group position={[0, -0.42, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh><torusGeometry args={[0.076, 0.011, 4, 18]} /><meshStandardMaterial color="#D4AA47" metalness={0.38} roughness={0.48} /></mesh>
          <mesh position={[0, 0, 0.008]}><torusGeometry args={[0.067, 0.006, 4, 18]} /><meshStandardMaterial color="#C8CDD0" metalness={0.32} roughness={0.52} /></mesh>
        </group>
      </> : null}
      <mesh position={[0, -0.48, 0.025]} scale={[0.8, 1.2, 0.65]}><sphereGeometry args={[0.078, 8, 6]} /><meshStandardMaterial color={skin} /></mesh>
      <mesh position={[-side * 0.055, -0.46, 0.06]} rotation={[0.2, 0, side * 0.45]}><capsuleGeometry args={[0.02, 0.045, 3, 5]} /><meshStandardMaterial color={skin} /></mesh>
    </group>)}
    <mesh position={[0, 1.46, 0]}><cylinderGeometry args={[0.065, 0.07, 0.15, 8]} /><meshStandardMaterial color={skin} /></mesh>
    <mesh position={[0, 1.65, 0]} scale={[0.82, 1.1, 0.85]}><sphereGeometry args={[0.21, 14, 10]} /><meshStandardMaterial color={skin} roughness={0.9} emissive={faceFill ? '#6A3A21' : '#000000'} emissiveIntensity={faceFill ? 0.08 : 0} /></mesh>
    {[-1, 1].map(side => <group key={side}>
      <mesh position={[side * 0.08, 1.69, 0.161]}><sphereGeometry args={[0.025, 7, 5]} /><meshStandardMaterial color="#FFF5DD" /></mesh>
      <mesh position={[side * 0.08, 1.69, 0.181]}><sphereGeometry args={[0.013, 6, 5]} /><meshStandardMaterial color="#352B22" /></mesh>
      <mesh position={[side * 0.17, 1.65, 0]} scale={[0.5, 1, 0.65]}><sphereGeometry args={[0.055, 7, 5]} /><meshStandardMaterial color={skin} /></mesh>
    </group>)}
    <mesh position={[0, 1.63, 0.183]} scale={[0.65, 1.1, 1]}><sphereGeometry args={[0.038, 8, 6]} /><meshStandardMaterial color={skinHighlightColor} /></mesh>
    <mesh position={[0, 1.55, 0.143]} scale={[1.4, 0.2, 0.4]}><sphereGeometry args={[0.04, 7, 5]} /><meshStandardMaterial color="#704434" /></mesh>
    {farmer ? <group>
      <mesh position={[0, 1.79, -0.025]} scale={[1.05, 0.6, 1]}><sphereGeometry args={[0.21, 12, 8]} /><meshStandardMaterial map={scarf} roughness={1} /></mesh>
      {[-1, 1].map(side => <mesh key={side} position={[side * 0.18, 1.53, -0.07]} rotation={[0, 0, side * 0.12]} scale={[0.3, 1, 0.6]}><sphereGeometry args={[0.21, 10, 6]} /><meshStandardMaterial map={scarf} /></mesh>)}
      <mesh position={[0, 1.52, 0.1]} scale={[1, 0.6, 0.5]}><sphereGeometry args={[0.14, 10, 8]} /><meshStandardMaterial color="#6C6259" /></mesh>
      <group position={[0, 0.94, 0.37]}><Basket3D limes count={6} /></group>
    </group> : <group>
      <mesh position={[0, 1.79, -0.025]} scale={[1, 0.6, 1]}><sphereGeometry args={[0.18, 12, 8]} /><meshStandardMaterial color="#352C21" /></mesh>
      <group position={[playerOutfit ? -0.66 : -0.38, 0.65, 0.05]} scale={0.8}><Basket3D count={dates} /></group>
      {limes > 0 ? <group position={[playerOutfit ? 0.66 : 0.38, 0.65, 0.05]} scale={0.7}><Basket3D limes count={limes} /></group> : null}
    </group>}
  </group>;
}

export type NakhoolPalette = {
  trunk: string;
  band: string;
  face: string;
  eye: string;
  feet: string;
  mouth: string;
  crown: string;
};

const DEFAULT_NAKHOOL_PALETTE: NakhoolPalette = {
  trunk: '#8A5A32',
  band: '#B8884B',
  face: '#FFE9B9',
  eye: '#33271E',
  feet: '#68452F',
  mouth: '#A46136',
  crown: '#477D3B',
};

const WELCOME_NAKHOOL_SMILE = (() => {
  const shape = new THREE.Shape();
  shape.moveTo(-0.07, 0.015);
  shape.quadraticCurveTo(0, -0.005, 0.07, 0.015);
  shape.quadraticCurveTo(0.062, -0.06, 0, -0.07);
  shape.quadraticCurveTo(-0.062, -0.06, -0.07, 0.015);
  return shape;
})();

export function Nakhool3D({ walking, pose = 'idle', palette = DEFAULT_NAKHOOL_PALETTE, welcomeFace = false }: { walking: boolean; pose?: 'idle' | 'point' | 'celebrate' | 'discover' | 'wave'; palette?: NakhoolPalette; welcomeFace?: boolean }) {
  const root = useRef<THREE.Group>(null);
  const leftFoot = useRef<THREE.Group>(null), rightFoot = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const crown = useMemo(() => makePalmCrown({ faceFrame: welcomeFace }), [welcomeFace]);
  useEffect(() => () => crown.dispose(), [crown]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (root.current) root.current.position.y = pose === 'celebrate' ? Math.abs(Math.sin(t * 5)) * 0.22 : walking ? Math.abs(Math.sin(t * 9)) * 0.08 : Math.sin(t * 2) * 0.015;
    if (leftFoot.current) leftFoot.current.rotation.x = walking ? Math.sin(t * 9) * 0.65 : 0;
    if (rightFoot.current) rightFoot.current.rotation.x = walking ? -Math.sin(t * 9) * 0.65 : 0;
    if (arm.current) arm.current.rotation.z = pose === 'wave' ? 2.1 + Math.sin(t * 4.1) * 0.18 : pose === 'celebrate' ? -1.4 + Math.sin(t * 6) * 0.25 : pose === 'point' || pose === 'discover' ? -1.05 : -0.2;
  });
  return <group ref={root}>
    {welcomeFace ? <pointLight position={[0, 0.65, 0.55]} intensity={0.55} color="#FFF2D8" distance={3} decay={2} /> : null}
    <GroundShadow size={0.7} />
    <mesh position={[0, 0.49, 0]}><capsuleGeometry args={[0.22, 0.36, 5, 10]} /><meshStandardMaterial color={palette.trunk} roughness={0.8} /></mesh>
    {[0.3, 0.47, 0.64].map(y => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.22, 0.018, 4, 10]} /><meshStandardMaterial color={palette.band} /></mesh>)}
    <mesh position={[0, 0.59, 0.19]} scale={[1, 1.2, 0.3]}><sphereGeometry args={[0.16, 12, 8]} /><meshStandardMaterial color={palette.face} /></mesh>
     {[-1, 1].map(side => <group key={side}>
       <mesh position={[side * (welcomeFace ? 0.068 : 0.06), welcomeFace ? 0.65 : 0.63, welcomeFace ? 0.248 : 0.239]}>
         <sphereGeometry args={[welcomeFace ? 0.031 : 0.023, welcomeFace ? 12 : 7, welcomeFace ? 8 : 5]} />
         <meshStandardMaterial color={palette.eye} roughness={0.55} />
       </mesh>
       {welcomeFace ? <mesh position={[side * 0.068 - 0.008, 0.661, 0.274]}>
         <sphereGeometry args={[0.008, 8, 6]} />
         <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
       </mesh> : null}
       <group ref={side < 0 ? leftFoot : rightFoot} position={[side * 0.14, 0.16, 0]}><mesh position={[0, -0.06, 0.03]} scale={[1, 0.7, 1.5]}><sphereGeometry args={[0.1, 8, 6]} /><meshStandardMaterial color={palette.feet} /></mesh></group>
        <group ref={pose === 'wave' ? (side > 0 ? arm : undefined) : (side < 0 ? arm : undefined)} position={[side * 0.25, 0.53, 0]} rotation={[0, 0, side * -0.2]}><mesh position={[0, -0.13, 0]}><capsuleGeometry args={[0.04, 0.2, 4, 6]} /><meshStandardMaterial color={palette.trunk} /></mesh></group>
    </group>)}
    {welcomeFace ? [-1, 1].map(side => <mesh key={`cheek-${side}`} position={[side * 0.105, 0.55, 0.246]} scale={[1, 0.68, 0.25]}>
      <sphereGeometry args={[0.02, 10, 8]} />
      <meshStandardMaterial color="#E89A72" transparent opacity={0.32} depthWrite={false} roughness={1} />
    </mesh>) : null}
    {welcomeFace ? <>
      <mesh position={[0, 0.515, 0.252]}>
        <shapeGeometry args={[WELCOME_NAKHOOL_SMILE, 12]} />
        <meshStandardMaterial color={palette.mouth} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.48, 0.258]} scale={[1.25, 0.45, 0.25]}>
        <sphereGeometry args={[0.028, 12, 8]} />
        <meshStandardMaterial color="#D86B61" roughness={0.8} />
      </mesh>
    </> : <mesh position={[0, 0.54, 0.235]} scale={[1.2, 0.2, 0.3]}>
      <sphereGeometry args={[0.045, 8, 5]} />
      <meshStandardMaterial color={palette.mouth} />
    </mesh>}
    <mesh geometry={crown} position={[0, 0.83, 0]} scale={0.22}><meshStandardMaterial color={palette.crown} side={THREE.DoubleSide} /></mesh>
  </group>;
}
