import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@/components/oasis-3d/runtime';
import { Palm3D } from '@/components/oasis-3d/models';
import { NakhoolChibi3D, Npc3D, Saud3D } from '@/components/characters/Chibi3D';
import { Kit, Merged, archWallGeometry, useMerged } from './Architecture';
import { SkyDome } from './SkyDome';
import { Lights, RUBBLE } from './NewStagesPreview';

// Preview scenes for the next expansion: Al-Ahsa farms (roses, Hasawi lemon, Hasawi rice),
// Al-Asfar Lake, and the "Hajar booth" that fills up with one exhibit per stage.
// Art-review only until the designs are approved.

const rnd = (seed: number) => { let r = seed * 9301 + 49297; return () => { r = (r * 9301 + 49297) % 233280; return r / 233280; }; };

/* ------------------------------ Al-Ahsa farms ------------------------------ */

/** Hasawi rose (Rosa damascena): a dense leafy shrub with open pink blooms and buds, as in the farm photos. */
const ROSE_PINKS = ['#E0679F', '#EA86B5', '#D4558F', '#F2A3C7'];
function roseBloom(k: Kit, x: number, y: number, z: number, s: number, col: string, r: () => number) {
  const tilt = (r() - 0.5) * 0.8;
  // cupped centre and five soft outer petals
  k.add(new THREE.SphereGeometry(0.07 * s, 8, 6), col, [x, y + 0.02 * s, z], [tilt, 0, 0], [1, 0.7, 1]);
  for (let p = 0; p < 5; p++) {
    const a = p / 5 * Math.PI * 2 + r();
    k.add(new THREE.SphereGeometry(0.065 * s, 7, 5), col, [x + Math.cos(a) * 0.07 * s, y, z + Math.sin(a) * 0.07 * s], [0, -a, 0.5], [1.15, 0.38, 0.9]);
  }
  k.add(new THREE.SphereGeometry(0.02 * s, 6, 4), '#F2C14E', [x, y + 0.05 * s, z]);
}
function roseBush(k: Kit, x: number, z: number, r: () => number) {
  const leaf = ['#3F6E2C', '#4E7F36', '#5A8C3F'];
  for (let i = 0; i < 5; i++) {
    const a = r() * Math.PI * 2, d = i ? 0.22 + r() * 0.18 : 0;
    k.add(new THREE.IcosahedronGeometry(0.32 + r() * 0.12, 1), leaf[i % 3], [x + Math.cos(a) * d, 0.42 + r() * 0.45, z + Math.sin(a) * d], [r(), r(), r()], [1, 0.85, 1]);
  }
  for (let i = 0; i < 9; i++) {
    const a = r() * Math.PI * 2, h = 0.5 + r() * 0.75, d = 0.3 + r() * 0.2;
    const bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d;
    if (i % 4 === 3) k.add(new THREE.SphereGeometry(0.045, 6, 5), '#C2477F', [bx, h, bz], [0, 0, 0], [1, 1.5, 1]); // bud
    else roseBloom(k, bx, h, bz, 1 + r() * 0.35, ROSE_PINKS[i % 4], r);
  }
}

