import { GrassTufts, PlanterPalm, ScatterArea, Shrubs } from './Decor';
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@/components/oasis-3d/runtime';
import { Palm3D } from '@/components/oasis-3d/models';
import { NakhoolChibi3D, Npc3D, Saud3D } from '@/components/characters/Chibi3D';
import { Kit, Merged, archWallGeometry, useMerged } from './Architecture';
import { SkyDome } from './SkyDome';

// Stages 8 (Jawatha Mosque) and 9 (Ain Al-Harah), approved from the preview renders.
// Built with the same kit, palms, characters, sky and lighting as the seven existing stages.

const PLASTER = '#EEE3CD';
const PLASTER_SHADE = '#DCCFB6';
const TIMBER = '#B07A3E';
export const RUBBLE = ['#CDBB9C', '#BFAE8E', '#D8C8AA', '#B8A584'];

export function Lights() {
  const sun = useRef<THREE.DirectionalLight>(null);
  const { scene } = useThree();
  useEffect(() => {
    const prev = scene.background;
    scene.background = new THREE.Color('#78B9F3');
    const prevFog = scene.fog;
    scene.fog = new THREE.Fog('#D6E7F3', 30, 95);
    const s = sun.current;
    if (s) {
      const cam = s.shadow.camera as THREE.OrthographicCamera;
      cam.left = -22; cam.right = 22; cam.top = 22; cam.bottom = -22; cam.near = 1; cam.far = 70; cam.updateProjectionMatrix();
      s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0015; s.shadow.normalBias = 0.04;
      s.target.position.set(0, 0, -2); s.target.updateMatrixWorld();
    }
    return () => { scene.background = prev; scene.fog = prevFog; };
  }, [scene]);
  return <group>
    {/* Update 1: lower sky fill, stronger sun: clearer form and shadow (same as PROPOSED_LIGHTS) */}
    <hemisphereLight args={['#AFD2F0', '#8E9A5E', 1.05]} />
    <directionalLight ref={sun} position={[-10, 14, 9]} intensity={3.0} color="#FFF0D2" castShadow />
  </group>;
}

/** Rough rubble-stone wall, built from offset blocks in four stone tones. */
export function rubbleWall(k: Kit, x0: number, z0: number, x1: number, z1: number, h: number, seed = 1) {
  const len = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(x1 - x0, z1 - z0);
  k.at([x0, 0, z0], yaw, () => {
    k.box(0.62, h, len, RUBBLE[0], [0, h / 2, len / 2]);
    let r = seed * 9301;
    const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
    for (let row = 0; row < Math.round(h / 0.28); row++) {
      for (let z = (row % 2) * 0.25; z < len - 0.2; z += 0.42 + rnd() * 0.25) {
        const w = 0.32 + rnd() * 0.22;
        k.box(0.66, 0.2 + rnd() * 0.08, w, RUBBLE[Math.floor(rnd() * 4)], [0, 0.15 + row * 0.28, z + w / 2]);
      }
    }
    k.box(0.7, 0.08, len, '#D9CBB0', [0, h + 0.04, len / 2]);
  });
}

export function tree(k: Kit, x: number, z: number, s: number) {
  k.cyl(0.12 * s, 0.18 * s, 2.2 * s, '#6E5236', [x, 1.1 * s, z], [0, 0, 0], 7);
  [[0, 2.6, 0, 1.25], [0.6, 2.2, 0.3, 0.95], [-0.55, 2.3, -0.2, 1.0], [0.1, 3.1, -0.3, 0.85]].forEach(([dx, dy, dz, r]) =>
    k.add(new THREE.DodecahedronGeometry(r * s, 0), '#5E7F3C', [x + dx * s, dy * s, z + dz * s]));
}

/* ------------------------------ Jawatha Mosque ------------------------------ */

export const JAWATHA_START = { x: 0, z: 13.5, yaw: Math.PI };

