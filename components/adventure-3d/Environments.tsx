import React, { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@/components/oasis-3d/runtime';
import { Basket3D, Palm3D, PalmFoliageColors } from '@/components/oasis-3d/models';
import { makeTexture } from '@/components/oasis-3d/materials';
import { BISHT_DESIGNS, BishtDesign, DesignMotif, PackagingStyle } from '@/constants/adventure';
import { OUTDOOR_GATE_Z, QARAH_BOOK, QARAH_ROCKS, WORLD_NODES, WorldKey } from '@/constants/adventure3dLayout';
import { Bottle3D } from './Bottle3D';
import { FactoryEntrance } from './FactoryEntrance';
import { QarahBookSign } from './QarahBookSign';
import { HarahPreview, JawathaPreview } from './NewStagesPreview';
import { FarmsPreview } from './ExpansionPreview';
import { SkyDome, SkyPreset } from './SkyDome';
import { applySurfaceDetail } from '@/components/rendering/surfaceDetail';
import { Bunting, FloorGuide, ScatterArea, Shrubs } from './Decor';
import { MarketEntrance } from './MarketEntrance';
import { UqairEnvironment } from './UqairEnvironment';
import {
  Kit, Merged, V3, addLattice, addPalaceWindow, addTimberCeiling, archPanelGeometry, archWallGeometry, latheGeometry, rockGeometry, useMerged, useWeathered, WeatherOptions,
} from './Architecture';

type BottleSpec = { packaging: PackagingStyle; motif: DesignMotif; bishtDesign: BishtDesign | null };
export interface StageEnvironmentProps {
  stage: WorldKey; completed: string[]; process: number; bottle: BottleSpec;
  placed: string[]; layout: string | null; selected: string | null; nearbyId?: string | null; sailing?: boolean; decoration?: string | null; skyPreset?: SkyPreset; captureFocus?: boolean; disableLights?: boolean;
}

/* ---------------- shared ---------------- */

const LIGHTS: Record<WorldKey, { sky: string; ground: string; hemi: number; sun: string; sunI: number; sunPos: V3 }> = {
  qarah: { sky: '#FFF0D6', ground: '#A9784A', hemi: 1.7, sun: '#FFE0A8', sunI: 2.6, sunPos: [-8, 14, 6] },
  palace: { sky: '#EAF2F6', ground: '#B9A588', hemi: 1.8, sun: '#FFF1D6', sunI: 2.4, sunPos: [7, 15, 8] },
  market: { sky: '#65B5F7', ground: '#B9A28A', hemi: 1.45, sun: '#FFE1B2', sunI: 1.9, sunPos: [-7, 15, 8] },
  uqair: { sky: '#8FBCE1', ground: '#9A7A55', hemi: 1.25, sun: '#FFE5BF', sunI: 2.1, sunPos: [-7, 15, 7] },
  factory: { sky: '#65B5F7', ground: '#B9A28A', hemi: 1.45, sun: '#FFE1B2', sunI: 1.9, sunPos: [6, 16, 7] },
  exhibition: { sky: '#65B5F7', ground: '#B99A70', hemi: 1.7, sun: '#FFE1B2', sunI: 2, sunPos: [-6, 16, 8] },
  jawatha: { sky: '#BFDDF5', ground: '#A08560', hemi: 1.4, sun: '#FFEACB', sunI: 2.15, sunPos: [-10, 18, 9] },
  harah: { sky: '#BFDDF5', ground: '#A08560', hemi: 1.4, sun: '#FFEACB', sunI: 2.15, sunPos: [-10, 18, 9] },
  farms: { sky: '#BFDDF5', ground: '#A08560', hemi: 1.4, sun: '#FFEACB', sunI: 2.15, sunPos: [-10, 18, 9] },
};

export type QarahFinish = 'current' | 'proposed';
export type Finish = QarahFinish;
/**
 * Approved stylized-realism finish is now the gameplay default ('proposed'). 'current' is kept
 * kept for the original look.
 */
const FinishContext = createContext<Finish>('proposed');
export const FinishProvider = FinishContext.Provider;
const useFinish = () => useContext(FinishContext);

/** Stylized-realism lighting: warm, slightly lower sun; cooler, dimmer sky fill so shade reads cool. */
const PROPOSED_LIGHTS: Record<WorldKey, { sky: string; ground: string; hemi: number; sun: string; sunI: number; sunPos: V3 }> = {
  // Update 1: less flat sky fill and a stronger, lower sun so forms, arches and characters read with
  // clear light and shade; each stage keeps its own time of day.
  qarah: { sky: '#B7D3EA', ground: '#A98257', hemi: 1.05, sun: '#FFD9A8', sunI: 3.0, sunPos: [-11, 11, 7] },
  palace: { sky: '#B5D2EA', ground: '#9C8466', hemi: 1.08, sun: '#FFE6C0', sunI: 3.0, sunPos: [9, 13, 9] },
  market: { sky: '#9CC8F0', ground: '#A99384', hemi: 1.25, sun: '#FFE2B6', sunI: 2.4, sunPos: [-7, 15, 8] },
  uqair: { sky: '#AED3F0', ground: '#9D825E', hemi: 1.05, sun: '#FFF0D6', sunI: 3.0, sunPos: [-9, 13, 6] },
  factory: { sky: '#D8E6F2', ground: '#A99384', hemi: 1.35, sun: '#FFF1DE', sunI: 2.1, sunPos: [6, 16, 7] },
  exhibition: { sky: '#F5E7D2', ground: '#98724D', hemi: 1.55, sun: '#FFE0AA', sunI: 1.95, sunPos: [-6, 16, 8] },
  jawatha: { sky: '#AFD2F0', ground: '#9C8A62', hemi: 1.05, sun: '#FFEACB', sunI: 3.0, sunPos: [-10, 14, 9] },
  harah: { sky: '#AFD2F0', ground: '#8E9A5E', hemi: 1.05, sun: '#FFF0D2', sunI: 3.0, sunPos: [-10, 14, 9] },
  farms: { sky: '#AFD2F0', ground: '#8E9A5E', hemi: 1.05, sun: '#FFF0D2', sunI: 3.0, sunPos: [-10, 14, 9] },
};
/** Outdoor stages get a light horizon haze for depth (covered souk, factory and hall stay clear). */
const STAGE_FOG: Partial<Record<WorldKey, [string, number, number]>> = {
  qarah: ['#D9E4EC', 26, 90], palace: ['#D6E5F1', 30, 95], uqair: ['#D3E6F4', 34, 110], jawatha: ['#D6E7F3', 30, 95], harah: ['#D6E7F3', 30, 95], farms: ['#D6E7F3', 30, 95],
};

/** Per-stage surface weathering for merged architecture (vertex colour only, no extra geometry). */
const WEATHER: Record<'palace' | 'souk' | 'factory' | 'hall', WeatherOptions> = {
  palace: { grade: 0.05, tint: '#F0E3CB', mottle: 0.045, grime: 0.1 },
  souk: { grade: 0.02, tint: '#F3D2AA', mottle: 0.025, grime: 0.06, sootFrom: 4.2, soot: 0.1 },
  factory: { grade: 0.05, tint: '#F1DFC3', mottle: 0.025, grime: 0.06 },
  hall: { grade: 0.08, tint: '#D9C3A0', mottle: 0.025, grime: 0.06 },
};

/** Merged mesh that receives the weathering pass only in the proposed finish. */
function Surface({ geometry, weather, ...rest }: { geometry: THREE.BufferGeometry; weather: WeatherOptions; roughness?: number; metalness?: number }) {
  const finish = useFinish();
  const geo = useWeathered(geometry, finish === 'proposed' ? weather : null);
  return <Merged geometry={geo} {...rest} />;
}

/** Mottled floor/sand DataTexture: one 128px texture per mounted ground, mobile-safe. */
function makeFloorTexture(base: [number, number, number], ripple: number, repeat: number) {
  const size = 128, data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const rip = Math.sin((x * 0.32 + Math.sin(y * 0.11) * 3)) * ripple;
    const mott = Math.sin(x * 0.07 + y * 0.05) * 6 + Math.sin(x * 0.13 - y * 0.09) * 4;
    const s0 = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, grain = (s0 - Math.floor(s0)) * 14 - 7;
    const v = rip + mott + grain, i = (y * size + x) * 4;
    data[i] = Math.max(0, Math.min(255, base[0] + v)); data[i + 1] = Math.max(0, Math.min(255, base[1] + v * 0.95)); data[i + 2] = Math.max(0, Math.min(255, base[2] + v * 0.8)); data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(repeat, repeat); t.needsUpdate = true;
  return t;
}

/** Ground that keeps the original look in 'current' and gains a mottled texture in 'proposed'. */
function StageGround({ color, sand = false, proposed, ripple = 0, repeat = 14 }: { color: string; sand?: boolean; proposed: string; ripple?: number; repeat?: number }) {
  const finish = useFinish();
  const tex = useMemo(() => (finish === 'proposed' ? makeFloorTexture([214, 192, 156], ripple, repeat) : null), [finish, ripple, repeat]);
  useEffect(() => () => tex?.dispose(), [tex]);
  const mat = useMemo(() => applySurfaceDetail(new THREE.MeshStandardMaterial({ color: proposed, map: tex, roughness: 1 }), { scale: 0.9, strength: 0.3, occlusion: 0 }), [proposed, tex]);
  useEffect(() => () => mat.dispose(), [mat]);
  if (finish !== 'proposed') return <Ground color={color} sand={sand} />;
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -3]} receiveShadow material={mat}>
    <planeGeometry args={[60, 64]} />
  </mesh>;
}

function StageLights({ stage, finish: forced }: { stage: WorldKey; finish?: QarahFinish }) {
  const ctx = useFinish();
  const finish = forced ?? ctx;
  const L = finish === 'proposed' ? PROPOSED_LIGHTS[stage] : LIGHTS[stage];
  const sun = useRef<THREE.DirectionalLight>(null);
  const { scene } = useThree();
  useEffect(() => {
    const f = finish === 'proposed' ? STAGE_FOG[stage] : undefined;
    if (!f) return;
    const prev = scene.fog;
    scene.fog = new THREE.Fog(f[0], f[1], f[2]);
    return () => { scene.fog = prev; };
  }, [scene, stage, finish]);
  useEffect(() => {
    const s = sun.current; if (!s) return;
    const cam = s.shadow.camera as THREE.OrthographicCamera;
    cam.left = -15; cam.right = 15; cam.top = 18; cam.bottom = -18; cam.near = 1; cam.far = 45; cam.updateProjectionMatrix();
    s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0015; s.shadow.normalBias = 0.04;
    s.target.position.set(0, 0, -3); s.target.updateMatrixWorld();
  }, []);
  return <group>
    <hemisphereLight args={[L.sky, L.ground, L.hemi]} />
    <directionalLight ref={sun} position={[L.sunPos[0], L.sunPos[1], L.sunPos[2] - 3]} intensity={L.sunI} color={L.sun} castShadow />
  </group>;
}

function Ground({ color, sand = false }: { color: string; sand?: boolean }) {
  const tex = useMemo(() => (sand ? makeTexture('sand') : null), [sand]);
  useEffect(() => () => tex?.dispose(), [tex]);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -3]} receiveShadow>
    <planeGeometry args={[60, 64]} /><meshStandardMaterial color={color} map={tex} roughness={1} />
  </mesh>;
}

function SelectionRing({ stage, selected }: { stage: WorldKey; selected: string | null }) {
  const ref = useRef<THREE.Group>(null);
  const node = WORLD_NODES[stage].find(n => n.id === selected);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.y = clock.elapsedTime * 0.8;
    const s = 1 + Math.sin(clock.elapsedTime * 3) * 0.05; ref.current.scale.set(s, 1, s);
  });
  if (!node) return null;
  return <group ref={ref} position={[node.x, 0.04, node.z]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.85, 1.0, 40]} /><meshBasicMaterial color="#F2C35B" transparent opacity={0.85} toneMapped={false} depthWrite={false} /></mesh>
    {[0, 1, 2, 3].map(i => <mesh key={i} position={[Math.sin(i * Math.PI / 2) * 1.18, 0, Math.cos(i * Math.PI / 2) * 1.18]} rotation={[-Math.PI / 2, 0, i * Math.PI / 2 + Math.PI / 4]}>
      <planeGeometry args={[0.16, 0.16]} /><meshBasicMaterial color="#F2C35B" toneMapped={false} />
    </mesh>)}
  </group>;
}