/** Woven palm-leaf basket (red and natural bands, rope handles) heaped with rose blooms and petals. */
function roseBasket(k: Kit, x: number, y: number, z: number, s = 1) {
  const r = rnd(Math.abs(Math.round((x * 7 + z * 13) * 10)) + 1);
  k.cyl(0.27 * s, 0.21 * s, 0.24 * s, '#CDAE74', [x, y + 0.12 * s, z], [0, 0, 0], 20);
  for (const dy of [0.06, 0.16]) k.cyl(0.272 * s, 0.25 * s, 0.03 * s, '#B3263A', [x, y + dy * s, z], [0, 0, 0], 20);
  for (const side of [-1, 1]) k.add(new THREE.TorusGeometry(0.06 * s, 0.012 * s, 6, 12), '#D8C08A', [x + side * 0.28 * s, y + 0.22 * s, z], [0, Math.PI / 2, 0]);
  k.add(new THREE.SphereGeometry(0.24 * s, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#E27BAB', [x, y + 0.22 * s, z], [0, 0, 0], [1, 0.45, 1]);
  for (let j = 0; j < 6; j++) {
    const a = j / 6 * Math.PI * 2;
    roseBloom(k, x + Math.cos(a) * 0.13 * s, y + 0.3 * s, z + Math.sin(a) * 0.13 * s, 0.9 * s, ROSE_PINKS[j % 4], r);
  }
}

function lemonTree(k: Kit, x: number, z: number, r: () => number) {
  k.cyl(0.09, 0.13, 1.1, '#6E5236', [x, 0.55, z], [0, 0, 0], 7);
  k.add(new THREE.DodecahedronGeometry(0.95, 0), '#2F6B2E', [x, 1.55, z]);
  k.add(new THREE.DodecahedronGeometry(0.6, 0), '#3A7A34', [x + 0.4, 1.95, z - 0.2]);
  for (let i = 0; i < 9; i++) {
    const a = r() * Math.PI * 2, y = 1.1 + r() * 0.9;
    k.add(new THREE.SphereGeometry(0.1, 6, 5), '#8DBE3A', [x + Math.cos(a) * 0.85, y, z + Math.sin(a) * 0.85]);
  }
}

export function FarmsPreview({ actors = true, lights = true }: { actors?: boolean; lights?: boolean }) {
  const g = useMerged((k: Kit) => {
    const r = rnd(41);
    k.box(120, 0.02, 120, '#7B8F4E', [0, -0.01, -10]);
    // Earth paths between plots.
    k.box(3, 0.03, 40, '#C9B48C', [0, 0.005, -2]);
    k.box(40, 0.03, 2.6, '#C9B48C', [0, 0.006, 2]);
    // Rose field (west): low bushes in neat rows on darker soil.
    k.box(14, 0.05, 11, '#8C6B4A', [-9.5, 0.02, -5]);
    for (let x = -15.5; x <= -3.6; x += 1.3) for (let z = -9.8; z <= -0.2; z += 1.5) roseBush(k, x, z, r);
    // Hasawi lemon orchard (east).
    k.box(14, 0.05, 11, '#7E6748', [9.5, 0.02, -5]);
    for (let x = 4; x <= 15.2; x += 2.8) for (let z = -9.5; z <= -0.6; z += 2.9) lemonTree(k, x, z, r);
    // Hasawi rice paddy (front west): flooded, bright green shoots, low earth bunds.
    k.box(12, 0.04, 8, '#5E8E8A', [-9, 0.02, 9]);
    for (const [cx, cz, w, d] of [[-9, 4.9, 12.4, 0.4], [-9, 13.1, 12.4, 0.4], [-15.1, 9, 0.4, 8.6], [-2.9, 9, 0.4, 8.6]]) k.box(w, 0.32, d, '#A58A63', [cx, 0.16, cz]);
    for (let x = -14.4; x <= -3.6; x += 0.7) for (let z = 5.6; z <= 12.4; z += 0.7) k.box(0.08, 0.36 + r() * 0.12, 0.08, r() > 0.5 ? '#7FBF3E' : '#6FAE35', [x + r() * 0.2, 0.2, z + r() * 0.2]);
    // "Jameed" corner (front east): sun-drying lemons on a mat and sealed glass jars on a bench.
    k.box(4, 0.04, 2.6, '#C9A86A', [8.5, 0.03, 8]);
    for (let i = 0; i < 40; i++) k.add(new THREE.SphereGeometry(0.11, 6, 5), i % 3 ? '#C8B23C' : '#A88B2C', [7 + (i % 10) * 0.32, 0.12, 7.2 + Math.floor(i / 10) * 0.42]);
    k.box(3.2, 0.12, 0.8, '#8A6240', [8.5, 0.85, 10.2]);
    for (const dx of [-1.4, 1.4]) k.box(0.12, 0.85, 0.7, '#6E4A2E', [8.5 + dx, 0.42, 10.2]);
    for (let i = 0; i < 6; i++) k.cyl(0.17, 0.17, 0.45, '#9C7A2E', [7.2 + i * 0.52, 1.14, 10.2], [0, 0, 0], 10);
    // Picked roses in woven baskets by the field.
    roseBasket(k, -2.6, 0, 1.2, 1.4); roseBasket(k, -3.3, 0, 1.5, 1.2);
    // Palm-frond shade (areesh) with a bench, as on Al-Ahsa farms.
    k.at([13.5, 0, 8.5], 0, () => {
      for (const [x, z] of [[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.2], [1.6, 1.2]]) k.box(0.16, 2.3, 0.16, '#7A5A3A', [x, 1.15, z]);
      for (let i = 0; i < 12; i++) k.box(3.6, 0.06, 0.24, i % 2 ? '#B89A62' : '#A68752', [0, 2.33, -1.4 + i * 0.25]);
      k.box(2.6, 0.4, 0.8, '#C9A86A', [0, 0.2, -0.6]);
    });
    // Little irrigation channel along the main path.
    for (const s of [-1, 1]) k.box(0.18, 0.22, 40, RUBBLE[1], [1.9 + s * 0.4, 0.1, -2]);
    k.box(0.62, 0.03, 40, '#3FA6B0', [1.9, 0.1, -2]);
  }, []);
  const palms: [number, number, number][] = [];
  for (let i = 0; i < 12; i++) palms.push([-19 + (i % 2) * 1.5, -14 + i * 2.6, 6 + (i % 3) * 0.8], [19 - (i % 2) * 1.5, -14 + i * 2.6, 6.2 + (i % 3) * 0.7]);
  for (let x = -16; x <= 16; x += 3.2) palms.push([x, -15.5, 6.5 + Math.abs(x % 2)]);
  return <group>
    {lights ? <Lights /> : null}
    <Merged geometry={g} roughness={0.95} />
    {palms.map(([x, z, h], i) => <group key={i} position={[x, 0, z]}><Palm3D height={h} seed={900 + i} lush sway={i < 8} /></group>)}
    {actors ? <>
      <group position={[0, 0, 14]} rotation={[0, Math.PI, 0]}><Saud3D costume="farmer" /></group>
      <group position={[0.9, 0, 14.6]} rotation={[0, Math.PI, 0]}><NakhoolChibi3D /></group>
      <group position={[-1.8, 0, 3.4]} rotation={[0, 0.4, 0]}><Npc3D kind="farmer" action="talk" /></group>
    </> : null}
    <SkyDome preset="day" sunAz={-0.3} />
  </group>;
}

/* ------------------------------ Al-Asfar Lake ------------------------------ */

function Birds() {
  const flock = useRef<THREE.Group>(null);
  const birds = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.9, z: Math.ceil(i / 2) * 0.8 })), []);
  const wings = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (flock.current) { flock.current.position.set(Math.sin(t * 0.12) * 14, 9 + Math.sin(t * 0.5) * 0.4, -12 + Math.cos(t * 0.12) * 6); flock.current.rotation.y = -t * 0.12 + Math.PI / 2; }
    wings.current.forEach((w, i) => { if (w) w.rotation.z = Math.sin(t * 6 + i) * 0.5; });
  });
  return <group ref={flock}>{birds.map((b, i) => <group key={i} position={[b.x, 0, b.z]}>
    <mesh><coneGeometry args={[0.08, 0.5, 5]} /><meshStandardMaterial color="#F4F1EA" /></mesh>
    <group ref={w => { wings.current[i] = w; }}>
      <mesh position={[0.3, 0, 0]} rotation={[0, 0, 0.1]}><boxGeometry args={[0.6, 0.03, 0.18]} /><meshStandardMaterial color="#EDE8DE" /></mesh>
      <mesh position={[-0.3, 0, 0]} rotation={[0, 0, -0.1]}><boxGeometry args={[0.6, 0.03, 0.18]} /><meshStandardMaterial color="#EDE8DE" /></mesh>
    </group>
  </group>)}</group>;
}