function JawathaMosque() {
  const g = useMerged((k: Kit) => {
    // Prayer hall: plain white plastered walls, as in the restored mosque.
    k.box(11, 3.1, 7.4, PLASTER, [0, 1.55, -2]);
    k.box(11.15, 0.18, 7.55, PLASTER_SHADE, [0, 3.18, -2]);
    // Parapet stepping up over the entrance bay.
    k.box(4.2, 0.6, 7.4, PLASTER, [-1.6, 3.45, -2]);
    // Entrance porch in front of the hall, with its arched timber door.
    k.box(3.2, 3.5, 1.6, PLASTER, [-1.6, 1.75, 2.3]);
    k.add(archWallGeometry(1.5, 2.6, 0.08, [{ x: 0, w: 1.3, h: 2.35 }], false), '#7B5230', [-1.6, 0, 3.11]);
    k.box(1.3, 2.0, 0.06, TIMBER, [-1.6, 1.0, 3.13]);
    for (let i = 0; i < 5; i++) k.box(1.3, 0.04, 0.07, '#7B5230', [-1.6, 0.25 + i * 0.42, 3.17]);
    // Smaller side door and small square windows.
    k.box(0.9, 1.9, 0.06, TIMBER, [3.4, 0.95, 1.73]);
    for (const x of [1.2, 5.0]) k.box(0.45, 0.45, 0.06, TIMBER, [x, 2.15, 1.73]);
    for (const z of [-4.2, -1.0]) k.box(0.06, 0.45, 0.45, TIMBER, [5.53, 2.15, z]);
    // Timber rain spouts through the parapet.
    for (const [x, z] of [[2.5, 1.75], [-4.2, 1.75], [5.55, -3.5]]) k.box(x === 5.55 ? 0.7 : 0.12, 0.12, x === 5.55 ? 0.12 : 0.7, '#8A5A2B', [x, 2.95, z + (x === 5.55 ? 0 : 0.3)]);
    // Round corner towers with stepped crenellations, like the restored mosque.
    for (const [x, z] of [[-5.5, 1.7], [5.5, 1.7], [-5.5, -5.7], [5.5, -5.7]]) {
      k.cyl(0.95, 1.05, 3.9, PLASTER, [x, 1.95, z], [0, 0, 0], 20);
      k.cyl(1.0, 0.98, 0.16, PLASTER_SHADE, [x, 3.95, z], [0, 0, 0], 20);
      for (let a = 0; a < 8; a++) {
        const t = (a / 8) * Math.PI * 2;
        k.box(0.42, 0.42, 0.28, PLASTER, [x + Math.cos(t) * 0.82, 4.22, z + Math.sin(t) * 0.82], [0, -t, 0]);
      }
    }
    // Low annex (store room) on the east side.
    k.box(3.2, 2.4, 3.6, PLASTER, [7.6, 1.2, -3.6]);
    k.box(0.06, 1.7, 0.85, TIMBER, [9.23, 0.85, -3.6]);
  }, []);
  return <Merged geometry={g} roughness={0.95} />;
}

