import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Palm3D } from '@/components/oasis-3d/models';
import { useFrame } from '@/components/oasis-3d/runtime';
import { makeTexture } from '@/components/oasis-3d/materials';
import { palette as P } from '@/constants/colors';
import { RealFinish } from '@/components/rendering/RealFinish';
import { CustomsAdmin, CustomsArcades, Fardah, FishingSpot, FortTurret, UqairNature } from './UqairLandmarks';
import { UQAIR_INDIA_ISLAND, UQAIR_MERCHANT_BOAT, UQAIR_RETURN_VOYAGE_SECONDS, uqairDeliveryProgress, uqairVoyageOffset } from '@/constants/adventure3dLayout';

const hullShape = new THREE.Shape();
hullShape.moveTo(-2.3, -0.45);
hullShape.lineTo(1.85, -0.45);
hullShape.quadraticCurveTo(2.45, -0.35, 2.25, 0.02);
hullShape.lineTo(1.65, 0.43);
hullShape.quadraticCurveTo(0.1, 0.58, -1.75, 0.4);
hullShape.lineTo(-2.45, 0.08);
hullShape.closePath();

const sailShape = new THREE.Shape();
sailShape.moveTo(-1.15, 0.08);
sailShape.quadraticCurveTo(0.08, -0.12, 1.4, 0.12);
sailShape.lineTo(0.2, 3.12);
sailShape.quadraticCurveTo(-0.12, 3.25, -0.3, 2.9);
sailShape.closePath();

const plaster = P.warmStone;
const edgeStone = P.zariGold;
const dockMooring = [
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(10.0, 0.56, -0.8),
    new THREE.Vector3(9.9, 0.3, -2.2),
    new THREE.Vector3(10.0, 0.28, -3.45),
  ]),
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(12.7, 0.56, -0.8),
    new THREE.Vector3(12.8, 0.3, -2.2),
    new THREE.Vector3(12.65, 0.28, -3.45),
  ]),
];

function Archway({ x, z, rotation = 0, color = edgeStone }: { x: number; z: number; rotation?: number; color?: string }) {
  return <group position={[x, 0, z]} rotation={[0, rotation, 0]}>
    {[-0.82, 0.82].map(side => <mesh key={side} position={[side, 0.72, 0]}>
      <boxGeometry args={[0.2, 1.45, 0.35]} />
      <meshStandardMaterial color={color} roughness={0.96} />
    </mesh>)}
    <mesh position={[0, 1.43, 0]}>
      <torusGeometry args={[0.82, 0.17, 5, 12, Math.PI]} />
      <meshStandardMaterial color={color} roughness={0.96} />
    </mesh>
  </group>;
}

function PortDoor({ x, z, width = 1.05 }: { x: number; z: number; width?: number }) {
  return <group position={[x, 0, z]}>
    <mesh position={[0, 0.88, 0]}><boxGeometry args={[width, 1.76, 0.055]} /><meshStandardMaterial color="#533724" roughness={0.96} /></mesh>
    <mesh position={[0, 0.87, 0.035]}><boxGeometry args={[width * 0.78, 1.46, 0.025]} /><meshStandardMaterial color="#765034" roughness={0.95} /></mesh>
    {[-1, 1].map(side => <mesh key={side} position={[side * width * 0.2, 0.88, 0.055]}>
      <boxGeometry args={[0.045, 1.42, 0.02]} /><meshStandardMaterial color="#A47A4D" roughness={0.9} />
    </mesh>)}
    {[0.45, 1.12].map(y => <mesh key={y} position={[0, y, 0.06]}>
      <boxGeometry args={[width * 0.7, 0.035, 0.02]} /><meshStandardMaterial color="#A47A4D" roughness={0.9} />
    </mesh>)}
    <mesh position={[width * 0.28, 0.86, 0.08]}><sphereGeometry args={[0.045, 6, 5]} /><meshStandardMaterial color={P.zariGold} metalness={0.35} roughness={0.48} /></mesh>
  </group>;
}

function PortWindow({ x, y, z }: { x: number; y: number; z: number }) {
  return <group position={[x, y, z]}>
    <mesh><boxGeometry args={[0.68, 1.02, 0.09]} /><meshStandardMaterial color="#573B2A" roughness={0.96} /></mesh>
    <mesh position={[0, 0, 0.052]}><boxGeometry args={[0.51, 0.8, 0.025]} /><meshStandardMaterial color="#7C593B" roughness={0.92} /></mesh>
    {[-0.17, 0, 0.17].map(offset => <mesh key={offset} position={[offset, 0, 0.07]}>
      <boxGeometry args={[0.025, 0.78, 0.02]} /><meshStandardMaterial color="#B18D5F" roughness={0.9} />
    </mesh>)}
    <mesh position={[0, 0.5, 0.015]} rotation={[0, 0, Math.PI / 2]}>
      <torusGeometry args={[0.34, 0.055, 5, 12, Math.PI]} /><meshStandardMaterial color={edgeStone} roughness={0.95} />
    </mesh>
  </group>;
}

function StoneCourtyard() {
  const paving = useRef<THREE.InstancedMesh>(null);
  const tones = [P.warmStone, P.desertSand, '#D7C4A7', '#D1BC9B', '#E5D4B7'];
  useEffect(() => {
    const mesh = paving.current;
    if (!mesh) return;
    const tile = new THREE.Object3D();
    let index = 0;
    for (let row = 0; row < 4; row++) for (let col = 0; col < 12; col++) {
      tile.position.set(-8.25 + col * 1.5, -0.105, 5.2 - row * 1.32);
      tile.updateMatrix();
      mesh.setMatrixAt(index, tile.matrix);
      mesh.setColorAt(index, new THREE.Color(tones[(row * 5 + col * 3) % tones.length]));
      index++;
    }
    mesh.count = index;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);
  return <instancedMesh ref={paving} args={[undefined, undefined, 48]} receiveShadow>
    <boxGeometry args={[1.44, 0.03, 1.26]} />
    <meshStandardMaterial roughness={0.96} />
  </instancedMesh>;
}

function WoodenDock() {
  const tones = [P.dateDark, '#68472E', '#765136', '#805B3C', '#6C4A31'];
  return <group>
    {[-0.62, -2.38].map(z => <mesh key={`beam-${z}`} position={[11.35, -0.02, z]}>
      <boxGeometry args={[5.45, 0.18, 0.18]} /><meshStandardMaterial color="#4B3425" roughness={1} />
    </mesh>)}
    {Array.from({ length: 8 }, (_, i) => {
      const x = 8.98 + i * 0.68, color = tones[i % tones.length];
      return <group key={`plank-${i}`} position={[x, 0, 0]}>
        <mesh position={[0, 0.075, -1.5]} castShadow receiveShadow>
          <boxGeometry args={[0.64, 0.15, 2.18]} /><meshStandardMaterial color={color} roughness={0.93} />
        </mesh>
        {[-0.22, 0.22].map(offset => <mesh key={offset} position={[offset, 0.153, -1.5]}>
          <boxGeometry args={[0.012, 0.004, 1.88]} /><meshStandardMaterial color="#A78356" roughness={1} />
        </mesh>)}
        {[-0.9, 0.7].map(z => <mesh key={`nail-${z}`} position={[0, 0.156, z]}>
          <cylinderGeometry args={[0.018, 0.018, 0.008, 6]} /><meshStandardMaterial color="#40352A" roughness={0.8} />
        </mesh>)}
      </group>;
    })}
  </group>;
}

function ShipGangway() {
  return <group position={[11.35, 0.39, -2.7]} rotation={[0.33, 0, 0]}>
    <mesh receiveShadow castShadow>
      <boxGeometry args={[1.08, 0.12, 1.45]} />
      <meshStandardMaterial color="#765136" roughness={0.94} />
    </mesh>
    {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[0, 0.065, -0.62 + i * 0.205]}>
      <boxGeometry args={[1.02, 0.035, 0.055]} />
      <meshStandardMaterial color={i % 2 ? '#B68A55' : '#9A7044'} roughness={0.92} />
    </mesh>)}
    {[-0.51, 0.51].map(x => <group key={x}>
      <mesh position={[x, 0.25, 0]} rotation={[0, 0, -0.14]}>
        <boxGeometry args={[0.075, 0.48, 0.075]} />
        <meshStandardMaterial color="#6B4A30" roughness={0.95} />
      </mesh>
    </group>)}
  </group>;
}