/** Gold relief medallion revealed when a clue / station is completed. */
function GoldPlaque({ position, rotY = 0, scale = 1 }: { position: V3; rotY?: number; scale?: number }) {
  const geo = useMemo(() => archPanelGeometry(0.7, 1, 0.06, true), []);
  useEffect(() => () => geo.dispose(), [geo]);
  return <group position={position} rotation={[0, rotY, 0]} scale={scale}>
    <mesh geometry={geo} castShadow><meshStandardMaterial color="#C9A24E" metalness={0.75} roughness={0.3} emissive="#5A3A0A" emissiveIntensity={0.4} /></mesh>
    {[0, 1, 2].map(i => <mesh key={i} position={[0, 0.25 + i * 0.13, 0.04]}><boxGeometry args={[0.46 - i * 0.08, 0.035, 0.02]} /><meshStandardMaterial color="#7A4A22" /></mesh>)}
  </group>;
}

/** Blank signboard (Arabic text is overlaid by the native layer). */
function addSign(k: Kit, p: V3, w: number, rotY = 0, board = '#5B3820', trim = '#C9A24E') {
  k.at(p, rotY, () => {
    k.box(w, 0.55, 0.08, board, [0, 0, 0]);
    k.box(w + 0.1, 0.05, 0.1, trim, [0, 0.29, 0]); k.box(w + 0.1, 0.05, 0.1, trim, [0, -0.29, 0]);
  });
}

/* ---------------- Qarah ---------------- */

/** Review-only ground: rippled, mottled sand DataTexture (mobile-safe, no shaders). */
function makeQarahSand() {
  const size = 128, data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const ripple = Math.sin((x * 0.32 + Math.sin(y * 0.11) * 3)) * 7;
    const mott = Math.sin(x * 0.07 + y * 0.05) * 6 + Math.sin(x * 0.13 - y * 0.09) * 4;
    const s0 = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, grain = (s0 - Math.floor(s0)) * 14 - 7;
    const v = ripple + mott + grain, i = (y * size + x) * 4;
    data[i] = Math.max(0, Math.min(255, 211 + v)); data[i + 1] = Math.max(0, Math.min(255, 198 + v * 0.95)); data[i + 2] = Math.max(0, Math.min(255, 179 + v * 0.8)); data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(14, 14); t.needsUpdate = true;
  return t;
}
/** Pale irregular flagstones like the lit walkway through the Al-Qarah caves. */
function makeFlagstones() {
  const size = 128, data = new Uint8Array(size * size * 4), cell = 32;
  const pts: [number, number, number][] = [];
  for (let gy = -1; gy <= size / cell; gy++) for (let gx = -1; gx <= size / cell; gx++) {
    const h1 = Math.sin(gx * 127.1 + gy * 311.7) * 43758.5453, h2 = Math.sin(gx * 269.5 + gy * 183.3) * 43758.5453;
    pts.push([(gx + (h1 - Math.floor(h1))) * cell, (gy + (h2 - Math.floor(h2))) * cell, (h1 - Math.floor(h1))]);
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let d1 = 1e9, d2 = 1e9, tone = 0;
    for (const [px, py, t] of pts) {
      const dx = Math.min(Math.abs(x - px), size - Math.abs(x - px)), dy = Math.min(Math.abs(y - py), size - Math.abs(y - py));
      const d = Math.hypot(dx, dy);
      if (d < d1) { d2 = d1; d1 = d; tone = t; } else if (d < d2) d2 = d;
    }
    const seam = d2 - d1 < 1.6;
    const g0 = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, grain = (g0 - Math.floor(g0)) * 10 - 5;
    const v = seam ? -46 : (tone - 0.5) * 18 + grain;
    const i = (y * size + x) * 4;
    data[i] = Math.max(0, Math.min(255, 226 + v)); data[i + 1] = Math.max(0, Math.min(255, 219 + v)); data[i + 2] = Math.max(0, Math.min(255, 206 + v)); data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return t;
}
function FlagstonePath({ width, length, z }: { width: number; length: number; z: number }) {
  const tex = useMemo(() => { const t = makeFlagstones(); t.repeat.set(width / 2.2, length / 2.2); return t; }, [width, length]);
  useEffect(() => () => tex.dispose(), [tex]);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, z]} receiveShadow>
    <planeGeometry args={[width, length]} /><meshStandardMaterial map={tex} roughness={0.9} />
  </mesh>;
}

function ProposedGround() {
  const tex = useMemo(() => makeQarahSand(), []);
  useEffect(() => () => tex.dispose(), [tex]);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -3]} receiveShadow>
    <planeGeometry args={[60, 64]} /><meshStandardMaterial color="#D8CCB3" map={tex} roughness={1} />
  </mesh>;
}

/** Shrub bands along the plateau edges (outside the walking area and the puzzle rocks). */
const QARAH_SHRUBS: ScatterArea[] = [
  { x0: -11.6, x1: -10.2, z0: -16, z1: 16, count: 26, avoid: [{ x: -10.4, z: 5, r: 3.2 }] }, { x0: 10.2, x1: 11.6, z0: -16, z1: 16, count: 26, avoid: [{ x: 9.8, z: -2, r: 3 }] },
  { x0: -9, x1: 9, z0: 17.2, z1: 18.4, count: 14 },
];

function QarahWorld({
  completed,
  finish = 'current',
  palmFoliageColors,
  shrubColors,
  palmHeightFactor = 1,
  palmCrownScale = 1,
}: {
  completed: string[];
  finish?: QarahFinish;
  palmFoliageColors?: PalmFoliageColors;
  shrubColors?: readonly string[];
  palmHeightFactor?: number;
  palmCrownScale?: number;
}) {
  const pr = finish === 'proposed';
  const rock = (seed: number, h: number, r: number, cap?: number) => rockGeometry(seed, h, r, cap ?? r * 0.94, finish);
  const rocks = useMerged(k => {
    const rockGeometry = rock;
    QARAH_ROCKS.forEach(r => k.add(rockGeometry(r.seed, r.h, r.r), '#FFFFFF', [r.x, 0, r.z], [0, r.seed, 0]));
    // A discontinuous eroded rim frames the walkable valley without entering its bounds.
    const rim: [number, number, number, number, number][] = [
      [-15.4, 12.6, 8.4, 1.7, 2.3], [-15.1, 6.4, 9.2, 1.8, 2.5], [-15.7, -0.2, 7.4, 1.6, 2.2],
      [-15.0, -7.2, 8.8, 1.8, 2.5], [-15.5, -14.7, 7.2, 1.6, 2.25],
      [15.4, 11.8, 8.6, 1.7, 2.4], [15.1, 5.6, 7.8, 1.6, 2.2], [15.7, -1.6, 9.4, 1.9, 2.6],
      [15.2, -8.7, 7.3, 1.55, 2.2], [15.5, -15.2, 8.5, 1.75, 2.45],
    ];
    rim.forEach(([x, z, h, r, cap], i) => k.add(
      rockGeometry(40 + i, h, r, Math.min(cap, r * 0.94)), '#FFFFFF', [x, 0, z], [0, Math.sin(i * 1.7) * 0.18, 0],
      [1 + (i % 2) * 0.08, 1, 1.08 + (i % 3) * 0.12],
    ));
    // Broken distant escarpment and palms echo the oasis visible beyond the real rock outcrops.
    for (let i = 0; i < 11; i++) {
      const x = -18 + i * 3.6, z = -23 + Math.sin(i * 1.8) * 0.8;
      const radius = 1.8 + (i % 3) * 0.16;
      k.add(rockGeometry(80 + i, 6.8 + (i % 4) * 0.8, radius, radius * 0.94), '#FFFFFF',
        [x, 0, z], [0, Math.sin(i * 2.1) * 0.18, 0], [1.25, 1, 1.12]);
    }
    // Echo cave: low-poly eroded arch, irregular shoulder rocks, and overhead slab.
    const arch = new THREE.TorusGeometry(1.9, 0.78, 6, 12, Math.PI);
    k.add(arch, pr ? '#B8AA94' : '#CFA060', [-9.4, 0, 5], [0, Math.PI / 2, 0], [1.05, 1.3, 1.05]);
    k.add(rockGeometry(21, 3.2, 0.8, 0.95), '#FFFFFF', [-9.3, 0, 3.1]);
    k.add(rockGeometry(22, 3.4, 0.8, 0.95), '#FFFFFF', [-9.3, 0, 6.9]);
    k.add(rockGeometry(23, 4.4, 1.2, 1.4), '#FFFFFF', [-11.1, 0, 5], [0, 0.3, 0], [0.7, 1, 1.6]);
    k.add(new THREE.DodecahedronGeometry(1, 0), pr ? '#B8A58A' : '#C4A47A', [-9.35, 3.22, 5], [0, 0.18, 0], [1.45, 0.58, 1.2]);
    [[-7.9, 4.3], [-8.1, 5.0], [-7.9, 5.7]].forEach(([x, z], i) => k.cyl(0.26, 0.3, 0.14 + i * 0.06, '#C8925A', [x, 0.07 + i * 0.03, z], [0, 0, 0], 9));
    // light slot: twin slabs, back block, polished sun stones
    k.add(rockGeometry(31, 5.6, 1.0, 1.1), '#FFFFFF', [8.4, 0, -0.4], [0, 0.2, 0], [0.62, 1, 0.92]);
    k.add(rockGeometry(32, 5.8, 1.0, 1.1), '#FFFFFF', [8.4, 0, -3.6], [0, -0.3, 0], [0.62, 1, 0.92]);
    k.add(rockGeometry(33, 6.2, 1.2, 1.3), '#FFFFFF', [10.8, 0, -2], [0, 0, 0], [0.65, 1, 1.5]);
    [[6.9, -1.0], [7.3, -2.0], [6.9, -3.0]].forEach(([x, z]) => k.cyl(0.24, 0.28, 0.12, '#E9D7B4', [x, 0.06, z], [0, 0, 0], 10));
    // shadow clock: gnomon + ring of hour stones
    k.add(rockGeometry(41, 3.1, 0.45, 0.5), '#FFFFFF', [-5, 0, -13.4]);
    for (let i = 0; i < 9; i++) { const a = -Math.PI * 0.1 + i * Math.PI / 8; k.box(0.32, 0.14, 0.22, '#D8B47C', [-5 + Math.cos(a) * 2.2, 0.07, -13.4 + Math.sin(a) * 2.2], [0, -a, 0]); }
    // pebbles & low ridges along the trodden path
    for (let i = 0; i < 40; i++) {
      const x = Math.sin(i * 7.3) * 10, z = 11 - i * 0.75;
      if (Math.abs(x) < 1.6) continue;
      k.add(new THREE.DodecahedronGeometry(0.12 + (i % 4) * 0.05, 0), pr ? (i % 3 ? '#A99B85' : '#C8BDA9') : i % 3 ? '#C99B60' : '#E2C796', [x, 0.05, z], [i, i * 2, 0]);
    }
  }, [finish]);
  const path = useMerged(k => {
    const g = new THREE.PlaneGeometry(2.6, 30); g.rotateX(-Math.PI / 2);
    k.add(g, pr ? '#D2B586' : '#CDA673', [0, 0.012, -3]);
    // Keep the route natural and sandy; painted dash marks made it read as a road.
  }, [finish]);
  const qPlants = useMerged(k => {
    const bushes: [number, number][] = [[-3.7, 2.8], [-4.1, -3.8], [-3.8, -7.6], [3.7, 3.2], [4.1, -4.1], [3.8, -7.8]];
    bushes.forEach(([x, z], i) => {
      for (let j = 0; j < 3; j++) k.add(new THREE.DodecahedronGeometry(0.48 + ((i + j) % 2) * 0.13, 0),
        (shrubColors ?? ['#6F7D54', '#839064', '#65744F'])[(i + j) % (shrubColors?.length ?? 3)],
        [x + (j - 1) * 0.42, 0.42 + (j % 2) * 0.1, z + Math.sin(j * 2 + i) * 0.28],
        [0, j * 0.7, 0], [1.25, 0.85, 0.92]);
    });
  }, [shrubColors]);
  const shaft = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (shaft.current) (shaft.current.material as THREE.MeshBasicMaterial).opacity = 0.18 + Math.sin(clock.elapsedTime * 1.4) * 0.05 + (completed.includes('light') ? 0.15 : 0); });
  return <group>
    {/* Update 1: desert shrubs along the edges of the plateau */}
    <Shrubs areas={QARAH_SHRUBS} tone="desert" seed={23} />
    {pr ? <ProposedGround /> : <Ground color="#D9C4A1" sand />}
    {pr ? <FlagstonePath width={3.2} length={30} z={-3} /> : <Merged geometry={path} />}
    <Merged geometry={rocks} roughness={0.95} />
    {pr ? <QarahExtras /> : null}
    <Merged geometry={qPlants} roughness={1} />
    <mesh ref={shaft} position={[8.0, 3.0, -2]} rotation={[0, 0, -0.45]}>
      <cylinderGeometry args={[0.25, 0.7, 6.5, 10, 1, true]} /><meshBasicMaterial color="#F5F2E8" transparent opacity={completed.includes('light') ? 0.36 : 0.16} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
    </mesh>
    {completed.includes('light') ? <mesh position={[6.6, 0.085, -2]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.72, 24]} /><meshBasicMaterial color="#F5F2E8" transparent opacity={0.55} toneMapped={false} depthWrite={false} /></mesh> : null}
    {/* shadow wedge rotates to the gnomon's "answer" */}
    <mesh position={[-5, 0.03, -13.4]} rotation={[-Math.PI / 2, 0, completed.includes('shadow') ? -0.2 : 0.9]}>
      <planeGeometry args={[0.35, 4]} /><meshBasicMaterial color="#6A4320" transparent opacity={0.28} depthWrite={false} />
    </mesh>
    {completed.includes('echo') ? <GoldPlaque position={[-10.4, 1.2, 5]} rotY={Math.PI / 2} /> : null}
    {completed.includes('light') ? <GoldPlaque position={[9.9, 1.2, -2]} rotY={-Math.PI / 2} /> : null}
    {completed.includes('shadow') ? <GoldPlaque position={[-5, 3.1, -13.05]} scale={0.6} /> : null}
    {[-5.2, 5.2].flatMap((x, side) => [-11.5, -17.2].map((z, depth) =>
      <group key={`qarah-grove-${side}-${depth}`} position={[x, 0, z]} scale={0.68}>
        <Palm3D height={(7.5 + depth * 0.5) * palmHeightFactor} seed={46 + side * 4 + depth} sway lush foliageColors={palmFoliageColors} crownScale={palmCrownScale} />
      </group>,
    ))}
    {[-8, -4, 0, 4, 8].map((x, i) => <group key={`qarah-rim-palm-${i}`} position={[x, 0, -22.4]} scale={0.8}>
      <Palm3D
        height={(7.2 + (i % 2) * 0.5) * (i === 2 && palmHeightFactor > 1 ? Math.min(palmHeightFactor, 1.2) : palmHeightFactor)}
        seed={40 + i}
        sway
        lush
        foliageColors={palmFoliageColors}
        crownScale={palmCrownScale}
      />
    </group>)}
  </group>;
}

