import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@/components/oasis-3d/runtime';
import { Joystick } from '@/components/Game';
import { C } from '@/components/home/kit';
import { T, useEdges } from '@/components/ui';
import { ToySaud3D } from '@/components/characters/ToySaud3D';
import { useGraphics } from '@/hooks/useGraphics';
import { CityContext } from '@/components/adventure-3d/CityContext';
// @ts-ignore plain JS module from the environments pack
import { HajarSite } from '@/environments/src/r3f/HajarSite.jsx';
import { SITE_DATA } from '@/environments/data';

type Site = { spawn: { position: number[]; lookAt: number[] }; colliders: { move(x: number, z: number, dx: number, dz: number, r?: number): [number, number] }; missions: { id: string; title: string; position: number[] }[] };

/** The palace and its west forecourt (three.js x/z). The town starts beyond the ring road. */
const PALACE_LOT = { x0: -110, x1: 79, z0: -79, z1: 79 };
const ROAM = { x0: PALACE_LOT.x0 - 12, x1: PALACE_LOT.x1 + 12, z0: PALACE_LOT.z0 - 12, z1: PALACE_LOT.z1 + 12 };

/** Paved plaza between the palace walls (±66 m) and the ring road, like the square around the real palace; the courtyard inside stays earth. */
function Forecourt() {
  const W = 66.5, L = PALACE_LOT, y = 0.012, c = '#D3C7B1';
  const slab = (x0: number, x1: number, z0: number, z1: number, k: string) =>
    <mesh key={k} position={[(x0 + x1) / 2, y, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[x1 - x0, z1 - z0]} /><meshLambertMaterial color={c} /></mesh>;
  return <group>{[slab(L.x0, -W, L.z0, L.z1, 'w'), slab(W, L.x1, L.z0, L.z1, 'e'), slab(-W, W, L.z0, -W, 's'), slab(-W, W, W, L.z1, 'n')]}</group>;
}

/** ?shot=map|card: fixed camera for the stage pictures (map strip and stage card), no HUD. */
const SHOT_NAME = Platform.OS === 'web' && typeof location !== 'undefined' ? new URLSearchParams(location.search).get('shot') : null;
const SHOTS: Record<string, { pos: [number, number, number]; at: [number, number, number] }> = {
  map: { pos: [-138, 30, -46], at: [-20, 4, 8] },
  card: { pos: [-118, 20, -30], at: [-35, 9, 10] },
};
const SHOT = SHOT_NAME && SHOT_NAME !== 'auto' ? SHOTS[SHOT_NAME] ?? null : null;
const AUTO_SHOT = SHOT_NAME === 'auto';
const SITE_ID = (Platform.OS === 'web' && typeof location !== 'undefined' ? new URLSearchParams(location.search).get('site') : null) || 'qasr-ibrahim';

/** Walk the player around the site: joystick / WASD, third-person camera behind them, walls block. */
function Walker({ site, input, onPlace }: { site: Site; input: React.MutableRefObject<{ x: number; y: number }>; onPlace: (t: string) => void }) {
  const me = useRef<THREE.Group>(null), cam = useThree((s) => s.camera);
  const st = useRef({ x: site.spawn.position[0], z: site.spawn.position[2], yaw: Math.atan2(site.spawn.lookAt[0] - site.spawn.position[0], site.spawn.lookAt[2] - site.spawn.position[2]) + (Platform.OS === 'web' && typeof location !== 'undefined' && location.search.includes('look=back') ? Math.PI : 0), moving: false, last: '' });
  const keys = useRef<Record<string, boolean>>({});
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const d = (e: KeyboardEvent) => { keys.current[e.code] = true; }, u = (e: KeyboardEvent) => { keys.current[e.code] = false; };
    addEventListener('keydown', d); addEventListener('keyup', u);
    return () => { removeEventListener('keydown', d); removeEventListener('keyup', u); };
  }, []);
  useFrame((_, dtRaw) => {
    const dt = Math.min(0.05, dtRaw), k = keys.current, s = st.current;
    const turn = (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0) - input.current.x * 0.9;
    const fwd = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) - input.current.y;
    s.yaw += turn * dt * 2.2;
    const v = fwd * dt * (k.ShiftLeft ? 6.5 : 3.6);
    [s.x, s.z] = site.colliders.move(s.x, s.z, Math.sin(s.yaw) * v, Math.cos(s.yaw) * v, 0.4);
    if (SITE_ID === 'qasr-ibrahim') { s.x = Math.max(ROAM.x0, Math.min(ROAM.x1, s.x)); s.z = Math.max(ROAM.z0, Math.min(ROAM.z1, s.z)); }
    s.moving = Math.abs(fwd) > 0.1;
    const gy = (site as unknown as { groundHeight?: (x: number, z: number) => number }).groundHeight?.(s.x, s.z) ?? 0;
    if (me.current) { me.current.position.set(s.x, gy, s.z); me.current.rotation.y = s.yaw; }
    const back = 5.2, tx = s.x - Math.sin(s.yaw) * back, tz = s.z - Math.cos(s.yaw) * back;
    if (SHOT) { cam.position.set(...SHOT.pos); cam.lookAt(...SHOT.at); }
    else if (AUTO_SHOT) {
      // a raised view from behind the spawn, looking at what the spawn faces
      const p = site.spawn.position, l = site.spawn.lookAt, dx = l[0] - p[0], dz = l[2] - p[2], d = Math.hypot(dx, dz) || 1;
      cam.position.set(p[0] - dx / d * 16, (p[1] || 0) + 11, p[2] - dz / d * 16); cam.lookAt(l[0], (l[1] || 0) + 1, l[2]);
    }
    else {
      cam.position.lerp(new THREE.Vector3(tx, 2.6, tz), Math.min(1, dt * 5));
      cam.lookAt(s.x + Math.sin(s.yaw) * 2, 1.3, s.z + Math.cos(s.yaw) * 2);
    }
    let near = '';
    for (const m of site.missions) if (Math.hypot(m.position[0] - s.x, m.position[2] - s.z) < 6) near = m.title;
    if (near !== s.last) { s.last = near; onPlace(near); }
  });
  const walking = useRef(false);
  useFrame(() => { walking.current = st.current.moving; });
  return <group ref={me}><ToySaud3D walking={walking} costume="formal" /></group>;
}