function ExteriorStairs({ x, z }: { x: number; z: number }) {
  return <group>
    {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[x, 0.16 + i * 0.3, z - i * 0.38]}>
      <boxGeometry args={[1.15, 0.32, 0.46]} /><meshStandardMaterial color={i % 2 ? '#B89B70' : '#C9AF80'} roughness={1} />
    </mesh>)}
    {[-0.6, 0.6].map(side => <mesh key={side} position={[x + side, 1.68, z - 1.7]} rotation={[-0.65, 0, 0]}>
      <boxGeometry args={[0.1, 4.3, 0.1]} /><meshStandardMaterial color="#76583A" roughness={1} />
    </mesh>)}
    <mesh position={[x + 0.7, 3.05, z - 3.65]}><boxGeometry args={[1.7, 0.18, 1.2]} /><meshStandardMaterial color="#B69A70" roughness={1} /></mesh>
  </group>;
}

function UpperGallery({ x, z, width }: { x: number; z: number; width: number }) {
  const posts = [-width / 2, -width / 4, 0, width / 4, width / 2];
  return <group>
    <mesh position={[x, 3.15, z + 0.28]}><boxGeometry args={[width + 0.2, 0.16, 1.05]} /><meshStandardMaterial color="#A98C63" roughness={1} /></mesh>
    {posts.map(offset => <mesh key={offset} position={[x + offset, 3.62, z + 0.72]}><boxGeometry args={[0.12, 0.94, 0.12]} /><meshStandardMaterial color="#76583A" roughness={1} /></mesh>)}
    {[3.25, 3.98].map(y => <mesh key={y} position={[x, y, z + 0.72]}><boxGeometry args={[width, 0.1, 0.12]} /><meshStandardMaterial color="#76583A" roughness={1} /></mesh>)}
    {[-1, 1].map(side => <mesh key={side} position={[x + side * width * 0.28, 2.82, z + 0.68]} rotation={[0, 0, side * 0.45]}><boxGeometry args={[0.1, 0.9, 0.1]} /><meshStandardMaterial color="#76583A" roughness={1} /></mesh>)}
  </group>;
}

function PortLantern({ x, y, z }: { x: number; y: number; z: number }) {
  return <group position={[x, y, z]}>
    <mesh position={[0, 0.18, 0]}><cylinderGeometry args={[0.018, 0.018, 0.3, 5]} /><meshStandardMaterial color="#554332" roughness={1} /></mesh>
    <mesh position={[0, -0.06, 0]}><boxGeometry args={[0.22, 0.26, 0.18]} /><meshStandardMaterial color="#6D5035" roughness={0.9} /></mesh>
    <mesh position={[0, -0.06, 0]}><boxGeometry args={[0.13, 0.17, 0.1]} /><meshStandardMaterial color="#D4A452" emissive="#8A5B20" emissiveIntensity={0.18} roughness={0.7} /></mesh>
    <mesh position={[0, -0.25, 0]}><coneGeometry args={[0.13, 0.14, 5]} /><meshStandardMaterial color="#6D5035" roughness={1} /></mesh>
  </group>;
}

function PotteryJar({ x, z, color = '#A96E43' }: { x: number; z: number; color?: string }) {
  return <group position={[x, 0, z]}>
    <mesh position={[0, 0.34, 0]}><cylinderGeometry args={[0.24, 0.34, 0.64, 8]} /><meshStandardMaterial color={color} roughness={1} /></mesh>
    <mesh position={[0, 0.72, 0]}><cylinderGeometry args={[0.14, 0.19, 0.16, 8]} /><meshStandardMaterial color={color} roughness={1} /></mesh>
    <mesh position={[0, 0.82, 0]}><torusGeometry args={[0.14, 0.035, 4, 8]} /><meshStandardMaterial color="#6F4933" roughness={1} /></mesh>
  </group>;
}

function WovenCarpet({ x, z }: { x: number; z: number }) {
  return <group position={[x, 0, z]}>
    <mesh position={[0, 0.2, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.18, 0.18, 0.8, 8]} /><meshStandardMaterial color="#A74F3D" roughness={1} /></mesh>
    {[-0.26, 0.26].map(offset => <mesh key={offset} position={[offset, 0.2, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.18, 0.025, 4, 8]} /><meshStandardMaterial color="#D1AF6A" roughness={1} /></mesh>)}
  </group>;
}

function FoldedFabric({ x, z }: { x: number; z: number }) {
  return <group position={[x, 0, z]}>
    {[0, 1, 2].map(i => <mesh key={i} position={[0, 0.14 + i * 0.13, i % 2 ? 0.02 : 0]} rotation={[0, i * 0.05, 0]}>
      <boxGeometry args={[0.72 - i * 0.04, 0.16, 0.48]} /><meshStandardMaterial color={['#A9533F', '#D8C7A8', '#496A6B'][i]} roughness={1} />
    </mesh>)}
  </group>;
}

function RopeCoil({ x, z }: { x: number; z: number }) {
  return <group position={[x, 0.09, z]}>
    <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.2, 0.055, 5, 10]} /><meshStandardMaterial color="#A8875B" roughness={1} /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.1, 0.045, 5, 8]} /><meshStandardMaterial color="#98734A" roughness={1} /></mesh>
  </group>;
}

function PortBarrel({ x, z }: { x: number; z: number }) {
  return <group position={[x, 0, z]}>
    <mesh position={[0, 0.38, 0]}><cylinderGeometry args={[0.28, 0.28, 0.72, 8]} /><meshStandardMaterial color="#76583A" roughness={1} /></mesh>
    {[0.18, 0.58].map(y => <mesh key={y} position={[0, y, 0]}><torusGeometry args={[0.28, 0.035, 4, 8]} /><meshStandardMaterial color="#B88C53" roughness={1} /></mesh>)}
  </group>;
}

function PortCloud({ x, z, scale }: { x: number; z: number; scale: number }) {
  return <group position={[x, 8.8, z]} scale={scale}>
    <mesh position={[-0.65, 0, 0]}><dodecahedronGeometry args={[0.8, 0]} /><meshBasicMaterial color="#F8EEE5" /></mesh>
    <mesh position={[0, 0.25, 0]}><dodecahedronGeometry args={[1, 0]} /><meshBasicMaterial color="#FFF9F0" /></mesh>
    <mesh position={[0.7, 0.02, 0]}><dodecahedronGeometry args={[0.7, 0]} /><meshBasicMaterial color="#E8D7D0" /></mesh>
  </group>;
}


/** Saw-tooth parapet (shurfat) along a roof edge, as on Uqair's gypsum buildings. */
function Parapet({ x, y, z, length, along = 'x', color = edgeStone }: { x: number; y: number; z: number; length: number; along?: 'x' | 'z'; color?: string }) {
  const n = Math.max(2, Math.round(length / 0.7));
  return <group>{Array.from({ length: n }, (_, i) => {
    const o = -length / 2 + (i + 0.5) * (length / n);
    return <mesh key={i} position={along === 'x' ? [x + o, y, z] : [x, y, z + o]} rotation={[0, along === 'x' ? 0 : Math.PI / 2, Math.PI / 4]}>
      <boxGeometry args={[0.32, 0.32, 0.22]} /><meshStandardMaterial color={color} roughness={1} />
    </mesh>;
  })}</group>;
}

