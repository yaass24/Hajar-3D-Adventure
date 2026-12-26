import React, { useRef, useState } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import * as THREE from 'three';
import { Canvas, useFrame } from '@/components/oasis-3d/runtime';
import { C } from '@/components/home/kit';
import { GameButton, T, tap, useEdges } from '@/components/ui';
import { ToySaud3D } from '@/components/characters/ToySaud3D';
import { HeroChoice, HEROES, OUTFITS, setHero, useHero } from '@/constants/heroChoice';

/** Turntable: drag to turn the explorer a full 360°, or let it turn slowly by itself. */
function Turntable({ choice, angle, auto }: { choice: HeroChoice; angle: React.MutableRefObject<number>; auto: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (auto) angle.current += dt * 0.5; if (g.current) g.current.rotation.y = angle.current; });
  return <group ref={g}><ToySaud3D choice={choice} costume="formal" walking={false} /></group>;
}

/** اختيار الشخصية: one of the game's two explorers, in Hasawi clothing; the choice is saved and used everywhere. */
export default function Characters() {
  const saved = useHero();
  const [choice, setChoice] = useState<HeroChoice>(saved);
  const angle = useRef(0);
  const [auto, setAuto] = useState(true);
  const { top, bottom } = useEdges();
  const { width } = useWindowDimensions();
  const wide = width >= 820;
  const last = useRef(0);
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { setAuto(false); last.current = 0; },
    onPanResponderMove: (_, g) => { angle.current += (g.dx - last.current) * 0.012; last.current = g.dx; },
  })).current;
  const changed = choice.hero !== saved.hero || choice.outfit !== saved.outfit;
  const preview = <View style={[s.stage, wide ? { flex: 1 } : { height: 340 }]} {...pan.panHandlers} testID="hero-preview">
    <Canvas shadows camera={{ position: [0, 0.85, 2.85], fov: 34 }} onCreated={({ camera }) => camera.lookAt(0, 0.76, 0)}>
      <color attach="background" args={[C.panel]} />
      <hemisphereLight args={['#FFF3DB', '#3B5244', 1.6]} />
      <directionalLight position={[2, 4, 3]} intensity={2.2} castShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[0.9, 48]} /><meshStandardMaterial color={C.raised} /></mesh>
      <Turntable choice={choice} angle={angle} auto={auto} />
    </Canvas>
    <T style={s.hint}>اسحب للّف ٣٦٠°</T>
    <View style={s.turnRow}>
      <Pressable accessibilityRole="button" accessibilityLabel="لف لليمين" onPress={() => { setAuto(false); angle.current -= Math.PI / 4; }} style={s.turn}><Feather name="rotate-cw" size={20} color={C.white} /></Pressable>
      <View style={{ flex: 1 }} />
      <Pressable accessibilityRole="button" accessibilityLabel="لف لليسار" onPress={() => { setAuto(false); angle.current += Math.PI / 4; }} style={s.turn}><Feather name="rotate-ccw" size={20} color={C.white} /></Pressable>
    </View>
  </View>;
  return <View style={[s.page, { paddingTop: top }]}>
    <View style={s.head}>
      <Pressable accessibilityRole="button" accessibilityLabel="رجوع" onPress={() => router.back()} hitSlop={10}><Feather name="arrow-right" size={24} color={C.white} /></Pressable>
      <T weight="black" style={s.h1}>اختيار الشخصية</T>
    </View>
    <View style={[{ flex: 1 }, wide && { flexDirection: 'row-reverse' }]}>
      {preview}
      <ScrollView style={wide ? { width: 380 } : undefined} contentContainerStyle={[s.side, { paddingBottom: 18 }]}>
        <T weight="black" style={s.h2}>المستكشف</T>
        <View style={s.row}>{HEROES.map(h => <Pressable key={h.key} testID={`hero-${h.key}`} accessibilityRole="button" accessibilityState={{ selected: choice.hero === h.key }}
          onPress={() => { tap(); setChoice({ hero: h.key, outfit: OUTFITS[h.key][0].key }); }}
          style={[s.option, choice.hero === h.key && s.selected]}>
          <T weight="black" style={{ fontSize: 18, color: C.white }}>{h.name}</T>
          <T style={s.small}>{h.note}</T>
        </Pressable>)}</View>
        <T weight="black" style={s.h2}>اللبس الحساوي</T>
        <View style={s.grid}>{OUTFITS[choice.hero].map(o => <Pressable key={o.key} testID={`outfit-${o.key}`} accessibilityRole="button" accessibilityState={{ selected: choice.outfit === o.key }}
          onPress={() => { tap(); setChoice({ ...choice, outfit: o.key }); }} style={[s.option, s.optionRow, s.cell, choice.outfit === o.key && s.selected]}>
          <Feather name={choice.outfit === o.key ? 'check-circle' : 'circle'} size={18} color={choice.outfit === o.key ? C.yellow : C.soft} />
          <T weight="semi" style={{ fontSize: 14, color: C.white, flex: 1, textAlign: 'right' }}>{o.name}</T>
        </Pressable>)}</View>
        <T style={s.small}>اختيارك يظهر في كل المراحل، وفي المغامرة الثنائية يشوفه شريكك.</T>
        <Pressable testID="open-cast" accessibilityRole="button" onPress={() => router.push('/cast' as never)} style={[s.option, s.optionRow]}>
          <Feather name="users" size={18} color={C.yellow} />
          <T weight="semi" style={{ fontSize: 15, color: C.white, flex: 1, textAlign: 'right' }}>طاقم هجر: كل الشخصيات المعتمدة</T>
          <Feather name="chevron-left" size={18} color={C.soft} />
        </Pressable>
      </ScrollView>
    </View>
    <View style={[s.footer, { paddingBottom: bottom + 12 }]}>
      <GameButton testID="hero-save" label={changed ? 'احفظ الشخصية' : 'محفوظة'} icon="check" disabled={!changed} onPress={() => { setHero(choice); tap('success'); }} />
    </View>
  </View>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.ground },
  head: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  h1: { fontSize: 24, color: C.white, flex: 1, textAlign: 'right' },
  h2: { fontSize: 17, color: C.white, textAlign: 'right' },
  small: { fontSize: 13, lineHeight: 20, color: C.soft, textAlign: 'right' },
  stage: { backgroundColor: C.panel, margin: 14, borderRadius: 8, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  turnRow: { position: 'absolute', bottom: 10, left: 10, right: 10, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  turn: { width: 44, height: 44, borderRadius: 8, backgroundColor: C.raised, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line },
  side: { padding: 16, gap: 12 },
  footer: { paddingHorizontal: 16, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.ground },
  hint: { position: 'absolute', top: 10, left: 0, right: 0, textAlign: 'center', fontSize: 13, color: C.soft },
  grid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  cell: { flexBasis: '47%', flexGrow: 1 },
  row: { flexDirection: 'row-reverse', gap: 10 },
  option: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: C.panel, borderWidth: 1.5, borderColor: C.line, gap: 2, minHeight: 48 },
  optionRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, flex: undefined },
  selected: { borderColor: C.yellow, backgroundColor: C.raised },
});