export function AsfarPreview({ actors = true, lights = true }: { actors?: boolean; lights?: boolean }) {
  const lake = useMemo(() => {
    const s = new THREE.Shape();
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * Math.PI * 2;
      const r = 13 + Math.sin(t * 3) * 2.4 + Math.cos(t * 5) * 1.2;
      const x = Math.cos(t) * r * 1.6, y = Math.sin(t) * r * 0.75;
      if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
    }
    return s;
  }, []);
  const g = useMerged((k: Kit) => {
    const r = rnd(77);
    k.box(160, 0.02, 160, '#E4C88E', [0, -0.01, -20]);
    // Golden dunes around the water.
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, d = 30 + r() * 12;
      k.add(new THREE.SphereGeometry(5 + r() * 4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? '#E2BE7E' : '#D9B26E', [Math.cos(a) * d * 1.3, -0.4, -14 + Math.sin(a) * d * 0.8], [0, 0, 0], [1.6, 0.5 + r() * 0.3, 1]);
    }
    // Reeds and tamarisk on the shore.
    for (let i = 0; i < 46; i++) {
      const t = (i / 46) * Math.PI * 2, rr = 14.5 + Math.sin(t * 3) * 2.4 + Math.cos(t * 5) * 1.2 + r() * 1.5;
      const x = Math.cos(t) * rr * 1.6, z = -14 - Math.sin(t) * rr * 0.75;
      if (z > -2 && Math.abs(x) < 4) continue;
      if (i % 3 === 0) { k.cyl(0.08, 0.12, 1, '#7A5A3A', [x, 0.5, z], [0, 0, 0], 6); k.add(new THREE.DodecahedronGeometry(0.8, 0), '#6E8A4A', [x, 1.4, z], [0, 0, 0], [1, 0.8, 1]); }
      else for (let j = 0; j < 5; j++) k.box(0.05, 0.9 + r() * 0.6, 0.05, j % 2 ? '#8FA052' : '#A3A85A', [x + r() * 0.6, 0.5, z + r() * 0.6]);
    }
    // Wooden boardwalk and a bird-watching hide reaching over the water.
    for (let z = 4; z > -6; z -= 0.6) k.box(2, 0.1, 0.5, '#9C744A', [0, 0.45, z]);
    for (let z = 4; z > -6; z -= 2) for (const s of [-1, 1]) k.box(0.12, 1.4, 0.12, '#6E4A2E', [s * 0.95, 0.5, z]);
    k.at([0, 0, -7], 0, () => {
      k.box(3.6, 0.12, 3, '#9C744A', [0, 0.45, 0]);
      for (const [x, z] of [[-1.7, -1.4], [1.7, -1.4], [-1.7, 1.4], [1.7, 1.4]]) k.box(0.14, 2.6, 0.14, '#6E4A2E', [x, 1.5, z]);
      k.box(4, 0.18, 3.4, '#5A3C24', [0, 2.85, 0]);
      k.box(3.6, 0.8, 0.08, '#8A6240', [0, 1.0, -1.45]);
    });
    // A reserve sign at the start of the boardwalk.
    k.box(0.12, 1.4, 0.12, '#5A4430', [-2, 0.7, 5.5]);
    k.box(1.4, 0.8, 0.08, '#2F6B5E', [-2, 1.5, 5.5]);
    k.box(0.12, 1.4, 0.12, '#5A4430', [-1.4, 0.7, 5.5]);
    // Shore sign about the oasis drainage water.
    for (const x of [5.9, 7.1]) k.box(0.12, 1.4, 0.12, '#5A4430', [x, 0.7, -0.6]);
    k.box(1.5, 0.8, 0.08, '#2F5F6B', [6.5, 1.5, -0.6]);
  }, []);
  const water = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (water.current) (water.current.material as THREE.MeshStandardMaterial).color.setHSL(0.49, 0.42, 0.4 + Math.sin(clock.elapsedTime * 0.6) * 0.015); });
  return <group>
    {lights ? <Lights /> : null}
    <Merged geometry={g} roughness={1} />
    <mesh ref={water} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, -14]} receiveShadow>
      <shapeGeometry args={[lake]} /><meshStandardMaterial color="#3E9EA6" roughness={0.22} metalness={0.08} />
    </mesh>
    {/* Water birds resting on the lake. */}
    {[[-6, -12], [-5, -13.5], [5, -16], [6.5, -15], [9, -11], [-10, -17], [3, -20]].map(([x, z], i) => <group key={i} position={[x, 0.12, z]} rotation={[0, i, 0]}>
      <mesh><sphereGeometry args={[0.28, 8, 6]} /><meshStandardMaterial color={i % 2 ? '#6F5A44' : '#F2EFE6'} /></mesh>
      <mesh position={[0.25, 0.22, 0]}><sphereGeometry args={[0.12, 6, 5]} /><meshStandardMaterial color="#3B4A3A" /></mesh>
    </group>)}
    <Birds />
    {actors ? <>
      <group position={[0, 0.5, 2.5]} rotation={[0, Math.PI, 0]}><Saud3D /></group>
      <group position={[0.7, 0.5, 3.2]} rotation={[0, Math.PI, 0]}><NakhoolChibi3D /></group>
      <group position={[-2.8, 0, 6]} rotation={[0, 0.6, 0]}><Npc3D kind="elder" action="talk" /></group>
    </> : null}
    <SkyDome preset="day" sunAz={0.2} />
  </group>;
}

