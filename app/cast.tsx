import React from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Canvas } from '@/components/oasis-3d/runtime';
import { C } from '@/components/home/kit';
import { T, useEdges } from '@/components/ui';
import { APPROVED_CAST, RealPerson3D } from '@/components/characters/ToySaud3D';
import { NakhoolChibi3D } from '@/components/characters/Chibi3D';

/** طاقم هجر: the approved characters, side by side at true scale under the same light. */
export default function Cast() {
  const { top, bottom } = useEdges();
  const { width } = useWindowDimensions();
  const list = [...APPROVED_CAST.slice(0, 3), { key: 'nakhool', name: 'نخول', role: 'تمرة ترافقك وتساعدك' }, ...APPROVED_CAST.slice(3)];
  const gap = 0.78, n = list.length;
  const x = (i: number) => (n - 1 - i - (n - 1) / 2) * gap; // first on the right (Arabic order)
  const camZ = width < 700 ? 8.4 : 6.4;
  return <View style={[s.page, { paddingTop: top }]}>
    <View style={s.head}>
      <Pressable accessibilityRole="button" accessibilityLabel="رجوع" onPress={() => router.back()} hitSlop={10}><Feather name="arrow-right" size={24} color={C.white} /></Pressable>
      <T weight="black" style={s.h1}>طاقم هجر</T>
    </View>
    <View style={s.stage} testID="cast-lineup">
      <Canvas shadows camera={{ position: [0, 1.0, camZ], fov: 30 }} onCreated={({ camera }) => camera.lookAt(0, 0.8, 0)}>
        <color attach="background" args={[C.panel]} />
        <hemisphereLight args={['#FFF3DB', '#3B5244', 1.6]} />
        <directionalLight position={[2, 4, 3]} intensity={2.2} castShadow />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[12, 3]} /><meshStandardMaterial color={C.raised} /></mesh>
        {list.map((c, i) => <group key={c.key} position={[x(i), 0, 0]}>
          {'look' in c ? <RealPerson3D look={c.look} walking={false} action="idle" /> : <NakhoolChibi3D />}
        </group>)}
      </Canvas>
    </View>
    <ScrollView contentContainerStyle={[s.list, { paddingBottom: bottom + 18 }]}>
      {list.map(c => <View key={c.key} style={s.row}>
        <T weight="black" style={s.name}>{c.name}</T>
        <T style={s.role}>{c.role}</T>
      </View>)}
    </ScrollView>
  </View>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.ground },
  head: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  h1: { fontSize: 24, color: C.white, flex: 1, textAlign: 'right' },
  stage: { height: 340, margin: 14, borderRadius: 8, borderWidth: 1, borderColor: C.line, overflow: 'hidden', backgroundColor: C.panel },
  list: { paddingHorizontal: 16, gap: 8 },
  row: { flexDirection: 'row-reverse', alignItems: 'baseline', gap: 10, padding: 12, borderRadius: 8, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line },
  name: { fontSize: 17, color: C.white },
  role: { fontSize: 14, color: C.soft, flex: 1, textAlign: 'right' },
});