function JawathaGrounds() {
  const g = useMerged((k: Kit) => {
    // Pale paved forecourt inside a low rubble-stone wall, open towards the visitor.
    k.box(22, 0.06, 18, '#EFE6D3', [0, 0.03, -1]);
    rubbleWall(k, -11, 8, -11, -10, 0.9, 2);
    rubbleWall(k, 11, 8, 11, -10, 0.9, 3);
    rubbleWall(k, -11, -10, 11, -10, 0.9, 4);
    rubbleWall(k, -11, 8, -2.4, 8, 0.9, 5);
    rubbleWall(k, 2.4, 8, 11, 8, 0.9, 6);
    // Path from the gap to the porch.
    for (let z = 8.5; z > 3.4; z -= 0.9) k.box(2.4, 0.07, 0.8, '#E2D6BE', [-1.6 + (z - 8.5) * 0, 0.05, z]);
    // Wall lanterns on posts along the path.
    for (const x of [-3.2, 0]) for (const z of [7, 5]) {
      k.cyl(0.05, 0.06, 1.3, '#4B3A2A', [x, 0.65, z], [0, 0, 0], 6);
      k.box(0.22, 0.28, 0.22, '#F6E2A8', [x, 1.42, z]);
    }
    // Information plaques (the three discovery points).
    for (const [x, z, yaw] of [[-6.5, 4.5, 0.4], [6.8, 4.2, -0.4], [8.2, -7.6, -1.2]]) {
      k.at([x, 0, z], yaw, () => {
        k.box(0.12, 1.0, 0.12, '#5A4430', [0, 0.5, 0]);
        k.box(1.1, 0.75, 0.08, '#7B5230', [0, 1.3, 0], [-0.25, 0, 0]);
        k.box(0.96, 0.6, 0.02, '#E9D6A8', [0, 1.32, 0.05], [-0.25, 0, 0]);
      });
    }
    // Trees behind the mosque, as in the photos.
    tree(k, -8, -13, 1.25); tree(k, -3, -14, 1.4); tree(k, 3, -13.5, 1.3); tree(k, 8.5, -12.5, 1.2); tree(k, 13, -6, 1.1); tree(k, -13.5, -4, 1.15);
  }, []);
  return <Merged geometry={g} roughness={0.95} />;
}

/** The park beside the mosque: a lake with a fountain, palms, a timber kiosk and lawns. */
function JawathaPark() {
  const lake = useMemo(() => {
    const s = new THREE.Shape();
    const pts = 28;
    for (let i = 0; i <= pts; i++) {
      const t = (i / pts) * Math.PI * 2;
      const r = 6 + Math.sin(t * 2) * 1.6 + Math.cos(t * 3) * 0.8;
      const x = Math.cos(t) * r * 1.25, y = Math.sin(t) * r * 0.8;
      if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
    }
    return s;
  }, []);
  const rim = useMerged((k: Kit) => {
    k.box(34, 0.04, 40, '#8FAE5A', [27, 0.02, -2]);
    for (let i = 0; i < 40; i++) {
      const t = (i / 40) * Math.PI * 2;
      const r = 6 + Math.sin(t * 2) * 1.6 + Math.cos(t * 3) * 0.8;
      k.box(1.4, 0.32, 0.6, RUBBLE[i % 4], [24 + Math.cos(t) * r * 1.25, 0.12, -4 - Math.sin(t) * r * 0.8], [0, t, 0]);
    }
    // Timber kiosk on stilts at the lake edge.
    k.at([17.5, 0, -8.5], 0.5, () => {
      k.box(3.2, 0.15, 2.4, '#8A6240', [0, 0.45, 0]);
      for (const [x, z] of [[-1.4, -1], [1.4, -1], [-1.4, 1], [1.4, 1]]) k.box(0.14, 2.4, 0.14, '#6E4A2E', [x, 1.2, z]);
      k.box(3.6, 0.22, 2.8, '#5A3C24', [0, 2.5, 0]);
    });
    // Paved walk between the mosque and the park.
    for (let z = 10; z > -12; z -= 1.1) k.box(2.0, 0.06, 1.0, '#E2D6BE', [13.6, 0.05, z]);
  }, []);
  const fountain = useRef<THREE.Mesh>(null);
  const water = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (fountain.current) fountain.current.scale.set(1, 1 + Math.sin(t * 3) * 0.06, 1);
    if (water.current) (water.current.material as THREE.MeshStandardMaterial).color.setHSL(0.5, 0.48, 0.42 + Math.sin(t * 0.8) * 0.015);
  });
  const palms = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let i = 0; i < 22; i++) {
      const t = (i / 22) * Math.PI * 2;
      const r = 9.2 + (i % 3) * 0.7;
      out.push([24 + Math.cos(t) * r * 1.25, -4 - Math.sin(t) * r * 0.8, 5.5 + (i % 4) * 0.9]);
    }
    return out.filter(([x]) => x > 14.5);
  }, []);
  return <group>
    <Merged geometry={rim} />
    <mesh ref={water} rotation={[-Math.PI / 2, 0, 0]} position={[24, 0.06, -4]} receiveShadow>
      <shapeGeometry args={[lake]} />
      <meshStandardMaterial color="#3FA6B0" roughness={0.25} metalness={0.08} />
    </mesh>
    <mesh ref={fountain} position={[24.5, 0.9, -4.5]}>
      <coneGeometry args={[0.45, 1.8, 10, 1, true]} />
      <meshStandardMaterial color="#E8F7F6" transparent opacity={0.75} />
    </mesh>
    {palms.map(([x, z, h], i) => <group key={i} position={[x, 0, z]}><Palm3D height={h} seed={700 + i} sway lush /></group>)}
  </group>;
}