/** معاينة بيئة قصر إبراهيم الجديدة قبل ما تدخل المرحلة. */
export default function EnvPreview() {
  const { top, bottom } = useEdges();
  const gfx = useGraphics();
  const quality = gfx.tier === 'high' ? 'desktop' : 'mobile';
  const [site, setSite] = useState<Site | null>(null);
  const [place, setPlace] = useState('');
  const input = useRef({ x: 0, y: 0 });
  const onReady = useMemo(() => (s: Site) => setSite(s), []);
  return <View style={s.page} testID="env-preview">
    <Canvas shadows camera={{ near: 0.15, far: 1500, fov: 55, position: [-104, 2.6, -14] }} gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08, preserveDrawingBuffer: true }}>
      <HajarSite id={SITE_ID} data={SITE_DATA[SITE_ID] ?? null} quality={quality} onReady={onReady} />
      {/* the game's own town around the palace: ring road, houses, shops, cars, palm farm; no open desert */}
      {SITE_ID === 'qasr-ibrahim' ? <CityContext site={PALACE_LOT} road={9} farms={['n']} seed={5} far={320} /> : null}
      {site ? <Walker site={site} input={input} onPlace={setPlace} /> : null}
    </Canvas>
    {!site ? <View style={s.loading} pointerEvents="none"><T weight="bold" style={{ color: C.white, fontSize: 18 }}>جاري تجهيز القصر…</T></View> : null}
    {SHOT || AUTO_SHOT ? null : <>
    <View style={[s.top, { top: top + 10 }]} pointerEvents="box-none">
      <Pressable accessibilityRole="button" accessibilityLabel="رجوع" onPress={() => router.back()} style={s.back}><Feather name="arrow-right" size={22} color={C.white} /></Pressable>
      <View style={s.title}><T weight="black" style={{ color: C.white, fontSize: 17 }}>{site ? (site as unknown as { name?: string }).name ?? 'قصر إبراهيم الأثري' : ''}</T>{place ? <T style={{ color: C.yellow, fontSize: 14 }}>{place}</T> : null}</View>
    </View>
    <View style={[s.joy, { bottom: bottom + 18 }]}><Joystick size={96} onMove={(x, y) => { input.current = { x, y }; }} /></View>
    <View style={[s.credit, { bottom: bottom + 6 }]} pointerEvents="none"><Text style={{ fontSize: 11, color: '#2b2118' }}>© OpenStreetMap contributors</Text></View>
    </>}
  </View>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f0dcb2' },
  top: { position: 'absolute', right: 12, left: 12, flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  back: { width: 44, height: 44, borderRadius: 8, backgroundColor: C.panel, alignItems: 'center', justifyContent: 'center' },
  title: { backgroundColor: C.panel, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  loading: { ...StyleSheet.absoluteFillObject, backgroundColor: C.ground, alignItems: 'center', justifyContent: 'center' },
  joy: { position: 'absolute', left: 18 },
  credit: { position: 'absolute', right: 10, zIndex: 5, backgroundColor: '#fffaf0dd', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
});
