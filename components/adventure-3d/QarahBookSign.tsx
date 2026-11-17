import React, { Suspense, useEffect } from 'react';
import * as THREE from 'three';
import { ExpoTextureLoader, useLoader } from '@/components/oasis-3d/runtime';
import { QARAH_BOOK } from '@/constants/adventure3dLayout';

// "أرض الحضارات · Land of Civilizations" spread on both faces of the bronze book monument at the entrance.
const BOOK_TEXTURE = require('../../assets/images/qarah-book-sign.png');

function Faces() {
  const texture = useLoader(ExpoTextureLoader, BOOK_TEXTURE) as THREE.Texture;
  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
  }, [texture]);
  return <group position={[QARAH_BOOK.x, 1.05, QARAH_BOOK.z]} rotation={[0, QARAH_BOOK.yaw, 0]}>
    {[1, -1].map(side => <mesh key={side} position={[0, 0, side * 0.163]} rotation={[0, side > 0 ? 0 : Math.PI, 0]}>
      <planeGeometry args={[3.3, 2.06]} />
      <meshStandardMaterial map={texture} roughness={0.55} metalness={0.15} />
    </mesh>)}
  </group>;
}

export function QarahBookSign() {
  return <Suspense fallback={null}><Faces /></Suspense>;
}
