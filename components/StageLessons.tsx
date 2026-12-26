import React, { useEffect, useState } from 'react';
import { Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { CHARACTER_NAMES, EncyEntry, lessonsDue, lessonsFor } from '@/constants/encyclopedia';
import { useGame } from '@/context/GameContext';
import { GameButton, T, useEdges, useWide } from '@/components/ui';
import { C, shade, X } from '@/components/home/kit';

const ar = (n: number) => n.toLocaleString('ar-SA');

/**
 * The stage's facts as ordered, required instructions: the first ones open before the first task,
 * the next after each task, and the last before the stage can be finished. Facts already read never
 * come back on their own. `pending` stays true until everything due has been read, so the stage can
 * hold movement and its finish button.
 */
export function useStageLessons(stageKey: string, done: number, total: number, playing: boolean) {
  const { state, discover } = useGame();
  const all = lessonsFor(stageKey);
  const next = all.slice(0, lessonsDue(all.length, done, total)).find(e => !state.discoveries.includes(e.id));
  const pending = playing && !!next;
  // A short pause lets the player see the task they just finished before the card covers it.
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!pending) { setOpen(false); return; }
    const timer = setTimeout(() => setOpen(true), 900);
    return () => clearTimeout(timer);
  }, [pending]);
  const last = !!next && lessonsDue(all.length, done, total) === all.indexOf(next) + 1;
  const card = <LessonCard lesson={pending && open ? next : undefined} step={next ? all.indexOf(next) + 1 : 0} total={all.length} last={last} onRead={() => { if (next) discover([next.id]); }} />;
  return { pending, card };
}

function LessonCard({ lesson, step, total, last, onRead }: { lesson?: EncyEntry; step: number; total: number; last: boolean; onRead: () => void }) {
  const { bottom } = useEdges();
  const wide = useWide();
  useEffect(() => {
    if (Platform.OS !== 'web' || !lesson) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ' && e.code !== 'KeyE') return;
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) onRead();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });
  if (!lesson) return null;
  return <Modal visible transparent animationType="fade" onRequestClose={() => {}}>
    <View style={[s.backdrop, wide && s.backdropWide]}>
      <View style={[s.card, wide ? s.cardWide : { paddingBottom: bottom + 18 }]} testID="stage-lesson" accessibilityViewIsModal>
        <View style={s.head}>
          <X w="semi" style={{ fontSize: 15, lineHeight: 24, color: C.yellow }}>تعليمات المرحلة</X>
          <X w="semi" testID="lesson-step" style={{ fontSize: 15, lineHeight: 24, color: C.soft }}>{`${ar(step)} من ${ar(total)}`}</X>
        </View>
        <View style={s.steps}>{Array.from({ length: total }, (_, i) => <View key={i} style={[s.step, i < step && { backgroundColor: C.yellow }]} />)}</View>
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6 }}>
          <X w="black" style={{ fontSize: 24, lineHeight: 38 }}>{lesson.title}</X>
          <X style={{ fontSize: 18, lineHeight: 32 }}>{lesson.short}</X>
          <X style={{ fontSize: 13, lineHeight: 22, color: C.soft }}>{`يقولها ${CHARACTER_NAMES[lesson.character]}`}</X>
          <Source entry={lesson} />
        </ScrollView>
        <GameButton testID="lesson-next" label={last ? 'فهمت، نكمل اللعب' : 'فهمت، التالي'} icon={last ? 'play' : 'arrow-left'} onPress={onRead} />
      </View>
    </View>
  </Modal>;
}

function Source({ entry }: { entry: EncyEntry }) {
  return <Pressable onPress={() => Linking.openURL(entry.source.url)} accessibilityRole="link" style={s.source}>
    <Feather name="external-link" size={13} color={C.soft} />
    <X style={{ fontSize: 13, lineHeight: 22, color: C.soft, flexShrink: 1 }}>{`المصدر: ${entry.source.name}`}</X>
  </Pressable>;
}

/**
 * In-stage button that reopens what the player has read here, in order. In the two-player game nothing
 * stops play, so there (`free`) the list is complete from the start.
 */
export function LessonsButton({ stageKey, compact = false, free = false }: { stageKey: string; compact?: boolean; free?: boolean }) {
  const { state, discover } = useGame();
  const [open, setOpen] = useState(false);
  const all = lessonsFor(stageKey);
  if (!all.length) return null;
  const read = all.filter(e => state.discoveries.includes(e.id)).length;
  return <>
    <Pressable testID="lessons-button" accessibilityRole="button" accessibilityLabel={`تعليمات المرحلة، قرأت ${ar(read)} من ${ar(all.length)}`} onPress={() => { setOpen(true); if (free) discover(all.map(e => e.id)); }}
      style={({ pressed }) => [s.pill, compact && { height: 46 }, pressed && { backgroundColor: C.line }]}>
      <Feather name="list" size={16} color={C.white} />
      {compact ? null : <X w="semi" style={{ fontSize: 13, lineHeight: 20 }}>التعليمات</X>}
      <X w="semi" style={{ fontSize: 13, lineHeight: 20, color: C.yellow }}>{`${ar(read)}/${ar(all.length)}`}</X>
    </Pressable>
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={s.listBack}>
        <View style={s.list} testID="lessons-list">
          <X w="black" style={{ fontSize: 22, lineHeight: 34 }}>تعليمات المرحلة</X>
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 14 }}>
            {all.map((e, i) => {
              const has = free || state.discoveries.includes(e.id);
              return <View key={e.id} style={s.row}>
                <T weight="black" style={{ fontSize: 18, lineHeight: 28, width: 24, textAlign: 'center', color: has ? C.yellow : C.soft }}>{ar(i + 1)}</T>
                <View style={{ flex: 1 }}>
                  <T weight="semi" style={{ fontSize: 17, lineHeight: 28, color: has ? C.white : C.soft }}>{has ? e.title : 'تطلع لك مع المهمة الجاية'}</T>
                  {has ? <><T style={{ fontSize: 15, lineHeight: 26, color: C.soft }}>{e.short}</T><Source entry={e} /></> : null}
                </View>
              </View>;
            })}
          </ScrollView>
          <GameButton testID="lessons-close" label="تمام" small onPress={() => setOpen(false)} />
        </View>
      </View>
    </Modal>
  </>;
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: shade(0.35), justifyContent: 'flex-end' },
  backdropWide: { justifyContent: 'center', alignItems: 'flex-end', paddingHorizontal: 24 },
  card: { width: '100%', maxHeight: '80%', backgroundColor: C.panel, borderTopLeftRadius: 10, borderTopRightRadius: 10, padding: 18, gap: 12 },
  cardWide: { maxWidth: 480, borderRadius: 8, padding: 22 },
  head: { flexDirection: 'row-reverse', justifyContent: 'space-between' },
  steps: { flexDirection: 'row-reverse', gap: 4 },
  step: { flex: 1, height: 6, borderRadius: 2, backgroundColor: C.line },
  source: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, minHeight: 28 },
  pill: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, minHeight: 44, backgroundColor: shade(0.86), borderRadius: 8, paddingHorizontal: 10 },
  listBack: { flex: 1, backgroundColor: shade(0.7), alignItems: 'center', justifyContent: 'center', padding: 18 },
  list: { width: '100%', maxWidth: 560, maxHeight: '88%', backgroundColor: C.panel, borderRadius: 8, padding: 20, gap: 14 },
  row: { flexDirection: 'row-reverse', gap: 10 },
});