/** Walkway lamps, the entrance book monument and the dense palm oasis seen beyond the rocks. */
function QarahExtras() {
  const lamps = useMerged(k => {
    for (let i = 0; i < 9; i++) {
      const z = 12 - i * 3.3;
      [-1, 1].forEach(s => {
        const x = s * 1.95;
        k.cyl(0.07, 0.08, 0.5, '#CDBB98', [x, 0.25, z + s * 0.6], [0, 0, 0], 10);
      });
    }
    // entrance monument: a tall bronze book standing open-spined on the walkway edge
    // Open book standing on its edge, spine in the middle, like the real "Land of Civilizations" monument.
    k.at([QARAH_BOOK.x, 0, QARAH_BOOK.z], QARAH_BOOK.yaw, () => {
      k.box(3.4, 2.1, 0.32, '#7C5D30', [0, 1.05, 0]);
      for (const side of [-1, 1]) k.box(0.1, 2.14, 0.38, '#5A4220', [0, 1.06, side * 0.02]);
      for (let j = 0; j < 7; j++) k.box(0.22, 0.05, 0.42, '#C9A24E', [0, 0.22 + j * 0.28, 0]);
    });
  }, []);
  const lampGlow = useMerged(k => {
    for (let i = 0; i < 9; i++) {
      const z = 12 - i * 3.3;
      [-1, 1].forEach(s => k.cyl(0.075, 0.075, 0.08, '#FFF4D6', [s * 1.95, 0.52, z + s * 0.6], [0, 0, 0], 10));
    }
  }, []);
  // A low green carpet of palm crowns fills the horizon like the oasis around the mountain.
  const oasis = useMerged(k => {
    for (let i = 0; i < 140; i++) {
      const x = -34 + (i % 20) * 3.6 + Math.sin(i * 7.1) * 1.2;
      const z = -28 - Math.floor(i / 20) * 3.2 + Math.cos(i * 3.3) * 1.1;
      const y = 3.2 + Math.sin(i * 1.7) * 0.6;
      k.cyl(0.18, 0.25, y, '#7A5232', [x, y / 2, z], [0, 0, 0], 5);
      k.add(new THREE.DodecahedronGeometry(1.3 + (i % 3) * 0.2, 0), i % 2 ? '#4E8A33' : '#3E7A2C', [x, y + 0.2, z], [0, i, 0], [1.2, 0.45, 1.2]);
    }
  }, []);
  return <group>
    <QarahBookSign />
    <Merged geometry={lamps} roughness={0.7} />
    <Merged geometry={lampGlow} glow />
    <Merged geometry={oasis} roughness={1} />
  </group>;
}

/* ---------------- Ibrahim Palace ---------------- */

// Update 1: warm Al-Ahsa lime-plaster cream (palette #F0DCC0) instead of grey-white
const PLASTER = '#EFE3CC', SHADE = '#DDCEB3', TIMBER = '#74573B';

/** Planter palms lining the palace approach (colliders in constants/adventure3dLayout.ts). */
const PALACE_PLANTERS: [number, number][] = [[-3.6, 7.6], [3.6, 7.6], [-3.6, 11.6], [3.6, 11.6], [-3.6, 15.6], [3.6, 15.6]];

function PalaceWorld({ completed, captureFocus = false }: { completed: string[]; captureFocus?: boolean }) {
  const walls = useMerged(k => {
    const mx = (x: number) => x + (captureFocus ? 3 : 0);
    const domeX = mx(-9.7);
    const minaretX = (x: number) => x;
    // --- Al-Quba mosque: white arcade, dome, slender minaret ---
    k.add(archWallGeometry(6, 3.2, 0.35, [-2.1, -0.7, 0.7, 2.1].map(x => ({ x, w: 1.05, h: 2.45 }))), PLASTER, [mx(-7.05), 0, 7], [0, Math.PI / 2, 0]);
    k.box(3.8, 3.6, 6, SHADE, [mx(-9.7), 1.8, 7]);
    k.box(1.0, 0.25, 6.1, PLASTER, [mx(-7.4), 3.1, 7]);
    for (let i = 0; i < 12; i++) k.box(0.22, 0.3, 0.22, PLASTER, [mx(-7.05), 3.35, 4.2 + i * 0.51]);
    // raised drum + tall white plaster dome (reference: broad, slightly pointed, finial) so it clears the gate
    k.cyl(1.95, 2.0, 1.5, PLASTER, [domeX, 4.35, 7], [0, 0, 0], 28);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; k.at([domeX + Math.sin(a) * 1.97, 4.1, 7 + Math.cos(a) * 1.97], a, () => k.add(archPanelGeometry(0.34, 0.75, 0.05), '#6E5440', [0, 0, 0])); }
    // broad, slightly flattened hemispherical dome like the Al-Quba mosque photo
    k.add(latheGeometry([[0.001, 0], [2.1, 0], [2.08, 0.4], [1.96, 0.85], [1.72, 1.3], [1.36, 1.68], [0.9, 1.94], [0.45, 2.06], [0.001, 2.1]], 32), '#EEE9DE', [domeX, 5.1, 7]);
    k.cyl(0.04, 0.04, 0.35, '#5E7A4A', [domeX, 7.35, 7], [0, 0, 0], 6); k.sphere(0.09, '#5E7A4A', [domeX, 7.55, 7], 1, 8);
    // small corner domelets
    [[-8.1, 4.5], [-8.1, 9.5]].forEach(([x, z]) => k.add(new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#F8F4EC', [mx(x), 3.6, z]));
    // tall slim minaret: white shaft, carved honey band, dark timber gallery, white spire
    k.cyl(0.42, 0.52, 8.2, PLASTER, [minaretX(-10.6), 4.1, 10.9], [0, 0, 0], 18);
    k.cyl(0.56, 0.44, 0.7, '#B6A98F', [minaretX(-10.6), 8.45, 10.9], [0, 0, 0], 18);
    k.cyl(0.68, 0.68, 0.12, '#5A3A22', [minaretX(-10.6), 8.85, 10.9], [0, 0, 0], 18);
    k.cyl(0.62, 0.62, 0.95, '#6B4426', [minaretX(-10.6), 9.35, 10.9], [0, 0, 0], 18, true);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; k.box(0.06, 0.95, 0.06, '#3E2816', [minaretX(-10.6 + Math.sin(a) * 0.63), 9.35, 10.9 + Math.cos(a) * 0.63]); }
    k.cyl(0.7, 0.7, 0.1, '#5A3A22', [minaretX(-10.6), 9.85, 10.9], [0, 0, 0], 18);
    k.cyl(0.36, 0.38, 0.9, PLASTER, [minaretX(-10.6), 10.35, 10.9], [0, 0, 0], 14);
    k.add(latheGeometry([[0.001, 0], [0.38, 0], [0.34, 0.5], [0.2, 1.1], [0.04, 1.5], [0.001, 1.55]], 14), '#EFE3C8', [minaretX(-10.6), 10.8, 10.9]);
    k.sphere(0.07, '#7A5A34', [minaretX(-10.6), 12.4, 10.9], 1, 6);
    // --- front gate pavilion (two-level, three upper arches, timber canopy) ---
    k.add(archWallGeometry(6.6, 3.9, 0.5, [{ x: 0, w: 3.2, h: 3.6 }]), PLASTER, [0, 0, 4.0]);
    k.add(archWallGeometry(6.6, 3.9, 0.4, [{ x: 0, w: 3.2, h: 3.6 }]), SHADE, [0, 0, 2.8]);
    k.box(6.6, 0.25, 1.6, PLASTER, [0, 3.95, 3.4]);
    k.add(archWallGeometry(7.4, 2.7, 0.35, [-2.3, 0, 2.3].map(x => ({ x, w: 1.75, h: 2.25 }))), PLASTER, [0, 4.05, 3.95]);
    k.box(7.4, 2.7, 0.3, SHADE, [0, 5.4, 2.6]);
    [-3.1, -2.6, -1.55, 1.55, 2.6, 3.1].forEach(x => k.at([x, 5.55, 2.77], 0, () => addLattice(k)));
    // Side walls with crenellations. The capture keeps only the short gate shoulders.
    if (captureFocus) {
      [-4.2, -3.8, 3.8, 4.2].forEach(x => k.add(new THREE.CylinderGeometry(0.18, 0.22, 0.45, 6), PLASTER, [x, 4.2, 3.4]));
    } else {
      k.box(5.0, 4.0, 0.6, PLASTER, [-4.5, 2.0, 3.4]); k.box(8.8, 4.0, 0.6, PLASTER, [7.6, 2.0, 3.4]);
      for (let x = -6.8; x < 12; x += 0.8) if (Math.abs(x) > 3.6) k.add(new THREE.CylinderGeometry(0.18, 0.22, 0.45, 6), PLASTER, [x, 4.2, 3.4]);
    }
    // flanking stair ramps (stepped)
    [-1, 1].forEach(s => { for (let i = 0; i < 7; i++) k.box(0.42, 0.3 + i * 0.32, 1.1, i % 2 ? PLASTER : SHADE, [s * (6.0 - i * 0.42), (0.3 + i * 0.32) / 2, 4.75]); });
    if (!captureFocus) {
      // --- courtyard well ---
      k.cyl(0.62, 0.68, 0.85, PLASTER, [-5, 0.42, -0.6], [0, 0, 0], 18);
      k.cyl(0.48, 0.48, 0.05, '#2E3B3A', [-5, 0.83, -0.6], [0, 0, 0], 16);
      [-1, 1].forEach(s => k.box(0.12, 1.5, 0.12, TIMBER, [-5 + s * 0.55, 1.4, -0.6]));
      k.beam([-5.65, 2.1, -0.6], [-4.35, 2.1, -0.6], 0.06, TIMBER); k.cyl(0.14, 0.14, 0.08, '#6C3E1E', [-5, 2.0, -0.6], [0, 0, Math.PI / 2]);
      // --- long timber-roof colonnade (east) ---
      const bays = [-1.2, -3.6, -6, -8.4, -10.8];
      k.add(archWallGeometry(12.2, 5.4, 0.4, bays.map(z => ({ x: -z, w: 2.0, h: 3.7 }))), PLASTER, [2.6, 0, -6], [0, -Math.PI / 2, 0]);
      [0, -2.4, -4.8, -7.2, -9.6, -12].forEach(z => {
        k.cyl(0.24, 0.28, 2.75, '#F8F3EA', [2.95, 1.37, z], [0, 0, 0], 12); k.box(0.62, 0.22, 0.62, SHADE, [2.95, 0.11, z]); k.box(0.56, 0.16, 0.56, PLASTER, [2.95, 2.8, z]);
        k.add(archWallGeometry(6.0, 5.4, 0.3, [{ x: 0, w: 5.1, h: 4.65 }]), PLASTER, [5.6, 0, z]);
      });
      k.box(0.4, 5.4, 12.4, PLASTER, [8.6, 2.7, -6]);
      bays.forEach(z => k.at([8.38, 0.9, z], -Math.PI / 2, () => addPalaceWindow(k, 0.85, 1.55)));
      k.box(6.0, 5.4, 0.4, PLASTER, [5.6, 2.7, -12.2]);
      k.at([0, 0, 0], 0, () => addTimberCeiling(k, 2.7, 8.5, 0.1, -12.1, 5.32, 0.36));
      // --- west blind arcade wall ---
      k.add(archWallGeometry(14, 4.6, 0.3, [-5.4, -2.7, 0, 2.7, 5.4].map(x => ({ x, w: 1.9, h: 3.2 }))), PLASTER, [-10.75, 0, -5.5], [0, Math.PI / 2, 0]);
      k.box(0.5, 4.6, 14, SHADE, [-11.3, 2.3, -5.5]);
      // --- the windows room (back) ---
      k.add(archWallGeometry(7.6, 5.4, 0.45, [{ x: 0, w: 2.4, h: 3.5 }]), PLASTER, [0, 0, -12.6]);
      [-1, 1].forEach(s => k.box(0.45, 5.4, 6.4, PLASTER, [s * 3.6, 2.7, -15.8]));
      k.box(7.6, 5.4, 0.4, '#F7EEE4', [0, 2.7, -18.95]);
      [-1.3, 1.3].forEach(x => k.at([x, 0.9, -18.74], 0, () => addPalaceWindow(k, 1.0, 1.9)));
      k.at([-3.36, 0.9, -16], Math.PI / 2, () => k.add(archPanelGeometry(0.8, 1.8, 0.06), '#E4D3BC', [0, 0, 0]));
      k.box(0.7, 0.7, 0.05, '#E9DFCF', [0, 3.6, -18.72]);
      addTimberCeiling(k, -3.4, 3.4, -12.8, -18.8, 5.3, 0.48);
      // outer perimeter low wall
      [-1, 1].forEach(s => k.box(0.5, 2.4, 9, SHADE, [s * 12.2, 1.2, 8.5]));
    }
  }, [captureFocus]);
  const glow = useMerged(k => {
    const lantern = (p: V3) => { k.cyl(0.13, 0.1, 0.32, '#F6C46A', p, [0, 0, 0], 6); k.add(new THREE.ConeGeometry(0.16, 0.18, 6), '#3B2A1E', [p[0], p[1] + 0.24, p[2]]); k.beam([p[0], p[1] + 0.3, p[2]], [p[0], 5.3, p[2]], 0.012, '#3B2A1E', 4); };
    lantern([0, 3.6, -15.4]); lantern([0, 3.0, 3.4]);
    [-3.6, -8.4].forEach(z => lantern([5.6, 3.7, z]));
  }, []);
  return <group>
    <StageGround color="#DCCDB1" sand proposed="#E2D3B6" ripple={3} repeat={16} />
    {/* Update 1: stone approach and courtyard walk, palms in plaster planters along the approach */}
    <group position={[0, 0.002, 0]}><FlagstonePath width={3.4} length={14.5} z={11.4} /></group>
    <FlagstonePath width={2.8} length={15.4} z={-4.4} />
    {PALACE_PLANTERS.map(([x, z], i) => <group key={i} position={[x, 0, z]}>
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow><boxGeometry args={[0.95, 0.48, 0.95]} /><meshStandardMaterial color="#EDE3D2" roughness={0.95} /></mesh>
      <mesh position={[0, 0.49, 0]}><boxGeometry args={[0.8, 0.03, 0.8]} /><meshStandardMaterial color="#8A6A45" roughness={1} /></mesh>
      <group position={[0, 0.48, 0]}><Palm3D height={3.4 + (i % 3) * 0.35} seed={120 + i} lush sway /></group>
    </group>)}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -15.8]}><planeGeometry args={[6.8, 6.2]} /><meshStandardMaterial color="#D9C7A8" roughness={1} /></mesh>
    <Surface geometry={walls} weather={WEATHER.palace} roughness={0.95} />
    <Merged geometry={glow} glow />
    <pointLight position={[0, 3.4, -15.4]} intensity={completed.includes('room') ? 7 : 4} distance={8} color="#E8E4D8" />
    {completed.includes('courtyard') ? <GoldPlaque position={[-5, 0.95, -0.02]} scale={0.6} /> : null}
    {completed.includes('corridor') ? <GoldPlaque position={[8.35, 2.9, -6]} rotY={-Math.PI / 2} scale={0.8} /> : null}
    {completed.includes('room') ? <GoldPlaque position={[0, 3.35, -18.66]} scale={0.7} /> : null}
  </group>;
}

