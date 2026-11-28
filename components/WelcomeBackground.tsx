import React, { useEffect, useMemo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Safe3D } from '@/components/Safe3D';
import * as THREE from 'three';
import { Canvas } from '@/components/oasis-3d/runtime';
import { GroundShadow, Palm3D, PalmFoliageColors } from '@/components/oasis-3d/models';
import { FinishProvider, StageEnvironment } from '@/components/adventure-3d/Environments';
import { Merged, rockGeometry, useMerged } from '@/components/adventure-3d/Architecture';
import { makeTexture } from '@/components/oasis-3d/materials';
import { WELCOME_ACTOR_CAMERA_TARGET, WELCOME_CAMERA } from '@/constants/welcomeScene';
import { WelcomeCharacters } from '@/components/WelcomeCharacters';

const NONE: string[] = [];
const BOTTLE = { packaging: 'heritage' as const, motif: 'both' as const, bishtDesign: null };
const WELCOME_FOLIAGE: PalmFoliageColors = { primary: '#4E963D', highlight: '#79B84A' };
const WELCOME_SHRUB_GREENS = ['#4E963D', '#5DA945', '#79B84A', '#3F8C39', '#31733E'];
const SHRUB_GREENS = WELCOME_SHRUB_GREENS;
const GROUND_COVER = [
  { x: -10.4, z: -7.5, sx: 3.2, sz: 4.2, color: '#4E963D', turn: 0.12 },
  { x: -8.4, z: 1.7, sx: 3.1, sz: 3.5, color: '#5DA945', turn: 0.42 },
  { x: -6.2, z: -12.8, sx: 3.3, sz: 2.2, color: '#4E963D', turn: 0.08 },
  { x: -5.4, z: 5.7, sx: 2.5, sz: 2.5, color: '#79B84A', turn: 0.58 },
  { x: -5.0, z: 4.8, sx: 2.6, sz: 3.0, color: '#5DA945', turn: 0.22 },
  { x: -4.2, z: -4.8, sx: 2.6, sz: 3.8, color: '#4E963D', turn: 0.34 },
  { x: 2.5, z: -14.1, sx: 3.0, sz: 2.2, color: '#79B84A', turn: 0.1 },
  { x: 0.4, z: -14.4, sx: 2.4, sz: 1.9, color: '#5DA945', turn: 0.48 },
  { x: -6.7, z: -2.4, sx: 2.1, sz: 3.3, color: '#79B84A', turn: 0.32 },
  { x: -3.2, z: -0.4, sx: 2.2, sz: 2.8, color: '#5DA945', turn: 0.16 },
  { x: -3.0, z: -9.2, sx: 2.4, sz: 2.6, color: '#4E963D', turn: 0.48 },
];
const BANK_GRASS = [
  { x: -3.2, z: -7.6, size: 0.9 }, { x: -2.8, z: -6.0, size: 0.8 },
  { x: -3.0, z: -2.2, size: 0.75 }, { x: -2.8, z: 0.5, size: 0.95 },
  { x: -3.0, z: 4.7, size: 0.84 }, { x: 0.4, z: 7.1, size: 0.7 },
];
// ShapeGeometry is rotated -90° around X below, so local Y is negative world Z.
const WELCOME_LAKE_SHAPE = (() => {
  const shape = new THREE.Shape();
  shape.moveTo(2.2, -5.8);
  shape.bezierCurveTo(3.6, -4.4, 2.8, -1.6, 3.2, 1.4);
  shape.bezierCurveTo(4.0, 3.6, 2.6, 6.2, 2.9, 8.5);
  shape.bezierCurveTo(4.2, 10.7, 2.9, 12.5, 4.6, 13.2);
  shape.bezierCurveTo(8.7, 14.3, 13.0, 14.0, 14.6, 11.5);
  shape.bezierCurveTo(16.0, 8.5, 15.7, 3.0, 14.6, -1.2);
  shape.bezierCurveTo(14.0, -4.1, 12.5, -6.2, 10.4, -6.5);
  shape.bezierCurveTo(7.0, -6.8, 4.5, -7.4, 2.2, -5.8);
  shape.closePath();
  return shape;
})();

