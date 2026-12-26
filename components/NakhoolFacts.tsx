import React, { useState } from 'react';
import { Linking, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { CHARACTER_NAMES, EncyEntry, entriesFor, nextFact, STAGE_LANDMARK } from '@/constants/encyclopedia';
import { useGame } from '@/context/GameContext';
import { T } from '@/components/ui';
import { C, shade, X } from '@/components/home/kit';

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
      style={({ pressed }) => [s.pill, compact && s.pillCompact, pressed && { backgroundColor: C.line }]}>
      <Feather name="book-open" size={15} color={C.white} />
      {compact ? null : <X w="semi" style={s.pillText}>هل تعلم؟</X>}
      <X w="semi" style={s.count}>{`${found.toLocaleString('ar-SA')}/${all.length.toLocaleString('ar-SA')}`}</X>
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
            <Feather name="external-link" size={12} color={C.white} />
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
  pill: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, minHeight: 44, backgroundColor: shade(0.86), borderRadius: 8, paddingHorizontal: 10 },
  pillCompact: { height: 46 },
  pillText: { fontSize: 13, lineHeight: 20 },
  count: { color: C.yellow, fontSize: 13, lineHeight: 20 },
  backdrop: { flex: 1, backgroundColor: 'rgba(20,30,22,0.45)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 440, backgroundColor: C.panel, borderRadius: 8, padding: 20, gap: 10 },
  head: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  badge: { backgroundColor: C.raised, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { color: C.white, fontSize: 12 },
  who: { color: C.soft, fontSize: 13 },
  title: { fontSize: 19, color: C.white, textAlign: 'right' },
  body: { fontSize: 15.5, lineHeight: 26, color: C.white, textAlign: 'right' },
  source: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  sourceText: { fontSize: 12, color: C.white, textAlign: 'right', flexShrink: 1 },
  saved: { fontSize: 12, color: C.soft, textAlign: 'right' },
  close: { backgroundColor: C.yellow, borderRadius: 8, paddingVertical: 11, alignItems: 'center', marginTop: 4 },
  closeText: { color: C.ink, fontSize: 15 },
});