/** Burj Abu Zahmul: a three-storey cylindrical watchtower on a mound, ringed by a round wall, guarding the fresh-water well. */
function AbuZahmulTower({ x, z }: { x: number; z: number }) {
  return <group position={[x, 0, z]}>
    <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[4.2, 5.6, 1.2, 40]} /><meshStandardMaterial color="#CDB58A" roughness={1} /></mesh>
    <mesh position={[0, 1.55, 0]}><cylinderGeometry args={[3.2, 3.2, 1.0, 48, 1, true]} /><meshStandardMaterial color={plaster} roughness={1} side={2} /></mesh>
    <mesh position={[0, 4.1, 0]}><cylinderGeometry args={[1.25, 1.45, 6.2, 32]} /><meshStandardMaterial color={plaster} roughness={1} /></mesh>
    {[2.4, 4.3].map(y => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[1.47, 1.47, 0.12, 32]} /><meshStandardMaterial color={edgeStone} roughness={1} /></mesh>)}
    {Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 1.25, 7.35, Math.sin(a) * 1.25]} rotation={[0, -a, Math.PI / 4]}>
      <boxGeometry args={[0.3, 0.3, 0.2]} /><meshStandardMaterial color={edgeStone} roughness={1} /></mesh>; })}
    {[1.9, 3.8, 5.7].map((y, i) => <mesh key={y} position={[Math.cos(i * 2.1) * 1.3, y, Math.sin(i * 2.1) * 1.3]} rotation={[0, -i * 2.1 + Math.PI / 2, 0]}>
      <boxGeometry args={[0.28, 0.5, 0.12]} /><meshStandardMaterial color="#5A4630" roughness={1} />
    </mesh>)}
    <mesh position={[0, 1.15, 0]} rotation={[0, 0, 0]}><boxGeometry args={[0.7, 0.9, 1.6]} /><meshStandardMaterial color="#6B4A2C" roughness={1} /></mesh>
    {/* the fresh-water well between tower and wall */}
    <mesh position={[2.2, 1.3, 0.6]}><cylinderGeometry args={[0.45, 0.5, 0.5, 20]} /><meshStandardMaterial color={edgeStone} roughness={1} /></mesh>
    <mesh position={[2.2, 1.56, 0.6]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.36, 20]} /><meshStandardMaterial color="#2E5560" roughness={0.3} /></mesh>
  </group>;
}

/** The Emirate fort: square walls with round corner towers and a single gate. */
function UqairFort({ x, z, rot = 0 }: { x: number; z: number; rot?: number }) {
  const w = 7.5, h = 3.4;
  return <group position={[x, 0, z]} rotation={[0, rot, 0]}>
    {[[0, -w / 2, w, 0], [0, w / 2, w, 0], [-w / 2, 0, w, Math.PI / 2], [w / 2, 0, w, Math.PI / 2]].map(([px, pz, len, r], i) =>
      <group key={i}>
        <mesh position={[px, h / 2, pz]} rotation={[0, r, 0]}><boxGeometry args={[len, h, 0.5]} /><meshStandardMaterial color={plaster} roughness={1} /></mesh>
        <Parapet x={px} y={h + 0.15} z={pz} length={len - 1} along={r ? 'z' : 'x'} />
      </group>)}
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => <group key={`${sx}${sz}`} position={[sx * w / 2, 0, sz * w / 2]}>
      <mesh position={[0, (h + 1.2) / 2, 0]}><cylinderGeometry args={[0.95, 1.1, h + 1.2, 28]} /><meshStandardMaterial color={plaster} roughness={1} /></mesh>
      <mesh position={[0, h + 1.25, 0]}><cylinderGeometry args={[1.0, 1.0, 0.14, 28]} /><meshStandardMaterial color={edgeStone} roughness={1} /></mesh>
    </group>)}
    <mesh position={[0, 1.2, w / 2 + 0.26]}><boxGeometry args={[1.3, 2.4, 0.06]} /><meshStandardMaterial color="#6B4A2C" roughness={1} /></mesh>
    {/* arched entrance flanked by two turrets over 6 m */}
    <FortTurret x={-1.7} z={w / 2 + 0.5} />
    <FortTurret x={1.7} z={w / 2 + 0.5} />
  </group>;
}

/** Small port mosque with a short square minaret. */
function UqairMosque({ x, z, rot = 0 }: { x: number; z: number; rot?: number }) {
  return <group position={[x, 0, z]} rotation={[0, rot, 0]}>
    <mesh position={[0, 1.5, 0]}><boxGeometry args={[6, 3, 4.6]} /><meshStandardMaterial color={plaster} roughness={1} /></mesh>
    <Parapet x={0} y={3.15} z={2.3} length={5.6} />
    <Parapet x={0} y={3.15} z={-2.3} length={5.6} />
    {[-1.8, 0, 1.8].map(px => <Archway key={px} x={px} z={2.32} />)}
    <mesh position={[3.4, 3, 1.6]}><boxGeometry args={[1.1, 6, 1.1]} /><meshStandardMaterial color={plaster} roughness={1} /></mesh>
    <mesh position={[3.4, 6.15, 1.6]}><boxGeometry args={[1.35, 0.3, 1.35]} /><meshStandardMaterial color={edgeStone} roughness={1} /></mesh>
    <mesh position={[3.4, 6.65, 1.6]}><boxGeometry args={[0.8, 0.7, 0.8]} /><meshStandardMaterial color={plaster} roughness={1} /></mesh>
  </group>;
}

/** Emirate building: two storeys, a long upper gallery and saw-tooth parapet. */
function EmirateBuilding({ x, z, rot = 0 }: { x: number; z: number; rot?: number }) {
  return <group position={[x, 0, z]} rotation={[0, rot, 0]}>
    <mesh position={[0, 2.6, 0]}><boxGeometry args={[9, 5.2, 4.5]} /><meshStandardMaterial color="#DCCAA9" roughness={1} /></mesh>
    {[-3.2, -1.6, 0, 1.6, 3.2].map(px => <Archway key={px} x={px} z={2.27} />)}
    <mesh position={[0, 2.75, 2.4]}><boxGeometry args={[9, 0.14, 0.4]} /><meshStandardMaterial color={edgeStone} roughness={1} /></mesh>
    {[-3.2, -1.6, 0, 1.6, 3.2].map(px => <PortWindow key={px} x={px} y={3.9} z={2.26} />)}
    <Parapet x={0} y={5.35} z={2.2} length={8.6} />
  </group>;
}

function CustomsBuilding() {
  return <group>
    <mesh position={[-4.8, 1.55, -3.15]}><boxGeometry args={[5.4, 3.1, 0.3]} /><meshStandardMaterial color={plaster} roughness={1} /></mesh>
    {[-7.35, -2.25].map(x => <mesh key={x} position={[x, 1.55, -1.1]}><boxGeometry args={[0.3, 3.1, 4.4]} /><meshStandardMaterial color={plaster} roughness={1} /></mesh>)}
    <mesh position={[-4.8, 4.65, -1.1]}><boxGeometry args={[5.4, 3, 4.4]} /><meshStandardMaterial color="#DCCAA9" roughness={1} /></mesh>
    <mesh position={[-4.8, 6.2, -1.1]}><boxGeometry args={[5.7, 0.18, 4.7]} /><meshStandardMaterial color={edgeStone} roughness={1} /></mesh>
    {[-6.5, -4.8, -3.1].map(x => <Archway key={x} x={x} z={1.15} />)}
    <PortDoor x={-6.5} z={1.02} width={1.18} />
    <PortDoor x={-3.1} z={1.02} width={1.18} />
    <UpperGallery x={-4.8} z={1.25} width={5.1} />
    <ExteriorStairs x={-8.1} z={0.8} />
    {[-6.5, -4.8, -3.1].map(x => <PortLantern key={x} x={x} y={2.75} z={1.35} />)}
    {[-6.3, -4.8, -3.3].map(x => <PortWindow key={x} x={x} y={4.72} z={1.14} />)}
    <mesh position={[-7.6, 2.05, -1.2]}><boxGeometry args={[0.35, 4.1, 5]} /><meshStandardMaterial color="#BEA37A" roughness={1} /></mesh>
    {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[-8.25, 0.22 + i * 0.25, 1.35 - i * 0.42]} rotation={[0, 0, -0.12]}>
      <boxGeometry args={[0.9, 0.42, 0.5]} /><meshStandardMaterial color={i % 2 ? '#B7996E' : '#C7AE82'} roughness={1} />
    </mesh>)}
    <mesh position={[-4.8, 3.15, 1.13]}><boxGeometry args={[5.4, 0.18, 0.28]} /><meshStandardMaterial color={edgeStone} roughness={1} /></mesh>
    <mesh position={[-4.8, 1.7, -3.36]}><boxGeometry args={[5.15, 2.8, 0.22]} /><meshStandardMaterial color="#C7AF88" roughness={1} /></mesh>
    <mesh position={[-4.8, 3.6, 1.3]}><boxGeometry args={[5.3, 0.12, 0.36]} /><meshStandardMaterial color="#8B6B45" roughness={1} /></mesh>
    {[-7.05, -5.92, -4.8, -3.68, -2.55].map(x => <mesh key={x} position={[x, 6.52, 1.12]}><boxGeometry args={[0.55, 0.5, 0.3]} /><meshStandardMaterial color={edgeStone} roughness={1} /></mesh>)}
    {[-7.05, -5.92, -4.8, -3.68, -2.55].map(x => <mesh key={`back-${x}`} position={[x, 6.52, -3.35]}><boxGeometry args={[0.55, 0.5, 0.3]} /><meshStandardMaterial color={edgeStone} roughness={1} /></mesh>)}
  </group>;
}