/* ---------------- Al-Qaisariya Souk ---------------- */

const SHOPS = [10.6, 7, 2, -4, -10, -14.6];

function MarketWorld({ completed }: { completed: string[] }) {
  const souk = useMerged(k => {
    const ochre = '#C8B99D', plaster = '#E6E1D5', wood = '#644D37';
    [-1, 1].forEach(s => {
      // arched shopfront wall along z
      k.add(archWallGeometry(32, 5.6, 0.45, SHOPS.map(z => ({ x: s < 0 ? z + 3 : -(z + 3), w: 2.8, h: 3.4 }))), ochre, [s * 9.9, 0, -3], [0, s * Math.PI / 2, 0]);
      k.box(0.3, 5.6, 32, '#5A4A37', [s * 11.9, 2.8, -3]);
      SHOPS.forEach((z, i) => {
        k.box(2.0, 0.08, 2.8, '#7A5A3A', [s * 10.9, 0.04, z]);
        k.box(1.2, 0.95, 2.4, wood, [s * 8.75, 0.47, z]); k.box(1.3, 0.06, 2.5, '#8C5E35', [s * 8.75, 0.97, z]);
        [0.9, 1.7, 2.5].forEach(y => k.box(0.45, 0.05, 2.5, '#7B5130', [s * 11.55, y, z]));
        addSign(k, [s * 9.6, 4.25, z], 2.2, s < 0 ? Math.PI / 2 : -Math.PI / 2);
        // hanging garments under arch (not on dedicated stalls)
        if ((s < 0 && (i === 0 || i === 2 || i === 5)) || (s > 0 && (i === 0 || i === 1 || i === 3 || i === 5))) {
          k.beam([s * 10.4, 2.6, z - 1.1], [s * 10.4, 2.6, z + 1.1], 0.025, '#3B2A1E');
          for (let g = 0; g < 6; g++) k.box(0.08, 1.1, 0.32, ['#7D3B32', '#2E4A5A', '#C8B48E', '#3E5B3C', '#8A6A3F', '#2B2522'][(g + i) % 6], [s * 10.4, 2.0, z - 0.85 + g * 0.34]);
        }
        // Distinct low-profile shop displays; keep quest stalls and the central aisle clear.
        if ((s < 0 && [0, 1, 3].includes(i)) || (s > 0 && i === 4)) return;
        const displayX = s * 11.55, kind = (i + (s > 0 ? 1 : 0)) % 4;
        if (kind === 0) {
          [-0.55, 0.45].forEach((off, j) => {
            k.add(latheGeometry([[0.1, 0], [0.2, 0.05], [0.26, 0.28], [0.2, 0.35], [0.08, 0.36]], 8), j ? '#A88B61' : '#987B52', [displayX, 1.04, z + off]);
            k.add(new THREE.TorusGeometry(0.2, 0.018, 4, 10), '#806A4C', [displayX, 1.42, z + off], [Math.PI / 2, 0, 0]);
          });
        } else if (kind === 1) {
          [-0.62, 0, 0.62].forEach((off, j) => {
            k.add(latheGeometry([[0.001, 0], [0.11, 0], [0.13, 0.08], [0.1, 0.2], [0.07, 0.27], [0.045, 0.31], [0.001, 0.31]], 9), ['#6E7864', '#7A6654', '#75838A'][j], [displayX, 1.05, z + off]);
            k.cyl(0.045, 0.045, 0.07, '#A88A55', [displayX, 1.4, z + off], [0, 0, 0], 8);
          });
        } else if (kind === 2) {
          [-0.35, 0.35].forEach((off, j) => {
            k.box(0.38, 0.12, 0.46, ['#7A4A3C', '#536C60', '#A6977D', '#645976'][(i + j) % 4], [displayX, 1.12, z + off]);
            k.box(0.34, 0.1, 0.4, j ? '#C7BBA5' : '#83918A', [displayX, 1.23, z + off]);
          });
        } else {
          [-0.62, 0, 0.62].forEach((off, j) => {
            k.cyl(0.22, 0.27, 0.06, '#9A8461', [displayX, 1.04, z + off], [0, 0, 0], 10);
            k.sphere(0.13, ['#8B6950', '#A28C66', '#747E61'][j], [displayX, 1.13, z + off], [1, 0.35, 1], 7);
          });
        }
      });
      // brass lamps on piers
      SHOPS.slice(1).forEach(z => k.box(0.12, 0.3, 0.12, '#3B2A1E', [s * 9.6, 3.6, z + 2.7]));
    });
    // nave piers + transverse arches + longitudinal beams
    [9.6, 4.6, -1.4, -7, -12.6].forEach(z => {
      [-1, 1].forEach(s => { k.box(0.5, 4.2, 0.5, plaster, [s * 4.2, 2.1, z]); k.box(0.62, 0.18, 0.62, '#B48A55', [s * 4.2, 4.25, z]); });
      k.add(archWallGeometry(8.9, 5.6, 0.45, [{ x: 0, w: 7.9, h: 4.7 }]), plaster, [0, 0, z]);
    });
    [-4.2, 4.2].forEach(x => k.beam([x, 5.0, 11.8], [x, 5.0, -18.5], 0.12, '#714F31', 6));
    // dark timber ceiling (faces down)
    for (let z = 11.8; z > -18.8; z -= 0.55) k.box(19.6, 0.14, 0.12, '#714F31', [0, 5.55, z]);
    const ceil = new THREE.PlaneGeometry(20, 30.8); ceil.rotateX(Math.PI / 2); k.add(ceil, '#795A3B', [0, 5.65, -3.7]);
    // end wall with archway + entrance arch
    k.add(archWallGeometry(20, 5.6, 0.5, [{ x: 0, w: 4.2, h: 4.9 }], true), ochre, [0, 0, -18.9]);
    k.box(4.0, 4.5, 0.2, '#514636', [0, 2.25, -19.3]);
    k.add(archWallGeometry(8.6, 5.6, 0.18, [
      { x: -6.2, w: 1.8, h: 3.4 }, { x: 0, w: 5.2, h: 5.3 }, { x: 6.2, w: 1.8, h: 3.4 },
    ], true), plaster, [0, 0, -18.58]);
    [-6.2, 6.2].forEach(x => k.at([x, 3.55, -18.47], 0, () => addPalaceWindow(k, 0.82, 1.45)));
    // packaging counter + shelves
    k.box(3.4, 0.95, 0.9, wood, [0, 0.47, -17.4]); k.box(3.5, 0.06, 1.0, '#8C5E35', [0, 0.97, -17.4]);
    addSign(k, [0, 4.6, -18.6], 3);
    for (let i = 0; i < 8; i++) k.box(0.3, 0.22, 0.24, ['#7E2431', '#2F5E3E', '#C9A24E', '#F1E3C2'][i % 4], [-1.4 + i * 0.4, 1.11 + (i % 2) * 0.02, -17.5], [0, i * 0.2, 0]);
    k.cyl(0.08, 0.08, 0.7, '#C9A24E', [-1.2, 1.08, -17.15], [0, 0, Math.PI / 2], 10);
    k.cyl(0.08, 0.08, 0.6, '#2F5E3E', [1.3, 1.08, -17.15], [0, 0, Math.PI / 2], 10);
    // goods: dates (-7,7) heaps on trays
    [6.3, 7, 7.7].forEach((z, t) => {
      k.cyl(0.36, 0.3, 0.06, '#B78F50', [-8.75, 1.03, z], [0, 0, 0], 16);
      for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.28 * Math.sqrt(i / 26); k.sphere(0.045, t === 1 ? '#5A2E15' : t ? '#8E5426' : '#6E3818', [-8.75 + Math.sin(a) * r, 1.09 + (0.28 - r) * 0.5, z + Math.cos(a) * r], [0.8, 0.8, 1.25], 6); }
    });
    // paste (7,2): wrapped blocks
    for (let i = 0; i < 9; i++) k.box(0.32, 0.12, 0.22, i % 2 ? '#5C3018' : '#7A4426', [8.6 + (i % 3) * 0.22 - 0.2, 1.06 + Math.floor(i / 3) * 0.12, 1.4 + (i % 3) * 0.45]);
    // syrup (-7,-4): jars
    for (let i = 0; i < 6; i++) {
      const jz = -4.9 + i * 0.36;
      k.add(latheGeometry([[0.001, 0], [0.11, 0], [0.12, 0.18], [0.07, 0.24], [0.06, 0.29], [0.001, 0.29]], 10), '#5A2309', [-8.7, 1.0, jz]);
      k.cyl(0.07, 0.07, 0.04, '#B8913F', [-8.7, 1.31, jz], [0, 0, 0], 10);
    }
    // bisht shop (7,-10): mannequins with flowing cloaks
    BISHT_DESIGNS.forEach((b, i) => {
      const z = -10.9 + i * 0.9, x = 10.6;
      k.add(latheGeometry([[0.001, 1.75], [0.12, 1.72], [0.3, 1.55], [0.36, 1.1], [0.42, 0.4], [0.46, 0.08], [0.001, 0.08]], 14), b.cloth === '#FFF9EE' ? '#F3EADA' : b.cloth, [x, 0, z]);
      k.sphere(0.13, '#8A6A4A', [x, 1.9, z]);
      k.add(new THREE.TorusGeometry(0.15, 0.025, 5, 14), b.color, [x - 0.02, 1.68, z], [Math.PI / 2 + 0.2, 0, 0]);
      [-1, 1].forEach(s => k.box(0.03, 1.4, 0.035, b.color, [x - 0.36, 0.95, z + s * 0.09], [0, 0, 0.12]));
    });
    // lantern chain hooks
    for (let z = 11; z > -18; z -= 4) k.beam([0, 4.6, z], [0, 5.55, z], 0.012, '#3B3328', 4);
  }, []);
  const lamps = useMerged(k => {
    for (let z = 11; z > -18; z -= 4) { k.sphere(0.18, '#F3E8D1', [0, 4.45, z], [1, 1.3, 1], 8); }
    [-1, 1].forEach(s => SHOPS.slice(1).forEach(z => k.sphere(0.08, '#EDE3D1', [s * 9.55, 3.35, z + 2.7], 1, 6)));
    k.box(3.0, 3.9, 0.05, '#D7C6A8', [0, 1.95, -19.18]);
  }, []);
  return <group>
    {/* Update 1: brass lanterns hung along the covered aisle */}
    {[9, 4.5, 0, -5, -10].flatMap(z => [-4.6, 4.6].map(x => <group key={`${x}:${z}`}>
      <mesh position={[x, 3.62, z]}><cylinderGeometry args={[0.012, 0.012, 0.7, 4]} /><meshStandardMaterial color="#3B2A1E" /></mesh>
      <Lantern position={[x, 3.05, z]} scale={0.9} />
    </group>))}
    <StageGround color="#C6BDAA" proposed="#D0C8B8" repeat={18} />
    <MarketEntrance />
    <AmiriyaSchool />
    {[[-7.6, 18.6], [10.4, 17]].map(([x, z], i) => <group key={`souk-entry-palm-${i}`} position={[x, 0, z]} scale={0.58}>
      <Palm3D height={5.4} seed={76 + i} sway lush />
    </group>)}
    {Array.from({ length: 11 }, (_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 12 - i * 3]} receiveShadow>
      <planeGeometry args={[7.6, 1.4]} /><meshStandardMaterial color={i % 2 ? '#D4CEBF' : '#BDB5A5'} roughness={0.9} />
    </mesh>)}
    <Surface geometry={souk} weather={WEATHER.souk} />
    <Merged geometry={lamps} glow />
    <pointLight position={[0, 4.2, 10]} intensity={5.5} distance={18} color="#E9F0F1" />
    <pointLight position={[0, 4.2, -11]} intensity={4.5} distance={15} color="#EEE8D9" />
    {completed.includes('bisht') ? <GoldPlaque position={[11.7, 3.4, -10]} rotY={-Math.PI / 2} scale={0.7} /> : null}
  </group>;
}

