import { C } from '@/components/home/kit';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { STAGES } from '@/constants/content';
import { ENCY_CATEGORIES, ENCYCLOPEDIA, entriesFor, STAGE_LANDMARK } from '@/constants/encyclopedia';
import { MenuBar, PointsPill, T, TopBar, useEdges } from '@/components/ui';
import { StageStamp } from '@/components/StageStamp';
import { useWideScreen } from '@/components/Game';
import { useGame } from '@/context/GameContext';

/** جواز مستكشف الأحساء: stamps per landmark plus real discovery progress, not only stage completion. */
export default function Passport() {
  const { bottom } = useEdges();
  const wide = useWideScreen();
  const { state } = useGame();
  const known = state.discoveries;
  const found = ENCYCLOPEDIA.filter(e => known.includes(e.id));
  const byGroup = (keys: string[]) => found.filter(e => keys.includes(e.category)).length;
  const groups = [
    { name: 'اكتشافات تاريخية', n: byGroup(['history']) },
    { name: 'اكتشافات ثقافية', n: byGroup(['crafts', 'clothing', 'food', 'dialect', 'trade', 'architecture']) },
    { name: 'اكتشافات علمية وطبيعية', n: byGroup(['nature', 'water', 'palms', 'agriculture']) },
    { name: 'معالم', n: byGroup(['landmarks']) },
  ];
  return <View style={{ flex: 1, backgroundColor: C.ground }}>
    <TopBar title="جواز المستكشف" section="/passport" right={<PointsPill points={state.points} />} />
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottom + 24, gap: 14, width: '100%', maxWidth: wide ? 1140 : 620, alignSelf: 'center' }}>
      <View style={s.cover}>
        <T weight="black" style={s.coverTitle}>جواز مستكشف الأحساء</T>
        <T style={s.coverSub}>{`${state.completed.length.toLocaleString('ar-SA')} محطات مكتملة · ${found.length.toLocaleString('ar-SA')} اكتشافًا`}</T>
        <View style={s.groups}>
          {groups.map(g => <View key={g.name} style={s.group}>
            <T weight="black" style={s.groupN}>{g.n.toLocaleString('ar-SA')}</T>
            <T style={s.groupName}>{g.name}</T>
          </View>)}
        </View>
      </View>
      <View style={wide ? s.grid : { gap: 10 }}>{STAGES.map(st => {
        const landmark = STAGE_LANDMARK[st.key];
        const all = landmark ? entriesFor(landmark) : [];
        const have = all.filter(e => known.includes(e.id)).length;
        const done = state.completed.includes(st.id as 1);
        return <View key={st.id} style={[s.row, wide && { width: '49.4%' }]}>
          <StageStamp stage={st.key} done={done} size={72} caption={false} />
          <View style={{ flex: 1, gap: 4 }}>
            <T weight="black" style={s.name}>{st.name}</T>
            <T style={s.meta}>{done ? 'خُتم الجواز ✓' : 'لم تُختم بعد'}</T>
            {all.length ? <>
              <View style={s.bar}><View style={[s.fill, { width: `${Math.round(have / all.length * 100)}%` }]} /></View>
              <T style={s.meta}>{`${have.toLocaleString('ar-SA')}/${all.length.toLocaleString('ar-SA')} معلومات${have < all.length && done ? ' — ارجع للمحطة واسأل نخول عن الباقي' : ''}`}</T>
            </> : null}
          </View>
        </View>;
      })}</View>
      <Pressable testID="passport-open-ency" onPress={() => router.push('/encyclopedia')} style={s.btn}>
        <T weight="black" style={s.btnText}>افتح موسوعة هجر</T>
      </Pressable>
      <T style={s.note}>{`الفئات: ${ENCY_CATEGORIES.filter(c => found.some(e => e.category === c.key)).map(c => c.name).join('، ') || '—'}`}</T>
    </ScrollView>
    <MenuBar section="/passport" />
  </View>;
}

const s = StyleSheet.create({
  cover: { backgroundColor: C.panel, borderRadius: 8, padding: 18, gap: 8 },
  grid: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  coverTitle: { color: C.white, fontSize: 22, textAlign: 'center' },
  coverSub: { color: C.white, fontSize: 13.5, textAlign: 'center' },
  groups: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 6 },
  group: { backgroundColor: 'rgba(255,244,218,0.1)', borderRadius: 8, paddingVertical: 8, paddingHorizontal: 10, alignItems: 'center', flexGrow: 1, minWidth: 150 },
  groupN: { color: C.yellow, fontSize: 20 },
  groupName: { color: C.white, fontSize: 12 },
  row: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, backgroundColor: C.panel, borderRadius: 8, padding: 12 },
  name: { fontSize: 16, color: C.white, textAlign: 'right' },
  meta: { fontSize: 12, color: C.soft, textAlign: 'right' },
  bar: { height: 8, borderRadius: 5, backgroundColor: C.raised, overflow: 'hidden', flexDirection: 'row-reverse' },
  fill: { height: '100%', backgroundColor: C.yellow },
  btn: { backgroundColor: C.yellow, borderRadius: 8, minHeight: 54, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: C.ink, fontSize: 18 },
  note: { fontSize: 12, color: C.soft, textAlign: 'center' },
});