function KhanCourtyard() {
  return <group>
    <mesh position={[4.8, 1.3, -3.35]}><boxGeometry args={[5.1, 2.6, 0.3]} /><meshStandardMaterial color="#D7C3A0" roughness={1} /></mesh>
    {[2.25, 7.35].map(x => <mesh key={x} position={[x, 1.3, -1.2]}><boxGeometry args={[0.3, 2.6, 4.6]} /><meshStandardMaterial color="#D7C3A0" roughness={1} /></mesh>)}
    <mesh position={[4.8, 2.65, -1.2]}><boxGeometry args={[5.35, 0.16, 4.85]} /><meshStandardMaterial color="#B69A70" roughness={1} /></mesh>
    {[3.4, 4.8, 6.2].map(x => <Archway key={x} x={x} z={1.32} color="#B99D73" />)}
    <PortDoor x={3.4} z={1.19} />
    <PortDoor x={6.2} z={1.19} />
    {[2.65, 6.95].flatMap(x => [-2.9, -1.2, 0.5].map(z => <mesh key={`${x}-${z}`} position={[x, 1.35, z]}><boxGeometry args={[0.2, 2.7, 0.2]} /><meshStandardMaterial color="#B99D73" roughness={1} /></mesh>))}
    <UpperGallery x={4.8} z={1.4} width={4.6} />
    <ExteriorStairs x={8.25} z={0.65} />
    {[3.4, 4.8, 6.2].map(x => <PortLantern key={x} x={x} y={2.35} z={1.5} />)}
    <mesh position={[4.8, 0.08, 0.35]}><boxGeometry args={[2.6, 0.08, 1.1]} /><meshStandardMaterial color="#A34F3E" roughness={1} /></mesh>
    {[-0.45, 0.45].map(offset => <mesh key={offset} position={[4.8 + offset, 0.13, 0.35]}><boxGeometry args={[0.08, 0.06, 1.08]} /><meshStandardMaterial color="#D5B56D" roughness={1} /></mesh>)}
    {[2.95, 3.35, 6.3, 6.75].map((x, i) => <PotteryJar key={x} x={x} z={i % 2 ? -0.2 : 0.25} color={i % 2 ? '#AA7146' : '#B8814F'} />)}
    <WovenCarpet x={5.6} z={0.8} />
    <DateBasket x={3.5} z={0.9} />
    <mesh position={[4.2, 2.45, -1.2]}><boxGeometry args={[4.6, 0.12, 4]} /><meshStandardMaterial color="#9F8058" roughness={1} /></mesh>
    {Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[7.6 + i * 0.22, 0.22 + i * 0.2, -1.4 + i * 0.1]}>
      <boxGeometry args={[0.5, 0.4, 1.25]} /><meshStandardMaterial color={i % 2 ? '#B89B70' : '#C8AF83'} roughness={1} />
    </mesh>)}
  </group>;
}

function LoadingStore() {
  return <group>
    <mesh position={[-7.5, 1.25, -11.55]}><boxGeometry args={[4.4, 2.5, 0.2]} /><meshStandardMaterial color="#CDB58E" roughness={1} /></mesh>
    {[-9.65, -5.35].map(x => <mesh key={x} position={[x, 1.25, -10]}><boxGeometry args={[0.2, 2.5, 3.2]} /><meshStandardMaterial color="#CDB58E" roughness={1} /></mesh>)}
    <mesh position={[-7.5, 2.55, -10]}><boxGeometry args={[4.6, 0.16, 3.4]} /><meshStandardMaterial color="#A98C63" roughness={1} /></mesh>
    <Archway x={-7.5} z={-8.36} color="#A98C63" />
    <PortBarrel x={-8.65} z={-7.9} />
    <PotteryJar x={-6.2} z={-7.8} />
    <CargoCrate x={-9.2} z={-7.7} scale={0.8} />
    <CargoCrate x={-5.9} z={-7.6} scale={0.78} color="#9F6F3D" />
  </group>;
}

function DateStall({ x, z }: { x: number; z: number }) {
  return <group position={[x, 0, z]}>
    {[-1, 1].map(side => <mesh key={side} position={[side * 0.9, 1.15, 0]}><cylinderGeometry args={[0.045, 0.055, 2.3, 6]} /><meshStandardMaterial color="#755638" roughness={1} /></mesh>)}
    <mesh position={[0, 1.65, -0.02]} rotation={[0, 0, -0.08]}><boxGeometry args={[2.35, 0.16, 1.4]} /><meshStandardMaterial color="#B99465" roughness={1} /></mesh>
    <mesh position={[0, 1.55, 0.42]} rotation={[0.08, 0, 0]}><boxGeometry args={[2.12, 0.07, 0.5]} /><meshStandardMaterial color="#A8553F" roughness={1} /></mesh>
    <mesh position={[0, 0.74, 0.24]}><boxGeometry args={[2.25, 0.16, 0.8]} /><meshStandardMaterial color="#76583A" roughness={0.95} /></mesh>
    <mesh position={[0, 0.25, 0.22]}><boxGeometry args={[1.4, 0.45, 0.64]} /><meshStandardMaterial color="#A9723C" roughness={0.95} /></mesh>
    <mesh position={[0.62, 0.96, 0.18]}><boxGeometry args={[0.58, 0.44, 0.45]} /><meshStandardMaterial color="#B47C41" roughness={0.95} /></mesh>
    <mesh position={[-0.58, 0.96, 0.18]}><boxGeometry args={[0.58, 0.44, 0.45]} /><meshStandardMaterial color="#9E6B39" roughness={0.95} /></mesh>
  </group>;
}

function CargoCrate({ x, z, color = '#A9723C', scale = 1 }: { x: number; z: number; color?: string; scale?: number }) {
  return <group position={[x, 0, z]} scale={scale}>
    <mesh position={[0, 0.35, 0]}><boxGeometry args={[0.82, 0.7, 0.74]} /><meshStandardMaterial color={color} roughness={0.95} /></mesh>
    {[-0.36, 0.36].map(zOffset => <mesh key={`rim-z-${zOffset}`} position={[0, 0.72, zOffset]}><boxGeometry args={[0.9, 0.08, 0.08]} /><meshStandardMaterial color="#C09155" roughness={0.9} /></mesh>)}
    {[-0.41, 0.41].map(xOffset => <mesh key={`rim-x-${xOffset}`} position={[xOffset, 0.72, 0]}><boxGeometry args={[0.08, 0.08, 0.8]} /><meshStandardMaterial color="#C09155" roughness={0.9} /></mesh>)}
    {[-0.22, -0.07, 0.08, 0.23].map((xOffset, i) => <mesh key={`date-${xOffset}`} position={[xOffset, 0.77 + (i % 2) * 0.05, i % 2 ? 0.08 : -0.08]}><dodecahedronGeometry args={[0.105, 0]} /><meshStandardMaterial color={i % 2 ? '#7C4328' : '#98552F'} roughness={1} /></mesh>)}
    {[-0.23, 0.23].map(xOffset => <mesh key={xOffset} position={[xOffset, 0.35, 0.38]}><boxGeometry args={[0.07, 0.6, 0.025]} /><meshStandardMaterial color="#68472E" roughness={1} /></mesh>)}
  </group>;
}