/**
 * Al-Amiriya School (Hofuf) beside the Qaisariya gate: white two-storey block, projecting entrance
 * bay with scalloped arches below and a balustraded balcony above, tall timber-shuttered windows.
 * The facade faces +x toward the souk forecourt.
 */
function AmiriyaSchool() {
  const school = useMerged(k => {
    const white = '#F6F3EC', shade = '#E7E2D8', wood = '#6B3F24';
    const X = -11.4, Z = 16.6, W = 5.4, D = 3.2, H = 6.6;
    k.box(D, H, W, white, [X, H / 2, Z]);
    k.box(D + 0.12, 0.22, W + 0.12, shade, [X, H + 0.11, Z]);
    for (let i = 0; i < 9; i++) k.box(D * 0.12, 0.28, 0.3, white, [X + D / 2 - 0.08, H + 0.36, Z - W / 2 + 0.3 + i * (W - 0.6) / 8]);
    k.box(0.06, 0.12, W, shade, [X + D / 2 + 0.02, H / 2, Z]);
    // tall shuttered windows on both floors, either side of the entrance bay
    [-1, 1].forEach(side => [0.85, 4.15].forEach(y => {
      const z = Z + side * 1.95;
      k.box(0.08, 1.75, 0.82, '#EDE8DE', [X + D / 2 + 0.02, y + 0.88, z]);
      k.box(0.1, 1.55, 0.66, wood, [X + D / 2 + 0.05, y + 0.85, z]);
      for (let j = 0; j < 6; j++) k.box(0.12, 0.03, 0.62, '#4E2C17', [X + D / 2 + 0.1, y + 0.2 + j * 0.25, z]);
    }));
    // projecting entrance bay: two-storey loggia
    const bx = X + D / 2 + 0.9, bw = 2.6;
    k.add(archWallGeometry(bw, 3.0, 0.3, [{ x: 0, w: 1.6, h: 2.5 }], true), white, [bx, 0, Z], [0, Math.PI / 2, 0]);
    [-1, 1].forEach(s => k.add(archWallGeometry(1.8, 3.0, 0.25, [{ x: 0, w: 1.0, h: 2.3 }], true), white, [bx - 0.9, 0, Z + s * bw / 2], [0, 0, 0]));
    // scalloped trim over the ground-floor arch
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (i + 0.5) / 7;
      k.sphere(0.12, white, [bx + 0.18, 1.65 + Math.sin(a) * 0.95, Z + Math.cos(a) * 0.8], [0.5, 1, 1], 8);
    }
    k.box(1.9, 0.18, bw + 0.2, shade, [bx - 0.9, 3.08, Z]);
    // balcony: balustrade + upper arches
    for (let i = 0; i < 12; i++) k.cyl(0.04, 0.05, 0.62, white, [bx + 0.05, 3.48, Z - bw / 2 + 0.2 + i * (bw - 0.4) / 11], [0, 0, 0], 6);
    k.box(0.16, 0.08, bw, shade, [bx + 0.05, 3.82, Z]);
    k.add(archWallGeometry(bw, 2.7, 0.24, [{ x: -0.62, w: 1.0, h: 2.0 }, { x: 0.62, w: 1.0, h: 2.0 }], true), white, [bx, 3.17, Z], [0, Math.PI / 2, 0]);
    k.box(1.9, 0.2, bw + 0.2, shade, [bx - 0.9, 5.95, Z]);
    k.box(1.1, 2.3, 1.2, '#6B4A33', [X + D / 2 + 0.03, 1.15, Z]);
    k.box(1.8, 0.12, bw - 0.3, '#7A5A3A', [bx - 0.9, 5.82, Z]);
    // small plaza paving and benches in front
    k.box(5.6, 0.04, 7.4, '#DDD3C3', [X + 3.6, 0.02, Z]);
    [-1, 1].forEach(s => { k.box(0.5, 0.42, 1.4, '#E5DED0', [X + 4.6, 0.21, Z + s * 2.6]); });
  }, []);
  return <Surface geometry={school} weather={WEATHER.palace} roughness={0.9} />;
}

/* ---------------- Date syrup factory ---------------- */

const ORDER = ['wash', 'extract', 'filter', 'concentrate', 'fill'];
const AMBER = new THREE.Color('#5A2309');

function Steam({ position, on }: { position: V3; on: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.5 + i / 4) % 1;
      c.position.set(Math.sin(i * 2 + t * 3) * 0.2, t * 1.6, Math.cos(i * 2) * 0.2); c.scale.setScalar(0.4 + t);
      ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = on ? 0.35 * (1 - t) : 0;
    });
  });
  return <group ref={g} position={position}>
    {[0, 1, 2, 3].map(i => <mesh key={i}><sphereGeometry args={[0.22, 8, 6]} /><meshBasicMaterial color="#F7F3EC" transparent opacity={0} depthWrite={false} /></mesh>)}
  </group>;
}

function BeltDates({ on }: { on: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      const t = on ? (clock.elapsedTime * 0.25 + i / 6) % 1 : i / 6;
      c.position.set(-9.3, 0.95 + t * 0.55, 10.3 - t * 2.1);
    });
  });
  return <group ref={g}>{Array.from({ length: 6 }, (_, i) => <mesh key={i} scale={[0.8, 0.8, 1.3]}><sphereGeometry args={[0.07, 7, 5]} /><meshStandardMaterial color="#6E3818" roughness={0.5} /></mesh>)}</group>;
}

/** Factory route: entrance, then the stations in production order (WORLD_NODES.factory). */
const FACTORY_ROUTE: [number, number][] = [[0, 11], [-7, 7], [7, 3], [-7, -3], [7, -9], [0, -16]];

