import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Kit } from './Architecture';
import { useFrame } from '@/components/oasis-3d/runtime';
import { SkyMode, usePrefs } from '@/constants/prefs';

export type SkyPreset = 'sunset' | 'day' | 'welcome' | 'port' | 'souk' | 'factory' | 'dawn' | 'dusk' | 'rain';

const PRESETS: Record<SkyPreset, { zenith: string; mid: string; horizon: string; glow: string; cloudTop: string; cloudBelly: string; rays: number }> = {
  // Ibrahim Palace reference: clear blue above, peach/gold near horizon, gold-lit cumulus.
  sunset: { zenith: '#4F86B8', mid: '#9DBFD6', horizon: '#F4C99A', glow: '#FFD79A', cloudTop: '#FFE2B0', cloudBelly: '#D99A6C', rays: 0.13 },
  day: { zenith: '#4299E8', mid: '#65B5F7', horizon: '#C7DEEF', glow: '#F6E5CF', cloudTop: '#FBF9F5', cloudBelly: '#D5DDE5', rays: 0.015 },
  welcome: { zenith: '#4C9BE8', mid: '#65B5F7', horizon: '#D6E6F0', glow: '#FFE6C9', cloudTop: '#FFFFFF', cloudBelly: '#E3EBF2', rays: 0.022 },
  port: { zenith: '#4299E8', mid: '#65B5F7', horizon: '#C8DDEE', glow: '#F4DAB9', cloudTop: '#FFF9F2', cloudBelly: '#D7D7D5', rays: 0.012 },
  souk: { zenith: '#4299E8', mid: '#65B5F7', horizon: '#B9D7EE', glow: '#F6D8B2', cloudTop: '#FFFDF8', cloudBelly: '#D6D7D8', rays: 0.025 },
  dawn: { zenith: '#5E86B8', mid: '#B9B9CF', horizon: '#F7C2A2', glow: '#FFD2A8', cloudTop: '#FFD9C2', cloudBelly: '#C89A9C', rays: 0.09 },
  dusk: { zenith: '#4F6E9E', mid: '#A9AFC6', horizon: '#EDBE98', glow: '#FFD3A0', cloudTop: '#F6DCC4', cloudBelly: '#A9909A', rays: 0.07 },
  rain: { zenith: '#5C6570', mid: '#7A838D', horizon: '#9BA2A9', glow: '#AEB3B8', cloudTop: '#A3A9B0', cloudBelly: '#666D75', rays: 0 },
  factory: { zenith: '#4299E8', mid: '#65B5F7', horizon: '#B9D7EE', glow: '#FFE0B6', cloudTop: '#FFFDF8', cloudBelly: '#D6D7D8', rays: 0.025 },
};

/**
 * Lightweight procedural sky: vertex-coloured dome + merged cloud puffs + soft sun glow/rays.
 * 3 draw calls for clouds/dome, unlit, fog-immune, no textures, no postprocessing.
 * `sunAz` is the yaw (radians) of the sun/glow side; 0 = toward -z (looking in from the gate).
 */
const MODE_PRESET: Record<SkyMode, SkyPreset | null> = { day: null, sunrise: 'dawn', sunset: 'dusk', rain: 'rain' };