function DateBasket({ x, z }: { x: number; z: number }) {
  return <group position={[x, 0, z]}>
    <mesh position={[0, 0.23, 0]}><cylinderGeometry args={[0.3, 0.23, 0.42, 8, 1, true]} /><meshStandardMaterial color="#956A3D" roughness={1} side={THREE.DoubleSide} /></mesh>
    {[0.1, 0.28].map(y => <mesh key={y} position={[0, y, 0]}><torusGeometry args={[y === 0.1 ? 0.26 : 0.29, 0.025, 4, 8]} /><meshStandardMaterial color="#C19A5F" roughness={1} /></mesh>)}
    {[-0.12, 0, 0.12].map((xOffset, i) => <mesh key={xOffset} position={[xOffset, 0.51 + (i % 2) * 0.04, 0]}><dodecahedronGeometry args={[0.11, 0]} /><meshStandardMaterial color={i === 1 ? '#7C4328' : '#98552F'} roughness={1} /></mesh>)}
  </group>;
}

function Dhow({ loaded, sailing, voyageClock }: { loaded: number; sailing: boolean; voyageClock: React.MutableRefObject<number> }) {
  const sail = useRef<THREE.Mesh | null>(null);
  const boat = useRef<THREE.Group | null>(null);
  useFrame(({ clock }, delta) => {
    if (sailing) {
      voyageClock.current = Math.min(UQAIR_RETURN_VOYAGE_SECONDS, voyageClock.current + Math.min(delta, 0.045));
      if (boat.current) boat.current.position.x = 10 + uqairVoyageOffset(voyageClock.current);
    } else {
      voyageClock.current = 0;
      if (boat.current) boat.current.position.x = 10;
    }
    if (sail.current) sail.current.rotation.z = Math.sin(clock.elapsedTime * 1.25) * 0.035;
    if (boat.current) {
      // Gentle rocking at the quay, a livelier pitch and roll once out at sea.
      const t = clock.elapsedTime, sea = sailing ? Math.min(1, uqairVoyageOffset(voyageClock.current) / 4) : 0;
      boat.current.rotation.x = Math.sin(t * 1.1) * (0.012 + sea * 0.035);
      boat.current.rotation.z = Math.sin(t * 0.8 + 1) * (0.008 + sea * 0.03);
      boat.current.position.y = 0.02 + Math.sin(t * 1.3) * (0.01 + sea * 0.05);
    }
  });
  return <group ref={boat} name="uqair-dhow" position={[10, 0.02, -3.7]} scale={1.25}>
    <mesh position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <extrudeGeometry args={[hullShape, { depth: 0.54, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.08, bevelThickness: 0.06 }]} />
      <meshStandardMaterial color="#513622" roughness={0.82} />
    </mesh>
    <mesh position={[0, 0.43, 0]}><boxGeometry args={[3.6, 0.12, 0.92]} /><meshStandardMaterial color="#92683D" roughness={0.9} /></mesh>
    {Array.from({ length: 7 }, (_, i) => <mesh key={`deck-${i}`} position={[-1.45 + i * 0.48, 0.5, 0]}>
      <boxGeometry args={[0.035, 0.012, 0.84]} /><meshStandardMaterial color="#C1945D" roughness={0.94} />
    </mesh>)}
    {[-1, 1].map(side => <group key={side}>
      <mesh position={[side * 1.38, 0.52, 0]}><boxGeometry args={[0.08, 0.16, 0.82]} /><meshStandardMaterial color="#B1804B" roughness={0.9} /></mesh>
      {[-0.35, 0.35].map(z => <mesh key={z} position={[side * 1.5, 0.72, z]}>
        <cylinderGeometry args={[0.035, 0.04, 0.44, 6]} /><meshStandardMaterial color="#61452E" roughness={1} />
      </mesh>)}
    </group>)}
    {[-1.4, -0.8, -0.2, 0.4, 1.0, 1.55].map((x, i) => <mesh key={`strake-${i}`} position={[x, 0.28, 0.29]} rotation={[0, 0, (i - 2.5) * 0.025]}>
      <boxGeometry args={[0.045, 0.18, 0.04]} /><meshStandardMaterial color={i % 2 ? '#815832' : '#A27445'} roughness={0.9} />
    </mesh>)}
    <mesh position={[-0.05, 2.2, 0]}><cylinderGeometry args={[0.055, 0.07, 4.15, 7]} /><meshStandardMaterial color="#573C27" roughness={1} /></mesh>
    <mesh position={[-0.25, 3.45, 0]} rotation={[0, 0, 0.38]}><cylinderGeometry args={[0.04, 0.045, 3.15, 6]} /><meshStandardMaterial color="#6C4B30" roughness={1} /></mesh>
    <mesh ref={sail} position={[0.08, 1.3, 0.06]}><shapeGeometry args={[sailShape]} /><meshStandardMaterial color="#F3E7CF" side={THREE.DoubleSide} roughness={0.98} /></mesh>
    {[
      [[-1.85, 0.93, 0.32], [-1.1, 2.0, 0.22], [-0.05, 4.25, 0.06]],
      [[1.95, 0.86, 0.3], [1.2, 2.3, 0.22], [-0.05, 4.25, 0.06]],
      [[-1.55, 0.84, -0.34], [-0.85, 2.1, -0.22], [-0.05, 4.25, -0.06]],
      [[1.55, 0.84, -0.32], [0.85, 2.1, -0.22], [-0.05, 4.25, -0.06]],
    ].map((points, i) => {
      const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      return <mesh key={`rig-${i}`}><tubeGeometry args={[curve, 14, 0.018, 4, false]} /><meshStandardMaterial color="#D0B17C" roughness={1} /></mesh>;
    })}
    {Array.from({ length: Math.min(3, loaded) }, (_, i) => <CargoCrate key={i} x={-0.85 + i * 0.85} z={-0.05} scale={0.58} color="#AE7B43" />)}
  </group>;
}

function CargoTransfer({ slot }: { slot: number }) {
  const root = useRef<THREE.Group | null>(null);
  const elapsed = useRef(0);
  const startX = 10 + (-0.85 + slot * 0.85) * 1.25;
  const endX = 10.3 + ((slot % 3) - 1) * 0.58;
  useFrame((_, delta) => {
    if (!root.current) return;
    elapsed.current = Math.min(0.9, elapsed.current + Math.min(delta, 0.05));
    const t = elapsed.current / 0.9;
    const eased = t * t * (3 - 2 * t);
    root.current.position.x = startX + (endX - startX) * eased;
    root.current.position.z = -3.76 + (-1.35 + 3.76) * eased;
    root.current.position.y = 0.64 + (0.16 - 0.64) * eased + Math.sin(Math.PI * t) * 0.34;
    root.current.rotation.y = t * Math.PI * 1.5;
  });
  return <group ref={root} position={[startX, 0.64, -3.76]}>
    <CargoCrate x={0} z={0} scale={0.5} color="#AE7B43" />
  </group>;
}

