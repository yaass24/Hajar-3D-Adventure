import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { palette as P } from '@/constants/colors';
import { STAGES, StageInfo } from '@/constants/content';
import { GameButton, IconBtn, PointsPill, T, TopBar, tap, useEdges } from '@/components/ui';
import { InventoryModal } from '@/components/Game';
import { Nakhool } from '@/components/Characters';
import { useGame } from '@/context/GameContext';
import { FactoryMapLandmark } from '@/components/adventure-3d/FactoryMapLandmark';
import { SouqMapLandmark } from '@/components/adventure-3d/SouqMapLandmark';
import { UqairMapLandmark } from '@/components/adventure-3d/UqairMapLandmark';
import { ExhibitionMapLandmark } from '@/components/adventure-3d/MapLandmarks';
import { Safe3D, useScreenFocused } from '@/components/Safe3D';

const ROW = 168;
const IMG_H = 108;

export default function MapScreen() {
  const { width } = useWindowDimensions();
  const { bottom } = useEdges();
  const { state, isUnlocked, isCompleted } = useGame();
  const [hint, setHint] = useState<string | null>(null);
  const [inv, setInv] = useState(false);
  // Live 3D landmark cards only while the map is visible; hidden maps release their GL contexts.
  const focused = useScreenFocused();
  const n = STAGES.length;
  const W = Math.min(width, 480);
  const cardW = Math.min(W * 0.58, 250);
  const xs = STAGES.map((_, i) => (i % 2 === 0 ? W - cardW / 2 - 14 : cardW / 2 + 14));
  const ys = STAGES.map((_, i) => 24 + i * ROW + IMG_H / 2);
  const totalH = ys[n - 1] + IMG_H;
  let d = `M ${xs[0]} ${ys[0]}`;
  for (let i = 1; i < n; i++) {
    const my = (ys[i - 1] + ys[i]) / 2;
    d += ` C ${xs[i - 1]} ${my}, ${xs[i]} ${my}, ${xs[i]} ${ys[i]}`;
  }
  const current = STAGES.find((s) => isUnlocked(s.id) && !isCompleted(s.id));
  // Bring the next playable stage into view instead of always opening at the oasis.
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const currentIndex = current ? STAGES.indexOf(current) : -1;
  useEffect(() => {
    if (currentIndex < 2) return;
    const timer = setTimeout(() => scrollRef.current?.scrollTo({ y: Math.max(0, ys[currentIndex] - 180), animated: true }), 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex]);
  const message = hint ?? (current ? `المحطة التالية: ${current.name} · ${current.contribution}` : 'رحلة هجر اكتملت! افتح المعرض لترى بطاقة الإنجاز.');

  const open = (st: StageInfo) => {
    if (!isUnlocked(st.id)) {
      tap('warn');
      setHint(`${st.name} مغلقة. أكمل المحطة السابقة أولًا.`);
      return;
    }
    setHint(null);
    router.push(st.route as never);
  };

  return (
    <View style={{ flex: 1, backgroundColor: P.sand }}>
      <TopBar title="رحلة هجر" progress={state.completed.length / n} step={`${state.completed.length.toLocaleString('ar-SA')}/٧`}
        right={<View style={{ flexDirection: 'row-reverse', alignItems: 'center' }}><PointsPill points={state.points} /><IconBtn icon="briefcase" label="الحقيبة" testID="open-inventory" color={P.cream} onPress={() => setInv(true)} /></View>} />
      <ScrollView ref={scrollRef} contentContainerStyle={{ paddingBottom: 16, alignItems: 'center' }} showsVerticalScrollIndicator={false}>
        <View style={{ width: '100%', maxWidth: 460, paddingHorizontal: 16, paddingTop: 8, gap: 4 }}>
          <GameButton testID="open-geography" label="الخريطة الجغرافية وموقعي" icon="map-pin" variant="cream" small onPress={() => router.push('/geography')} />
          <T style={{ color: P.inkSoft, fontSize: 12, textAlign: 'center' }}>اختيارية وتحتاج إنترنت · المغامرة تعمل دون موقع</T>
        </View>
        <View style={{ width: W, height: totalH }}>
          <Svg width={W} height={totalH} style={StyleSheet.absoluteFill}>
            <Path d={d} stroke="#EBDDBF" strokeWidth={28} fill="none" strokeLinecap="round" />
            <Path d={d} stroke={P.palmDeep} strokeWidth={3} strokeDasharray="9 9" fill="none" strokeLinecap="round" />
          </Svg>
          {STAGES.map((st, i) => {
            const locked = !isUnlocked(st.id);
            const done = isCompleted(st.id);
            const isCur = !locked && !done;
            const finale = st.id === 6;
            return (
              <Pressable key={st.id} testID={`map-stage-${st.key}`} accessibilityRole="button" accessibilityLabel={st.name} onPress={() => open(st)}
                style={({ pressed }) => [s.node, { width: cardW, left: xs[i] - cardW / 2, top: ys[i] - IMG_H / 2, transform: [{ scale: pressed ? 0.96 : 1 }] }]}>
                <View style={[s.island, isCur && { borderColor: P.palm, borderWidth: 3 }, finale && { borderColor: P.gold, borderWidth: 3 }]}>
                  {(() => {
                    const still = <Image source={st.mapImage ?? undefined} style={[{ width: '100%', height: '100%' }, locked && { opacity: 0.45 }]} resizeMode="cover" />;
                    if (st.key === 'uqair') return <UqairMapLandmark locked={locked} />;
                    if (st.key === 'exhibition') return <ExhibitionMapLandmark locked={locked} />;
                    if (st.key === 'market' || st.key === 'factory') {
                      if (!focused) return still;
                      return <Safe3D fallback={still}>{st.key === 'market' ? <SouqMapLandmark locked={locked} /> : <FactoryMapLandmark locked={locked} />}</Safe3D>;
                    }
                    return still;
                  })()}
                  {st.key === 'uqair' ? <View style={s.englishBadge}><T weight="semi" numberOfLines={1} style={s.englishBadgeText}>ميناء العقير التاريخي</T></View> : null}
                  {isCur ? <View style={s.here}><Nakhool pose="point" size={44} /></View> : null}
                </View>
                <View style={[s.pill, isCur && { borderColor: P.palm }]}>
                  <View>
                    <T weight="semi" style={{ fontSize: 11, color: P.terracottaDeep }} numberOfLines={1}>{`${(i + 1).toLocaleString('ar-SA')} · ${st.short}`}</T>
                    <T weight="black" numberOfLines={1} style={[s.pillText, locked && { color: P.inkSoft }]}>{st.name}</T>
                  </View>
                  <View style={[s.badge, { backgroundColor: done ? P.palm : locked ? '#B9AE9A' : finale ? P.gold : P.terracotta }]}>
                    <Feather name={done ? 'check' : locked ? 'lock' : 'play'} size={13} color={P.cream} />
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
        <T style={s.disclaimer}>خريطة توضيحية خيالية للمغامرة، وليست خريطة ملاحة.</T>
      </ScrollView>
      <View style={[s.footer, { paddingBottom: bottom + 10 }]} testID="map-progress">
        <T weight="semi" numberOfLines={2} style={{ fontSize: 13, color: hint ? P.terracottaDeep : P.inkSoft }}>{message}</T>
        <View style={{ flexDirection: 'row-reverse', gap: 8 }}>
          <GameButton testID="map-story" label="القصة" icon="book-open" variant="cream" small style={{ flex: 1 }} onPress={() => router.push('/story')} />
          <GameButton testID="map-achievements" label="الإنجازات" icon="award" variant="cream" small style={{ flex: 1 }} onPress={() => router.push('/achievements')} />
        </View>
      </View>
      <InventoryModal visible={inv} onClose={() => setInv(false)} />
    </View>
  );
}

const s = StyleSheet.create({
  node: { position: 'absolute', alignItems: 'center' },
  island: { width: '100%', height: IMG_H, borderRadius: 26, overflow: 'hidden', borderWidth: 2, borderColor: P.cream, backgroundColor: P.sandDeep, shadowColor: P.shadow, shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  englishBadge: { position: 'absolute', top: 8, left: 8, maxWidth: '82%', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: 'rgba(37,65,42,0.9)' },
  englishBadgeText: { color: P.cream, fontSize: 10, lineHeight: 14, writingDirection: 'rtl', textAlign: 'right' },
  here: { position: 'absolute', left: 6, bottom: 2 },
  pill: { marginTop: -16, backgroundColor: '#F7EEDC', borderRadius: 20, flexDirection: 'row-reverse', alignItems: 'center', gap: 8, paddingRight: 14, paddingLeft: 5, paddingVertical: 3, borderWidth: 1.5, borderColor: 'rgba(104,69,47,0.2)', maxWidth: '100%' },
  pillText: { fontSize: 15, color: P.dateDark },
  badge: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  footer: { backgroundColor: P.cream, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, borderColor: P.dune, paddingHorizontal: 16, paddingTop: 10, gap: 8 },
  disclaimer: { fontSize: 12, color: P.inkSoft, textAlign: 'center', paddingHorizontal: 30 },
});