export function JawathaPreview({ actors = true, lights = true }: { actors?: boolean; lights?: boolean }) {
  const ground = useMerged((k: Kit) => { k.box(120, 0.02, 120, '#E3D2AE', [0, -0.01, -10]); }, []);
  return <group>
    {lights ? <Lights /> : null}
    <Merged geometry={ground} roughness={1} />
    <JawathaGrounds />
    <JawathaMosque />
    <JawathaPark />
    {JAWATHA_PLANTERS.map(([x, z], i) => <PlanterPalm key={i} x={x} z={z} height={3.2 + (i % 2) * 0.4} seed={300 + i} />)}
    <GrassTufts areas={JAWATHA_LAWN} seed={41} />
    <Shrubs areas={JAWATHA_SHRUBS} tone="desert" seed={43} />
    {[[-16, -2, 7], [-15, 6, 6.2], [-17, -9, 6.8], [-13, 11, 5.8]].map(([x, z, h], i) => <group key={i} position={[x, 0, z]}><Palm3D height={h} seed={760 + i} lush /></group>)}
    {actors ? <>
      <group position={[JAWATHA_START.x, 0, JAWATHA_START.z]} rotation={[0, JAWATHA_START.yaw, 0]}><Saud3D /></group>
      <group position={[JAWATHA_START.x + 0.9, 0, JAWATHA_START.z + 0.6]} rotation={[0, Math.PI, 0]}><NakhoolChibi3D /></group>
      <group position={[-1.6, 0, 5.6]} rotation={[0, 0.2, 0]}><Npc3D kind="elder" action="talk" /></group>
    </> : null}
    <SkyDome preset="day" sunAz={-0.5} />
  </group>;
}

/* ------------------------------ Ain Al-Harah ------------------------------ */

export const HARAH_START = { x: -1.5, z: 13, yaw: Math.PI };
const POOL = { x: 0, z: -4, w: 15, d: 10, depth: 1.6 };

