import React, { useMemo } from 'react';
import { Kit, Merged, archWallGeometry, useMerged } from '@/components/adventure-3d/Architecture';
import { HERITAGE_HOUSE, mulberry32 } from '@/constants/oasisWorld';
import { Palm3D } from './models';

// An old two-storey farm house with round-arched arcades standing among the palms,
// after the heritage houses of the Al-Ahsa oasis. Local +z faces the main path.
const WALL = '#E4D5B9';
const TRIM = '#D2BF9D';
const SHADE = '#6F5D4A';
const TIMBER = '#8A6A48';

function room(k: Kit, w: number, d: number, h: number, y: number, front: number, back: number, side: number, archW: number, archH: number) {
  const row = (count: number, span: number) => Array.from({ length: count }, (_, i) => ({ x: count === 1 ? 0 : -span / 2 + (span * i) / (count - 1), w: archW, h: archH }));
  k.add(archWallGeometry(w, h, 0.42, row(front, w - archW * 2.1), false), WALL, [0, y, d / 2]);
  k.add(archWallGeometry(w, h, 0.42, back ? row(back, w - archW * 2.1) : [], false), WALL, [0, y, -d / 2]);
  for (const s of [-1, 1]) k.add(archWallGeometry(d - 0.42, h, 0.42, side ? row(side, d - archW * 2.4) : [], false), WALL, [s * (w / 2 - 0.21), y, 0], [0, Math.PI / 2, 0]);
  k.box(w + 0.2, 0.22, d + 0.2, TRIM, [0, y + h + 0.11, 0]);
}

export function OasisHeritageHouse() {
  const house = useMerged((k: Kit) => {
    k.at([HERITAGE_HOUSE.x, 0, HERITAGE_HOUSE.z], HERITAGE_HOUSE.yaw, () => {
      // Shaded rooms behind the ground-floor arches.
      k.box(7.1, 3.0, 3.6, SHADE, [0, 1.5, 0]);
      k.box(5.2, 2.7, 3.6, SHADE, [7.0, 1.35, 1.0]);
      // Main block: three big arches below, a long open arcade upstairs.
      room(k, 8, 4.5, 3.2, 0, 3, 2, 1, 1.35, 2.45);
      room(k, 8, 4.5, 3.0, 3.42, 6, 6, 3, 0.86, 2.05);
      // Parapet with a stepped edge; the roof itself has fallen in, leaving open beams.
      for (const z of [-2.2, 2.2]) k.box(8.2, 0.45, 0.3, WALL, [0, 6.86, z]);
      for (const x of [-4, 4]) k.box(0.3, 0.45, 4.5, WALL, [x, 6.86, 0]);
      for (let x = -3.2; x <= 3.21; x += 1.6) k.box(0.18, 0.16, 4.3, TIMBER, [x, 6.5, 0]);
      // Single-storey wing with its own arcade and a roof terrace.
      k.at([7.0, 0, 1.0], 0, () => {
        room(k, 6, 4.5, 3.0, 0, 4, 0, 1, 1.0, 2.2);
        k.box(6.2, 0.4, 0.28, WALL, [0, 3.42, 2.2]);
        for (let x = -2.6; x <= 2.61; x += 0.65) k.box(0.22, 0.26, 0.3, TRIM, [x, 3.75, 2.2]);
      });
      // Small plain store room on the far side.
      k.box(2.5, 2.3, 2.5, '#D9C8A8', [-5.25, 1.15, 0]);
      k.box(2.7, 0.18, 2.7, TRIM, [-5.25, 2.39, 0]);
      // Old timber props leaning on the upper wall, as on the real ruin.
      k.beam([-4.6, 0.1, 2.9], [-3.4, 5.8, 2.35], 0.07, TIMBER, 6);
      k.beam([1.4, 0.1, 3.4], [2.4, 5.9, 2.35], 0.07, TIMBER, 6);
      k.beam([2.4, 3.3, 3.0], [3.6, 6.2, 2.3], 0.06, TIMBER, 6);
      // Low weathered base course.
      k.box(8.3, 0.3, 4.8, TRIM, [0, 0.15, 0]);
    });
  }, []);

  // A dense sea of palms outside the walkable oasis, so every view reads as a deep grove.
  const grove = useMemo(() => {
    const r = mulberry32(731);
    const out: { x: number; z: number; h: number }[] = [];
    for (let z = 10, row = 0; z > -66; z -= 5, row++) {
      for (const side of [-1, 1]) {
        for (let lane = 0; lane < (row % 2 ? 2 : 1); lane++) out.push({ x: side * (21 + lane * 5 + r() * 2.5), z: z + r() * 2.4, h: 6.5 + r() * 3 });
      }
    }
    return out;
  }, []);
  // Palms crowding round the old house, as in the aerial photo.
  const housePalms = useMemo(() => {
    const r = mulberry32(915);
    const spots: [number, number][] = [];
    for (let z = -21; z >= -41; z -= 2.6) spots.push([-16.2 - r() * 1.2, z], [-18.6 - r() * 1.4, z + 1.2]);
    for (const z of [-35.5, -38.5, -41]) spots.push([-7.2 + r(), z]);
    spots.push([-8.3, -24.5], [-7.6, -28.5]);
    return spots.map(([x, z]) => ({ x, z, h: 5.6 + r() * 2.6 }));
  }, []);

  return <group>
    <Merged geometry={house} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[HERITAGE_HOUSE.x - 1.5, -0.015, HERITAGE_HOUSE.z - 3]}>
      <circleGeometry args={[10.5, 18]} /><meshStandardMaterial color="#A6AE68" roughness={1} />
    </mesh>
    {housePalms.map((p, i) => <group key={`house-palm-${i}`} position={[p.x, 0, p.z]}><Palm3D height={p.h} seed={500 + i} sway lush /></group>)}
    {grove.map((p, i) => <group key={`grove-${i}`} position={[p.x, 0, p.z]}><Palm3D height={p.h} seed={300 + i} lush /></group>)}
  </group>;
}