export function SkyDome({ preset: stagePreset = 'sunset', radius = 70, sunAz = 0.35, center = [0, 0, -3] as [number, number, number], raysOpacity }: { preset?: SkyPreset; radius?: number; sunAz?: number; center?: [number, number, number]; raysOpacity?: number }) {
  const [prefs] = usePrefs();
  const preset = MODE_PRESET[prefs.sky] ?? stagePreset;
  const P = PRESETS[preset];
  const cloudRef = useRef<THREE.Mesh>(null);
  const dome = useMemo(() => {
    const g = new THREE.SphereGeometry(radius, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const pos = g.getAttribute('position'), col = new Float32Array(pos.count * 3);
    const zen = new THREE.Color(P.zenith), mid = new THREE.Color(P.mid), hor = new THREE.Color(P.horizon), glow = new THREE.Color(P.glow), c = new THREE.Color();
    const sx = -Math.sin(sunAz), sz = -Math.cos(sunAz);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) / radius, y = Math.max(-0.1, pos.getY(i) / radius), z = pos.getZ(i) / radius;
      const h = Math.max(0, y);
      if (h < 0.28) c.copy(hor).lerp(mid, Math.pow(h / 0.28, 1.4)); else c.copy(mid).lerp(zen, Math.min(1, (h - 0.28) / 0.6));
      const toward = Math.max(0, (x * sx + z * sz) / Math.max(0.001, Math.hypot(x, z)));
      c.lerp(glow, Math.pow(toward, 3) * Math.max(0, 1 - h * 1.8) * 0.75);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }, [radius, sunAz, P]);
  const clouds = useMemo(() => {
    const k = new Kit();
    const top = new THREE.Color(P.cloudTop), belly = new THREE.Color(P.cloudBelly);
    const banks = preset === 'sunset' ? 11 : 9;
    for (let b = 0; b < banks; b++) {
      const az = sunAz + (b - banks / 2) * 0.5 + Math.sin(b * 3.7) * 0.15;
      const elev = 0.12 + ((b * 0.37) % 1) * 0.28;
      const r = radius * 0.86, ry = r * Math.sin(elev), rh = r * Math.cos(elev);
      const cx = -Math.sin(az) * rh, cz = -Math.cos(az) * rh;
      const near = Math.max(0, Math.cos(az - sunAz)); // sun-side banks glow gold
      const puffs = 4 + (b % 3);
      for (let p = 0; p < puffs; p++) {
        const s = 2.2 + ((p * 1.7 + b) % 2.5);
        const off = (p - puffs / 2) * s * 0.9;
        const tint = top.clone().lerp(belly, 0.25 + 0.35 * (1 - near) * (p % 2));
        k.add(new THREE.SphereGeometry(1, 9, 6), '#' + tint.getHexString(),
          [cx + Math.cos(az) * off, ry + Math.sin(p * 2.1) * 0.8, cz - Math.sin(az) * off], [0, -az, 0], [s * 1.4, s * 0.45, s * 0.8]);
      }
      // dark-gold flat belly
      k.add(new THREE.SphereGeometry(1, 9, 5), '#' + belly.getHexString(), [cx, ry - 0.7, cz], [0, -az, 0], [puffs * 2.2, 0.5, 1.8]);
    }
    return k.build();
  }, [radius, sunAz, P, preset]);
  const rays = useMemo(() => {
    const k = new Kit();
    for (let i = 0; i < 7; i++) {
      const g = new THREE.PlaneGeometry(1.4 + (i % 3), 40); g.translate(0, 20, 0);
      k.add(g, P.glow, [0, 0, 0], [0, 0, (i - 3) * 0.24]);
    }
    return k.build();
  }, [P]);
  useEffect(() => () => { dome.dispose(); clouds.dispose(); rays.dispose(); }, [dome, clouds, rays]);
  useFrame(({ clock }) => {
    if (cloudRef.current) cloudRef.current.rotation.y = Math.sin(clock.elapsedTime * 0.045) * 0.012;
  });
  const sx = -Math.sin(sunAz) * radius * 0.9, sz = -Math.cos(sunAz) * radius * 0.9;
  return <group position={center}>
    <mesh geometry={dome} renderOrder={-10}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} depthWrite={false} toneMapped={false} /></mesh>
    <mesh ref={cloudRef} geometry={clouds} renderOrder={-9}><meshBasicMaterial vertexColors fog={false} depthWrite={false} toneMapped={false} transparent opacity={0.95} /></mesh>
    <group position={[sx, 3, sz]} rotation={[0, -sunAz, 0]}>
      <mesh renderOrder={-8}><circleGeometry args={[9, 24]} /><meshBasicMaterial color={P.glow} transparent opacity={0.28} fog={false} depthWrite={false} toneMapped={false} /></mesh>
      <mesh renderOrder={-8}><circleGeometry args={[3, 20]} /><meshBasicMaterial color="#FFF2D8" transparent opacity={0.55} fog={false} depthWrite={false} toneMapped={false} /></mesh>
      <mesh geometry={rays} renderOrder={-8}><meshBasicMaterial vertexColors transparent opacity={raysOpacity ?? P.rays} fog={false} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} /></mesh>
    </group>
  </group>;
}