function OasisShrub({ size = 1, variant = 0 }: { size?: number; variant?: number }) {
  const leaves = [
    { p: [-0.42, 0.2, -0.08], s: [0.72, 0.56, 0.7] },
    { p: [-0.12, 0.34, 0.12], s: [0.72, 0.7, 0.68] },
    { p: [0.22, 0.23, -0.16], s: [0.76, 0.62, 0.72] },
    { p: [0.42, 0.18, 0.14], s: [0.64, 0.51, 0.62] },
    { p: [0.04, 0.18, 0.3], s: [0.65, 0.53, 0.6] },
  ];
  return (
    <group scale={size}>
      <GroundShadow size={1.65} />
      {leaves.map((leaf, index) => (
        <mesh key={index} position={leaf.p as [number, number, number]} scale={leaf.s as [number, number, number]} castShadow>
          <dodecahedronGeometry args={[0.46, 0]} />
          <meshStandardMaterial color={SHRUB_GREENS[(index + variant) % SHRUB_GREENS.length]} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function WelcomePalm({
  height = 6,
  heightFactor = 1.5,
  crownScale = 1.28,
  ...props
}: React.ComponentProps<typeof Palm3D> & { heightFactor?: number }) {
  return <Palm3D {...props} height={height * heightFactor} crownScale={crownScale} lush foliageColors={WELCOME_FOLIAGE} />;
}

function GroundCoverPatch({ x, z, sx, sz, color, turn }: (typeof GROUND_COVER)[number]) {
  return <mesh rotation={[-Math.PI / 2, 0, turn]} position={[x, 0.012, z]} scale={[sx, sz, 1]} receiveShadow>
    <circleGeometry args={[1, 7]} />
    <meshStandardMaterial color={color} roughness={1} />
  </mesh>;
}

function OasisGrass({ size = 1 }: { size?: number }) {
  return <group scale={size}>
    {[-1, 0, 1].map((blade, i) => <mesh key={i} position={[blade * 0.12, 0.2, (i - 1) * 0.06]} rotation={[0, 0, blade * 0.28]} castShadow>
      <coneGeometry args={[0.075, 0.46 + (i === 1 ? 0.12 : 0), 3]} />
      <meshStandardMaterial color={['#4E963D', '#79B84A', '#5DA945'][i]} roughness={1} />
    </mesh>)}
  </group>;
}

function WelcomeCloud({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return <group position={position} scale={scale}>
    {[
      { p: [-0.65, 0, 0], s: [0.85, 0.36, 0.48] },
      { p: [0, 0.16, -0.02], s: [0.94, 0.52, 0.55] },
      { p: [0.65, 0.02, 0.04], s: [0.78, 0.34, 0.46] },
    ].map((cloud, i) => <mesh key={i} position={cloud.p as [number, number, number]} scale={cloud.s as [number, number, number]}>
      <icosahedronGeometry args={[1, 1]} />
      <meshStandardMaterial color="#FFFFFF" roughness={1} />
    </mesh>)}
  </group>;
}

function HorizonGlow() {
  return <mesh position={[-10, 6.5, -31]} renderOrder={-8}>
    <planeGeometry args={[28, 13]} />
    <shaderMaterial
      uniforms={{ uGlow: { value: new THREE.Color('#FFE8D0') } }}
      vertexShader="varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"
      fragmentShader="uniform vec3 uGlow; varying vec2 vUv; void main() { vec2 p = (vUv - vec2(0.5)) * vec2(1.5, 1.0); float halo = 1.0 - smoothstep(0.06, 0.78, length(p)); gl_FragColor = vec4(uGlow, halo * 0.11); }"
      transparent
      depthWrite={false}
      blending={THREE.AdditiveBlending}
      toneMapped={false}
    />
  </mesh>;
}

function WelcomeLake() {
  const ripples = [
    { x: 4.4, z: 3.7, w: 1.45, turn: -0.12, opacity: 0.16 },
    { x: 6.8, z: 1.1, w: 1.15, turn: 0.08, opacity: 0.19 },
    { x: 4.9, z: -3.5, w: 1.6, turn: -0.16, opacity: 0.17 },
    { x: 7.0, z: -6.9, w: 1.35, turn: 0.11, opacity: 0.18 },
    { x: 9.6, z: -9.7, w: 1.8, turn: -0.07, opacity: 0.16 },
    { x: 12.8, z: -6.3, w: 1.35, turn: 0.15, opacity: 0.16 },
    { x: 14.5, z: -1.4, w: 1.6, turn: -0.1, opacity: 0.17 },
  ];
  return <group position={[-3.4, 0, 0]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.42, 0.025, 0.22]} scale={[1.045, 1.035, 1]} receiveShadow>
      <shapeGeometry args={[WELCOME_LAKE_SHAPE, 10]} />
      <meshStandardMaterial color="#D8AC76" roughness={1} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.055, 0]}>
      <shapeGeometry args={[WELCOME_LAKE_SHAPE, 10]} />
      <meshStandardMaterial color="#32B8C8" roughness={0.28} metalness={0.06} />
    </mesh>
    {ripples.map((ripple, index) => <mesh key={`lake-ripple-${index}`} rotation={[-Math.PI / 2, 0, ripple.turn]} position={[ripple.x, 0.071, ripple.z]}>
      <planeGeometry args={[ripple.w, 0.045]} />
      <meshBasicMaterial color="#D2FFF7" transparent opacity={ripple.opacity} depthWrite={false} />
    </mesh>)}
  </group>;
}

/**
 * Jabal Al-Qarah as a backdrop massif, built from the same sandstone rock geometry as the Qarah
 * stage: a broad base mound with tall eroded towers rising toward the middle of the ridge.
 */
function QarahMassif() {
  const geo = useMerged(k => {
    // base mound
    for (let i = 0; i < 18; i++) {
      const x = -16 + i * 1.9 + Math.sin(i * 2.3) * 0.6, z = Math.cos(i * 1.7) * 1.6;
      k.add(rockGeometry(200 + i, 3.2 + (i % 3) * 0.9, 2.3, 2.2, 'proposed'), '#FFFFFF', [x, 0, z], [0, i * 0.7, 0]);
    }
    // eroded towers: taller toward the ridge centre
    for (let i = 0; i < 26; i++) {
      const t = i / 25, x = -14 + t * 28 + Math.sin(i * 3.1) * 0.8;
      const peak = Math.exp(-((t - 0.45) ** 2) / 0.06);
      const h = 5 + peak * 8 + (i % 4) * 0.9, r = 1.2 + (i % 3) * 0.3;
      const z = -2.5 - (i % 3) * 1.4 + Math.cos(i * 1.3) * 0.6;
      k.add(rockGeometry(300 + i, h, r, r * 0.95, 'proposed'), '#FFFFFF', [x, 1.2, z], [0, i * 1.1, 0]);
    }
  }, []);
  return <Merged geometry={geo} roughness={0.95} />;
}

/** Live welcome-world scenery; landmark geometry and lighting are shared with playable stages. */
export type WelcomeShot = { position: [number, number, number]; target: [number, number, number]; fov: number };

export function WelcomeBackground({ shot, capture = false }: { shot?: WelcomeShot; capture?: boolean } = {}) {
  const cam = shot ?? { position: WELCOME_CAMERA.position, target: WELCOME_ACTOR_CAMERA_TARGET, fov: WELCOME_CAMERA.fov };
  const groundTexture = useMemo(() => {
    const texture = makeTexture('sand');
    texture.repeat.set(44, 110);
    return texture;
  }, []);

  useEffect(() => () => groundTexture.dispose(), [groundTexture]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="welcome-background">
      <Safe3D fallback={<WelcomeStillFallback />}>
      <Canvas
        dpr={capture ? 2 : 1}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: capture }}
        shadows
        camera={{ position: cam.position, fov: cam.fov, near: WELCOME_CAMERA.near, far: WELCOME_CAMERA.far }}
        style={StyleSheet.absoluteFill}
        onCreated={({ camera, gl, scene }) => {
          camera.lookAt(...cam.target);
          camera.updateProjectionMatrix();
          scene.background = null;
          gl.setClearColor(0x000000, 0);
        }}
      >
          <hemisphereLight args={['#D7EBFB', '#668C4C', 1.36]} />
          <directionalLight position={[-10, 17, -18]} intensity={1.48} color="#FFE8CC" castShadow shadow-mapSize-width={capture ? 2048 : 1024} shadow-mapSize-height={capture ? 2048 : 1024} />
          {capture ? <directionalLight position={[-6, 12, 24]} intensity={1.1} color="#FFF2DE" /> : null}
          <directionalLight position={[0, 9, 14]} intensity={0.98} color="#F2F7FF" />
          <pointLight position={[3.8, 2.8, -3.5]} intensity={0.58} color="#A7EAE3" distance={14} decay={2} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
          <planeGeometry args={[120, 300]} />
            <meshStandardMaterial color="#E2C08C" map={groundTexture} roughness={1} />
        </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, -9]} receiveShadow>
            <planeGeometry args={[96, 32]} />
            <meshStandardMaterial color="#6B9A48" roughness={1} />
          </mesh>
        <FinishProvider value="proposed">
            <group position={[-4, -0.3, -34]} scale={1.35}><QarahMassif /></group>
            <group position={[17, 0, -20]} scale={0.9}>
            <StageEnvironment
              stage="palace"
              completed={NONE}
              process={0}
              bottle={BOTTLE}
              placed={NONE}
              layout={null}
              selected={null}
              skyPreset="welcome"
              disableLights
            />
          </group>
        </FinishProvider>
        <HorizonGlow />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.9, 0.022, 1]} receiveShadow>
          <planeGeometry args={[3.8, 28]} />
          <meshStandardMaterial color="#D8AC76" roughness={1} />
        </mesh>
        <WelcomeLake />
          {GROUND_COVER.map((patch, index) => <GroundCoverPatch key={`ground-${index}`} {...patch} />)}
          {BANK_GRASS.map((grass, index) => <group key={`bank-grass-${index}`} position={[grass.x, 0, grass.z]}><OasisGrass size={grass.size * 1.1} /></group>)}
          <WelcomeCloud position={[-11.3, 13, -8]} scale={1.1} />
          <WelcomeCloud position={[8.2, 13.2, -11]} scale={0.96} />
          <group position={[-12, 0, 1]} scale={0.8}><WelcomePalm height={7.5} heightFactor={1.55} seed={46} sway /></group>
          <group position={[16.8, 0, -2.8]} scale={0.54}><WelcomePalm height={7.1} heightFactor={1.6} seed={51} sway /></group>
          <group position={[-9.2, 0, -5]} scale={0.68}><WelcomePalm height={7.2} heightFactor={1.55} seed={44} sway /></group>
          <group position={[-10, 0, -1.8]} scale={0.68}><WelcomePalm height={7} heightFactor={1.45} seed={52} sway /></group>
          <group position={[16.8, 0, -4]} scale={0.56}><WelcomePalm height={7} heightFactor={1.6} seed={54} sway /></group>
          <group position={[-8, 0, -8]} scale={0.42}><WelcomePalm height={6.6} heightFactor={1.65} seed={48} sway /></group>
          <group position={[16.8, 0, -8.5]} scale={0.44}><WelcomePalm height={6.4} heightFactor={1.65} seed={49} sway /></group>
          <group position={[-5.8, 0, -10.3]} scale={0.34}><WelcomePalm height={6.2} heightFactor={1.3} seed={58} sway /></group>
          <group position={[2, 0, -11.4]} scale={0.3}><WelcomePalm height={6.4} heightFactor={1.35} seed={60} sway /></group>
          <group position={[-6, 0, -5.6]} scale={0.42}><WelcomePalm height={6.4} heightFactor={1.25} seed={61} sway /></group>
          <group position={[16.8, 0, -6.3]} scale={0.36}><WelcomePalm height={6.4} heightFactor={1.55} seed={63} sway /></group>
          <group position={[-11.5, 0, -2.4]} scale={0.52}><WelcomePalm height={7.6} heightFactor={1.6} seed={53} sway /></group>
          <group position={[16.8, 0, -7.1]} scale={0.45}><WelcomePalm height={7.3} heightFactor={1.55} seed={55} sway /></group>
          <group position={[1.2, 0, -13.7]} scale={0.36}><WelcomePalm height={6.7} heightFactor={1.25} seed={56} sway /></group>
          <group position={[-9.4, 0, 7.2]} scale={0.62}><WelcomePalm height={8.2} heightFactor={1.5} seed={57} sway /></group>
          <group position={[11.4, 0, 6.4]} scale={0.52}><WelcomePalm height={8.5} heightFactor={1.55} seed={59} sway /></group>
          <group position={[-9.5, 0, -10]} scale={0.62}><WelcomePalm height={8.8} heightFactor={1.85} seed={62} sway /></group>
          <group position={[16.8, 0, -13]} scale={0.58}><WelcomePalm height={9.1} heightFactor={1.85} seed={65} sway /></group>
        <group position={[-6.7, 0, 2.2]}><OasisShrub size={0.95} variant={0} /></group>
          <group position={[-4, 0, 4.2]}><OasisShrub size={0.86} variant={1} /></group>
          <group position={[-3.2, 0, -4.2]}><OasisShrub size={0.9} variant={2} /></group>
        <group position={[-7.1, 0, -6.4]}><OasisShrub size={0.82} variant={1} /></group>
          <group position={[-8.4, 0, 8.3]}><OasisShrub size={0.9} variant={2} /></group>
          <group position={[10.1, 0, 8.6]}><OasisShrub size={0.9} variant={0} /></group>
          <group position={[-6.7, 0, -2.4]}><OasisShrub size={1.3} variant={3} /></group>
          <group position={[-3, 0, -1.8]}><OasisShrub size={1.25} variant={1} /></group>
          <group position={[-5.7, 0, -7.6]}><OasisShrub size={1.1} variant={2} /></group>
          <group position={[-2.5, 0, -6.4]}><OasisShrub size={1.15} variant={0} /></group>
          <group position={[-7.4, 0, -13.2]}><OasisShrub size={0.96} variant={3} /></group>
          <group position={[-1.8, 0, -12.4]}><OasisShrub size={0.94} variant={1} /></group>
          <group position={[-5.2, 0, -11.6]}><OasisShrub size={0.76} variant={0} /></group>
          <group position={[-2, 0, -10.2]}><OasisShrub size={0.78} variant={4} /></group>
          <group position={[-2.8, 0, -10.2]}><OasisShrub size={0.68} variant={4} /></group>
          <group position={[1.2, 0, -14.8]}><OasisShrub size={0.72} variant={2} /></group>
        {/* big foreground palm framing the left edge, as on the approved artwork */}
        <group position={[-8.6, 0, 12.5]} scale={0.95}><WelcomePalm height={7.6} heightFactor={1.35} seed={71} sway /></group>
        <group position={[9.6, 0, 9.5]} scale={0.7}><WelcomePalm height={7.4} heightFactor={1.4} seed={73} sway /></group>
        <WelcomeCharacters />
      </Canvas>
      </Safe3D>
    </View>
  );
}

/** Shown only if the device cannot start WebGL; keeps the home screen usable instead of crashing. */
function WelcomeStillFallback() {
  return (
    <View style={StyleSheet.absoluteFill} testID="welcome-background-still">
      <Image source={require('@/assets/images/stage-renders/palace.jpg')} style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} resizeMode="cover" />
      <LinearGradient
        colors={['rgba(245,236,218,0.96)', 'rgba(245,236,218,0.55)', 'rgba(245,236,218,0)']}
        locations={[0, 0.32, 0.6]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
