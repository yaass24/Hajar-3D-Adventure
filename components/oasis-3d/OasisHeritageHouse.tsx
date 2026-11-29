import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ENVIRONMENT_ASSETS } from '@/assets/environment';
import { useTextureSet } from '@/components/assets/loaders';
import { applyAlbedoGain } from './OasisSurfaces';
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

/**
 * Planar texture coordinates in metres, picked per face from its dominant normal axis (box mapping),
 * so a tiling scanned plaster can cover the merged house without hand-made UVs.
 */
function addBoxUVs(geometry: THREE.BufferGeometry, metresPerTile: number) {
  const pos = geometry.getAttribute('position'), nor = geometry.getAttribute('normal');
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i));
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const [u, v] = ay >= ax && ay >= az ? [x, z] : ax >= az ? [z, y] : [x, y];
    uv[i * 2] = u / metresPerTile; uv[i * 2 + 1] = v / metresPerTile;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/** House walls with scanned plaster (Poly Haven, CC0) multiplied by the original paint colours. */
function PlasteredHouse({ geometry }: { geometry: THREE.BufferGeometry }) {
  const set = useTextureSet(ENVIRONMENT_ASSETS.wall_plaster, 1);
  const material = useMemo(() => {
    if (!set?.map) return null;
    if (!geometry.getAttribute('uv')) addBoxUVs(geometry, 2.2);
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: set.map, normalMap: set.normalMap ?? null, roughnessMap: set.roughnessMap ?? null, roughness: 1, metalness: 0 });
    // Plaster scan, linear (0.34, 0.262, 0.188), x baked wall colour (#E4D5B9) = (0.265, 0.174, 0.091):
    // brown. This gain lands the walls on light cream sandstone (~#EFE3CF) and keeps the baked dark
    // room interiors and timber proportionally darker.
    applyAlbedoGain(m, [3.0, 4.1, 6.3]);
    return m;
  }, [set, geometry]);
  useEffect(() => () => material?.dispose(), [material]);
  if (!material) return <Merged geometry={geometry} />;
  return <mesh geometry={geometry} material={material} castShadow receiveShadow />;
}

/**
 * `pilot` (visual upgrade): scanned plaster on the walls, and the surrounding palms drawn by the
 * caller (detailed instanced grove or professional palm model) instead of the old block palms.
 */
export function OasisHeritageHouse({ pilot }: { pilot?: { renderPalms: (palms: { x: number; z: number; h: number }[]) => React.ReactNode } } = {}) {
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

  if (pilot) return <group>
    <PlasteredHouse geometry={house} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[HERITAGE_HOUSE.x - 1.5, -0.015, HERITAGE_HOUSE.z - 3]} receiveShadow userData={{ noCast: true }}>
      <circleGeometry args={[10.5, 32]} /><meshStandardMaterial color="#9EA466" roughness={1} transparent opacity={0.55} depthWrite={false} />
    </mesh>
    {pilot.renderPalms([...housePalms, ...grove])}
  </group>;
  return <group>
    <Merged geometry={house} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[HERITAGE_HOUSE.x - 1.5, -0.015, HERITAGE_HOUSE.z - 3]}>
      <circleGeometry args={[10.5, 18]} /><meshStandardMaterial color="#A6AE68" roughness={1} />
    </mesh>
    {housePalms.map((p, i) => <group key={`house-palm-${i}`} position={[p.x, 0, p.z]}><Palm3D height={p.h} seed={500 + i} lush /></group>)}
    {grove.map((p, i) => <group key={`grove-${i}`} position={[p.x, 0, p.z]}><Palm3D height={p.h} seed={300 + i} lush /></group>)}
  </group>;
}