function HarahPool() {
  const g = useMerged((k: Kit) => {
    const { x, z, w, d, depth } = POOL;
    // Sloped white rubble embankments on all four sides of the spring basin.
    const bank = (cx: number, cz: number, len: number, yaw: number) => k.at([cx, 0, cz], yaw, () => {
      for (let i = 0; i < 4; i++) k.box(len, 0.42, 0.6, i % 2 ? '#E7E3D8' : '#DCD7CA', [0, -0.2 - i * 0.38, 0.3 + i * 0.32], [0.55, 0, 0]);
      for (let j = 0; j < len / 0.7; j++) k.box(0.62, 0.05, 0.5, RUBBLE[j % 4], [-len / 2 + j * 0.7 + 0.35, -0.55, 0.62], [0.55, 0, 0]);
    });
    bank(x, z - d / 2, w, 0); bank(x, z + d / 2, w, Math.PI); bank(x - w / 2, z, d, Math.PI / 2); bank(x + w / 2, z, d, -Math.PI / 2);
    k.box(w + 2, 0.1, d + 2, '#7F8A86', [x, -depth, z]);
    // Stone steps down into the water on the near side.
    for (let i = 0; i < 5; i++) k.box(2.6, 0.3, 0.45, '#D8D2C3', [x - 3.5, -0.15 - i * 0.3, z + d / 2 - 0.1 - i * 0.42]);
    // Deck, railings and lamp pillars around the rim.
    k.box(w + 6, 0.08, 3, '#E9E0CC', [x, 0.04, z + d / 2 + 1.6]);
    k.box(w + 6, 0.08, 3, '#E9E0CC', [x, 0.04, z - d / 2 - 1.6]);
    for (let i = 0; i <= 10; i++) {
      for (const side of [-1, 1]) {
        const px = x - w / 2 - 1 + i * ((w + 2) / 10), pz = z + side * (d / 2 + 0.4);
        if (side === 1 && Math.abs(px - (x - 3.5)) < 1.6) continue;
        k.box(0.32, 0.9, 0.32, '#F1EBDD', [px, 0.45, pz]);
        if (i % 2 === 0) { k.cyl(0.05, 0.05, 1.2, '#4B3A2A', [px, 1.5, pz], [0, 0, 0], 6); k.box(0.26, 0.3, 0.26, '#F6E2A8', [px, 2.2, pz]); }
      }
    }
    for (const side of [-1, 1]) k.box(w + 2, 0.12, 0.2, '#F1EBDD', [x, 0.95, z + side * (d / 2 + 0.4)]);
    // Two little canopy kiosks on the rim, like the restored spring park.
    for (const [kx, kz] of [[-9.5, -9.2], [6.5, -9.2]]) {
      for (const [dx, dz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) k.box(0.12, 1.9, 0.12, '#F1EBDD', [kx + dx, 0.95, kz + dz]);
      k.add(new THREE.ConeGeometry(1.5, 0.9, 4), '#C9A86A', [kx, 2.35, kz], [0, Math.PI / 4, 0]);
    }
  }, []);
  const water = useMemo(() => new THREE.PlaneGeometry(POOL.w + 1.2, POOL.d + 1.2, 30, 20), []);
  useEffect(() => () => water.dispose(), [water]);
  const vents = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const pos = water.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), py = pos.getY(i);
      let zz = Math.sin(px * 0.9 + t * 1.4) * 0.03 + Math.cos(py * 1.1 - t) * 0.025;
      // The spring wells up through vents in the basin floor.
      for (const [vx, vy] of [[-3, 1], [2.5, -1.5], [4.5, 2]]) { const dd = Math.hypot(px - vx, py - vy); zz += Math.max(0, 0.09 - dd * 0.05) * (1 + Math.sin(t * 4 - dd * 3)); }
      pos.setZ(i, zz);
    }
    pos.needsUpdate = true; water.computeVertexNormals();
    vents.current.forEach((m, i) => { if (!m) return; const a = (t * 0.6 + i / 3) % 1; m.scale.setScalar(0.4 + a * 2.2); (m.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - a); });
  });
  return <group>
    <Merged geometry={g} roughness={0.95} />
    <mesh geometry={water} rotation={[-Math.PI / 2, 0, 0]} position={[POOL.x, -0.55, POOL.z]} receiveShadow>
      <meshStandardMaterial color="#2F8E99" roughness={0.22} metalness={0.1} flatShading />
    </mesh>
    {[[-3, -1], [2.5, 1.5], [4.5, -2]].map(([vx, vz], i) => <mesh key={i} ref={m => { vents.current[i] = m; }} rotation={[-Math.PI / 2, 0, 0]} position={[POOL.x + vx, -0.48, POOL.z + vz]}>
      <ringGeometry args={[0.35, 0.45, 20]} /><meshBasicMaterial color="#E6FAF6" transparent opacity={0.4} depthWrite={false} />
    </mesh>)}
  </group>;
}