/* ------------------------------ Al-Amiriya School ------------------------------ */

/** The Amiri school near Souq Al-Qaisariya: a two-storey mud-plastered building with an arcade and an athel-wood gate. */
export function AmiriyaPreview({ actors = true }: { actors?: boolean }) {
  const g = useMerged((k: Kit) => {
    const WALL = '#DCC6A0', TRIM = '#CDB48A', WOOD = '#6B4A2C';
    k.box(80, 0.02, 80, '#D9C7A2', [0, -0.01, 0]);
    // Paved street from the souq to the school.
    k.box(6, 0.04, 30, '#CBB793', [0, 0.01, 6]);
    k.at([0, 0, -6], 0, () => {
      // Ground floor: arcade of round arches across the front, shaded behind.
      k.box(15.6, 3.2, 7.4, '#8E7558', [0, 1.6, -3.9]);
      k.add(archWallGeometry(16, 3.4, 0.5, [-6, -3.6, 3.6, 6].map(x => ({ x, w: 1.9, h: 2.6 })), false), WALL, [0, 0, 0]);
      // Upper floor set back a little, with timber-shuttered windows.
      k.box(15.6, 3.0, 7, WALL, [0, 4.9, -3.6]);
      for (const x of [-6, -3.6, -1.2, 1.2, 3.6, 6]) { k.box(1.0, 1.3, 0.08, WOOD, [x, 4.9, -0.06]); k.box(1.2, 0.12, 0.2, TRIM, [x, 5.65, -0.02]); }
      k.box(16.2, 0.22, 7.8, TRIM, [0, 3.4, -3.7]);
      // Parapet with stepped crenellations.
      k.box(16, 0.5, 0.4, WALL, [0, 6.65, -0.2]);
      for (let x = -7.6; x <= 7.61; x += 0.95) { k.box(0.5, 0.35, 0.4, WALL, [x, 7.05, -0.2]); k.box(0.24, 0.22, 0.4, WALL, [x, 7.32, -0.2]); }
      // Central entrance bay: taller frame and the heavy athel-wood gate.
      k.box(3.4, 7.6, 0.8, WALL, [0, 3.8, 0.1]);
      k.add(archWallGeometry(2.4, 3.4, 0.1, [{ x: 0, w: 2.0, h: 3.0 }], false), '#4E3520', [0, 0, 0.52]);
      k.box(2.0, 2.4, 0.08, WOOD, [0, 1.2, 0.54]);
      for (let i = 0; i < 6; i++) k.box(2.0, 0.05, 0.1, '#3E2A18', [0, 0.2 + i * 0.42, 0.6]);
      for (let i = 0; i < 12; i++) k.add(new THREE.SphereGeometry(0.035, 5, 4), '#B88A45', [-0.8 + (i % 4) * 0.53, 0.5 + Math.floor(i / 4) * 0.7, 0.62]);
      k.box(2.2, 0.6, 0.06, '#294D3B', [0, 5.6, 0.52]);
    });
    // Neighbouring old houses and the Qaisariya side of the street.
    for (const [x, z, h] of [[-12, -4, 5.5], [12, -4, 5], [-12, 6, 4.5], [12, 7, 4.8]]) { k.box(6, h, 6, '#D4BE98', [x, h / 2, z]); k.box(6.2, 0.25, 6.2, TRIM, [x, h, z]); }
  }, []);
  return <group>
    <Lights />
    <Merged geometry={g} roughness={0.95} />
    {actors ? <>
      <group position={[0, 0, 9]} rotation={[0, Math.PI, 0]}><Saud3D /></group>
      <group position={[0.9, 0, 9.6]} rotation={[0, Math.PI, 0]}><NakhoolChibi3D /></group>
      <group position={[-1.8, 0, 2.6]} rotation={[0, 0.4, 0]}><Npc3D kind="elder" action="talk" /></group>
    </> : null}
    <SkyDome preset="day" sunAz={-0.4} />
  </group>;
}

