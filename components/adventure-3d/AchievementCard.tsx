import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useGame } from '@/context/GameContext';
import { finalScore, PACKAGING_STYLES } from '@/constants/adventure';
import { T } from '@/components/ui';
import { palette as P } from '@/constants/colors';
import { STAGES } from '@/constants/content';

export function AchievementCard() {
  const { state } = useGame(), adv = state.adventure;
  return <View testID="achievement-card" style={s.card}>
    <T weight="black" style={s.title}>رحلة هجر اكتملت</T>
    <T style={s.text}>{`دبس التمر · ${PACKAGING_STYLES.find(p => p.key === adv.packaging)?.name ?? ''}`}</T>
    <T style={s.text}>{`المحطات: ${state.completed.length.toLocaleString('ar-SA')} / ${STAGES.length.toLocaleString('ar-SA')}`}</T>
    <T style={s.text}>{`جودة الحصاد: ${adv.rawScore.toLocaleString('ar-SA')} · الإنتاج: ${adv.productionScore.toLocaleString('ar-SA')} · رأي الزوار: ${adv.visitorScore.toLocaleString('ar-SA')}`}</T>
    <T weight="black" style={s.title}>{`${finalScore(state.points, adv).toLocaleString('ar-SA')} نقطة`}</T>
  </View>;
}
const s = StyleSheet.create({
  card: { backgroundColor: P.palmDeep, padding: 20, borderRadius: 22, gap: 10 },
  title: { fontSize: 23, color: P.cream, textAlign: 'center' },
  text: { color: P.cream, fontSize: 14, lineHeight: 25, textAlign: 'center' },
});
