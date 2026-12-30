import React from 'react';
import { View } from 'react-native';
import { Canvas } from '@/components/oasis-3d/runtime';
import { ToySaud3D } from '@/components/characters/ToySaud3D';
import { NakhoolChibi3D } from '@/components/characters/Chibi3D';

/** Transparent render of the explorers for promotional art: Saud, Sara and Nakhool. Not linked from any menu. */
export default function PosterCast() {
  return <View style={{ flex: 1, backgroundColor: 'transparent' }} testID="poster-cast">
    <Canvas gl={{ alpha: true, preserveDrawingBuffer: true }} camera={{ position: [0.2, 0.95, 6.4], fov: 30 }} onCreated={({ camera, gl }) => { camera.lookAt(0.2, 0.82, 0); gl.setClearColor(0x000000, 0); }}>
      <hemisphereLight args={['#FFF3DB', '#8A7A60', 1.7]} />
      <directionalLight position={[2, 4, 4]} intensity={2.3} />
      <group position={[-0.55, 0, 0]} rotation={[0, 0.25, 0]}><ToySaud3D walking={false} costume="formal" action="idle" choice={{ hero: "saud", outfit: "bisht" }} /></group>
      <group position={[0.45, 0, 0.1]} rotation={[0, -0.2, 0]}><ToySaud3D walking={false} costume="formal" action="idle" choice={{ hero: 'girl', outfit: 'abaya' }} /></group>
      <group position={[1.2, 0, 0.5]} rotation={[0, -0.35, 0]} scale={0.85}><NakhoolChibi3D pose="wave" /></group>
    </Canvas>
  </View>;
}
