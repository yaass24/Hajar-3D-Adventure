import React, { useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as THREE from 'three';
import { Canvas, useFrame } from '@/components/oasis-3d/runtime';
import { HeroAction, NakhoolHero3D, SaudHero3D } from '@/components/characters/HeroCharacters';
import { CAST, HajarPerson } from '@/components/characters/HajarCast';
import { LibraryCharacter } from '@/components/assets/LibraryCharacter';
import type { AssetId } from '@/components/assets/assetIds';

/** Library id for each reviewed character (used with ?model=library to review delivered GLBs before approval). */
const LIB_ID: Record<string, AssetId> = {
  saud: 'char.saud', nakhool: 'char.nakhool', grandfather: 'char.grandfather', craftsman: 'char.craftsman',
  merchant: 'char.merchant', farmer: 'char.farmer', worker: 'char.sailor',
};
import { StatsProbe } from '@/components/rendering/StatsProbe';
import { T } from '@/components/ui';

/**
 * Read-only character review: Saud and Nakhool from fixed views, every animation, and a 360°
 * turntable (drag to rotate). Not linked from any menu; no game state is read or written.
 * Query: ?char=saud|nakhool|both|lineup|<any cast key: grandfather, elder, craftsman, host, merchant, friend, girl, mother, farmer, worker, nokhatha>&view=front|threequarter|side|back|face&anim=<action>&spin=1&capture=1
 */
type CastKey = keyof typeof CAST;
type Char = 'saud' | 'nakhool' | 'both' | 'lineup' | CastKey;
const CAST_KEYS = Object.keys(CAST) as CastKey[];
const isCast = (c: string): c is CastKey => (CAST_KEYS as string[]).includes(c);
/** Lineup order and spacing: everyone at true relative scale, identical neutral light. */
const LINEUP: Char[] = ['grandfather', 'elder', 'craftsman', 'host', 'merchant', 'saud', 'nakhool', 'friend', 'girl', 'mother', 'farmer', 'worker', 'nokhatha'];
const LINEUP_GAP = 1.12;
type ViewKey = 'front' | 'threequarter' | 'side' | 'back' | 'face';
const ANIMS: HeroAction[] = ['idle', 'walk', 'run', 'wave', 'talk', 'smile', 'surprise', 'celebrate', 'harvest'];
const VIEWS: [ViewKey, string][] = [['front', 'أمام'], ['threequarter', '٣/٤'], ['side', 'جانب'], ['back', 'خلف'], ['face', 'الوجه']];

function camera(view: ViewKey, char: Char): { position: [number, number, number]; target: [number, number, number]; fov: number } {
  const faceY = char === 'nakhool' ? 0.8 : isCast(char) ? 1.57 : 1.28;
  if (view === 'face') return { position: [0, faceY + 0.02, char === 'nakhool' ? 1.1 : 1.35], target: [0, faceY, 0], fov: 32 };
  if (char === 'lineup') {
    const a = view === 'threequarter' ? Math.PI / 9 : 0;
    return { position: [Math.sin(a) * 12.5, 1.4, Math.cos(a) * 12.5], target: [0, 0.95, 0], fov: 36 };
  }
  const dist = char === 'both' ? 3.9 : isCast(char) ? 3.6 : 3.1, y = 0.95, ty = char === 'nakhool' ? 0.6 : isCast(char) ? 1.0 : 0.85;
  const a = view === 'front' ? 0 : view === 'threequarter' ? Math.PI / 5 : view === 'side' ? Math.PI / 2 : Math.PI;
  return { position: [Math.sin(a) * dist, y, Math.cos(a) * dist], target: [0, ty, 0], fov: 36 };
}

function Turntable({ yaw, spin, children }: { yaw: React.RefObject<number>; spin: boolean; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (spin) yaw.current += dt * 0.6;
    if (g.current) g.current.rotation.y = yaw.current;
  });
  return <group ref={g}>{children}</group>;
}

function Stage() {
  return <>
    <color attach="background" args={['#9FD3F7']} />
    <hemisphereLight args={['#E8F1FF', '#E3DFD6', 1.2]} />
    <directionalLight position={[2.5, 4.5, 3.5]} intensity={3.0} color="#FFFAF2" castShadow shadow-mapSize={[2048, 2048]} shadow-radius={4}
      shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={3} shadow-camera-bottom={-3} shadow-bias={-0.0004} />
    <directionalLight position={[-3, 2, -2]} intensity={0.7} color="#CFE6FF" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[6, 48]} /><meshStandardMaterial color="#EBD6B5" roughness={0.95} /></mesh>
  </>;
}

