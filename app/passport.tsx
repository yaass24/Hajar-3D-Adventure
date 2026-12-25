import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { palette as P } from '@/constants/colors';
import { STAGES } from '@/constants/content';
import { ENCY_CATEGORIES, ENCYCLOPEDIA, entriesFor, STAGE_LANDMARK } from '@/constants/encyclopedia';
import { T, TopBar, useEdges } from '@/components/ui';
import { StageStamp } from '@/components/StageStamp';
import { useGame } from '@/context/GameContext';

/** جواز مستكشف الأحساء: stamps per landmark plus real discovery progress, not only stage completion. */
export default function Passport() {
  const { bottom } = useEdges();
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
  return <View style={{ flex: 1, backgroundColor: P.sand }}>
    <TopBar title="جواز مستكشف الأحساء" />
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottom + 24, gap: 14, width: '100%', maxWidth: 620, alignSelf: 'center' }}>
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
      {STAGES.map(st => {
        const landmark = STAGE_LANDMARK[st.key];
        const all = landmark ? entriesFor(landmark) : [];
        const have = all.filter(e => known.includes(e.id)).length;
        const done = state.completed.includes(st.id as 1);
        return <View key={st.id} style={s.row}>
          <StageStamp stage={st.key} done={done} size={72} />
          <View style={{ flex: 1, gap: 4 }}>
            <T weight="black" style={s.name}>{st.name}</T>
            <T style={s.meta}>{done ? 'خُتم الجواز ✓' : 'لم تُختم بعد'}</T>
            {all.length ? <>
              <View style={s.bar}><View style={[s.fill, { width: `${Math.round(have / all.length * 100)}%` }]} /></View>
              <T style={s.meta}>{`${have.toLocaleString('ar-SA')}/${all.length.toLocaleString('ar-SA')} معلومات${have < all.length && done ? ' — ارجع للمحطة واسأل نخول عن الباقي' : ''}`}</T>
            </> : null}
          </View>
        </View>;
      })}
      <Pressable testID="passport-open-ency" onPress={() => router.push('/encyclopedia')} style={s.btn}>
        <T weight="black" style={s.btnText}>افتح موسوعة هجر</T>
      </Pressable>
      <T style={s.note}>{`الفئات: ${ENCY_CATEGORIES.filter(c => found.some(e => e.category === c.key)).map(c => c.name).join('، ') || '—'}`}</T>
    </ScrollView>
  </View>;
}

const s = StyleSheet.create({
  cover: { backgroundColor: P.palmDeep, borderRadius: 20, padding: 18, gap: 8, borderColor: P.gold, borderWidth: 2 },
  coverTitle: { color: '#F6E7C1', fontSize: 22, textAlign: 'center' },
  coverSub: { color: '#E9DDBE', fontSize: 13.5, textAlign: 'center' },
  groups: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 6 },
  group: { backgroundColor: 'rgba(255,244,218,0.1)', borderRadius: 12, paddingVertical: 8, paddingHorizontal: 10, alignItems: 'center', minWidth: '45%' },
  groupN: { color: P.gold, fontSize: 20 },
  groupName: { color: '#F6E7C1', fontSize: 12 },
  row: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, backgroundColor: '#FFFBF2', borderRadius: 16, padding: 12, borderColor: '#E4D3AE', borderWidth: 1 },
  name: { fontSize: 16, color: P.palmDeep, textAlign: 'right' },
  meta: { fontSize: 12, color: '#8A7354', textAlign: 'right' },
  bar: { height: 8, borderRadius: 5, backgroundColor: '#EADFC6', overflow: 'hidden', flexDirection: 'row-reverse' },
  fill: { height: '100%', backgroundColor: P.oasisGreen },
  btn: { backgroundColor: P.palmDeep, borderRadius: 999, paddingVertical: 13, alignItems: 'center' },
  btnText: { color: '#FFF4DA', fontSize: 15 },
  note: { fontSize: 12, color: '#8A7354', textAlign: 'center' },
});