function FactoryWorld({ completed, process, bottle }: { completed: string[]; process: number; bottle: BottleSpec }) {
  const done = (id: string) => completed.includes(id);
  const active = ORDER.find(id => !done(id)) ?? null;
  const level = (id: string) => (done(id) ? 1 : active === id ? Math.max(0, Math.min(1, process)) : 0);
  const shell = useMerged(k => {
    const wall = '#E7DDC8', steel = '#8E9896', teal = '#2F6F6A';
    [-1, 1].forEach(s => {
      k.box(0.3, 6.6, 32.4, wall, [s * 12.1, 3.3, -3]);
      k.box(0.32, 1.2, 32.4, teal, [s * 11.95, 0.6, -3]);
      for (let z = 12; z > -19; z -= 5) { k.box(0.35, 6.4, 0.35, teal, [s * 11.7, 3.2, z]); }
      [11.8, -0.2, -12.8].forEach(z => k.cyl(0.18, 0.18, 6.4, steel, [s * 5.5, 3.2, z], [0, 0, 0], 10));
      // wall pipe rack
      [3.4, 3.75].forEach((y, i) => k.beam([s * 11.6, y, 12.5], [s * 11.6, y, -18.5], 0.09, i ? '#B8763E' : '#C5CBC8', 10));
    });
    k.box(24.4, 6.6, 0.3, wall, [0, 3.3, -19.1]); k.box(24.4, 1.2, 0.32, teal, [0, 0.6, -18.95]);
    for (let z = 12; z > -19; z -= 5) {
      k.box(24, 0.3, 0.25, teal, [0, 6.3, z]);
      for (let x = -10; x <= 10; x += 4) k.box(2.9, 0.08, 0.1, steel, [x + 1, 5.9, z], [0, 0, x % 8 ? 0.25 : -0.25]);
      k.box(24, 0.1, 0.18, steel, [0, 5.6, z]);
    }
    const roof = new THREE.PlaneGeometry(24.4, 32.4); roof.rotateX(Math.PI / 2); k.add(roof, '#CFC6B2', [0, 6.5, -3]);
    // overhead process pipes crossing at y 6.0 with drops
    k.beam([-11.6, 6.0, 7], [11.6, 6.0, 3], 0.1, '#C5CBC8'); k.beam([-11.6, 6.0, -3], [11.6, 6.0, -9], 0.1, '#B8763E');
    [[-9.3, 7], [9.2, 3], [-9.3, -3], [9.2, -9], [0, -17.6]].forEach(([x, z]) => k.beam([x, 6.0, z], [x, 3.0, z], 0.07, '#C5CBC8'));
    k.beam([0, 6.0, -17.6], [0, 6.0, -9], 0.07, '#C5CBC8');
    // WASH: inclined sorting belt + stainless tank + spray bar + crates
    k.box(1.7, 1.0, 2.6, '#C9CFCC', [-9.4, 0.5, 6.4]); k.box(1.8, 0.08, 2.7, '#AEB6B3', [-9.4, 1.02, 6.4]);
    k.beam([-9.3, 0.9, 10.4], [-9.3, 1.5, 8.1], 0.03, steel); k.box(0.7, 0.04, 2.35, '#3A3A36', [-9.3, 1.2, 9.25], [Math.atan2(0.6, 2.3), 0, 0]);
    for (let i = 0; i < 7; i++) k.cyl(0.05, 0.05, 0.72, steel, [-9.3, 0.93 + i * 0.09, 10.3 - i * 0.33], [0, 0, Math.PI / 2], 8);
    [-1, 1].forEach(s => { k.box(0.06, 1.2, 0.06, steel, [-9.3 + s * 0.38, 0.6, 10.3]); k.box(0.06, 1.5, 0.06, steel, [-9.3 + s * 0.38, 0.75, 8.2]); });
    k.beam([-10.2, 1.9, 5.4], [-8.6, 1.9, 5.4], 0.04, steel); k.beam([-10.2, 1.9, 7.4], [-8.6, 1.9, 7.4], 0.04, steel);
    for (let i = 0; i < 6; i++) k.box(0.55, 0.32, 0.4, i % 2 ? '#B98A4E' : '#9C6E3A', [-10.6 + (i % 2) * 0.1, 0.16 + Math.floor(i / 2) * 0.33, 10.8]);
    // EXTRACT: jacketed kettle with gantry + agitator motor
    k.add(latheGeometry([[0.001, 0.5], [0.5, 0.52], [0.85, 0.75], [1.0, 1.1], [1.0, 2.0], [1.06, 2.05], [1.06, 2.12], [0.94, 2.12], [0.94, 1.1], [0.8, 0.8], [0.001, 0.62]], 24), '#C3CAC7', [9.2, 0, 3]);
    [0, 2.1, 4.2].forEach(a => k.cyl(0.07, 0.07, 0.8, steel, [9.2 + Math.sin(a) * 0.7, 0.4, 3 + Math.cos(a) * 0.7], [0, 0, 0], 8));
    k.add(new THREE.TorusGeometry(1.03, 0.05, 6, 24), '#B8763E', [9.2, 1.4, 3], [Math.PI / 2, 0, 0]);
    [-1, 1].forEach(s => k.box(0.12, 3.3, 0.12, teal, [9.2 + s * 1.25, 1.65, 3 - 1.2]));
    k.box(2.6, 0.16, 0.16, teal, [9.2, 3.3, 1.8]); k.box(0.5, 0.45, 0.5, '#2F6F6A', [9.2, 3.0, 2.4]); k.cyl(0.04, 0.04, 1.4, steel, [9.2, 2.1, 3], [0, 0, 0], 6);
    k.box(0.5, 0.8, 0.3, '#3E4A48', [10.6, 1.1, 4.5]); k.cyl(0.08, 0.08, 0.04, '#E8DCC2', [10.6, 1.3, 4.34], [Math.PI / 2, 0, 0], 12);
    // FILTER: plate press
    k.box(0.15, 1.6, 0.15, teal, [-9.3, 0.8, -1.6]); k.box(0.15, 1.6, 0.15, teal, [-9.3, 0.8, -4.4]);
    [-0.4, 0.4].forEach(dx => k.beam([-9.3 + dx, 1.45, -1.6], [-9.3 + dx, 1.45, -4.4], 0.05, steel));
    for (let i = 0; i < 12; i++) k.box(0.95, 1.0, 0.12, i % 2 ? '#D9D3C4' : '#BFB8A8', [-9.3, 0.95, -1.95 - i * 0.2]);
    k.box(1.2, 0.18, 2.8, '#AEB6B3', [-9.3, 0.15, -3]);
    k.add(latheGeometry([[0.001, 0], [0.45, 0], [0.45, 0.9], [0.001, 0.9]], 16), '#C3CAC7', [-10.7, 0, -3]);
    // CONCENTRATE: evaporator column + condenser + sight glass
    k.add(latheGeometry([[0.001, 0.4], [0.75, 0.5], [0.9, 0.9], [0.9, 1.8], [0.6, 2.2], [0.6, 4.4], [0.4, 4.8], [0.001, 4.9]], 20), '#C3CAC7', [9.6, 0, -9.2]);
    [0, 2.1, 4.2].forEach(a => k.cyl(0.07, 0.07, 0.6, steel, [9.6 + Math.sin(a) * 0.6, 0.3, -9.2 + Math.cos(a) * 0.6], [0, 0, 0], 8));
    k.add(new THREE.TorusGeometry(0.9, 0.08, 8, 16, Math.PI), '#B8763E', [9.6, 4.6, -10.1], [0, Math.PI / 2, 0]);
    k.cyl(0.3, 0.3, 1.6, '#C3CAC7', [9.6, 2.9, -11.0], [0, 0, 0], 14);
    k.box(0.22, 1.0, 0.1, '#3E4A48', [8.7, 1.35, -9.0]);
    [1.0, 2.6].forEach(y => k.add(new THREE.TorusGeometry(0.91, 0.04, 6, 20), teal, [9.6, y, -9.2], [Math.PI / 2, 0, 0]));
    k.cyl(0.12, 0.12, 0.05, '#E8DCC2', [8.75, 2.2, -8.7], [0, 0, Math.PI / 2], 12);
    // FILL: cabinet, head, nozzles, conveyor
    k.box(2.0, 1.0, 1.0, '#C3CAC7', [0, 0.5, -18.2]); k.box(2.2, 0.5, 0.9, '#2F6F6A', [0, 2.35, -17.9]);
    [-1, 1].forEach(s => k.box(0.12, 2.2, 0.12, steel, [s * 1.05, 1.6, -18.3]));
    [-0.6, -0.2, 0.2, 0.6].forEach(x => k.cyl(0.04, 0.025, 0.4, '#B8BEBC', [x, 1.95, -17.6], [0, 0, 0], 8));
    k.box(9.2, 0.08, 0.6, '#2F2F2C', [0, 0.92, -17.6]);
    k.box(9.4, 0.1, 0.08, steel, [0, 0.98, -17.27]); k.box(9.4, 0.1, 0.08, steel, [0, 0.98, -17.93]);
    for (let x = -4.4; x <= 4.4; x += 1.1) { k.box(0.08, 0.9, 0.08, steel, [x, 0.45, -17.3]); k.box(0.08, 0.9, 0.08, steel, [x, 0.45, -17.9]); }
    [-3.4, -2.6, -1.8, 1.8, 2.6, 3.4].forEach(x => k.add(latheGeometry([[0.001, 0], [0.09, 0], [0.095, 0.18], [0.04, 0.26], [0.03, 0.32], [0.001, 0.32]], 10), '#D7DDD8', [x, 0.96, -17.6], [0, 0, 0], 1.6));
    k.box(0.9, 1.4, 0.4, '#3E4A48', [2.4, 0.7, -18.6]);
    // floor safety lines
    [[-7, 7], [7, 3], [-7, -3], [7, -9], [0, -16]].forEach(([x, z]) => {
      const r = new THREE.RingGeometry(1.0, 1.08, 4, 1); r.rotateX(-Math.PI / 2); k.add(r, '#D9A441', [x, 0.015, z], [0, Math.PI / 4, 0]);
    });
    // station signboards
    addSign(k, [-11.85, 3.0, 7], 2.2, Math.PI / 2, '#2F6F6A', '#E8DCC2'); addSign(k, [11.85, 3.0, 3], 2.2, -Math.PI / 2, '#2F6F6A', '#E8DCC2');
    addSign(k, [-11.85, 3.0, -3], 2.2, Math.PI / 2, '#2F6F6A', '#E8DCC2'); addSign(k, [11.85, 3.0, -9], 2.2, -Math.PI / 2, '#2F6F6A', '#E8DCC2');
    addSign(k, [0, 3.4, -18.9], 3, 0, '#2F6F6A', '#E8DCC2');
  }, []);
  const lightStrips = useMerged(k => { for (let z = 9.5; z > -18; z -= 5) k.box(16, 0.06, 0.4, '#FFF6E0', [0, 5.5, z]); }, []);
  const washColor = useMemo(() => new THREE.Color('#9CC4C0').lerp(new THREE.Color('#8A9A72'), level('wash')), [process, completed.join()]);
  const kettleColor = useMemo(() => new THREE.Color('#BFD3CF').lerp(new THREE.Color('#8A4A17'), level('extract')), [process, completed.join()]);
  const trayColor = useMemo(() => new THREE.Color('#9A6A3A').lerp(AMBER, level('concentrate') * 0.6), [process, completed.join()]);
  const fill = level('fill');
  const concentrate = level('concentrate');
  return <group>
    {/* Update 1: painted route through the five stations, in production order */}
    <FloorGuide points={FACTORY_ROUTE} doneCount={ORDER.findIndex(id => !done(id)) < 0 ? ORDER.length : ORDER.findIndex(id => !done(id))} />
    <StageGround color="#C9C1AB" proposed="#CFC9B6" repeat={20} />
    <FactoryEntrance />
    {[-10.4, 10.4].map((x, i) => <group key={`factory-entry-palm-${i}`} position={[x, 0, 17.5]} scale={0.6}>
      <Palm3D height={5.3} seed={92 + i} sway lush />
    </group>)}
    {[-8.5, 8.5].map((x, i) => <group key={`factory-entry-baskets-${i}`} position={[x, 0, 18.25]} scale={1.1}>
      <Basket3D count={6} />
    </group>)}
    <Surface geometry={shell} weather={WEATHER.factory} roughness={0.55} metalness={0.15} />
    <Merged geometry={lightStrips} glow />
    {/* wash water */}
    <mesh position={[-9.4, 1.07, 6.4]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.55, 2.45]} /><meshStandardMaterial color={washColor} roughness={0.1} metalness={0.2} /></mesh>
    <BeltDates on={active === 'wash'} />
    {/* kettle liquid rises & darkens */}
    <mesh position={[9.2, 1.0 + (done('wash') ? 0.4 : 0.1) + level('extract') * 0.6, 3]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.92, 24]} /><meshStandardMaterial color={kettleColor} roughness={0.15} /></mesh>
    <Steam position={[9.2, 2.2, 3]} on={active === 'extract'} />
    {/* filtrate trough */}
    <mesh position={[-9.3, 0.25 + level('filter') * 0.02, -3]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.2 + level('filter') * 0.8, 1]}><planeGeometry args={[1.05, 2.6]} /><meshStandardMaterial color={trayColor} roughness={0.15} /></mesh>
    <mesh position={[-10.7, 0.91, -3]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.42, 16]} /><meshStandardMaterial color={level('filter') > 0.5 ? '#3F2A1A' : '#9E8F7A'} roughness={1} /></mesh>
    {/* evaporator sight glass level */}
    <mesh position={[8.64, 0.9 + concentrate * 0.45, -9.0]} scale={[1, Math.max(0.05, concentrate), 1]}><boxGeometry args={[0.04, 0.9, 0.07]} /><meshBasicMaterial color="#C0631C" toneMapped={false} /></mesh>
    <Steam position={[9.6, 4.9, -9.2]} on={active === 'concentrate'} />
    {/* the player's bottle at the fill station */}
    <group position={[0, 0.96, -17.6]} scale={2.2}><Bottle3D packaging={bottle.packaging} motif={bottle.motif} bishtDesign={bottle.bishtDesign} fill={fill} /></group>
    {active === 'fill' ? <mesh position={[0, 1.55, -17.6]}><cylinderGeometry args={[0.012, 0.012, 0.75, 6]} /><meshBasicMaterial color="#6A2A0A" /></mesh> : null}
    {ORDER.filter(done).length ? <pointLight position={[0, 3.2, -16]} intensity={6} distance={9} color="#FFE2B0" /> : null}
  </group>;
}

/* ---------------- Exhibition ---------------- */

const GOLD = '#C9A24E', MAROON = '#6E2A22', CREAM = '#F1E3C6';

function Lantern({ position, scale = 1 }: { position: V3; scale?: number }) {
  return <group position={position} scale={scale}>
    <mesh><cylinderGeometry args={[0.14, 0.11, 0.36, 6]} /><meshBasicMaterial color="#FFD08A" toneMapped={false} /></mesh>
    <mesh position={[0, 0.26, 0]}><coneGeometry args={[0.18, 0.2, 6]} /><meshStandardMaterial color={GOLD} metalness={0.7} roughness={0.3} /></mesh>
    <mesh position={[0, -0.21, 0]}><cylinderGeometry args={[0.12, 0.08, 0.06, 6]} /><meshStandardMaterial color={GOLD} metalness={0.7} roughness={0.3} /></mesh>
  </group>;
}

