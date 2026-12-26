import { C, shade } from '@/components/home/kit';
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SCENES } from '@/constants/content';
import { UqairSceneArtwork } from '@/components/adventure-3d/UqairMapLandmark';
import { OPENING_DIALOGUE } from '@/constants/adventure';
import { useGame } from '@/context/GameContext';
import { Pose } from '@/components/Characters';
import { GameButton, T, useEdges, goToMap } from '@/components/ui';
import { useAdventure } from '@/components/Game';
import { LinearGradient } from 'expo-linear-gradient';

const BEATS: { img: keyof typeof SCENES; tag: string; line: string; pose: Pose; cta: string }[] = [
  { img: 'exhibition', tag: 'دعوة المعرض', line: OPENING_DIALOGUE, pose: 'surprised', cta: 'أقبل المهمة' },
];

export default function Story() {
  const { top, bottom } = useEdges();
  const { startGame, setAdventure } = useGame();
  const adv = useAdventure();
  const [i, setI] = useState(0);
  const b = BEATS[i];

  const finish = () => {
    startGame();
    setAdventure({ introSeen: true });
    goToMap();
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.raised }} testID={`story-beat-${i}`}>
      {b.img === 'uqair' ? <UqairSceneArtwork /> : SCENES[b.img] ? <Image source={SCENES[b.img] ?? undefined} style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} resizeMode="cover" /> : null}
      <LinearGradient colors={['rgba(8,22,14,0.5)', 'rgba(8,22,14,0)', 'rgba(8,22,14,0.85)']} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} />
      <View style={{ paddingTop: top + 10, paddingHorizontal: 16, flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={st.dots}>{BEATS.length > 1 ? BEATS.map((_, k) => <View key={k} style={[st.dot, k === i && { backgroundColor: C.yellow, width: 22 }]} />) : null}</View>
        {adv.introSeen ? (
          <Pressable testID="skip-story" onPress={finish} style={st.skip} hitSlop={8}>
            <T weight="bold" style={{ color: C.white, fontSize: 14 }}>تخطَّ القصة</T>
            <Feather name="chevrons-left" size={16} color={C.white} />
          </Pressable>
        ) : null}
      </View>
      <View style={{ flex: 1 }} />
      <View style={[st.card, { marginBottom: bottom + 16 }]}>
        <View style={{ flexDirection: 'row-reverse', alignItems: 'flex-end', gap: 6 }}>
          <View style={{ flex: 1, paddingBottom: 10 }}>
            <T weight="semi" style={{ color: C.yellow, fontSize: 13 }}>{b.tag}</T>
            <T weight="black" style={{ fontSize: 22, color: C.white }}>نخول</T>
          </View>
        </View>
        <T weight="semi" style={{ fontSize: 18, lineHeight: 32 }} testID="story-line">{`«${b.line}»`}</T>
        {i === BEATS.length - 1 ? <T style={{ fontSize: 12, color: C.soft }}>الدعوة والمعرض والمرشد في اللعبة عناصر قصصية خيالية.</T> : null}
        <GameButton testID="story-next" label={b.cta} icon="arrow-left" onPress={() => (i < BEATS.length - 1 ? setI(i + 1) : finish())} />
        {i > 0 ? <GameButton testID="story-back" label="السابق" variant="ghost" small onPress={() => setI(i - 1)} /> : null}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  card: { marginHorizontal: 14, backgroundColor: C.panel, borderRadius: 8, padding: 18, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  dots: { flexDirection: 'row-reverse', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,249,238,0.6)' },
  skip: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, backgroundColor: shade(0.86), paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8 },
});
