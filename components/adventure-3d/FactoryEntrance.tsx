import React, { Suspense, useEffect } from 'react';
import * as THREE from 'three';
import { ExpoTextureLoader, useLoader } from '@/components/oasis-3d/runtime';
import { OUTDOOR_GATE_Z } from '@/constants/adventure3dLayout';
import { Kit, Merged, archWallGeometry, latheGeometry, useMerged } from './Architecture';

const FACTORY_SIGN_TEXTURE = require('../../assets/images/factory-sign.png');
const GATE_Z = OUTDOOR_GATE_Z.factory;

function FactorySignTexture() {
  const texture = useLoader(ExpoTextureLoader, FACTORY_SIGN_TEXTURE) as THREE.Texture;
  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
  }, [texture]);
  return <mesh position={[0, 6.35, GATE_Z + 1.42]} receiveShadow>
    <planeGeometry args={[8, 2]} />
    <meshStandardMaterial map={texture} roughness={0.78} />
  </mesh>;
}

export function FactoryEntrance() {
  const structure = useMerged((k: Kit) => {
    const sandstone = '#E8C9A2';
    const cream = '#F3D2AA';
    const teal = '#2F6F6A';
    const darkTeal = '#245B55';
    const wood = '#75452A';
    k.add(archWallGeometry(24, 5.85, 0.62, [{ x: 0, w: 9.5, h: 5.42 }], false), sandstone, [0, 0, GATE_Z]);
    k.box(24.2, 0.34, 0.82, cream, [0, 0.17, GATE_Z + 0.08]);
    k.box(24.2, 0.2, 0.82, '#D2A77E', [0, 5.73, GATE_Z + 0.08]);

    // Strong green portal frame around the large, walkable loading entrance.
    k.add(archWallGeometry(10.45, 5.68, 0.18, [{ x: 0, w: 9.45, h: 5.36 }], false), '#D7B38E', [0, 0, GATE_Z + 0.39]);
    [-5.22, 5.22].forEach((x) => {
      k.box(0.54, 5.95, 0.92, teal, [x, 2.95, GATE_Z + 0.38]);
      k.box(0.78, 0.2, 1.02, cream, [x, 5.94, GATE_Z + 0.4]);
      k.box(0.82, 0.16, 1.04, '#C9A24E', [x, 0.22, GATE_Z + 0.38]);
      k.box(0.7, 0.12, 1.0, darkTeal, [x, 0.41, GATE_Z + 0.38]);
    });
    k.box(12.3, 0.28, 0.92, darkTeal, [0, 5.94, GATE_Z + 0.34]);
    k.box(11.6, 0.12, 0.86, teal, [0, 6.13, GATE_Z + 0.36]);
    [-4.55, 4.55].forEach((x) => {
      k.beam([x, 5.95, GATE_Z + 0.45], [x * 0.82, 7.25, GATE_Z + 0.45], 0.11, teal, 6);
    });
    k.box(10.0, 0.2, 0.72, '#245B55', [0, 7.27, GATE_Z + 1.0]);
    k.box(8.35, 2.3, 0.38, cream, [0, 6.35, GATE_Z + 1.0]);
    k.box(8.65, 0.16, 0.52, teal, [0, 7.54, GATE_Z + 1.0]);
    k.box(8.65, 0.16, 0.52, teal, [0, 5.16, GATE_Z + 1.0]);

    // Cream facade wings with teal window frames, vents, and simple crenellated roof details.
    for (const side of [-1, 1]) {
      const x = side * 8.15;
      k.box(1.65, 1.18, 0.14, darkTeal, [x, 2.62, GATE_Z + 0.36]);
      k.box(1.37, 0.9, 0.08, '#82B8B2', [x, 2.62, GATE_Z + 0.46]);
      k.box(0.09, 1.0, 0.1, '#D9E2D7', [x, 2.62, GATE_Z + 0.52]);
      k.box(1.52, 0.08, 0.14, cream, [x, 3.2, GATE_Z + 0.48]);
      k.box(1.52, 0.08, 0.14, cream, [x, 2.04, GATE_Z + 0.48]);
      for (let j = 0; j < 3; j++) {
        const ventX = side * (9.35 + j * 0.65);
        k.box(0.42, 0.52, 0.56, '#D9B58D', [ventX, 6.05, GATE_Z - 0.12]);
        k.box(0.52, 0.12, 0.68, '#A97A54', [ventX, 6.36, GATE_Z - 0.12]);
      }
      k.add(latheGeometry([[0.001, 0], [0.26, 0], [0.35, 0.16], [0.35, 0.92], [0.46, 1.04], [0.46, 1.14], [0.001, 1.14]], 12),
        '#AEB8B3', [side * 10.25, 5.76, GATE_Z - 0.5]);
      k.cyl(0.48, 0.48, 0.12, teal, [side * 10.25, 6.98, GATE_Z - 0.5], [0, 0, 0], 10);
    }
    for (let x = -11; x <= 11; x += 1.55) {
      if (Math.abs(x) < 5.9) continue;
      k.box(0.66, 0.46, 0.65, '#D7B38E', [x, 6.08, GATE_Z + 0.02]);
      k.box(0.72, 0.1, 0.72, cream, [x, 6.36, GATE_Z + 0.02]);
    }

    // Warm loading-yard details: date crates, a low pallet, and stone planters.
    for (const [x, z] of [[-7.35, 17.2], [7.35, 17.5]] as const) {
      k.box(1.3, 0.88, 0.92, wood, [x, 0.44, z]);
      k.box(1.34, 0.12, 0.96, '#8C5A35', [x, 0.92, z]);
      for (let j = 0; j < 4; j++) k.box(0.07, 0.76, 0.96, '#9A683E', [x - 0.5 + j * 0.34, 0.45, z + 0.47]);
      k.box(1.62, 0.22, 1.15, '#C9B08E', [x, 0.12, z]);
    }
    for (const x of [-10.3, -6.1, 6.1, 10.3]) {
      k.sphere(0.42, '#526E3F', [x, 0.32, 15.2 + (x % 2)], [1.35, 0.7, 0.9], 7);
      k.sphere(0.28, '#78904D', [x + 0.35, 0.23, 15.0 + (x % 2)], [1.2, 0.65, 0.8], 7);
    }
  }, []);

  const pavers = useMerged((k) => {
    const colors = ['#C9B3A2', '#D9C5B5', '#C5AE9D', '#D1BCA9'];
    const teal = '#2F6F6A';
    for (let row = 0; row < 11; row++) {
      for (let col = 0; col < 18; col++) {
        const x = -11.2 + col * 1.28 + (row % 2 ? 0.12 : 0);
        const z = 12.0 + row * 1.18;
        k.box(1.23, 0.045, 1.12, colors[(row + col * 2) % colors.length], [x, 0.018, z]);
      }
    }
    [-11.55, 11.55].forEach((x) => {
      k.box(0.24, 0.22, 13.4, '#E8C9A2', [x, 0.1, 18.0]);
      k.box(0.1, 0.09, 13.4, teal, [x, 0.23, 18.0]);
    });
  }, []);

  return <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.018, 18]} receiveShadow>
      <planeGeometry args={[24, 14.5]} />
      <meshStandardMaterial color="#A99384" roughness={0.94} />
    </mesh>
    <Merged geometry={pavers} />
    <Merged geometry={structure} />
    <Suspense fallback={null}><FactorySignTexture /></Suspense>
  </group>;
}