function HajarBooth({ bottle, placed, layout, decoration }: { bottle: BottleSpec; placed: string[]; layout: string | null; decoration: string | null }) {
  const has = (id: string) => placed.includes(id);
  const frame = useMerged(k => {
    k.box(6.4, 0.18, 3.6, '#E2CFA8', [0, 0.09, -12.2]);
    k.box(6.5, 0.06, 3.7, GOLD, [0, 0.2, -12.2]);
    k.add(archWallGeometry(6.4, 4.8, 0.3, [{ x: 0, w: 3.4, h: 4.0 }], true), MAROON, [0, 0.2, -13.85]);
    k.add(archPanelGeometry(3.4, 4.0, 0.1, true), '#3E1A14', [0, 0.2, -13.98]);
    k.add(archWallGeometry(6.6, 5.0, 0.12, [{ x: 0, w: 3.0, h: 3.9 }], true), GOLD, [0, 0.2, -13.66]);
    [-1, 1].forEach(s => { k.cyl(0.14, 0.17, 4.6, GOLD, [s * 3.1, 2.5, -10.6], [0, 0, 0], 12); k.box(0.4, 0.2, 0.4, GOLD, [s * 3.1, 4.85, -10.6]); });
    k.box(6.6, 0.3, 0.3, GOLD, [0, 4.9, -10.6]);
    addSign(k, [0, 5.4, -10.6], 3.4, 0, MAROON, GOLD);
  }, []);
  const layoutGeo = useMerged(k => {
    if (layout === 'podium') {
      k.cyl(0.6, 0.7, 1.0, CREAM, [0, 0.7, -11.6], [0, 0, 0], 20); k.cyl(0.66, 0.66, 0.06, GOLD, [0, 1.22, -11.6], [0, 0, 0], 20);
      [-1, 1].forEach(s => { k.cyl(0.4, 0.45, 0.6, CREAM, [s * 1.7, 0.5, -12.0], [0, 0, 0], 16); k.cyl(0.43, 0.43, 0.04, GOLD, [s * 1.7, 0.82, -12.0], [0, 0, 0], 16); });
    } else if (layout === 'shelves') {
      [0.7, 1.35, 2.0].forEach((y, i) => { k.box(3.6 - i * 0.6, 0.08, 0.7, '#8C5E35', [0, y, -12.9 + i * 0.05]); k.box(3.7 - i * 0.6, 0.04, 0.72, GOLD, [0, y + 0.05, -12.9 + i * 0.05]); });
      [-1, 1].forEach(s => k.box(0.1, 2.2, 0.7, '#6E4426', [s * 1.85, 1.2, -12.9]));
      for (let i = 0; i < 6; i++) k.cyl(0.1, 0.1, 0.26, '#5A2309', [-1.4 + i * 0.56 + (i > 2 ? 0.2 : -0.2), 0.87, -12.9], [0, 0, 0], 10);
    } else if (layout === 'tasting') {
      k.box(3.8, 0.95, 0.8, '#7A4A2A', [0, 0.67, -11.4]); k.box(3.95, 0.07, 0.9, CREAM, [0, 1.16, -11.4]);
      for (let i = 0; i < 6; i++) { k.cyl(0.05, 0.04, 0.08, '#F5ECD9', [-1.5 + i * 0.32 + (i > 2 ? 1.0 : 0), 1.24, -11.15], [0, 0, 0], 10); }
      k.cyl(0.28, 0.24, 0.04, GOLD, [1.3, 1.22, -11.5], [0, 0, 0], 16);
      for (let i = 0; i < 9; i++) k.sphere(0.04, '#6E3818', [1.3 + Math.sin(i * 2.4) * 0.15, 1.27, -11.5 + Math.cos(i * 2.4) * 0.15], [0.8, 0.8, 1.3], 6);
    } else {
      [[0, -11.6], [-1.7, -12], [1.7, -12]].forEach(([x, z]) => { const r = new THREE.RingGeometry(0.45, 0.5, 24); r.rotateX(-Math.PI / 2); k.add(r, GOLD, [x, 0.24, z]); });
    }
  }, [layout]);
  const decor = useMerged(k => {
    if (decoration === 'heritage') {
      [-1, 1].forEach(s => k.at([s * 2.4, 0.2, -13.5], 0, () => {
        k.add(archPanelGeometry(1.0, 2.6, 0.08, true), CREAM, [0, 0.4, 0]);
        for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) k.box(0.16, 0.05, 0.03, r % 2 ? '#B07A44' : GOLD, [-0.32 + i * 0.16, 0.8 + r * 0.22 + Math.sin(i + r) * 0.03, 0.06], [0, 0, Math.sin(i * 1.3 + r) * 0.3]);
        k.add(new THREE.TorusGeometry(0.22, 0.03, 5, 14, Math.PI), MAROON, [0, 2.1, 0.06]);
      }));
      k.box(6.2, 0.12, 0.05, GOLD, [0, 0.45, -10.42]);
      for (let i = 0; i < 15; i++) k.box(0.14, 0.14, 0.04, i % 2 ? MAROON : GOLD, [-2.8 + i * 0.4, 0.45, -10.38], [0, 0, Math.PI / 4]);
    } else if (decoration === 'palms') {
      [-1, 1].forEach(s => { k.cyl(0.4, 0.3, 0.6, '#B07A44', [s * 2.6, 0.5, -11], [0, 0, 0], 14); k.add(new THREE.TorusGeometry(0.4, 0.04, 5, 16), GOLD, [s * 2.6, 0.78, -11], [Math.PI / 2, 0, 0]); });
      for (let i = 0; i < 13; i++) { const a = i / 12 * Math.PI; k.box(0.08, 0.6, 0.02, i % 2 ? '#3E6A47' : '#557D48', [Math.cos(a) * 1.9, 0.2 + 3.8 + Math.sin(a) * 1.1, -13.5], [0, 0, a - Math.PI / 2]); }
    }
  }, [decoration]);
  const bottleSpot: V3 = layout === 'shelves' ? [0, 1.45, -12.85] : layout === 'tasting' ? [0, 1.2, -11.45] : [0, 1.25, -11.6];
  return <group>
    <Merged geometry={frame} roughness={0.55} metalness={0.2} />
    <Merged geometry={layoutGeo} roughness={0.6} metalness={0.1} />
    <Merged geometry={decor} roughness={0.6} metalness={0.15} />
    {decoration === 'palms' ? [-1, 1].map(s => <group key={s} position={[s * 2.6, 0.8, -11]} scale={0.45}><Palm3D height={5} seed={s} sway lush /></group>) : null}
    {decoration === 'lanterns' ? <group>
      {[-2.4, -1.2, 0, 1.2, 2.4].map((x, i) => <group key={x}>
        <mesh position={[x, 4.4 - (i % 2) * 0.4, -10.6]}><cylinderGeometry args={[0.008, 0.008, 0.8 + (i % 2) * 0.8, 4]} /><meshBasicMaterial color="#3B2A1E" /></mesh>
        <Lantern position={[x, 3.9 - (i % 2) * 0.8, -10.6]} scale={0.9} />
      </group>)}
      {[-1, 1].map(s => <Lantern key={s} position={[s * 2.7, 0.55, -10.9]} scale={1.3} />)}
      <pointLight position={[0, 3.2, -11]} intensity={8} distance={7} color="#FFC877" />
    </group> : null}
    {has('bottle') ? <group position={bottleSpot} scale={2.6}><Bottle3D packaging={bottle.packaging} motif={bottle.motif} bishtDesign={bottle.bishtDesign} fill={1} /></group> : null}
    {has('basket') ? <group position={layout === 'tasting' ? [-1.2, 1.32, -11.5] : [-1.7, layout === 'podium' ? 0.94 : 0.32, -12.0]} scale={1.6}><Basket3D count={6} /></group> : null}
    {has('panel') ? <group position={[0, 2.4, -13.7]}>
      <mesh><boxGeometry args={[2.2, 1.2, 0.05]} /><meshStandardMaterial color={CREAM} roughness={0.7} /></mesh>
      {(bottle.motif === 'arch' || bottle.motif === 'both') ? [-0.6, 0, 0.6].map(x => <mesh key={x} position={[x, 0.1, 0.04]}><torusGeometry args={[0.2, 0.035, 5, 14, Math.PI]} /><meshStandardMaterial color={GOLD} metalness={0.6} roughness={0.3} /></mesh>) : null}
      {(bottle.motif === 'rock' || bottle.motif === 'both' || bottle.motif === 'none') ? [0, 1, 2].map(r => <mesh key={r} position={[0, -0.25 - r * 0.1, 0.04]}><boxGeometry args={[1.8 - r * 0.3, 0.05, 0.02]} /><meshStandardMaterial color={r === 1 ? '#B07A44' : GOLD} /></mesh>) : null}
    </group> : null}
    {has('bottle') ? <pointLight position={[0, 2.6, -10.4]} intensity={4} distance={4} color="#FFE0A8" /> : null}
  </group>;
}