/** Open sea beyond the harbour mouth: low-poly rolling swell, drifting foam and a wake behind the dhow. */
function OpenSea({ sailing }: { sailing: boolean }) {
  const geometry = useMemo(() => new THREE.PlaneGeometry(84, 72, 64, 56), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const foam = useRef<(THREE.Mesh | null)[]>([]);
  const foamSpots = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ x: 17 + ((i * 7.3) % 70), z: -40 + ((i * 11.7) % 70), w: 1.6 + (i % 4) * 0.6, phase: i * 0.7 })), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      // Swell grows away from the harbour mouth (local x -42 is the quay side).
      const open = Math.min(1, (x + 42) / 10);
      pos.setZ(i, open * (Math.sin(x * 0.55 + t * 1.3) * 0.13 + Math.sin(y * 0.42 - t * 0.9) * 0.1 + Math.sin((x + y) * 1.1 + t * 2.1) * 0.04));
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
    foam.current.forEach((m, i) => {
      if (!m) return;
      const f = foamSpots[i];
      // Foam drifts toward the shore and fades in and out.
      m.position.x = 15.5 + ((f.x - 15.5 - t * 0.6) % 70 + 70) % 70;
      m.position.y = 0.06 + Math.sin(m.position.x * 0.55 + t * 1.3) * 0.12;
      (m.material as THREE.MeshBasicMaterial).opacity = 0.25 + 0.3 * (0.5 + 0.5 * Math.sin(t * 0.8 + f.phase));
    });
  });
  return <group>
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} position={[57, -0.06, -8]} receiveShadow>
      <meshStandardMaterial color="#2E9AA6" roughness={0.3} metalness={0.08} flatShading />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[15.6, -0.05, -2.5]}>
      <planeGeometry args={[1.6, 36]} /><meshStandardMaterial color="#6FC7C0" transparent opacity={0.5} roughness={0.5} />
    </mesh>
    {foamSpots.map((f, i) => <mesh key={i} ref={m => { foam.current[i] = m; }} rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[f.x, 0.06, f.z]}>
      <planeGeometry args={[f.w, 0.12]} /><meshBasicMaterial color="#E4F6EE" transparent opacity={0.45} depthWrite={false} />
    </mesh>)}
    {sailing ? <DhowWake /> : null}
  </group>;
}

/** White water trailing the stern and spreading out while the dhow is under way. */
function DhowWake() {
  const group = useRef<THREE.Group | null>(null);
  const last = useRef<number | null>(null);
  const parts = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ scene, clock }) => {
    const dhow = scene.getObjectByName('uqair-dhow');
    if (!dhow || !group.current) return;
    const x = dhow.position.x;
    const speed = last.current === null ? 0 : Math.abs(x - last.current) * 60;
    last.current = x;
    group.current.visible = speed > 0.05;
    const dir = Math.sign(x - (group.current.userData.prev ?? x)) || 1;
    group.current.userData.prev = x;
    parts.current.forEach((m, i) => {
      if (!m) return;
      const age = (clock.elapsedTime * 1.4 + i / 6) % 1;
      m.position.set(x - dir * (2.4 + age * 5), 0.08, -3.7 + (i % 2 ? 1 : -1) * age * 1.6);
      m.scale.set(1 + age * 2, 1, 1);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - age);
    });
  });
  return <group ref={group}>{Array.from({ length: 6 }, (_, i) => <mesh key={i} ref={m => { parts.current[i] = m; }} rotation={[-Math.PI / 2, 0, 0]}>
    <planeGeometry args={[0.9, 0.22]} /><meshBasicMaterial color="#F4FBF7" transparent opacity={0.5} depthWrite={false} />
  </mesh>)}</group>;
}

/** Gameplay stand-in for India: a green island with palms, huts and a jetty where the merchant waits. */
function IndiaIsland() {
  const { x, z, r } = UQAIR_INDIA_ISLAND;
  const palms = useMemo(() => [[-2.2, -2.6, 4.6], [1.6, -3.2, 5.4], [3.4, 0.8, 4.8], [-0.4, 3.4, 5.0], [-3.6, 1.2, 4.2], [2.2, 3.0, 3.8]], []);
  const rocks = useMemo(() => Array.from({ length: 9 }, (_, i) => { const a = i * 0.7 + 0.3; return { x: Math.cos(a) * (r + 0.3), z: Math.sin(a) * (r + 0.2), s: 0.35 + (i % 3) * 0.18 }; }), [r]);
  return <group name="india-island" position={[x, 0, z]}>
    {/* Sand shelf, beach and green interior. */}
    <mesh position={[0, -0.25, 0]}><cylinderGeometry args={[r + 1.2, r + 2, 0.5, 11]} /><meshStandardMaterial color="#5FBFC0" roughness={0.6} flatShading /></mesh>
    <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[r, r + 0.9, 0.4, 11]} /><meshStandardMaterial color="#E2C99A" roughness={1} flatShading /></mesh>
    <mesh position={[0.3, 0.32, 0.1]}><cylinderGeometry args={[r - 1.6, r - 0.8, 0.3, 10]} /><meshStandardMaterial color="#6F9B42" roughness={1} flatShading /></mesh>
    <mesh position={[0.8, 0.7, -0.6]}><cylinderGeometry args={[1.6, r - 2.2, 0.6, 8]} /><meshStandardMaterial color="#5E8A3A" roughness={1} flatShading /></mesh>
    {rocks.map((k, i) => <mesh key={i} position={[k.x, 0.08, k.z]} rotation={[i, i * 0.5, 0]}><dodecahedronGeometry args={[k.s, 0]} /><meshStandardMaterial color="#C7A17C" roughness={1} flatShading /></mesh>)}
    {palms.map(([px, pz, h], i) => <group key={i} position={[px, 0.45, pz]}><Palm3D height={h} seed={40 + i} sway lush /></group>)}
    {/* Two thatched huts. */}
    {[[-1.2, -0.4, 0.3], [1.4, 1.4, -0.5]].map(([hx, hz, yaw], i) => <group key={i} position={[hx, 0.47, hz]} rotation={[0, yaw, 0]}>
      <mesh position={[0, 0.55, 0]}><boxGeometry args={[1.5, 1.1, 1.2]} /><meshStandardMaterial color="#D9BE8C" roughness={1} /></mesh>
      <mesh position={[0, 1.45, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[1.3, 0.9, 4]} /><meshStandardMaterial color="#9C7A45" roughness={1} flatShading /></mesh>
      <mesh position={[0, 0.42, 0.61]}><boxGeometry args={[0.42, 0.8, 0.04]} /><meshStandardMaterial color="#6B4A2E" roughness={1} /></mesh>
    </group>)}
    {/* Spice sacks and a jar by the jetty: the goods that came back the other way. */}
    {[[-3.4, -1.9, '#C77A2E'], [-3.0, -2.5, '#D9A441'], [-3.8, -2.4, '#9E3B2A']].map(([sx, sz, c], i) => <mesh key={i} position={[sx as number, 0.5, sz as number]}><cylinderGeometry args={[0.24, 0.3, 0.5, 7]} /><meshStandardMaterial color={c as string} roughness={1} flatShading /></mesh>)}
    {/* Jetty reaching out toward the merchant boat. */}
    <group position={[-r - 0.2, 0, -0.8]}>
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[-i * 0.42 + 1.4, 0.42, 0]}><boxGeometry args={[0.36, 0.07, 1.1]} /><meshStandardMaterial color={i % 2 ? '#9A7148' : '#A97D50'} roughness={1} /></mesh>)}
      {[-1, 1].flatMap(side => [0, 1, 2].map(j => <mesh key={`${side}-${j}`} position={[1.4 - j * 1.6, 0.15, side * 0.5]}><cylinderGeometry args={[0.07, 0.08, 0.8, 6]} /><meshStandardMaterial color="#5E4029" roughness={1} /></mesh>))}
    </group>
  </group>;
}

