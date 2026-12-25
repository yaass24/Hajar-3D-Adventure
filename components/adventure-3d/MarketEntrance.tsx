import React, { Suspense, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ExpoTextureLoader, useLoader } from '@/components/oasis-3d/runtime';
import { OUTDOOR_GATE_Z } from '@/constants/adventure3dLayout';
import { Kit, Merged, addLattice, addPalaceWindow, archWallGeometry, latheGeometry, useMerged } from './Architecture';

const SIGN_TEXTURE = require('../../assets/images/souq-sign.png');
const FACADE_Z = OUTDOOR_GATE_Z.market;

function SouqSignTexture() {
  const texture = useLoader(ExpoTextureLoader, SIGN_TEXTURE) as THREE.Texture;
  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
  }, [texture]);
  return <mesh position={[0, 2.48, 0.32]} receiveShadow>
    <planeGeometry args={[2.16, 3.6]} />
    <meshStandardMaterial map={texture} roughness={0.88} side={THREE.DoubleSide} />
  </mesh>;
}

function SouqEntranceSign() {
  return <group position={[-5.4, 0, FACADE_Z + 1.12]}>
    <mesh position={[0, 2.35, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.65, 4.55, 0.36]} />
      <meshStandardMaterial color="#E8B98F" roughness={0.92} />
    </mesh>
    <mesh position={[0, 2.43, 0.2]} castShadow>
      <boxGeometry args={[2.28, 3.82, 0.12]} />
      <meshStandardMaterial color="#713A20" roughness={0.9} />
    </mesh>
    <mesh position={[0, 4.68, 0]} castShadow>
      <boxGeometry args={[3.02, 0.3, 0.62]} />
      <meshStandardMaterial color="#F3D2AA" roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.18, 0]} castShadow>
      <boxGeometry args={[3.26, 0.34, 0.76]} />
      <meshStandardMaterial color="#C98B5D" roughness={0.9} />
    </mesh>
    {[-1.38, 1.38].map((x) => <mesh key={x} position={[x, 2.35, 0.02]} castShadow>
      <boxGeometry args={[0.18, 4.4, 0.46]} />
      <meshStandardMaterial color="#F3D2AA" roughness={0.9} />
    </mesh>)}
    <Suspense fallback={null}><SouqSignTexture /></Suspense>
    {[[-1.1, 0.48], [1.1, 0.48], [-1.1, 4.23], [1.1, 4.23]].map(([x, y]) => <mesh key={`${x}-${y}`} position={[x, y, 0.27]} rotation={[0, 0, Math.PI / 4]} castShadow>
      <boxGeometry args={[0.17, 0.17, 0.08]} />
      <meshStandardMaterial color="#F3D2AA" roughness={0.85} />
    </mesh>)}
  </group>;
}

function HeritageStreetLamp() {
  const hook = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 3.85, 0),
      new THREE.Vector3(0.1, 4.35, 0),
      new THREE.Vector3(-0.1, 4.82, 0),
      new THREE.Vector3(-0.6, 4.96, 0),
      new THREE.Vector3(-1.08, 4.72, 0),
      new THREE.Vector3(-1.1, 4.38, 0),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.045, 6, false);
  }, []);
  useEffect(() => () => hook.dispose(), [hook]);
  return <group position={[4.6, 0, FACADE_Z + 1.25]}>
    <mesh position={[0, 0.18, 0]} castShadow><cylinderGeometry args={[0.28, 0.35, 0.36, 8]} /><meshStandardMaterial color="#42372F" roughness={0.76} /></mesh>
    <mesh position={[0, 2.05, 0]} castShadow><cylinderGeometry args={[0.1, 0.16, 3.6, 8]} /><meshStandardMaterial color="#292A27" roughness={0.65} metalness={0.25} /></mesh>
    <mesh geometry={hook} castShadow><meshStandardMaterial color="#292A27" roughness={0.55} metalness={0.3} /></mesh>
    <group position={[-1.1, 4.1, 0]}>
      <mesh castShadow><boxGeometry args={[0.47, 0.52, 0.42]} /><meshStandardMaterial color="#292A27" roughness={0.6} metalness={0.2} /></mesh>
      <mesh position={[0, -0.01, 0.01]}><boxGeometry args={[0.3, 0.34, 0.28]} /><meshStandardMaterial color="#E8B96D" emissive="#D98838" emissiveIntensity={0.28} roughness={0.45} /></mesh>
      <mesh position={[0, 0.31, 0]}><coneGeometry args={[0.34, 0.24, 4]} /><meshStandardMaterial color="#292A27" roughness={0.6} metalness={0.25} /></mesh>
      <mesh position={[0, -0.32, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.27, 0.18, 4]} /><meshStandardMaterial color="#292A27" roughness={0.6} metalness={0.25} /></mesh>
      <pointLight position={[0, 0, 0.2]} color="#F4C47B" intensity={0.35} distance={5} />
    </group>
  </group>;
}

