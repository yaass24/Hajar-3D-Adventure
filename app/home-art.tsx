import React, { useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import * as THREE from 'three';
import { Canvas, useThree } from '@/components/oasis-3d/runtime';
import { ToySaud3D } from '@/components/characters/ToySaud3D';
import { NakhoolChibi3D } from '@/components/characters/Chibi3D';
// @ts-ignore plain JS module from the environments pack
import { HajarSite } from '@/environments/src/r3f/HajarSite.jsx';
import { SITE_DATA } from '@/environments/data';

type Site = { spawn: { position: number[]; lookAt: number[] }; groundHeight?: (x: number, z: number) => number };

const Q = Platform.OS === 'web' && typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
const SITE_ID = Q?.get('site') || 'ain-alharrah';
const AHEAD = Number(Q?.get('ahead') || 5);

/**
 * Title-screen art: Saud, Sara and Nakhool standing in a real stage, captured at 1920x1080 for the home screen.
 * The trio fills about 32–62% of the width with their heads near 36% from the top, where the home layouts expect them.
 * Not linked from any menu.
 */
function Shot({ site }: { site: Site }) {
  const cam = useThree((s) => s.camera);
  const [p, l] = [site.spawn.position, site.spawn.lookAt];
  let dx = l[0] - p[0], dz = l[2] - p[2];
  const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n;
  const rx = -dz, rz = dx;
  const gh = (x: number, z: number) => site.groundHeight?.(x, z) ?? p[1];
  const cx = p[0] + dx * AHEAD, cz = p[2] + dz * AHEAD;
  const yaw = Math.atan2(-dx, -dz);
  useMemo(() => {
    const y = gh(cx, cz);
    cam.position.set(cx - dx * 5, y + 1.15, cz - dz * 5);
    cam.lookAt(cx, y + 0.96, cz);
    (cam as THREE.PerspectiveCamera).fov = 40; (cam as THREE.PerspectiveCamera).updateProjectionMatrix();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [site]);
  const at = (side: number, back = 0): [number, number, number] => {
    const x = cx + rx * side - dx * back, z = cz + rz * side - dz * back;
    return [x, gh(x, z), z];
  };
  return <>
    <group position={at(-1.25)} rotation={[0, yaw + 0.22, 0]}><ToySaud3D walking={false} costume="formal" action="wave" choice={{ hero: 'saud', outfit: 'bisht' }} /></group>
    <group position={at(-0.35, -0.1)} rotation={[0, yaw - 0.12, 0]}><ToySaud3D walking={false} costume="formal" action="idle" choice={{ hero: 'girl', outfit: 'abaya' }} /></group>
    <group position={at(0.55, -0.5)} rotation={[0, yaw - 0.35, 0]} scale={0.85}><NakhoolChibi3D pose="wave" /></group>
  </>;
}

export default function HomeArt() {
  const [site, setSite] = useState<Site | null>(null);
  const onReady = useMemo(() => (s: Site) => setSite(s), []);
  return <View style={{ flex: 1, backgroundColor: '#0E1F16' }} testID="home-art">
    <Canvas shadows camera={{ near: 0.15, far: 1500, fov: 40, position: [0, 2, 40] }} gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08, preserveDrawingBuffer: true }}>
      <HajarSite id={SITE_ID} data={SITE_DATA[SITE_ID] ?? null} quality="desktop" onReady={onReady} />
      {site ? <Shot site={site} /> : null}
    </Canvas>
  </View>;
}