/** Stone-lined channels leaving the basin, with timber sluice gates, running to the palm gardens. */
/** gates: bit 0 west, bit 1 middle, bit 2 east grove. The feeder from the basin always runs. */
function HarahChannels({ gates }: { gates: number }) {
  const g = useMerged((k: Kit) => {
    const lined = (x0: number, z0: number, x1: number, z1: number) => {
      const len = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(x1 - x0, z1 - z0);
      k.at([x0, 0, z0], yaw, () => {
        k.box(1.3, 0.06, len, '#6F7C77', [0, 0.04, len / 2]);
        for (const s of [-1, 1]) for (let j = 0; j < len / 0.55; j++) k.box(0.32, 0.42, 0.5, RUBBLE[(j + (s > 0 ? 1 : 0)) % 4], [s * 0.78, 0.21, j * 0.55 + 0.27]);
      });
    };
    lined(POOL.x + 4, POOL.z + POOL.d / 2 + 0.2, POOL.x + 4, 6);
    lined(POOL.x + 4, 6, -6, 11);
    lined(POOL.x + 4, 6, POOL.x + 4, 14);
    lined(POOL.x + 4, 6, 13, 11);
    // Timber sluice gates where the channel splits in three.
    for (const [gx, gz, yaw] of [[2.6, 6.9, 1.1], [4, 7.4, 0], [5.4, 6.9, -1.1]]) k.at([gx, 0, gz], yaw, () => {
      for (const s of [-1, 1]) k.box(0.18, 1.1, 0.18, '#6E4A2E', [s * 0.75, 0.2, 0]);
      k.box(1.7, 0.16, 0.2, '#6E4A2E', [0, 0.82, 0]);
      k.box(1.3, 0.55, 0.08, '#A9784A', [0, 0.05, 0]);
      k.cyl(0.08, 0.08, 0.5, '#4B3A2A', [0, 1.05, 0], [0, 0, 0], 6);
    });
  }, []);
  const flow = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    flow.current.forEach((m, i) => { if (m) (m.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.12 + Math.sin(clock.elapsedTime * 3 + i) * 0.05; });
  });
  const strips: [number, number, number, number][] = [[4, 1.2, 4, 6], [4, 6, -6, 11], [4, 6, 4, 14], [4, 6, 13, 11]];
  return <group>
    <Merged geometry={g} />
    {strips.map(([x0, z0, x1, z1], i) => {
      if (i > 0 && !(gates & (1 << (i - 1)))) return null;
      const len = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(x1 - x0, z1 - z0);
      return <group key={i} position={[(x0 + x1) / 2, 0.16, (z0 + z1) / 2]} rotation={[0, yaw, 0]}>
        <mesh ref={m => { flow.current[i] = m; }} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.05, len]} /><meshStandardMaterial color="#3FA6B0" emissive="#5FC4CC" emissiveIntensity={0.12} roughness={0.3} />
        </mesh>
      </group>;
    })}
  </group>;
}