function ExhibitionWorld({ bottle, placed, layout, decoration }: { bottle: BottleSpec; placed: string[]; layout: string | null; decoration: string | null }) {
  const hall = useMerged(k => {
    const gateZ = OUTDOOR_GATE_Z.exhibition;
    [-1, 1].forEach(s => {
      k.add(archWallGeometry(32, 7.2, 0.5, [-12, -8, -4, 0, 4, 8, 12].map(x => ({ x, w: 2.8, h: 5.6 })), true), '#E8D0A5', [s * 11.9, 0, -3], [0, Math.PI / 2, 0]);
      k.box(0.3, 7.2, 32, '#C3A47A', [s * 12.5, 3.6, -3]);
      [-12, -8, -4, 0, 4, 8, 12].forEach(x => k.at([s * 12.3, 0, -3 + x], s < 0 ? Math.PI / 2 : -Math.PI / 2, () => k.add(archPanelGeometry(1.6, 3.6, 0.06, true), '#8A3A2A', [0, 0.9, 0])));
    });
    k.add(archWallGeometry(25, 7.2, 0.5, [{ x: 0, w: 4.6, h: 6.4 }], true), '#E8D0A5', [0, 0, -19.2]);
    // New exterior portal joins the existing hall. Its open center stays aligned with the aisle.
    k.add(archWallGeometry(24.2, 7.2, 0.5, [{ x: 0, w: 8.2, h: 5.4 }], true), '#E8D0A5', [0, 0, gateZ]);
    [-1, 1].forEach(side => {
      k.box(0.48, 7.0, 0.72, '#D5B98D', [side * 4.45, 3.5, gateZ]);
      k.box(0.62, 0.28, 0.92, '#B28A42', [side * 4.45, 6.92, gateZ]);
    });
    for (let x = -11.2; x <= 11.2; x += 2.8) k.box(0.94, 0.72, 0.82, '#D8BD91', [x, 7.53, gateZ]);
    // Cream lintel plaque; the exact Arabic phrase is placed over it by the native UI layer.
    k.box(14.1, 1.26, 0.22, '#F2DDB7', [0, 6.02, gateZ + 0.34]);
    k.box(14.32, 0.12, 0.28, '#A46A37', [0, 6.68, gateZ + 0.34]);
    k.box(14.32, 0.12, 0.28, '#A46A37', [0, 5.36, gateZ + 0.34]);
    [-1, 1].forEach(side => k.box(0.12, 1.24, 0.28, '#A46A37', [side * 7.04, 6.02, gateZ + 0.34]));
    [-1, 1].forEach(side => [8.5, 10.6].forEach(dist => {
      const x = side * dist;
      k.box(1.56, 2.25, 0.12, '#B78B58', [x, 2.15, gateZ + 0.29]);
      k.add(archPanelGeometry(1.9, 3.55, 0.08, true), '#D2B485', [x, 0.38, gateZ + 0.4]);
      k.box(1.18, 1.75, 0.06, '#8C6541', [x, 1.72, gateZ + 0.38]);
      k.box(1.25, 0.12, 0.08, '#6E4A2D', [x, 2.62, gateZ + 0.42]);
    }));
    // Open wooden leaves with visible planks, rails, and brass handles.
    [-1, 1].forEach(side => k.at([side * 4.4, 0, gateZ + 0.17], side * -0.72, () => {
      const cx = side * 0.84;
      k.box(2.28, 4.72, 0.16, '#8A5734', [cx, 2.36, 0]);
      k.box(2.04, 4.44, 0.05, '#A56B40', [cx, 2.36, 0.11]);
      for (let i = 0; i < 5; i++) k.box(0.27, 4.2, 0.04, i % 2 ? '#8E5935' : '#B07846', [cx + (i - 2) * 0.39, 2.36, 0.15]);
      [0.38, 2.34, 4.34].forEach(y => k.box(2.14, 0.13, 0.08, '#633C23', [cx, y, 0.19]));
      k.cyl(0.055, 0.055, 0.12, '#C9A24E', [cx - side * 0.18, 2.38, 0.23], [Math.PI / 2, 0, 0], 8);
    }));
    // Wall lanterns and warm glass on both sides of the doorway.
    [-1, 1].forEach(side => {
      const x = side * 6.25;
      k.beam([x, 4.12, gateZ + 0.12], [x, 4.12, gateZ + 0.48], 0.07, '#5B3923', 6);
      k.box(0.62, 0.72, 0.42, '#5B3923', [x, 4.0, gateZ + 0.46]);
      k.box(0.34, 0.43, 0.2, '#FFD98A', [x, 4.0, gateZ + 0.7]);
      k.box(0.7, 0.08, 0.48, '#4E321F', [x, 4.38, gateZ + 0.46]);
      k.box(0.7, 0.08, 0.48, '#4E321F', [x, 3.62, gateZ + 0.46]);
    });
    // Low wooden sample tables frame, but do not close, the central carpeted approach.
    [-1, 1].forEach(side => {
      const x = side * 6.6, z = 16.8;
      k.box(2.9, 0.16, 1.8, '#704327', [x, 0.92, z]);
      k.box(2.72, 0.08, 1.62, '#C49A60', [x, 1.04, z]);
      [-1, 1].forEach(dx => [-1, 1].forEach(dz => k.box(0.16, 0.9, 0.16, '#633B23', [x + dx * 1.2, 0.45, z + dz * 0.68])));
    });
    // Smaller date displays just inside the doors make the exhibition visible from the plaza.
    [-1, 1].forEach(side => {
      const x = side * 3.35, z = 9.4;
      k.box(1.9, 0.14, 1.5, '#704327', [x, 0.92, z]);
      k.box(1.76, 0.08, 1.36, '#C49A60', [x, 1.03, z]);
      [-1, 1].forEach(dx => [-1, 1].forEach(dz => k.box(0.14, 0.9, 0.14, '#633B23', [x + dx * 0.76, 0.45, z + dz * 0.58])));
    });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const x = (i < 3 ? -7.5 : 4.5) + (i % 3) * 1.5; k.at([x, 3 + j * 0.9, -18.92], 0, () => addLattice(k, '#8A5A2A')); }
    for (let x = -11; x <= 11; x += 2) k.box(0.12, 0.25, 32, '#B28A42', [x, 7.1, -3]);
    for (let z = 12; z >= -18; z -= 2) k.box(24, 0.2, 0.12, '#B28A42', [0, 7.0, z]);
    const ceil = new THREE.PlaneGeometry(24, 32); ceil.rotateX(Math.PI / 2); k.add(ceil, '#8E5A35', [0, 7.25, -3]);
    // marble inlay lines
    [-1.6, 1.6].forEach(x => { const p = new THREE.PlaneGeometry(0.08, 22); p.rotateX(-Math.PI / 2); k.add(p, GOLD, [x, 0.02, 1]); });
    // standard booths
    const booth = (x: number, z: number, accent: string) => {
      const s = x < 0 ? 1 : -1;
      k.at([x, 0, z], s * Math.PI / 2, () => {
        k.box(3.2, 0.14, 3.6, '#E2CFA8', [0, 0.07, 0]);
        k.add(archPanelGeometry(3.0, 3.6, 0.15, true), accent, [0, 0.14, -1.6]);
        k.box(2.4, 0.9, 0.6, CREAM, [0, 0.55, 0.9]); k.box(2.5, 0.05, 0.7, GOLD, [0, 1.02, 0.9]);
        for (let i = 0; i < 5; i++) k.cyl(0.09, 0.09, 0.28, i % 2 ? '#5A2309' : '#8E5426', [-0.9 + i * 0.45, 1.19, 0.9], [0, 0, 0], 10);
        [-1, 1].forEach(t => k.cyl(0.06, 0.06, 3.6, GOLD, [t * 1.5, 1.8, 1.6], [0, 0, 0], 8));
        k.box(3.2, 0.12, 0.12, GOLD, [0, 3.6, 1.6]);
        addSign(k, [0, 3.95, 1.6], 2.2, 0, accent, GOLD);
      });
    };
    booth(-9.3, -1, '#2F5E3E'); booth(9.3, -3, '#355E6A'); booth(-9.3, 7, '#8A4A2A'); booth(9.3, 7, '#6E2A22'); booth(-9.3, -13, '#4C5A3A'); booth(9.3, -13, '#7A5A2A');
    // palm planters
    [[-4.8, -16.5], [4.8, -16.5], [-5.2, 11], [5.2, 11]].forEach(([x, z]) => {
      k.cyl(0.65, 0.5, 0.8, '#B07A44', [x, 0.4, z], [0, 0, 0], 16); k.add(new THREE.TorusGeometry(0.64, 0.05, 5, 18), GOLD, [x, 0.8, z], [Math.PI / 2, 0, 0]);
    });
    // stanchion posts guiding to booth
    [-1, 1].forEach(s => { for (let z = 4; z > -9; z -= 3) { k.cyl(0.05, 0.05, 0.95, GOLD, [s * 2.2, 0.48, z], [0, 0, 0], 8); k.sphere(0.08, GOLD, [s * 2.2, 0.98, z], 1, 8); } });
  }, []);
  const chandeliers = useMerged(k => {
    [9, 1, -7].forEach(z => {
      k.add(new THREE.TorusGeometry(1.1, 0.05, 5, 24), '#F6C46A', [0, 5.6, z], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 8; i++) k.sphere(0.12, '#FFE0A0', [Math.sin(i * Math.PI / 4) * 1.1, 5.45, z + Math.cos(i * Math.PI / 4) * 1.1], [1, 1.4, 1], 6);
      k.beam([0, 5.6, z], [0, 7.0, z], 0.02, '#F6C46A', 4);
    });
    [-1, 1].forEach(s => [-12, -8, -4, 0, 4, 8, 12].forEach(x => k.sphere(0.14, '#FFD08A', [s * 12.2, 3.6, -3 + x], [1, 1.5, 1], 6)));
  }, []);
  return <group>
    {/* Update 1: celebration bunting across the hall (overhead, no colliders) */}
    {[8, 3, -2, -7, -12].map(z => <Bunting key={z} from={[-11.5, 5.7, z]} to={[11.5, 5.7, z]} sag={0.7} flags={18} />)}
    <StageGround color="#E9D9BC" proposed="#EADCC2" repeat={20} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 1]} receiveShadow><planeGeometry args={[3, 22]} /><meshStandardMaterial color={MAROON} roughness={0.95} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 16.2]} receiveShadow><planeGeometry args={[14, 7]} /><meshStandardMaterial color="#D8C7A5" roughness={1} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 12.6]} receiveShadow><planeGeometry args={[3.7, 1.3]} /><meshStandardMaterial color={MAROON} roughness={0.95} /></mesh>
    <Surface geometry={hall} weather={WEATHER.hall} roughness={0.6} metalness={0.12} />
    <Merged geometry={chandeliers} glow />
    {[[-4.8, -16.5], [4.8, -16.5], [-5.2, 11], [5.2, 11]].map(([x, z], i) => <group key={i} position={[x, 0.8, z]}><Palm3D height={4.6} seed={i} sway lush /></group>)}
    {[-1, 1].map((side, i) => <group key={`exhibition-entry-palm-${i}`} position={[side * 10, 0, 17.1]} scale={0.82}><Palm3D height={5.4} seed={62 + i} sway lush /></group>)}
    {[-1, 1].map((side, i) => <group key={`exhibition-entry-dates-${i}`} position={[side * 6.6, 1.08, 16.8]} scale={2}><Basket3D count={7} /></group>)}
    {[-1, 1].map((side, i) => <group key={`exhibition-inner-dates-${i}`} position={[side * 3.35, 1.07, 9.4]} scale={1.8}><Basket3D count={6} /></group>)}
    <pointLight position={[0, 5, 5]} intensity={16} distance={18} color="#FFD18A" />
    <pointLight position={[0, 5, -9]} intensity={16} distance={18} color="#FFD18A" />
    {[-1, 1].map((side, i) => <pointLight key={`exhibition-entry-light-${i}`} position={[side * 6.25, 4.05, OUTDOOR_GATE_Z.exhibition + 1]} intensity={5} distance={8} color="#FFD17A" />)}
    {[-1, 1].map((side, i) => <pointLight key={`exhibition-inner-light-${i}`} position={[side * 2.6, 4.5, 8.8]} intensity={4} distance={7} color="#FFD17A" />)}
    <HajarBooth bottle={bottle} placed={placed} layout={layout} decoration={decoration} />
  </group>;
}

/* ---------------- art review (read-only benchmark) ---------------- */

/** Qarah world with fixed lights; no selection, no gameplay state. */
export function QarahBenchmarkScene({
  finish,
  disableLights = false,
  palmFoliageColors,
  shrubColors,
  palmHeightFactor,
  palmCrownScale,
}: {
  finish: QarahFinish;
  disableLights?: boolean;
  palmFoliageColors?: PalmFoliageColors;
  shrubColors?: readonly string[];
  palmHeightFactor?: number;
  palmCrownScale?: number;
}) {
  // kept for the original checkpoint comparison
  return <group>
    {!disableLights ? <StageLights stage="qarah" finish={finish} /> : null}
    <QarahWorld
      completed={[]}
      finish={finish}
      palmFoliageColors={palmFoliageColors}
      shrubColors={shrubColors}
      palmHeightFactor={palmHeightFactor}
      palmCrownScale={palmCrownScale}
    />
  </group>;
}

function QarahFinishWorld({ completed }: { completed: string[] }) {
  return <QarahWorld completed={completed} finish={useFinish()} />;
}

/* ---------------- entry ---------------- */

export function StageEnvironment({ stage, completed, process, bottle, placed, layout, selected, nearbyId, sailing = false, decoration = null, skyPreset, captureFocus = false, disableLights = false }: StageEnvironmentProps) {
  const { scene } = useThree();
  useEffect(() => {
    const original = scene.background;
    // Shared by gameplay and scene-art captures, including native Expo GL.
    const outdoor = stage === 'qarah' || stage === 'palace' || stage === 'market' || stage === 'uqair' || stage === 'factory' || stage === 'exhibition' || stage === 'jawatha' || stage === 'harah' || stage === 'farms';
    scene.background = new THREE.Color(stage === 'jawatha' || stage === 'harah' || stage === 'farms' ? '#78B9F3' : stage === 'market' || stage === 'factory' || stage === 'exhibition' ? '#65B5F7' : outdoor ? '#C7DEEF' : '#E9E2D4');
    return () => { scene.background = original; };
  }, [scene, stage]);
  return <group>
    {!disableLights ? <StageLights stage={stage} /> : null}
    {stage === 'qarah' ? <QarahFinishWorld completed={completed} /> : null}
    {stage === 'palace' ? <PalaceWorld completed={completed} captureFocus={captureFocus} /> : null}
    {stage === 'market' ? <MarketWorld completed={completed} /> : null}
    {stage === 'uqair' ? <UqairEnvironment completed={completed} process={process} nearbyId={nearbyId} sailing={sailing} /> : null}
    {stage === 'factory' ? <FactoryWorld completed={completed} process={process} bottle={bottle} /> : null}
    {stage === 'jawatha' ? <JawathaPreview actors={false} lights={false} /> : null}
    {stage === 'harah' ? <HarahPreview actors={false} lights={false} gates={process} /> : null}
    {stage === 'farms' ? <FarmsPreview actors={false} lights={false} /> : null}
    {stage === 'exhibition' ? <ExhibitionWorld bottle={bottle} placed={placed} layout={layout} decoration={decoration} /> : null}
    {stage === 'palace' ? <SkyDome preset={skyPreset ?? 'day'} sunAz={skyPreset === 'welcome' ? 0.65 : 0.35} raysOpacity={skyPreset === 'welcome' ? 0.022 : captureFocus ? 0 : undefined} /> : null}
    {stage === 'qarah' ? <SkyDome preset="day" sunAz={-0.9} /> : null}
    {stage === 'uqair' ? <SkyDome preset="port" sunAz={-0.3} raysOpacity={captureFocus ? 0 : undefined} /> : null}
    {stage === 'market' ? <SkyDome preset="souk" sunAz={-0.15} /> : null}
    {stage === 'factory' ? <SkyDome preset="factory" sunAz={0.55} /> : null}
    {stage === 'exhibition' ? <SkyDome preset="day" sunAz={0.2} raysOpacity={0} /> : null}
    <SelectionRing stage={stage} selected={selected} />
  </group>;
}
