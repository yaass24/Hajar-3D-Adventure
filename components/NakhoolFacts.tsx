import React, { useState } from 'react';
import { Linking, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { palette as P } from '@/constants/colors';
import { CHARACTER_NAMES, EncyEntry, entriesFor, nextFact, STAGE_LANDMARK } from '@/constants/encyclopedia';
import { useGame } from '@/context/GameContext';
import { T } from '@/components/ui';

/**
 * «هل تعلم؟» — Nakhool tells the next verified fact about the landmark the player is in.
 * Each fact is recorded in موسوعة هجر; the count shows how many are still to find here.
 */
export function NakhoolFacts({ stageKey, compact = false }: { stageKey: string; compact?: boolean }) {
  const { state, discover } = useGame();
  const landmark = STAGE_LANDMARK[stageKey];
  const [open, setOpen] = useState<EncyEntry | null>(null);
  if (!landmark) return null;
  const all = entriesFor(landmark);
  const found = all.filter(e => state.discoveries.includes(e.id)).length;
  const next = nextFact(landmark, state.discoveries);
  const ask = () => {
    const fact = next ?? all[Math.floor(Math.random() * all.length)];
    if (!fact) return;
    discover([fact.id]);
    setOpen(fact);
  };
  return <>
    <Pressable testID="nakhool-fact-button" accessibilityLabel="هل تعلم؟ معلومة من نخول" onPress={ask}
      style={({ pressed }) => [s.pill, compact && s.pillCompact, { opacity: pressed ? 0.8 : 1 }]}>
      <Feather name="book-open" size={compact ? 12 : 14} color={P.palmDeep} />
      <T weight="black" style={[s.pillText, compact && { fontSize: 11.5 }]}>هل تعلم؟</T>
      <T weight="semi" style={[s.count, compact && { fontSize: 10.5 }]}>{`${found.toLocaleString('ar-SA')}/${all.length.toLocaleString('ar-SA')}`}</T>
    </Pressable>
    <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
      <Pressable style={s.backdrop} onPress={() => setOpen(null)}>
        <Pressable style={s.card} onPress={() => {}}>
          <View style={s.head}>
            <View style={s.badge}><T weight="black" style={s.badgeText}>{open?.level === 1 ? 'معلومة أساسية' : 'هل تعلم؟'}</T></View>
            <T weight="semi" style={s.who}>{open ? CHARACTER_NAMES[open.character] : ''}</T>
          </View>
          <T weight="black" style={s.title}>{open?.title}</T>
          <T style={s.body}>{open?.short}</T>
          {open ? <Pressable onPress={() => Linking.openURL(open.source.url)} accessibilityRole="link" style={s.source}>
            <Feather name="external-link" size={12} color={P.oasisGreen} />
            <T weight="semi" style={s.sourceText}>{`المصدر: ${open.source.name}`}</T>
          </Pressable> : null}
          <T style={s.saved}>✓ أُضيفت إلى موسوعة هجر</T>
          <Pressable testID="nakhool-fact-close" onPress={() => setOpen(null)} style={s.close}>
            <T weight="black" style={s.closeText}>تمام</T>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  </>;
}

const s = StyleSheet.create({
  pill: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, alignSelf: 'flex-end', backgroundColor: '#F6E7C1', borderColor: P.gold, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginTop: 6 },
  pillCompact: { paddingHorizontal: 9, paddingVertical: 4, marginTop: 4 },
  pillText: { color: P.palmDeep, fontSize: 13 },
  count: { color: '#7A5A2E', fontSize: 12 },
  backdrop: { flex: 1, backgroundColor: 'rgba(20,30,22,0.45)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 440, backgroundColor: '#FFFBF2', borderRadius: 20, padding: 20, borderColor: P.gold, borderWidth: 1, gap: 10 },
  head: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  badge: { backgroundColor: P.palmDeep, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { color: '#FFF4DA', fontSize: 12 },
  who: { color: '#7A5A2E', fontSize: 13 },
  title: { fontSize: 19, color: P.palmDeep, textAlign: 'right' },
  body: { fontSize: 15.5, lineHeight: 26, color: '#3B2E22', textAlign: 'right' },
  source: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  sourceText: { fontSize: 12, color: P.oasisGreen, textAlign: 'right', flexShrink: 1 },
  saved: { fontSize: 12, color: '#6B7F4A', textAlign: 'right' },
  close: { backgroundColor: P.palmDeep, borderRadius: 999, paddingVertical: 11, alignItems: 'center', marginTop: 4 },
  closeText: { color: '#FFF4DA', fontSize: 15 },
});
