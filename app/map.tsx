import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { palette as P } from '@/constants/colors';
import { STAGES, StageInfo } from '@/constants/content';
import { GameButton, IconBtn, PointsPill, T, goBackOr, tap, useEdges } from '@/components/ui';
import { InventoryModal } from '@/components/Game';
import { Nakhool } from '@/components/Characters';
import { useGame } from '@/context/GameContext';
import { LinearGradient } from 'expo-linear-gradient';

const ROW = 168;
const IMG_H = 108;
const W_MAX = 480;

export default function MapScreen() {
  const { width } = useWindowDimensions();
  const { bottom, top } = useEdges();
  const { state, isUnlocked, isCompleted } = useGame();
  const [hint, setHint] = useState<string | null>(null);
  const [inv, setInv] = useState(false);
  const n = STAGES.length;
  const W = Math.min(width, W_MAX);
  const cardW = Math.min(W * 0.58, 250);
  // The banner keeps the key art's own proportions and the map column's width, so wide screens never zoom into it.
  const headerH = W / 1.6;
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
      {/* Key-art header: Saud and Nakhool in front of Al-Qarah, with the trail progress below. */}
      <View style={{ height: headerH + top, width: '100%', overflow: 'hidden' }}>
      {/* On wide screens a soft blurred copy of the art fills the band either side, so the colour runs edge to edge. */}
      {width > W ? <Image source={require('@/assets/images/map-header.jpg')} blurRadius={24} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      <View style={{ height: headerH + top, width: W, alignSelf: 'center', overflow: 'hidden' }} testID="map-header">
        <Image source={require('@/assets/images/map-header.jpg')} style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: headerH + top }} resizeMode="cover" accessibilityIgnoresInvertColors />
        <LinearGradient colors={['rgba(16,16,16,0.38)', 'rgba(16,16,16,0)']} locations={[0, 0.42]} style={StyleSheet.absoluteFill} />
        <View style={[s.headRow, { paddingTop: top + 8 }]}>
          <View style={s.backCircle}><IconBtn icon="arrow-right" label="رجوع" testID="back-button" color={P.cream} onPress={() => goBackOr('/')} /></View>
          <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 4 }}>
            <PointsPill points={state.points} />
            <View style={s.backCircle}><IconBtn icon="briefcase" label="الحقيبة" testID="open-inventory" color={P.cream} onPress={() => setInv(true)} /></View>
          </View>
        </View>
        <View style={[s.titleBlock, { top: top + 6 }]} pointerEvents="none">
          <View style={s.titleRule} />
          <T weight="black" style={s.title}>رحلة هجر</T>
          <View style={s.titleRule} />
        </View>
      </View>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}><LinearGradient colors={['rgba(246,240,229,0)', P.sand]} locations={[0.85, 1]} style={StyleSheet.absoluteFill} /></View>
      </View>
      <View style={s.progOuter}>
        <View style={s.progCard}>
          <T weight="black" style={{ fontSize: 16, color: P.oasisGreen }}>{`${state.completed.length.toLocaleString('ar-SA')}/٧`}</T>
          <View style={s.progTrack}><LinearGradient colors={[P.dune, '#7E8F72', P.oasisGreen]} start={{ x: 1, y: 0 }} end={{ x: 0, y: 0 }} style={{ height: '100%', width: `${(state.completed.length / n) * 100}%`, borderRadius: 6 }} /></View>
        </View>
      </View>
      <ScrollView ref={scrollRef} contentContainerStyle={{ paddingBottom: 16, alignItems: 'center' }} showsVerticalScrollIndicator={false}>
        <View style={{ width: '100%', maxWidth: 460, paddingHorizontal: 16, paddingTop: 16, gap: 4 }}>
          <GameButton testID="open-geography" label="الخريطة الجغرافية وموقعي" icon="map-pin" variant="cream" small onPress={() => router.push('/geography')} />
          <T style={{ color: P.inkSoft, fontSize: 12, textAlign: 'center' }}>اختيارية وتحتاج إنترنت · المغامرة تعمل دون موقع</T>
        </View>
        <View style={{ width: W, height: totalH }}>
          <Svg width={W} height={totalH} style={StyleSheet.absoluteFill}>
            <Path d={d} stroke={P.sandDeep} strokeWidth={30} fill="none" strokeLinecap="round" />
            <Path d={d} stroke="#FFFFFF" strokeWidth={22} strokeOpacity={0.35} fill="none" strokeLinecap="round" />
            <Path d={d} stroke={P.gold} strokeWidth={3.5} strokeDasharray="2 10" fill="none" strokeLinecap="round" />
          </Svg>
          {STAGES.map((st, i) => {
            const locked = !isUnlocked(st.id);
            const done = isCompleted(st.id);
            const isCur = !locked && !done;
            const finale = st.id === 6;
            return (
              <Pressable key={st.id} testID={`map-stage-${st.key}`} accessibilityRole="button" accessibilityLabel={st.name} onPress={() => open(st)}
                style={({ pressed }) => [s.node, { width: cardW, left: xs[i] - cardW / 2, top: ys[i] - IMG_H / 2, transform: [{ scale: pressed ? 0.96 : 1 }] }]}>
                <View style={[s.island, isCur && s.islandCurrent, done && s.islandDone, finale && !locked && { borderColor: P.gold, borderWidth: 3 }]}>
                  <Image source={st.mapImage ?? undefined} style={[{ width: '100%', height: '100%' }, locked && { opacity: 0.55 }]} resizeMode="cover" />
                  {locked ? <View style={s.lockVeil}><View style={s.lockBadge}><Feather name="lock" size={16} color={P.cream} /></View></View> : null}
                  {isCur ? <View style={s.here}><Nakhool pose="point" size={44} /></View> : null}
                </View>
                <View style={s.pill}>
                  <View>
                    <T weight="semi" style={{ fontSize: 11, color: P.terracottaDeep }} numberOfLines={1}>{`${(i + 1).toLocaleString('ar-SA')} · ${st.short}`}</T>
                    <T weight="black" numberOfLines={1} style={[s.pillText, locked && { color: P.inkSoft }]}>{st.name}</T>
                  </View>
                  <View style={[s.badge, { backgroundColor: done ? P.gold : locked ? '#A9A190' : finale ? P.gold : P.oasisGreen }]}>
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
  headRow: { position: 'absolute', left: 12, right: 12, flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  backCircle: { borderRadius: 24, backgroundColor: 'rgba(41,77,59,0.88)', borderWidth: 1.5, borderColor: 'rgba(246,240,229,0.7)' },
  titleBlock: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 2 },
  titleRule: { width: 90, height: 1.5, backgroundColor: 'rgba(246,240,229,0.9)' },
  title: { fontSize: 30, lineHeight: 44, color: '#FFFFFF', textShadowColor: 'rgba(16,16,16,0.45)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 2 } },
  progOuter: { marginTop: -26, paddingHorizontal: 16, alignItems: 'center', width: '100%', maxWidth: W_MAX, alignSelf: 'center', zIndex: 2 },
  progCard: { width: '100%', maxWidth: 440, flexDirection: 'row-reverse', alignItems: 'center', gap: 12, backgroundColor: P.cream, borderRadius: 26, paddingHorizontal: 18, paddingVertical: 12, borderWidth: 2, borderColor: '#D9C29A', shadowColor: P.oasisGreen, shadowOpacity: 0.14, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
  progTrack: { flex: 1, height: 12, borderRadius: 6, backgroundColor: '#E7D9C3', overflow: 'hidden', flexDirection: 'row-reverse' },
  island: { width: '100%', height: IMG_H, borderRadius: 26, overflow: 'hidden', borderWidth: 3, borderColor: '#C9A86A', backgroundColor: P.sandDeep, shadowColor: P.oasisGreen, shadowOpacity: 0.18, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  islandCurrent: { borderColor: P.gold, borderWidth: 4, shadowOpacity: 0.32, shadowRadius: 14 },
  islandDone: { borderColor: P.gold, borderWidth: 3 },
  lockVeil: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(41,77,59,0.28)', alignItems: 'center', justifyContent: 'center' },
  lockBadge: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(29,58,43,0.85)', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,252,246,0.7)' },
  englishBadge: { position: 'absolute', top: 8, left: 8, maxWidth: '82%', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: 'rgba(37,65,42,0.9)' },
  englishBadgeText: { color: P.cream, fontSize: 10, lineHeight: 14, writingDirection: 'rtl', textAlign: 'right' },
  here: { position: 'absolute', left: 6, bottom: 2 },
  pill: { marginTop: -16, backgroundColor: P.cream, shadowColor: P.oasisGreen, shadowOpacity: 0.14, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2, borderRadius: 20, flexDirection: 'row-reverse', alignItems: 'center', gap: 8, paddingRight: 14, paddingLeft: 5, paddingVertical: 3, borderWidth: 1.5, borderColor: 'rgba(104,69,47,0.2)', maxWidth: '100%' },
  pillText: { fontSize: 15, color: P.oasisGreen },
  badge: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  footer: { backgroundColor: P.cream, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, borderColor: P.sandDeep, shadowColor: P.oasisGreen, shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: -3 }, elevation: 8, paddingHorizontal: 16, paddingTop: 10, gap: 8 },
  disclaimer: { fontSize: 12, color: P.inkSoft, textAlign: 'center', paddingHorizontal: 30 },
});