export default function CharacterReview() {
  const p = useLocalSearchParams<{ char?: string; view?: string; anim?: string; spin?: string; capture?: string; model?: string }>();
  const char: Char = p.char === 'saud' || p.char === 'nakhool' || p.char === 'lineup' ? p.char : p.char && isCast(p.char) ? p.char : 'both';
  const view: ViewKey = VIEWS.some(([k]) => k === p.view) ? p.view as ViewKey : 'front';
  const anim: HeroAction = ANIMS.includes(p.anim as HeroAction) ? p.anim as HeroAction : 'idle';
  const spin = p.spin === '1';
  const capture = p.capture === '1';
  const library = p.model === 'library';
  const lib = (key: string, node: React.ReactNode) => library && LIB_ID[key]
    ? <LibraryCharacter id={LIB_ID[key]} review walking={anim === 'walk'} fallback={node} /> : node;
  const cam = camera(view, char);
  const yaw = useRef(0);
  const [, force] = useState(0);
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: (_, g) => { yaw.current += g.vx * 0.12; },
  }), []);
  const set = (next: Partial<{ char: Char; view: ViewKey; anim: HeroAction; spin: string }>) => {
    router.setParams({ char, view, anim, spin: spin ? '1' : '0', ...next });
    force(n => n + 1);
  };
  const nakhoolPose = anim === 'harvest' ? 'point' : anim === 'walk' ? 'idle' : anim;
  return <View style={s.root} testID="character-review" {...pan.panHandlers}>
    <Canvas key={`${char}-${view}`} shadows dpr={Platform.OS === 'web' ? [1, 2] : 1} gl={{ antialias: true, preserveDrawingBuffer: true }}
      camera={{ position: cam.position, fov: cam.fov, near: 0.05, far: 50 }}
      onCreated={({ camera: c, gl }) => {
        // Same neutral tone mapping as the game, so colours read as authored.
        gl.toneMapping = (THREE as unknown as { NeutralToneMapping?: THREE.ToneMapping }).NeutralToneMapping ?? THREE.ACESFilmicToneMapping;
        c.lookAt(...cam.target); c.updateProjectionMatrix();
      }}>
      <Stage />
      {char === 'lineup' ? LINEUP.map((c, i) => <group key={c} position={[(i - (LINEUP.length - 1) / 2) * LINEUP_GAP, 0, 0]}>
        {lib(c, c === 'saud' ? <SaudHero3D costume="formal" action={anim} walking={anim === 'walk'} />
          : c === 'nakhool' ? <NakhoolHero3D pose={nakhoolPose as Parameters<typeof NakhoolHero3D>[0]['pose']} walking={anim === 'walk'} />
          : isCast(c) ? <HajarPerson look={CAST[c]} action={anim} walking={anim === 'walk'} /> : null)}
      </group>) : null}
      {isCast(char) ? <Turntable yaw={yaw} spin={spin}>{lib(char, <HajarPerson look={CAST[char]} action={anim} walking={anim === 'walk'} />)}</Turntable> : null}
      {char === 'saud' || char === 'nakhool' || char === 'both' ? <Turntable yaw={yaw} spin={spin}>
        {char !== 'nakhool' ? <group position={[char === 'both' ? -0.42 : 0, 0, 0]}>{lib('saud', <SaudHero3D costume="formal" action={anim} walking={anim === 'walk'} />)}</group> : null}
        {char !== 'saud' ? <group position={[char === 'both' ? 0.5 : 0, 0, char === 'both' ? 0.1 : 0]}>
          {lib('nakhool', <NakhoolHero3D pose={nakhoolPose as Parameters<typeof NakhoolHero3D>[0]['pose']} walking={anim === 'walk'} />)}
        </group> : null}
      </Turntable> : null}
      <StatsProbe />
    </Canvas>
    {capture ? null : <View style={s.bar}>
      <T weight="black" style={s.title}>مراجعة الشخصيات</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Row items={[['lineup', 'الكل'], ['both', 'معًا'], ['saud', 'سعود'], ['nakhool', 'نخول'], ...CAST_KEYS.map(k => [k, CAST[k].name] as [string, string])]} value={char} onPick={v => set({ char: v as Char })} />
      </ScrollView>
      <Row items={VIEWS} value={view} onPick={v => set({ view: v as ViewKey })} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Row items={ANIMS.map(a => [a, a])} value={anim} onPick={v => set({ anim: v as HeroAction })} />
      </ScrollView>
      <Row items={[['0', 'ثابت'], ['1', 'دوران ٣٦٠°']]} value={spin ? '1' : '0'} onPick={v => set({ spin: v })} />
      <T style={s.note}>اسحب لتدوير الشخصية. للمراجعة فقط.</T>
      <Pressable accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={s.back}><T weight="bold" style={{ color: '#fff' }}>رجوع</T></Pressable>
    </View>}
  </View>;
}

function Row({ items, value, onPick }: { items: [string, string][]; value: string; onPick: (v: string) => void }) {
  return <View style={s.row}>{items.map(([k, t]) => <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: k === value }} onPress={() => onPick(k)}
    style={[s.chip, k === value && s.chipOn]} testID={`character-review-${k}`}><T weight={k === value ? 'bold' : 'regular'} style={{ color: k === value ? '#fff' : '#3A2A1C', fontSize: 13 }}>{t}</T></Pressable>)}</View>;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#9FD3F7' },
  bar: { position: 'absolute', left: 10, right: 10, bottom: 14, backgroundColor: 'rgba(255,250,240,0.92)', borderRadius: 18, padding: 10, gap: 6 },
  title: { fontSize: 16, color: '#294D3B', textAlign: 'right' },
  row: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6 },
  chip: { minHeight: 36, paddingHorizontal: 10, borderRadius: 12, backgroundColor: '#F1E5D0', justifyContent: 'center' },
  chipOn: { backgroundColor: '#294D3B' },
  note: { fontSize: 12, color: '#6E5644', textAlign: 'right' },
  back: { alignSelf: 'flex-start', backgroundColor: '#B5562D', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8 },
});