/** Al-Mubarraz behind the spring: plain houses and the minaret seen in the photo. */
function HarahTown() {
  const g = useMerged((k: Kit) => {
    for (let i = 0; i < 9; i++) {
      const x = -22 + i * 5.2, h = 4 + (i % 3) * 1.6, d = 4 + (i % 2);
      k.box(4.6, h, d, i % 2 ? '#E2D4BC' : '#D9C9AE', [x, h / 2, -20 - (i % 2) * 1.5]);
      k.box(4.7, 0.25, d + 0.1, '#CDBB9C', [x, h + 0.12, -20 - (i % 2) * 1.5]);
      for (let w = -1; w <= 1; w++) k.box(0.6, 0.8, 0.06, '#7B6650', [x + w * 1.3, h * 0.6, -20 - (i % 2) * 1.5 + d / 2 + 0.03]);
    }
    // Minaret: shaft, balcony and an arched lantern, after the minaret behind the spring.
    const mx = -7, mz = -15;
    k.cyl(1.1, 1.3, 8, '#D6B49C', [mx, 4, mz], [0, 0, 0], 16);
    k.cyl(1.6, 1.4, 0.35, '#E9DCCB', [mx, 8.2, mz], [0, 0, 0], 16);
    k.cyl(1.05, 1.05, 2.4, '#E9DCCB', [mx, 9.6, mz], [0, 0, 0], 16);
    for (let a = 0; a < 8; a++) { const t = (a / 8) * Math.PI * 2; k.box(0.35, 1.4, 0.1, '#8A6A55', [mx + Math.cos(t) * 1.06, 9.6, mz + Math.sin(t) * 1.06], [0, -t + Math.PI / 2, 0]); }
    k.add(new THREE.SphereGeometry(1.05, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#E9DCCB', [mx, 10.8, mz]);
    k.cyl(0.05, 0.05, 0.9, '#C9A86A', [mx, 12.1, mz], [0, 0, 0], 6);
  }, []);
  return <Merged geometry={g} roughness={0.95} />;
}

/** Jawatha park lawn (the lake and the paved walk stay clear) and shrubs outside the low walls. */
const JAWATHA_LAWN: ScatterArea[] = [
  { x0: 15, x1: 43, z0: 8.5, z1: 17, count: 120 }, { x0: 15, x1: 43, z0: -21, z1: -14, count: 110 }, { x0: 35, x1: 43, z0: -14, z1: 8.5, count: 80 },
];
/** Palms in plaster planters at the inner corners of the forecourt (colliders in adventure3dLayout.ts). */
export const JAWATHA_PLANTERS: [number, number][] = [[-9.4, 6.4], [9.4, 6.4], [-9.4, -8.4], [9.4, -8.6]];
const JAWATHA_SHRUBS: ScatterArea[] = [{ x0: -11.8, x1: -11.2, z0: -9, z1: 7, count: 10 }, { x0: -10, x1: 10, z0: -10.9, z1: -10.4, count: 12 }];

/** Lawn tufts (Update 1): the flat green field gets texture and colour variation. */
const HARAH_LAWN: ScatterArea[] = [{ x0: -17.5, x1: 21.5, z0: 4.4, z1: 17.6, count: 260 }];

export function HarahPreview({ actors = true, lights = true, gates = 0 }: { actors?: boolean; lights?: boolean; gates?: number }) {
  // Ground with an opening for the sunken spring basin.
  const ground = useMerged((k: Kit) => {
    const { x, z, w, d } = POOL, x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
    k.box(120, 0.02, z0 + 70, '#D9C7A2', [0, -0.01, (z0 - 70) / 2]);
    k.box(120, 0.02, 50 - z1, '#D9C7A2', [0, -0.01, (z1 + 50) / 2]);
    k.box(60 + x0, 0.02, d, '#D9C7A2', [(-60 + x0) / 2, -0.01, z]);
    k.box(60 - x1, 0.02, d, '#D9C7A2', [(x1 + 60) / 2, -0.01, z]);
    k.box(40, 0.03, 14, '#9AAE62', [2, 0.0, 11]);
  }, []);
  const palms: [number, number, number][] = [[-8, 11.5, 6], [-9.5, 9, 6.8], [-7, 13.5, 5.6], [15, 11, 6.4], [14, 13.5, 5.8], [16.5, 9, 6.9], [4, 15.5, 6.2], [2.2, 16.5, 5.6], [5.8, 16.8, 6.6],
    [-14, -10, 7], [14, -10, 6.6], [-16, 2, 6.2], [18, 0, 7.1], [-12, -14, 6.4], [11, -14, 6]];
  return <group>
    {lights ? <Lights /> : null}
    <Merged geometry={ground} roughness={1} />
    <HarahTown />
    <HarahPool />
    <HarahChannels gates={actors ? 7 : gates} />
    {palms.map(([x, z, h], i) => <group key={i} position={[x, 0, z]}><Palm3D height={h} seed={820 + i} sway={i < 9} lush /></group>)}
    <GrassTufts areas={HARAH_LAWN} seed={31} />
    {actors ? <>
      <group position={[HARAH_START.x, 0, HARAH_START.z]} rotation={[0, HARAH_START.yaw, 0]}><Saud3D /></group>
      <group position={[HARAH_START.x + 0.9, 0, HARAH_START.z + 0.6]} rotation={[0, Math.PI, 0]}><NakhoolChibi3D /></group>
      <group position={[1.5, 0, 6.6]} rotation={[0, 0.6, 0]}><Npc3D kind="farmer" action="talk" /></group>
    </> : null}
    <SkyDome preset="day" sunAz={0.4} />
  </group>;
}
