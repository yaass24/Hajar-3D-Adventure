import { C, shade } from '@/components/home/kit';
import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { STAGES, StageInfo } from '@/constants/content';
import { GameButton, IconBtn, MenuBar, PointsPill, T, TopBar, tap, useEdges } from '@/components/ui';
import { InventoryModal } from '@/components/Game';
import Svg, { Path } from 'react-native-svg';

import { useGame } from '@/context/GameContext';

const ROW = 168;
const IMG_H = 108;
const W_MAX = 480;

export default function MapScreen() {
  const { width } = useWindowDimensions();
  const [areaH, setAreaH] = useState(0);
  const { bottom } = useEdges();
  const { state, isUnlocked, isCompleted } = useGame();
  const [hint, setHint] = useState<string | null>(null);
  const [inv, setInv] = useState(false);
  const n = STAGES.length;
  // Wide screens (laptops, iPad landscape): the journey snakes across the full width in rows,
  // starting on the right like Arabic reading. Phones keep the vertical zigzag.
  const wideMap = width >= 900;
  // Wide: four columns and three rows, sized so the whole journey fits on one screen without scrolling.
  const cols = 4;
  const rows = Math.ceil(n / cols);
  const W = wideMap ? width : Math.min(width, W_MAX);
  const colW = (W - 48) / cols;
  const fitRow = areaH > 0 ? (areaH - 36) / rows : 230;
  const imgFit = Math.max(96, fitRow - 46);
  const cardW = wideMap ? Math.min(colW - 36, imgFit * 2.15, 380) : Math.min(W * 0.58, 250);
  const imgH = wideMap ? Math.round(Math.min(imgFit, cardW / 2.15)) : IMG_H;
  const rowH = wideMap ? Math.max(imgH + 46, fitRow) : ROW;
  const xs = STAGES.map((_, i) => {
    if (!wideMap) return i % 2 === 0 ? W - cardW / 2 - 14 : cardW / 2 + 14;
    const r = Math.floor(i / cols), k = i % cols;
    return r % 2 === 0 ? W - 24 - colW * (k + 0.5) : 24 + colW * (k + 0.5);
  });
  const ys = STAGES.map((_, i) => (wideMap ? 14 + Math.floor(i / cols) * rowH : 24 + i * ROW) + imgH / 2);
  const totalH = ys[n - 1] + imgH / 2 + (wideMap ? 30 : 70);
  // The road from the oasis to the given stop. The part already travelled is drawn over it in yellow.
  const route = (last: number) => {
  let d = `M ${xs[0]} ${ys[0]}`;
  for (let i = 1; i <= last; i++) {
    if (ys[i] === ys[i - 1]) { const mx = (xs[i - 1] + xs[i]) / 2; d += ` C ${mx} ${ys[i - 1] - 26}, ${mx} ${ys[i] + 26}, ${xs[i]} ${ys[i]}`; continue; }
    const my = (ys[i - 1] + ys[i]) / 2;
    d += ` C ${xs[i - 1]} ${my}, ${xs[i]} ${my}, ${xs[i]} ${ys[i]}`;
  }
  return d;
  };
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
    <View style={{ flex: 1, backgroundColor: C.ground }}>
      <TopBar title="خريطة الرحلة" section="/map" onBack={() => router.replace('/')}
        right={<View style={{ flexDirection: 'row-reverse', alignItems: 'center' }}><PointsPill points={state.points} /><IconBtn icon="briefcase" label="الحقيبة" testID="open-inventory" onPress={() => setInv(true)} /></View>} />
      <ScrollView ref={scrollRef} onLayout={(e) => setAreaH(e.nativeEvent.layout.height)} contentContainerStyle={{ paddingBottom: 16, alignItems: 'center' }} showsVerticalScrollIndicator={false}>
        <View style={{ width: W, height: totalH }}>
          {/* a simple path linking the stages; the travelled part is yellow */}
          <Svg width={W} height={totalH} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Path d={route(n - 1)} stroke="#8F7748" strokeWidth={26} fill="none" strokeLinecap="round" />
            <Path d={route(n - 1)} stroke="#D9BC86" strokeWidth={20} fill="none" strokeLinecap="round" />
            {currentIndex > 0 && <Path d={route(currentIndex)} stroke={C.yellow} strokeWidth={8} fill="none" strokeLinecap="round" />}
            {currentIndex < 0 && <Path d={route(n - 1)} stroke={C.yellow} strokeWidth={8} fill="none" strokeLinecap="round" />}
          </Svg>
          {STAGES.map((st, i) => {
            const locked = !isUnlocked(st.id);
            const done = isCompleted(st.id);
            const isCur = !locked && !done;
            return (
              <Pressable key={st.id} testID={`map-stage-${st.key}`} accessibilityRole="button" accessibilityLabel={st.name} onPress={() => open(st)}
                style={({ pressed }) => [s.node, { width: cardW, left: xs[i] - cardW / 2, top: ys[i] - imgH / 2, transform: [{ scale: pressed ? 0.96 : 1 }] }]}>
                <View style={[s.poster, { height: imgH }, done && { borderColor: C.yellow }, isCur && s.posterCurrent]}>
                  <Image source={st.mapImage ?? undefined} style={[{ width: '100%', height: '100%' }, locked && { opacity: 0.45 }]} resizeMode="cover" />
                  {locked ? <View style={s.lockVeil}><View style={s.lock}><Feather name="lock" size={18} color={C.white} /></View></View> : null}
                </View>
                <View style={[s.plate, isCur && { backgroundColor: C.yellow }]}>
                  <T weight="black" style={[s.plateNumber, { color: isCur ? C.ink : locked ? C.soft : C.yellow }]}>{(i + 1).toLocaleString('ar-SA')}</T>
                  <T weight="semi" numberOfLines={1} style={[s.plateName, { color: isCur ? C.ink : locked ? C.soft : C.white }]}>{st.name}</T>
                  {isCur || done ? <Feather name={done ? 'check' : 'play'} size={17} color={isCur ? C.ink : C.yellow} style={isCur ? { transform: [{ scaleX: -1 }] } : undefined} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
        <T style={[s.disclaimer, wideMap && { marginTop: -8 }]}>خريطة توضيحية خيالية للمغامرة، وليست خريطة ملاحة.</T>
      </ScrollView>
      <View style={s.footer} testID="map-progress">
        <T weight="semi" numberOfLines={2} style={{ flex: 1, fontSize: wideMap ? 17 : 14, lineHeight: wideMap ? 27 : 22, color: hint ? C.yellow : C.white }}>{message}</T>
        {wideMap ? <GameButton testID="map-story" label="القصة" icon="book-open" variant="cream" small onPress={() => router.push('/story')} /> : null}
        {current ? <GameButton testID="map-continue" label="كمّل" icon="play" small onPress={() => open(current)} /> : null}
      </View>
      <MenuBar section="/map" />
      <InventoryModal visible={inv} onClose={() => setInv(false)} />
    </View>
  );
}

const s = StyleSheet.create({
  node: { position: 'absolute', alignItems: 'center' },
  art: { position: 'absolute' },
  poster: { width: '100%', height: IMG_H, borderRadius: 8, overflow: 'hidden', backgroundColor: C.deep, borderWidth: 3, borderColor: C.line },
  posterCurrent: { borderWidth: 5, borderColor: C.yellow },
  lockVeil: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  lock: { width: 40, height: 40, borderRadius: 20, backgroundColor: shade(0.86), alignItems: 'center', justifyContent: 'center' },
  plate: { marginTop: -18, maxWidth: '94%', minHeight: 42, flexDirection: 'row-reverse', alignItems: 'center', gap: 9, paddingHorizontal: 12, backgroundColor: C.deep, borderRadius: 8 },
  plateNumber: { fontSize: 20, lineHeight: 31 },
  plateName: { flexShrink: 1, fontSize: 16, lineHeight: 26 },
  footer: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, backgroundColor: C.deep, paddingHorizontal: 16, paddingVertical: 10 },
  disclaimer: { fontSize: 12, color: C.soft, textAlign: 'center', paddingHorizontal: 30 },
});
