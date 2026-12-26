import { C } from '@/components/home/kit';
import React, { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { CHARACTER_NAMES, ENCY_CATEGORIES, ENCYCLOPEDIA, EncyCategory, LANDMARK_NAMES } from '@/constants/encyclopedia';
import { MenuBar, PointsPill, T, TopBar, useEdges } from '@/components/ui';
import { useWideScreen } from '@/components/Game';
import { useGame } from '@/context/GameContext';

/** موسوعة هجر: every verified fact, recorded as the player discovers it in the game. */
export default function Encyclopedia() {
  const { bottom } = useEdges();
  const wide = useWideScreen();
  const { state } = useGame();
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<EncyCategory | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const known = state.discoveries;
  const usedCats = ENCY_CATEGORIES.filter(c => ENCYCLOPEDIA.some(e => e.category === c.key));
  const list = useMemo(() => ENCYCLOPEDIA.filter(e => (!cat || e.category === cat)
    && (!query.trim() || (known.includes(e.id) && (e.title + e.short).includes(query.trim())))), [cat, query, known]);
  const found = ENCYCLOPEDIA.filter(e => known.includes(e.id)).length;
  const pct = Math.round(found / ENCYCLOPEDIA.length * 100);

  return <View style={{ flex: 1, backgroundColor: C.ground }}>
    <TopBar title="موسوعة هجر" section="/encyclopedia" right={<PointsPill points={state.points} />} />
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottom + 24, gap: 12, width: '100%', maxWidth: wide ? 1140 : 620, alignSelf: 'center' }}>
      <View style={s.progress}>
        <T weight="black" style={s.progressText}>{`اكتشفت ${found.toLocaleString('ar-SA')} من ${ENCYCLOPEDIA.length.toLocaleString('ar-SA')} معلومة`}</T>
        <View style={s.bar}><View style={[s.barFill, { width: `${pct}%` }]} /></View>
        <T style={s.hint}>تنكشف المعلومات الأساسية عند إنهاء كل محطة، والإضافية من زر «هل تعلم؟» مع نخول داخل المحطة.</T>
      </View>
      <View style={s.search}>
        <Feather name="search" size={16} color={C.soft} />
        <TextInput testID="ency-search" value={query} onChangeText={setQuery} placeholder="ابحث في ما اكتشفته" placeholderTextColor="#A08A6A"
          style={s.input} textAlign="right" />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, flexDirection: 'row-reverse' }}>
        <Chip label="الكل" on={!cat} onPress={() => setCat(null)} />
        {usedCats.map(c => <Chip key={c.key} label={c.name} on={cat === c.key} onPress={() => setCat(c.key)} />)}
      </ScrollView>
      <View style={wide ? s.grid : { gap: 10 }}>{list.map(e => {
        const has = known.includes(e.id), open = openId === e.id;
        return <Pressable key={e.id} testID={`ency-${e.id}`} disabled={!has} onPress={() => setOpenId(open ? null : e.id)}
          style={[s.card, wide && { width: '49.4%' }, !has && s.locked]}>
          <View style={s.cardHead}>
            <T weight="black" style={[s.title, !has && { color: C.soft }]}>{has ? e.title : 'معلومة لم تُكتشف بعد'}</T>
            <Feather name={has ? 'book-open' : 'lock'} size={16} color={has ? C.white : C.soft} />
          </View>
          <T style={s.meta}>{`${LANDMARK_NAMES[e.landmark]} · ${ENCY_CATEGORIES.find(c => c.key === e.category)?.name ?? ''}`}</T>
          {has ? <T style={s.short}>{e.short}</T> : null}
          {has && open ? <View style={{ gap: 6, marginTop: 4 }}>
            <T style={s.meta}>{`يرويها: ${CHARACTER_NAMES[e.character]} · ${e.level === 1 ? 'معلومة أساسية' : 'معلومة إضافية'}`}</T>
            <Pressable onPress={() => Linking.openURL(e.source.url)} accessibilityRole="link" style={s.source}>
              <Feather name="external-link" size={12} color={C.white} />
              <T weight="semi" style={s.sourceText}>{`المصدر: ${e.source.name}`}</T>
            </Pressable>
            <T style={s.status}>{e.status === 'official' ? 'مصدر رسمي أو موثّق' : 'مصدر صحفي سعودي'}</T>
          </View> : null}
        </Pressable>;
      })}</View>
    </ScrollView>
    <MenuBar section="/encyclopedia" />
  </View>;
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} accessibilityState={{ selected: on }} style={[s.chip, on && s.chipOn]}>
    <T weight={on ? 'black' : 'semi'} style={[s.chipText, on && { color: C.ink }]}>{label}</T>
  </Pressable>;
}

const s = StyleSheet.create({
  progress: { backgroundColor: C.panel, borderRadius: 8, padding: 14, gap: 8 },
  progressText: { fontSize: 16, color: C.white, textAlign: 'right' },
  bar: { height: 10, borderRadius: 6, backgroundColor: C.raised, overflow: 'hidden', flexDirection: 'row-reverse' },
  barFill: { height: '100%', backgroundColor: C.yellow, borderRadius: 6 },
  hint: { fontSize: 12.5, color: C.soft, textAlign: 'right', lineHeight: 20 },
  search: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, backgroundColor: C.panel, borderRadius: 8, paddingHorizontal: 14, borderColor: C.line, borderWidth: 1 },
  input: { flex: 1, paddingVertical: 10, fontSize: 15, color: C.white, fontFamily: 'Changa_400Regular' },
  chip: { borderRadius: 8, minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, backgroundColor: C.panel },
  chipOn: { backgroundColor: C.yellow },
  chipText: { fontSize: 13, color: C.white },
  card: { backgroundColor: C.panel, borderRadius: 8, padding: 14, gap: 4, borderColor: C.line, borderWidth: 1 },
  locked: { backgroundColor: 'transparent' },
  grid: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  cardHead: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 16, color: C.white, textAlign: 'right', flexShrink: 1 },
  meta: { fontSize: 12, color: C.soft, textAlign: 'right' },
  short: { fontSize: 14.5, lineHeight: 24, color: C.white, textAlign: 'right' },
  source: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  sourceText: { fontSize: 12, color: C.white, textAlign: 'right', flexShrink: 1 },
  status: { fontSize: 11.5, color: C.soft, textAlign: 'right' },
});