/** The buyer's boat that receives the date order out at sea. */
function MerchantBoat({ delivered }: { delivered: React.MutableRefObject<number>; }) {
  const crates = useRef<(THREE.Group | null)[]>([]);
  const boat = useRef<THREE.Group | null>(null);
  useFrame(({ clock }) => {
    if (boat.current) boat.current.rotation.z = Math.sin(clock.elapsedTime * 0.9) * 0.02;
    crates.current.forEach((c, i) => { if (c) c.visible = delivered.current > (i + 0.95) / 3; });
  });
  return <group ref={boat} position={[UQAIR_MERCHANT_BOAT.x, 0.02, UQAIR_MERCHANT_BOAT.z]}>
    <mesh position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <extrudeGeometry args={[hullShape, { depth: 0.5, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.07, bevelThickness: 0.05 }]} />
      <meshStandardMaterial color="#2F6670" roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.3, 0.27]}><boxGeometry args={[4.2, 0.08, 0.04]} /><meshStandardMaterial color="#D9C08A" roughness={0.9} /></mesh>
    <mesh position={[0, 0.42, 0]}><boxGeometry args={[3.5, 0.1, 0.86]} /><meshStandardMaterial color="#A7804F" roughness={0.9} /></mesh>
    <mesh position={[0.3, 1.9, 0]}><cylinderGeometry args={[0.05, 0.06, 3.1, 7]} /><meshStandardMaterial color="#573C27" roughness={1} /></mesh>
    <mesh position={[0.3, 2.9, 0]} rotation={[0, 0, 1.2]}><cylinderGeometry args={[0.13, 0.13, 2.4, 7]} /><meshStandardMaterial color="#EFE3C9" roughness={1} /></mesh>
    {/* The merchant waiting for the order. */}
    <group position={[-1.2, 0.47, 0]}>
      <mesh position={[0, 0.55, 0]}><cylinderGeometry args={[0.24, 0.32, 1.0, 8]} /><meshStandardMaterial color="#F2EEE4" roughness={1} /></mesh>
      <mesh position={[0, 1.22, 0]}><sphereGeometry args={[0.22, 8, 6]} /><meshStandardMaterial color="#B57A52" roughness={1} /></mesh>
      <mesh position={[0, 1.38, 0]}><coneGeometry args={[0.27, 0.22, 8]} /><meshStandardMaterial color="#F5F2EA" roughness={1} /></mesh>
    </group>
    {[0, 1, 2].map(i => <group key={i} ref={g => { crates.current[i] = g; }} position={[0 + i * 0.62, 0.47, 0]} visible={false}>
      <CargoCrate x={0} z={0} scale={0.5} color="#AE7B43" />
    </group>)}
  </group>;
}

/** The three-crate order rides on the dhow's deck and is handed across to the merchant boat. */
function OrderCrates({ sailing, clock, delivered }: { sailing: boolean; clock: React.MutableRefObject<number>; delivered: React.MutableRefObject<number> }) {
  const crates = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const progress = sailing ? uqairDeliveryProgress(clock.current) : 0;
    if (sailing) delivered.current = progress;
    const boatX = 10 + (sailing ? uqairVoyageOffset(clock.current) : 0);
    crates.current.forEach((c, i) => {
      if (!c) return;
      const local = Math.max(0, Math.min(1, progress * 3 - i));
      c.visible = sailing && local < 1;
      const t = local * local * (3 - 2 * local);
      const sx = boatX + (-0.85 + i * 0.85) * 1.25, sz = -3.76, sy = 0.64;
      const ex = UQAIR_MERCHANT_BOAT.x + i * 0.62, ez = UQAIR_MERCHANT_BOAT.z, ey = 0.49;
      c.position.set(sx + (ex - sx) * t, sy + (ey - sy) * t + Math.sin(Math.PI * t) * 0.9, sz + (ez - sz) * t);
      c.rotation.y = t * Math.PI;
    });
  });
  return <group>{[0, 1, 2].map(i => <group key={i} ref={g => { crates.current[i] = g; }} visible={false}>
    <CargoCrate x={0} z={0} scale={0.5} color="#AE7B43" />
  </group>)}</group>;
}

function PortWorker() {
  const worker = useRef<THREE.Group | null>(null);
  const arm = useRef<THREE.Group | null>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (worker.current) {
      worker.current.position.x = 13.3 + Math.sin(t * 0.55) * 0.32;
      worker.current.rotation.y = Math.sin(t * 0.55) >= 0 ? -0.25 : 0.25;
    }
    if (arm.current) arm.current.rotation.z = Math.sin(t * 1.2) * 0.14;
  });
  return <group ref={worker} position={[13.3, 0, -1.1]}>
    <mesh position={[0, 0.82, 0]}><cylinderGeometry args={[0.3, 0.38, 1.25, 7]} /><meshStandardMaterial color="#59716A" roughness={1} /></mesh>
    <mesh position={[0, 1.63, 0]}><sphereGeometry args={[0.25, 8, 6]} /><meshStandardMaterial color="#A96F4B" roughness={1} /></mesh>
    <mesh position={[0, 1.85, 0]}><cylinderGeometry args={[0.24, 0.25, 0.1, 8]} /><meshStandardMaterial color="#E6D9C1" roughness={1} /></mesh>
    <group ref={arm} position={[0.28, 1.08, 0]}>
      <mesh position={[0.13, -0.12, 0]} rotation={[0, 0, -0.45]}><cylinderGeometry args={[0.075, 0.09, 0.38, 6]} /><meshStandardMaterial color="#A96F4B" roughness={1} /></mesh>
      <mesh position={[0.36, 0.02, 0]}><boxGeometry args={[0.38, 0.32, 0.34]} /><meshStandardMaterial color="#A9723C" roughness={1} /></mesh>
    </group>
    <mesh position={[-0.13, 0.14, 0]}><cylinderGeometry args={[0.07, 0.08, 0.72, 6]} /><meshStandardMaterial color="#A96F4B" roughness={1} /></mesh>
  </group>;
}

function Sea() {
  const ripples = useRef<(THREE.Mesh | null)[]>([]);
  const waterGeometry = useMemo(() => new THREE.PlaneGeometry(7, 8, 14, 16), []);
  const restZ = useMemo(() => {
    const pos = waterGeometry.getAttribute('position');
    return Float32Array.from({ length: pos.count }, (_, i) => pos.getZ(i));
  }, [waterGeometry]);
  useEffect(() => () => waterGeometry.dispose(), [waterGeometry]);
  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const waterPosition = waterGeometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < waterPosition.count; i++) {
      const x = waterPosition.getX(i), y = waterPosition.getY(i);
      waterPosition.setZ(i, restZ[i] + Math.sin(x * 1.7 + time * 1.2) * 0.05 + Math.cos(y * 1.25 - time) * 0.035);
    }
    waterPosition.needsUpdate = true;
    waterGeometry.computeVertexNormals();
    ripples.current.forEach((ripple, i) => {
      if (ripple) {
        ripple.position.z = -2.05 - ((time * 0.22 + i * 1.05) % 5.4);
        ripple.position.y = -0.026 + Math.sin(time * 1.6 + i) * 0.008;
      }
    });
  });
  return <group>
    <mesh geometry={waterGeometry} rotation={[-Math.PI / 2, 0, 0]} position={[11.7, -0.08, -5.3]} receiveShadow>
      <meshStandardMaterial color="#258D9B" roughness={0.34} metalness={0.08} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[11.7, -0.055, -5.3]}>
      <planeGeometry args={[6.6, 7.6]} /><meshStandardMaterial color="#74CFC3" transparent opacity={0.15} roughness={0.35} />
    </mesh>
    {Array.from({ length: 5 }, (_, i) => <mesh
      key={i}
      ref={mesh => { ripples.current[i] = mesh; }}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[8.8 + i * 1.2, -0.035, -2.05 - i * 1.05]}
    >
      <planeGeometry args={[2.4 - (i % 2) * 0.5, 0.055]} />
      <meshBasicMaterial color="#D7F1E4" transparent opacity={0.4} />
    </mesh>)}
    {[].map((x: number, i: number) => <mesh key={`coast-${i}`} position={[x, 0.35 + (i % 2) * 0.12, -9.7]} scale={[1.5 + (i % 3) * 0.3, 0.42 + (i % 2) * 0.08, 0.32]}>
      <icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color={i % 2 ? '#918C73' : '#A69B7B'} roughness={1} />
    </mesh>)}
    <group position={[13.4, -0.02, -8.9]} scale={0.3}>
      <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}><extrudeGeometry args={[hullShape, { depth: 0.38, bevelEnabled: false, steps: 1 }]} /><meshStandardMaterial color="#76583A" roughness={0.9} /></mesh>
      <mesh position={[0, 1.35, 0]}><cylinderGeometry args={[0.04, 0.05, 2, 6]} /><meshStandardMaterial color="#654B32" roughness={1} /></mesh>
      <mesh position={[0.18, 1.25, 0]}><shapeGeometry args={[sailShape]} /><meshStandardMaterial color="#F0E5D0" side={THREE.DoubleSide} roughness={1} /></mesh>
    </group>
  </group>;
}