/* ------------------------------ Hajar booth ------------------------------ */

/** The exhibition booth with `count` of its ten exhibits in place (one per stage before the opening). */
export function BoothPreview({ count = 10 }: { count?: number }) {
  const g = useMerged((k: Kit) => {
    k.box(40, 0.02, 40, '#E9DFCB', [0, -0.01, 0]);
    // Booth shell: back wall, side walls, header sign band and a low counter.
    k.box(10, 3.4, 0.25, '#F6F0E5', [0, 1.7, -3]);
    for (const s of [-1, 1]) k.box(0.25, 3.4, 4, '#F6F0E5', [s * 5, 1.7, -1]);
    k.box(10.4, 0.7, 0.4, '#294D3B', [0, 3.6, -2.8]);
    k.box(10.2, 0.08, 0.42, '#B88A45', [0, 3.22, -2.8]);
    k.box(10, 0.06, 4.2, '#D6B98B', [0, 0.03, -1]);
    // Ten numbered pedestals: back row of six, front row of four.
    const spots: [number, number][] = [[-4, -2.3], [-2.4, -2.3], [-0.8, -2.3], [0.8, -2.3], [2.4, -2.3], [4, -2.3], [-3, -0.4], [-1, -0.4], [1, -0.4], [3, -0.4]];
    spots.forEach(([x, z], i) => {
      k.box(1, 0.9, 0.9, i < count ? '#E7D9C3' : '#EFE9DD', [x, 0.45, z]);
      k.box(1.06, 0.06, 0.96, '#B88A45', [x, 0.92, z]);
      if (i >= count) return;
      const y = 0.95;
      // One exhibit per stage, in journey order.
      switch (i) {
        case 0: k.cyl(0.32, 0.24, 0.3, '#B5844E', [x, y + 0.15, z], [0, 0, 0], 10); for (let j = 0; j < 6; j++) k.add(new THREE.SphereGeometry(0.07, 6, 5), '#6B3A1E', [x - 0.15 + (j % 3) * 0.15, y + 0.33, z - 0.06 + Math.floor(j / 3) * 0.12]); break;
        case 1: case 2: k.box(0.7, 0.55, 0.06, '#8A6240', [x, y + 0.4, z], [-0.2, 0, 0]); k.box(0.6, 0.45, 0.02, i === 1 ? '#D9B07A' : '#E9DCC3', [x, y + 0.41, z + 0.04], [-0.2, 0, 0]); break;
        case 3: k.cyl(0.13, 0.15, 0.5, '#9AD0D2', [x - 0.15, y + 0.25, z], [0, 0, 0], 10); k.box(0.36, 0.05, 0.3, '#2F6B4A', [x + 0.2, y + 0.04, z]); break;
        case 4: k.box(0.75, 0.6, 0.06, '#5A3C24', [x, y + 0.42, z], [-0.15, 0, 0]); k.box(0.62, 0.46, 0.02, '#F2EEE4', [x, y + 0.43, z + 0.04], [-0.15, 0, 0]); break;
        case 5: k.box(0.6, 0.12, 0.45, '#D8D2C3', [x, y + 0.06, z]); k.box(0.46, 0.04, 0.32, '#2F8E99', [x, y + 0.12, z]); break;
        case 6: roseBasket(k, x - 0.15, y, z, 1); k.add(new THREE.SphereGeometry(0.1, 6, 5), '#8DBE3A', [x + 0.28, y + 0.1, z + 0.1]); k.add(new THREE.SphereGeometry(0.1, 6, 5), '#7FB035', [x + 0.36, y + 0.1, z - 0.08]); break;
        case 7: k.box(0.75, 0.55, 0.06, '#6E4A2E', [x, y + 0.4, z], [-0.2, 0, 0]); k.box(0.62, 0.42, 0.02, '#78B9F3', [x, y + 0.41, z + 0.04], [-0.2, 0, 0]); break;
        case 8: k.cyl(0.14, 0.16, 0.48, '#6B2E14', [x, y + 0.24, z], [0, 0, 0], 10); k.cyl(0.09, 0.09, 0.08, '#B88A45', [x, y + 0.52, z], [0, 0, 0], 8); break;
        case 9: k.box(0.6, 0.14, 0.2, '#76583A', [x, y + 0.1, z]); k.box(0.04, 0.5, 0.04, '#654B32', [x, y + 0.42, z]); k.add(new THREE.ConeGeometry(0.2, 0.4, 3), '#E9D7B8', [x - 0.1, y + 0.42, z], [0, 0, 0.3]); break;
      }
    });
    // Visitor rope posts in front.
    for (let x = -4; x <= 4; x += 2) { k.cyl(0.05, 0.08, 0.9, '#B88A45', [x, 0.45, 2], [0, 0, 0], 8); }
    k.box(8, 0.05, 0.05, '#7A2E2E', [0, 0.82, 2]);
  }, [count]);
  return <group>
    <Lights />
    <Merged geometry={g} roughness={0.9} />
    <group position={[2, 0, 3.4]} rotation={[0, Math.PI + 0.3, 0]}><Saud3D costume="formal" /></group>
    <group position={[3, 0, 3.6]} rotation={[0, Math.PI, 0]}><NakhoolChibi3D /></group>
    <SkyDome preset="day" sunAz={0.4} />
  </group>;
}
