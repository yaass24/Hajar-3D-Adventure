import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { palette as P } from '@/constants/colors';
import { STAGES, StageInfo } from '@/constants/content';
import { GameButton, IconBtn, PointsPill, T, TopBar, tap, useEdges } from '@/components/ui';
import { InventoryModal } from '@/components/Game';

import { useGame } from '@/context/GameContext';
import { LinearGradient } from 'expo-linear-gradient';

const ROW = 168;
const IMG_H = 108;
const W_MAX = 480;
const TOP_BROWN = '#6E4A2E';

export default function MapScreen() {
  const { width } = useWindowDimensions();
  const { bottom } = useEdges();
  const { state, isUnlocked, isCompleted } = useGame();
  const [hint, setHint] = useState<string | null>(null);
  const [inv, setInv] = useState(false);
  const n = STAGES.length;
  // Wide screens (laptops, iPad landscape): the journey snakes across the full width in rows,
  // starting on the right like Arabic reading. Phones keep the vertical zigzag.
  const wideMap = width >= 900;
  const cols = width >= 1500 ? 5 : width >= 1100 ? 4 : 3;
  const W = wideMap ? width : Math.min(width, W_MAX);
  const colW = (W - 48) / cols;
  const cardW = wideMap ? Math.min(330, colW - 40) : Math.min(W * 0.58, 250);
  const imgH = wideMap ? Math.round(cardW * 0.52) : IMG_H;
  const rowH = imgH + 104;
  const xs = STAGES.map((_, i) => {
    if (!wideMap) return i % 2 === 0 ? W - cardW / 2 - 14 : cardW / 2 + 14;
    const r = Math.floor(i / cols), k = i % cols;
    return r % 2 === 0 ? W - 24 - colW * (k + 0.5) : 24 + colW * (k + 0.5);
  });
  const ys = STAGES.map((_, i) => (wideMap ? 30 + Math.floor(i / cols) * rowH : 24 + i * ROW) + imgH / 2);
  const totalH = ys[n - 1] + imgH;
  let d = `M ${xs[0]} ${ys[0]}`;
  for (let i = 1; i < n; i++) {
    if (ys[i] === ys[i - 1]) { const mx = (xs[i - 1] + xs[i]) / 2; d += ` C ${mx} ${ys[i - 1] - 26}, ${mx} ${ys[i] + 26}, ${xs[i]} ${ys[i]}`; continue; }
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
      <LinearGradient colors={['#D7EAFB', P.sand]} locations={[0, 0.45]} style={StyleSheet.absoluteFill} />
      <TopBar title="رحلة هجر" color={TOP_BROWN} onBack={() => router.replace('/')} progress={state.completed.length / n} step={`${state.completed.length.toLocaleString('ar-SA')}/${n.toLocaleString('ar-SA')}`}
        right={<View style={{ flexDirection: 'row-reverse', alignItems: 'center' }}><PointsPill points={state.points} /><IconBtn icon="briefcase" label="الحقيبة" testID="open-inventory" color={P.cream} onPress={() => setInv(true)} /></View>} />
      <ScrollView ref={scrollRef} contentContainerStyle={{ paddingBottom: 16, alignItems: 'center' }} showsVerticalScrollIndicator={false}>
        <View style={{ width: '100%', maxWidth: wideMap ? 900 : 460, paddingHorizontal: 16, paddingTop: 8, gap: 4 }}>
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
                style={({ pressed }) => [s.node, { width: cardW, left: xs[i] - cardW / 2, top: ys[i] - imgH / 2, transform: [{ scale: pressed ? 0.96 : 1 }] }]}>
                <View style={[s.island, { height: imgH }, isCur && s.islandCurrent, done && s.islandDone, finale && !locked && { borderColor: P.gold, borderWidth: 3 }]}>
                  <Image source={st.mapImage ?? undefined} style={[{ width: '100%', height: '100%' }, locked && { opacity: 0.55 }]} resizeMode="cover" />
                  {locked ? <View style={s.lockVeil}><View style={s.lockBadge}><Feather name="lock" size={16} color={P.cream} /></View></View> : null}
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
      <View style={[s.footer, { paddingBottom: bottom + 10 }, wideMap && { paddingHorizontal: Math.max(16, (width - 820) / 2) }]} testID="map-progress">
        <T weight="semi" numberOfLines={2} style={{ fontSize: wideMap ? 15 : 13, color: hint ? P.terracottaDeep : P.inkSoft, textAlign: 'center' }}>{message}</T>
        <View style={{ flexDirection: 'row-reverse', gap: 8 }}>
          <GameButton testID="map-story" label="القصة" icon="book-open" variant="cream" small style={{ flex: 1 }} onPress={() => router.push('/story')} />
          <GameButton testID="map-achievements" label="الإنجازات" icon="award" variant="cream" small style={{ flex: 1 }} onPress={() => router.push('/achievements')} />
        </View>
        <View style={{ flexDirection: 'row-reverse', gap: 8 }}>
          <GameButton testID="map-encyclopedia" label="موسوعة هجر" icon="book" variant="cream" small style={{ flex: 1 }} onPress={() => router.push('/encyclopedia')} />
          <GameButton testID="map-passport" label="جواز المستكشف" icon="map" variant="cream" small style={{ flex: 1 }} onPress={() => router.push('/passport')} />
        </View>
      </View>
      <InventoryModal visible={inv} onClose={() => setInv(false)} />
    </View>
  );
}

const s = StyleSheet.create({
  node: { position: 'absolute', alignItems: 'center' },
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
