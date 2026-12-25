import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@/components/oasis-3d/runtime';
import { SkyMode, usePrefs } from '@/constants/prefs';

type Mood = { sun: string; sunMul: number; fill: string; fillMul: number; fog: string; bg: string };
const MOODS: Record<Exclude<SkyMode, 'day'>, Mood> = {
  sunrise: { sun: '#FFC9A0', sunMul: 0.8, fill: '#E9C8C8', fillMul: 0.8, fog: '#EBC9B4', bg: '#E8BFA8' },
  sunset: { sun: '#FFD2A6', sunMul: 0.85, fill: '#D9D0D2', fillMul: 0.78, fog: '#E2CDBF', bg: '#D9C1B2' },
  rain: { sun: '#C9D0D8', sunMul: 0.18, fill: '#A9B3BE', fillMul: 0.6, fog: '#8E979F', bg: '#8A939C' },
};

/**
 * Applies the player's time-of-day / weather choice to any scene: re-tints the scene's own lights,
 * fog and background (originals are kept, so "day" restores them), and adds falling rain.
 */
export function SkyMood() {
  const [prefs] = usePrefs();
  const mode = prefs.sky;
  const { scene } = useThree();
  const sweep = useRef(0);

  const apply = () => {
    const mood = mode === 'day' ? null : MOODS[mode];
    scene.traverse(o => {
      const light = o as THREE.Light;
      if (!light.isLight) return;
      const u = light.userData;
      if (!u.moodBase) u.moodBase = { color: light.color.clone(), intensity: light.intensity, ground: (light as THREE.HemisphereLight).groundColor?.clone() };
      const base = u.moodBase as { color: THREE.Color; intensity: number; ground?: THREE.Color };
      if (!mood) { light.color.copy(base.color); light.intensity = base.intensity; if (base.ground) (light as THREE.HemisphereLight).groundColor.copy(base.ground); return; }
      const directional = (light as THREE.DirectionalLight).isDirectionalLight || (light as THREE.SpotLight).isSpotLight;
      const tint = new THREE.Color(directional ? mood.sun : mood.fill);
      light.color.copy(base.color).multiply(tint);
      light.intensity = base.intensity * (directional ? mood.sunMul : mood.fillMul);
      if (base.ground) (light as THREE.HemisphereLight).groundColor.copy(base.ground).multiply(new THREE.Color(mood.fill));
    });
    const sceneData = scene.userData as { moodFog?: THREE.Color; moodBg?: THREE.Color };
    if (scene.fog && 'color' in scene.fog) {
      if (!sceneData.moodFog) sceneData.moodFog = scene.fog.color.clone();
      scene.fog.color.copy(mood ? new THREE.Color(mood.fog) : sceneData.moodFog);
    }
    if (scene.background instanceof THREE.Color) {
      if (!sceneData.moodBg) sceneData.moodBg = scene.background.clone();
      scene.background.copy(mood ? new THREE.Color(mood.bg) : sceneData.moodBg);
    }
  };

  useEffect(() => { sweep.current = 0; }, [mode]);
  // Lights that stream in later (stage props, the follow sun) are caught by a slow sweep.
  useFrame((_, delta) => { sweep.current -= delta; if (sweep.current <= 0) { sweep.current = 1.5; apply(); } });

  return mode === 'rain' ? <Rain /> : null;
}

function Rain({ count = 1800, area = 28, height = 14 }) {
  const { camera } = useThree();
  const lines = useRef<THREE.LineSegments>(null);
  const { geometry, speed } = useMemo(() => {
    const pos = new Float32Array(count * 6), speed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * area, y = Math.random() * height, z = (Math.random() - 0.5) * area;
      pos.set([x, y, z, x + 0.03, y + 0.38, z], i * 6);
      speed[i] = 11 + Math.random() * 5;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { geometry: g, speed };
  }, [count, area, height]);
  const material = useMemo(() => new THREE.LineBasicMaterial({ color: '#D9E2EA', transparent: true, opacity: 0.55, depthWrite: false }), []);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05), p = geometry.getAttribute('position') as THREE.BufferAttribute, a = p.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const o = i * 6, d = speed[i] * dt;
      a[o + 1] -= d; a[o + 4] -= d;
      if (a[o + 1] < 0) { a[o + 1] += height; a[o + 4] += height; }
    }
    p.needsUpdate = true;
    if (lines.current) lines.current.position.set(camera.position.x, 0, camera.position.z);
  });
  return <lineSegments ref={lines} geometry={geometry} material={material} frustumCulled={false} />;
}
