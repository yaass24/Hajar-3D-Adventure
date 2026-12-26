import { C } from '@/components/home/kit';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { STAGES } from '@/constants/content';
import { MenuBar, PointsPill, T, TopBar, useEdges } from '@/components/ui';
import { useWideScreen } from '@/components/Game';
import { useGame } from '@/context/GameContext';
import { StageStamp } from '@/components/StageStamp';

/** Achievements are simply the stamps collected: one per stage. */
export default function Achievements() {
  const { bottom } = useEdges();
  const wide = useWideScreen();
  const { state } = useGame();
  const count = STAGES.filter(st => state.completed.includes(st.id as 1)).length;
  return (
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      <TopBar title="أختام الرحلة" section="/achievements" right={<PointsPill points={state.points} />} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottom + 24, gap: 14, width: '100%', maxWidth: wide ? 1140 : 560, alignSelf: 'center' }}>
        <T weight="black" style={styles.lead}>{`أختام الرحلة · ${count.toLocaleString('ar-SA')}/${STAGES.length.toLocaleString('ar-SA')}`}</T>
        <View style={styles.grid}>
          {STAGES.map(st => <View key={st.id} style={[styles.cell, wide && { width: '19%' }]}>
            <StageStamp stage={st.key} done={state.completed.includes(st.id as 1)} size={wide ? 140 : 112} />
          </View>)}
        </View>
      </ScrollView>
      <MenuBar section="/achievements" />
    </View>
  );
}

const styles = StyleSheet.create({
  lead: { fontSize: 18, color: C.white, textAlign: 'center' },
  grid: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'center', rowGap: 18, columnGap: 8 },
  cell: { width: '47%', alignItems: 'center' },
});