function pointedArchTrim(k: Kit, z: number) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.16, 0.16, 0), new THREE.Vector3(-2.16, 2.55, 0),
    new THREE.Vector3(-1.82, 3.22, 0), new THREE.Vector3(-1.15, 3.92, 0),
    new THREE.Vector3(0, 4.48, 0), new THREE.Vector3(1.15, 3.92, 0),
    new THREE.Vector3(1.82, 3.22, 0), new THREE.Vector3(2.16, 2.55, 0),
    new THREE.Vector3(2.16, 0.16, 0),
  ]);
  k.add(new THREE.TubeGeometry(curve, 32, 0.085, 7, false), '#C98B5D', [0, 0, z + 0.34]);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      k.add(new THREE.OctahedronGeometry(0.09, 0), i % 2 ? '#E8B98F' : '#F3D2AA', [side * (2.42 + (i > 3 ? 0.12 : 0)), 0.48 + i * 0.58, z + 0.36]);
    }
  }
  k.box(4.7, 0.12, 0.24, '#E8B98F', [0, 4.83, z + 0.34]);
}

export function MarketEntrance() {
  const facade = useMerged((k) => {
    const wall = '#F3D2AA';
    const trim = '#E8B98F';
    const wood = '#75452A';
    k.add(archWallGeometry(20, 5.05, 0.52, [
      { x: -7.45, w: 2.45, h: 3.45 },
      { x: -4.35, w: 2.35, h: 3.45 },
      { x: 0, w: 4.25, h: 4.82 },
      { x: 4.85, w: 2.4, h: 3.52 },
      { x: 7.75, w: 2.42, h: 3.52 },
    ], true), wall, [0, 0, FACADE_Z]);
    k.box(20.25, 0.28, 0.72, trim, [0, 0.14, FACADE_Z]);
    k.box(20.2, 0.18, 0.7, '#F8DEC0', [0, 4.94, FACADE_Z]);
    [-9.45, -5.8, -2.85, 2.85, 3.38, 6.3, 9.45].forEach((x) => {
      k.box(0.26, 4.8, 0.76, trim, [x, 2.5, FACADE_Z + 0.24]);
      k.box(0.42, 0.16, 0.82, '#F8DEC0', [x, 4.72, FACADE_Z + 0.28]);
    });
    // Stepped Najdi merlons along the parapet, as on the real Qaisariya gate.
    for (let x = -9.45; x <= 9.46; x += 1.35) {
      if (Math.abs(x) < 3.25) continue;
      k.box(0.7, 0.36, 0.62, wall, [x, 5.23, FACADE_Z]);
      k.box(0.36, 0.34, 0.62, wall, [x, 5.58, FACADE_Z]);
      k.box(0.12, 0.2, 0.64, trim, [x, 5.85, FACADE_Z]);
    }
    // Two-storey central tower with open pointed arches and a timber lattice balcony.
    k.add(archWallGeometry(5.8, 3.55, 0.46, [
      { x: -1.38, w: 1.9, h: 3.0 },
      { x: 1.38, w: 1.9, h: 3.0 },
    ], true), wall, [0, 5.12, FACADE_Z - 0.12]);
    [-2.8, 2.8].forEach((x) => k.box(0.32, 3.72, 0.68, trim, [x, 6.88, FACADE_Z + 0.02]));
    k.box(6.15, 0.2, 1.12, '#E8B98F', [0, 5.16, FACADE_Z + 0.38]);
    k.box(5.86, 0.13, 0.16, wood, [0, 5.77, FACADE_Z + 0.95]);
    k.box(5.86, 0.13, 0.16, wood, [0, 5.29, FACADE_Z + 0.95]);
    for (let x = -2.75; x <= 2.76; x += 0.55) {
      k.box(0.07, 0.46, 0.08, wood, [x, 5.52, FACADE_Z + 0.95]);
      if (x < 2.7) {
        k.beam([x, 5.3, FACADE_Z + 0.95], [x + 0.55, 5.76, FACADE_Z + 0.95], 0.025, '#8B5A35', 5);
        k.beam([x, 5.76, FACADE_Z + 0.95], [x + 0.55, 5.3, FACADE_Z + 0.95], 0.025, '#8B5A35', 5);
      }
    }
    for (let x = -2.7; x <= 2.71; x += 0.9) k.at([x, 6.6, FACADE_Z + 0.38], 0, () => addLattice(k, wood));
    k.box(6.18, 0.22, 0.76, '#F8DEC0', [0, 8.78, FACADE_Z - 0.08]);
    // Third storey: a timber slat screen (mashrabiya) under the top crenellations.
    k.box(5.8, 2.3, 0.46, wall, [0, 10.04, FACADE_Z - 0.2]);
    k.box(3.4, 1.55, 0.1, '#5B3B26', [0.6, 10.05, FACADE_Z + 0.06]);
    for (let x = -1.0; x <= 2.21; x += 0.2) k.box(0.08, 1.48, 0.1, '#8A5A35', [x, 10.05, FACADE_Z + 0.13]);
    k.box(3.6, 0.12, 0.2, '#6E4A2E', [0.6, 10.85, FACADE_Z + 0.12]);
    k.box(3.6, 0.12, 0.2, '#6E4A2E', [0.6, 9.25, FACADE_Z + 0.12]);
    k.box(0.8, 1.2, 0.08, '#6E4A2E', [-2.0, 10.0, FACADE_Z + 0.06]);
    k.box(6.1, 0.2, 0.7, '#F8DEC0', [0, 11.25, FACADE_Z - 0.2]);
    for (let x = -2.6; x <= 2.61; x += 0.87) {
      k.box(0.6, 0.36, 0.56, wall, [x, 11.53, FACADE_Z - 0.2]);
      k.box(0.3, 0.34, 0.56, wall, [x, 11.88, FACADE_Z - 0.2]);
    }
    // Timber corbels under the balcony, like the wooden canopy over the real entrance.
    for (let x = -2.7; x <= 2.71; x += 0.45) k.beam([x, 4.72, FACADE_Z + 0.3], [x, 5.06, FACADE_Z + 1.02], 0.05, '#6E4A2E', 5);

    // Upper carved windows and timber shutters on both sides of the main arch.
    [-3.02, 3.02].forEach((x) => k.at([x, 3.6, FACADE_Z + 0.39], 0, () => addPalaceWindow(k, 0.8, 1.28)));
    pointedArchTrim(k, FACADE_Z);

    // Cream shop awnings, timber brackets, woven goods, and pottery outside the arcade.
    // (no awning at x -5.25: it stood in front of the souk sign)
    [5.3, 8.25].forEach((x, j) => {
      const i = j + 1;
      const z = FACADE_Z + 0.65;
      k.box(2.35, 0.14, 1.32, '#F2DEC5', [x, 2.7, z + 0.55], [0.08, 0, 0]);
      k.box(2.35, 0.15, 0.18, '#D9AF87', [x, 2.53, z + 1.16]);
      [-0.9, 0.9].forEach((side) => {
        k.beam([x + side, 1.08, z + 1.13], [x + side, 2.55, z + 0.18], 0.055, wood, 6);
        k.box(0.12, 1.0, 0.12, wood, [x + side, 0.56, z + 1.12]);
      });
      if (i !== 0) {
        k.box(1.35, 0.82, 0.2, wood, [x, 0.64, z + 0.98]);
        k.box(1.28, 0.12, 0.24, ['#9A473B', '#446653', '#8C633F'][i - 1], [x, 1.11, z + 0.98]);
        [-0.55, 0.45].forEach((offset, j) => k.add(
          latheGeometry([[0.05, 0], [0.16, 0.04], [0.2, 0.26], [0.14, 0.38], [0.07, 0.4]], 8),
          j ? '#C28F5F' : '#AF7950', [x + offset, 0.91, z + 1.22],
        ));
      } else {
        for (let stripe = 0; stripe < 5; stripe++) {
          k.box(0.09, 0.06, 1.24, stripe % 2 ? '#E9CDAE' : '#D8A77E', [x - 0.8 + stripe * 0.4, 2.78, z + 0.55], [0.08, 0, 0]);
        }
      }
    });

    // Low green planting at the outer edges keeps the entry and central path clear.
    for (const [x, z] of [[-10.2, FACADE_Z + 2.6], [-6.25, FACADE_Z + 2.65], [6.1, FACADE_Z + 2.85], [10.3, FACADE_Z + 2.8]] as const) {
      k.sphere(0.43, '#526E3F', [x, 0.35, z], [1.3, 0.8, 0.9], 7);
      k.sphere(0.32, '#71884B', [x + 0.38, 0.29, z - 0.22], [1.15, 0.7, 0.9], 7);
      k.sphere(0.28, '#84945B', [x - 0.32, 0.24, z + 0.2], [1.2, 0.68, 0.85], 7);
    }
  }, []);

  const plaza = useMerged((k) => {
    const colors = ['#C9B3A2', '#D9C5B5', '#D1BCA9', '#C5AE9D'];
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 18; col++) {
        const x = -11.2 + col * 1.28 + (row % 2 ? 0.1 : 0);
        const z = 12.15 + row * 1.18;
        k.box(1.23, 0.045, 1.12, colors[(row * 3 + col) % colors.length], [x, 0.018, z]);
      }
    }
  }, []);

  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.018, 18]} receiveShadow>
      <planeGeometry args={[24, 13.8]} />
      <meshStandardMaterial color="#A99384" roughness={0.94} />
    </mesh>
    <Merged geometry={plaza} />
    <Merged geometry={facade} />
    <SouqEntranceSign />
    <HeritageStreetLamp />
  </group>;
}