function DockDetails() {
  return <group>
    {[9.2, 13.8].map(x => [-0.8, -2.2].map(z => <mesh key={`${x}-${z}`} position={[x, 0.58, z]}>
      <cylinderGeometry args={[0.11, 0.14, 1.16, 6]} /><meshStandardMaterial color="#765A3D" roughness={1} />
    </mesh>))}
    {[9.2, 13.8].map(x => <mesh key={`rope-${x}`} position={[x, 0.82, -1.5]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.035, 0.035, 1.28, 6]} /><meshStandardMaterial color="#9A774D" roughness={1} />
    </mesh>)}
    {dockMooring.map((curve, i) => <mesh key={`mooring-${i}`}>
      <tubeGeometry args={[curve, 10, 0.035, 5, false]} /><meshStandardMaterial color="#A8875B" roughness={1} />
    </mesh>)}
  </group>;
}

const CRATE_LOCATIONS = [
  { id: 'crate1', x: -4.5, z: -5, color: '#A9723C' },
  { id: 'crate2', x: 0, z: -6, color: '#B37A40' },
  { id: 'crate3', x: 4, z: -5, color: '#9F6F3D' },
];

function PickupEffect({ x, z }: { x: number; z: number }) {
  const group = useRef<THREE.Group | null>(null);
  const startedAt = useRef<number | null>(null);
  useFrame(({ clock }) => {
    if (!group.current) return;
    startedAt.current ??= clock.elapsedTime;
    const progress = Math.min(1, (clock.elapsedTime - startedAt.current) / 0.65);
    group.current.position.y = 0.55 + progress * 0.8;
    group.current.scale.setScalar(1 - progress);
    group.current.rotation.y = clock.elapsedTime * 3.5;
  });
  return <group ref={group} position={[x, 0.55, z]}>
    <mesh><dodecahedronGeometry args={[0.22, 0]} /><meshStandardMaterial color="#E6C269" emissive="#A87628" emissiveIntensity={0.28} roughness={0.55} /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.32, 0.025, 4, 10]} /><meshStandardMaterial color="#F3D993" roughness={0.7} /></mesh>
  </group>;
}

export function UqairEnvironment({ completed, process, nearbyId, sailing = false }: { completed: string[]; process: number; nearbyId?: string | null; sailing?: boolean }) {
  const loaded = Math.max(0, Math.min(3, Math.round(process * 3)));
  const previousLoaded = useRef(loaded);
  const transferId = useRef(0);
  const transferTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [transfers, setTransfers] = useState<{ id: number; slot: number }[]>([]);
  const unloaded = completed.includes('load') ? Math.max(0, 3 - loaded) : 0;
  const voyageClock = useRef(0);
  // The order stays with the merchant once it has been handed over.
  const delivered = useRef(completed.includes('arrived') ? 1 : 0);
  if (completed.includes('arrived')) delivered.current = 1;
  else if (!completed.includes('voyage')) delivered.current = 0;
  useEffect(() => {
    const previous = previousLoaded.current;
    previousLoaded.current = loaded;
    for (let slot = previous - 1; slot >= loaded; slot--) {
      const id = ++transferId.current;
      setTransfers(current => [...current, { id, slot }]);
      transferTimers.current.push(setTimeout(() => setTransfers(current => current.filter(item => item.id !== id)), 900));
    }
  }, [loaded]);
  useEffect(() => () => transferTimers.current.forEach(clearTimeout), []);
  const groundTexture = useMemo(() => {
    const texture = makeTexture('sand');
    texture.repeat.set(12, 16);
    return texture;
  }, []);
  const prior = useRef(new Set(completed));
  const [pickupEffects, setPickupEffects] = useState<string[]>([]);
  const pickupTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => groundTexture.dispose(), [groundTexture]);
  useEffect(() => {
    const newlyCollected = completed.filter(id => id.startsWith('crate') && !prior.current.has(id));
    prior.current = new Set(completed);
    if (!newlyCollected.length) return;
    setPickupEffects(current => [...new Set([...current, ...newlyCollected])]);
    if (pickupTimer.current) clearTimeout(pickupTimer.current);
    pickupTimer.current = setTimeout(() => {
      pickupTimer.current = null;
      setPickupEffects([]);
    }, 700);
  }, [completed]);
  useEffect(() => () => { if (pickupTimer.current) clearTimeout(pickupTimer.current); }, []);
  return <RealFinish>
    <UqairNature />
    <CustomsArcades x={17.2} z={4.2} rot={-Math.PI / 2} />
    <CustomsAdmin x={18.5} z={15} rot={-Math.PI / 2} />
    <Fardah x={11.7} z={-9.6} rot={Math.PI} />
    <FishingSpot />
    <StoneCourtyard />
    <Sea />
    <PortCloud x={-5.5} z={-12} scale={1.25} />
    <PortCloud x={1.2} z={-17} scale={1.45} />
    <PortCloud x={10.8} z={-13} scale={1.15} />
    <CustomsBuilding />
    {/* Landmarks of the real port around the quay: Abu Zahmul tower on its mound, the Emirate fort,
        the mosque and the Emirate building (outside the walkable area). */}
    <AbuZahmulTower x={-17} z={-15} />
    <UqairFort x={-18.5} z={3} rot={0.15} />
    <UqairMosque x={-3} z={-23} />
    <EmirateBuilding x={6} z={-23} />
    <KhanCourtyard />
    <LoadingStore />
    <DateStall x={2.2} z={-7.6} />
    <DateBasket x={3.4} z={-6.4} />
    <PortWorker />
    // Keep the central sightline from the plaza to the dhow and turquoise harbor open.
    {[{ x: -8.5, z: 6, seed: 4 }, { x: 7.1, z: -9.5, seed: 11 }, { x: -8.6, z: -5.5, seed: 13 }].map(tree =>
      <group key={tree.seed} position={[tree.x, 0, tree.z]}><Palm3D height={5.2} seed={tree.seed} sway lush /></group>)}
    <WoodenDock />
    {!sailing ? <ShipGangway /> : null}
    <DockDetails />
    <RopeCoil x={9.7} z={-0.9} />
    <PortBarrel x={10.3} z={-0.75} />
    <OpenSea sailing={sailing} />
    <Dhow loaded={loaded} sailing={sailing} voyageClock={voyageClock} />
    <OrderCrates sailing={sailing} clock={voyageClock} delivered={delivered} />
    <MerchantBoat delivered={delivered} />
    <IndiaIsland />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[10.3, 0.025, -1.35]}>
      <ringGeometry args={[0.82, 0.91, 24]} /><meshBasicMaterial color="#C69B48" transparent opacity={0.66} />
    </mesh>
    {completed.includes('voyage') ? null : Array.from({ length: Math.max(0, unloaded - transfers.length) }, (_, i) => <CargoCrate key={`delivered-${i}`} x={10.3 + (i - 1) * 0.58} z={-1.35} scale={0.5} color="#AE7B43" />)}
    {transfers.map(item => <CargoTransfer key={item.id} slot={item.slot} />)}
    {CRATE_LOCATIONS.filter(crate => !completed.includes(crate.id)).map(crate => <group key={crate.id}>
      <CargoCrate x={crate.x} z={crate.z} color={crate.color} />
      {nearbyId === crate.id ? <mesh rotation={[-Math.PI / 2, 0, 0]} position={[crate.x, 0.055, crate.z]}>
        <torusGeometry args={[0.62, 0.035, 5, 16]} /><meshBasicMaterial color="#E1C06D" transparent opacity={0.62} />
      </mesh> : null}
    </group>)}
    {pickupEffects.map(id => {
      const crate = CRATE_LOCATIONS.find(location => location.id === id);
      return crate ? <PickupEffect key={id} x={crate.x} z={crate.z} /> : null;
    })}
    <mesh position={[0, 0.03, -2]}><boxGeometry args={[2.4, 0.06, 1.5]} /><meshStandardMaterial color="#B69A70" roughness={1} /></mesh>
    <mesh position={[0, 0.48, -2]}><boxGeometry args={[0.1, 0.9, 0.1]} /><meshStandardMaterial color="#725638" roughness={1} /></mesh>
    {[-0.7, 0.7].map(x => <mesh key={x} position={[x, 0.08, -2]}><boxGeometry args={[0.06, 0.05, 0.8]} /><meshStandardMaterial color="#765A3D" roughness={1} /></mesh>)}
  </RealFinish>;
}
