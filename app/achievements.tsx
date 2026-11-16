import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { palette as P } from '@/constants/colors';
import { Card, PointsPill, T, TopBar, useEdges } from '@/components/ui';
import { useGame } from '@/context/GameContext';
import { AchievementCard } from '@/components/adventure-3d/AchievementCard';
import { InventoryPanel } from '@/components/Game';

export default function Achievements() {
  const { bottom } = useEdges();
  const { state } = useGame();
  const has = (n: number) => state.completed.includes(n as 1);
  const list: { icon: keyof typeof Feather.glyphMap; title: string; text: string; ok: boolean }[] = [
    { icon: 'sun', title: 'حصّاد الواحة', text: 'جمعت تمور المادة الخام من الواحة', ok: has(1) },
    { icon: 'triangle', title: 'قارئ الصخر', text: 'حللت ألغاز جبل القارة واكتشفت نقش الصخر', ok: has(2) },
    { icon: 'columns', title: 'رفيق المرشد', text: 'تبعت المرشد في قصر إبراهيم واكتشفت نقش القوس', ok: has(3) },
    { icon: 'package', title: 'مصمم الهوية', text: 'اخترت العبوة والزخرفة في سوق القيصرية', ok: has(4) },
    { icon: 'droplet', title: 'صانع الدبس', text: 'أنهيت محطات المصنع الخمس', ok: has(5) },
    { icon: 'award', title: 'سفير هجر', text: 'قدّمت منتجك لزوار معرض التمور', ok: has(6) },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: P.sand }}>
      <TopBar title="الإنجازات" right={<PointsPill points={state.points} />} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottom + 24, gap: 12 }}>
        {has(6) ? <AchievementCard /> : null}
        {list.map((a) => (
          <Card key={a.title} style={[styles.row, !a.ok && { opacity: 0.6 }]}>
            <View style={[styles.medal, { backgroundColor: a.ok ? P.palm : P.sandDeep }]}>
              <Feather name={a.ok ? a.icon : 'lock'} size={24} color={a.ok ? P.cream : P.inkSoft} />
            </View>
            <View style={{ flex: 1 }}>
              <T weight="black" style={{ fontSize: 17 }}>{a.title}</T>
              <T style={{ fontSize: 14, color: P.inkSoft }}>{a.text}</T>
            </View>
            {a.ok ? <Feather name="check-circle" size={22} color={P.palm} /> : null}
          </Card>
        ))}
        <T weight="black" style={{ fontSize: 18, marginTop: 6 }}>حقيبة الرحلة</T>
        <InventoryPanel />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12 },
  medal: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
});
