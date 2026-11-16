import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { palette as P } from '@/constants/colors';
import { Mascot, Mood } from '@/components/Art';
import type { BishtDesign, DesignMotif, PackagingStyle, PatternKey } from '@/constants/adventure';
import { BISHT_DESIGNS } from '@/constants/adventure';

const ND = Platform.OS !== 'web';
export type Pose = 'idle' | 'walk' | 'point' | 'surprised' | 'celebrate';

const POSE_MOOD: Record<Pose, Mood> = { idle: 'happy', walk: 'happy', point: 'happy', surprised: 'surprised', celebrate: 'cheer' };

/** نخول — the companion, with five lightweight pose animations. */
export function Nakhool({ pose = 'idle', size = 84, testID }: { pose?: Pose; size?: number; testID?: string }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    a.stopAnimation();
    a.setValue(0);
    const dur = { idle: 1600, walk: 260, point: 700, surprised: 220, celebrate: 380 }[pose];
    const anim =
      pose === 'surprised'
        ? Animated.sequence([
            Animated.timing(a, { toValue: 1, duration: dur, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
            Animated.spring(a, { toValue: 0, friction: 4, useNativeDriver: ND }),
          ])
        : Animated.loop(
            Animated.sequence([
              Animated.timing(a, { toValue: 1, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
              Animated.timing(a, { toValue: 0, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
            ]),
          );
    anim.start();
    return () => anim.stop();
  }, [pose, a]);
  const lift = { idle: -3, walk: -6, point: -2, surprised: -size * 0.28, celebrate: -size * 0.22 }[pose];
  const tilt = { idle: '2deg', walk: '7deg', point: '-6deg', surprised: '0deg', celebrate: '9deg' }[pose];
  const scale = pose === 'surprised' ? a.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) : 1;
  return (
    <View testID={testID ?? `nakhool-${pose}`} style={{ width: size, height: size * 1.2, alignItems: 'center', justifyContent: 'flex-end' }} pointerEvents="none">
      <View style={[st.shadow, { width: size * 0.6 }]} />
      <Animated.View
        style={{
          transform: [
            { translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, lift] }) },
            { rotate: a.interpolate({ inputRange: [0, 1], outputRange: [pose === 'walk' || pose === 'celebrate' ? `-${tilt}` : '0deg', tilt] }) },
            { scale },
          ],
        }}
      >
        <Mascot size={size} mood={POSE_MOOD[pose]} still />
      </Animated.View>
      {pose === 'point' ? (
        <Animated.View style={[st.pointer, { right: -size * 0.18, top: size * 0.42, transform: [{ translateX: a.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }] }]}>
          <Svg width={size * 0.4} height={size * 0.22} viewBox="0 0 40 22">
            <Path d="M40 11 C28 4 16 4 6 11 L14 4 M6 11 L14 18" stroke={P.palmDeep} strokeWidth={4} fill="none" strokeLinecap="round" />
          </Svg>
        </Animated.View>
      ) : null}
      {pose === 'surprised' ? (
        <View style={[st.burst, { top: -4 }]}>
          <Svg width={28} height={22} viewBox="0 0 28 22"><Path d="M4 18 L2 4 M14 16 L14 0 M24 18 L26 4" stroke={P.terracotta} strokeWidth={3} strokeLinecap="round" /></Svg>
        </View>
      ) : null}
      {pose === 'celebrate' ? <Sparkles size={size * 1.4} /> : null}
    </View>
  );
}

export function Sparkles({ size = 120 }: { size?: number }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const l = Animated.loop(Animated.timing(a, { toValue: 1, duration: 1200, useNativeDriver: ND }));
    l.start();
    return () => l.stop();
  }, [a]);
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', opacity: a.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.2, 1, 0.2] }), transform: [{ rotate: a.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '40deg'] }) }] }]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {[[12, 20], [86, 18], [8, 70], [92, 64], [50, 4]].map(([x, y], i) => (
          <Path key={i} d={`M${x} ${y - 5} L${x + 1.5} ${y - 1.5} L${x + 5} ${y} L${x + 1.5} ${y + 1.5} L${x} ${y + 5} L${x - 1.5} ${y + 1.5} L${x - 5} ${y} L${x - 1.5} ${y - 1.5}Z`} fill={i % 2 ? P.gold : P.cream} />
        ))}
      </Svg>
    </Animated.View>
  );
}

export type PersonKind = 'player' | 'elder' | 'visitorA' | 'visitorB' | 'visitorC';
const PEOPLE: Record<PersonKind, { robe: string; over?: string; head: string; skin: string; band?: boolean; cane?: boolean; beard?: boolean; hijab?: boolean }> = {
  player: { robe: '#F6F1E6', over: '#A8703F', head: '#FBF8F0', skin: '#C98E64', band: true },
  elder: { robe: '#2F2A26', over: '#8A5A34', head: P.cream, skin: '#B47E57', band: true, cane: true, beard: true },
  visitorA: { robe: P.dateDark, head: P.dateDark, skin: '#C08A60', hijab: true },
  visitorB: { robe: P.cream, head: P.cream, skin: '#A87451', band: true, beard: true },
  visitorC: { robe: '#5C6B4A', over: P.gold, head: '#E9D9BD', skin: '#D19C74', band: true },
};

/** Illustrated people (player, elder guide, visitors) with a walk bounce. */
export function Person({ kind, size = 70, walking, facing = 1, testID }: { kind: PersonKind; size?: number; walking?: boolean; facing?: 1 | -1; testID?: string }) {
  const c = PEOPLE[kind];
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    a.setValue(0);
    const l = Animated.loop(
      Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: walking ? 200 : 1500, useNativeDriver: ND }),
        Animated.timing(a, { toValue: 0, duration: walking ? 200 : 1500, useNativeDriver: ND }),
      ]),
    );
    l.start();
    return () => l.stop();
  }, [walking, a]);
  return (
    <View testID={testID} pointerEvents="none" style={{ width: size * 0.62, height: size, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View style={[st.shadow, { width: size * 0.45 }]} />
      <Animated.View style={{ transform: [{ scaleX: facing }, { translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, walking ? -3 : -1] }) }, { rotate: a.interpolate({ inputRange: [0, 1], outputRange: walking ? ['-4deg', '4deg'] : ['0deg', '0deg'] }) }] }}>
        <Svg width={size * 0.62} height={size} viewBox="0 0 62 100">
          {c.cane ? <Path d="M52 52 L56 98" stroke="#5A3A22" strokeWidth={3} strokeLinecap="round" /> : null}
          <Path d="M16 40 Q31 34 46 40 L52 96 Q31 100 10 96Z" fill={c.robe} />
          {c.over ? <Path d="M14 40 Q20 38 24 40 L22 96 L10 96Z M48 40 Q42 38 38 40 L40 96 L52 96Z" fill={c.over} /> : null}
          <Path d="M10 46 Q4 64 10 74" stroke={c.over ?? c.robe} strokeWidth={8} strokeLinecap="round" fill="none" />
          <Path d="M52 46 Q58 62 54 72" stroke={c.over ?? c.robe} strokeWidth={8} strokeLinecap="round" fill="none" />
          <Circle cx={31} cy={22} r={12} fill={c.skin} />
          {c.hijab ? <Path d="M17 26 Q16 6 31 6 Q46 6 45 26 Q45 40 31 40 Q17 40 17 26Z M21 24 Q22 34 31 34 Q40 34 41 24 Q40 14 31 14 Q22 14 21 24Z" fill={c.head} fillRule="evenodd" /> : (
            <>
              <Path d="M17 22 Q16 7 31 7 Q46 7 45 22 L48 40 Q40 32 44 22 Q31 15 18 22 Q22 32 14 40Z" fill={c.head} />
              {c.band ? <Rect x={18} y={11} width={26} height={4} rx={2} fill="#2A211B" /> : null}
            </>
          )}
          {kind === 'player' ? (
            <G>
              <Path d="M22 40 L18 96 M40 40 L44 96" stroke="#D6A43E" strokeWidth={3} />
              <Path d="M22 40 L18 96 M40 40 L44 96" stroke="#C9CCCE" strokeWidth={0.8} strokeDasharray="2 3" />
              {[52, 64, 76, 88].map((y, i) => <G key={y}>
                <Path d={`M${21.2 - i * 0.8} ${y - 2.4} l1.8 2.4 l-1.8 2.4 l-1.8 -2.4Z`} fill={i % 2 ? '#C9CCCE' : '#F0C85A'} />
                <Path d={`M${40.8 + i * 0.8} ${y - 2.4} l1.8 2.4 l-1.8 2.4 l-1.8 -2.4Z`} fill={i % 2 ? '#C9CCCE' : '#F0C85A'} />
              </G>)}
              <Path d="M10 95 L22 96 M40 96 L52 95" stroke="#D6A43E" strokeWidth={2.2} />
              <Path d="M20 39 Q31 44 42 39" stroke="#D6A43E" strokeWidth={2} fill="none" />
            </G>
          ) : null}
          <Circle cx={27} cy={23} r={1.6} fill={P.ink} />
          <Circle cx={35} cy={23} r={1.6} fill={P.ink} />
          {c.beard ? <Path d="M23 28 Q31 40 39 28 Q31 33 23 28Z" fill={kind === 'elder' ? '#E8E2D6' : '#3A2A20'} /> : <Path d="M27 29 Q31 32 35 29" stroke={P.ink} strokeWidth={1.4} fill="none" strokeLinecap="round" />}
        </Svg>
      </Animated.View>
    </View>
  );
}

/** Collected heritage motifs: rock strata from Al-Qarah and the palace arch. */
export function PatternArt({ kind, size = 60, color = P.terracotta, bg = P.cream }: { kind: PatternKey; size?: number; color?: string; bg?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 60 60">
      <Rect x={1} y={1} width={58} height={58} rx={12} fill={bg} stroke={color} strokeWidth={1.5} />
      {kind === 'rock' ? (
        <G>
          <Path d="M6 44 Q15 34 24 42 Q32 28 42 38 Q48 30 54 36" stroke={color} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Path d="M6 34 Q15 24 24 32 Q32 18 42 28 Q48 20 54 26" stroke={color} strokeWidth={2} fill="none" opacity={0.7} strokeLinecap="round" />
          <Path d="M6 24 Q15 14 24 22 Q32 8 42 18 Q48 10 54 16" stroke={color} strokeWidth={1.4} fill="none" opacity={0.45} strokeLinecap="round" />
          <Circle cx={30} cy={51} r={2.4} fill={color} />
        </G>
      ) : (
        <G>
          <Path d="M10 52 V30 Q10 12 30 10 Q50 12 50 30 V52" stroke={color} strokeWidth={3} fill="none" />
          <Path d="M18 52 V32 Q18 20 30 18 Q42 20 42 32 V52" stroke={color} strokeWidth={1.6} fill="none" opacity={0.6} />
          <Path d="M26 32 L30 26 L34 32 L30 38Z" fill={color} />
        </G>
      )}
    </Svg>
  );
}

const STYLE: Record<PackagingStyle, { glass: string; liquid: [string, string]; cap: string; label: string; ink: string; band: string; w: number; h: number }> = {
  heritage: { glass: 'rgba(185,119,47,0.42)', liquid: ['#4A1A08', '#2A0C02'], cap: '#9C6B3E', label: '#F1E3C2', ink: P.dateDark, band: '#2F5E3E', w: 0.78, h: 1 },
  modern: { glass: 'rgba(232,238,232,0.28)', liquid: ['#4A1A08', '#2A0C02'], cap: '#C9A24E', label: '#F5ECD9', ink: '#26201B', band: '#C9A24E', w: 0.62, h: 1.12 },
  gift: { glass: 'rgba(58,30,22,0.62)', liquid: ['#4A1A08', '#2A0C02'], cap: '#B8913F', label: '#2A1A14', ink: '#F2D9A0', band: '#7E2431', w: 0.92, h: 0.9 },
};

/** Premium syrup bottle — three distinct packaging styles with native Arabic label text. */
export function SyrupBottle({ style = 'heritage', motif = 'none', size = 160, fill = 1, sealed = true, testID, embroidery = null }: { style?: PackagingStyle; motif?: DesignMotif; size?: number; fill?: number; sealed?: boolean; testID?: string; embroidery?: BishtDesign | null }) {
  const emb = embroidery ? BISHT_DESIGNS.find((d) => d.key === embroidery) : undefined;
  const s = STYLE[style];
  const W = size * s.w;
  const H = size * 1.5 * s.h;
  const lvl = Math.max(0, Math.min(1, fill));
  const bodyTop = 34;
  const liqTop = bodyTop + (1 - lvl) * 104;
  const body =
    style === 'modern'
      ? 'M30 14 H50 V30 Q50 36 58 40 Q66 44 66 54 V136 Q66 146 56 146 H24 Q14 146 14 136 V54 Q14 44 22 40 Q30 36 30 30Z'
      : style === 'gift'
      ? 'M28 18 H52 V28 Q74 34 74 62 V132 Q74 148 58 148 H22 Q6 148 6 132 V62 Q6 34 28 28Z'
      : 'M32 12 H48 V30 Q70 40 70 70 V134 Q70 148 56 148 H24 Q10 148 10 134 V70 Q10 40 32 30Z';
  const showRock = motif === 'rock' || motif === 'both';
  const showArch = motif === 'arch' || motif === 'both';
  const id = `g${style}`;
  return (
    <View testID={testID ?? `bottle-${style}`} style={{ width: W, height: H }}>
      <Svg width={W} height={H} viewBox="0 0 80 152" preserveAspectRatio="none">
        <Defs>
          <ClipPath id={`${id}body`}><Path d={body} /></ClipPath>
          <LinearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={s.liquid[0]} />
            <Stop offset="1" stopColor={s.liquid[1]} />
          </LinearGradient>
          <LinearGradient id={`${id}h`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.55" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Ellipse cx={40} cy={149} rx={30} ry={3} fill="#000" opacity={0.18} />
        <Path d={body} fill={s.glass} stroke="rgba(80,50,30,0.35)" strokeWidth={1} />
        {lvl > 0 ? (
          <G>
            <Rect x={8} y={liqTop} width={64} height={150 - liqTop} fill={`url(#${id}l)`} clipPath={`url(#${id}body)`} opacity={0.96} rx={10} />
          </G>
        ) : null}
        <Path d={body} fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth={1.4} />
        <Rect x={style === 'gift' ? 12 : 18} y={56} width={6} height={74} rx={3} fill={`url(#${id}h)`} />
        <Rect x={58} y={64} width={2.5} height={50} rx={1.2} fill="#FFFFFF" opacity={0.25} />
        {emb ? (
          <G clipPath={`url(#${id}body)`} testID={`bottle-embroidery-${emb.key}`}>
            <Rect x={0} y={44} width={80} height={9} fill={emb.cloth} opacity={0.92} />
            <Path d={embroideryPath(0, 44, 80, 9)} stroke={emb.color} strokeWidth={1.3} fill="none" />
            <Rect x={0} y={44} width={80} height={1.2} fill={emb.color} />
            <Rect x={0} y={51.8} width={80} height={1.2} fill={emb.color} />
          </G>
        ) : null}
        {sealed ? (
          style === 'gift' ? (
            <G>
              <Rect x={24} y={6} width={32} height={16} rx={4} fill={s.cap} />
              <Path d="M24 10 H56 M24 16 H56" stroke="#8C6A2A" strokeWidth={1} />
              <Path d="M40 24 Q26 18 26 28 Q34 30 40 26 Q46 30 54 28 Q54 18 40 24Z" fill={s.band} />
            </G>
          ) : style === 'modern' ? (
            <Rect x={28} y={2} width={24} height={16} rx={3} fill={s.cap} />
          ) : (
            <G>
              <Rect x={30} y={2} width={20} height={14} rx={3} fill={s.cap} />
              <Path d="M30 12 Q40 20 50 12" stroke="#7A5530" strokeWidth={1.5} fill="none" />
              <Path d="M50 12 L56 24 M50 12 L58 18" stroke="#7A5530" strokeWidth={1.2} />
            </G>
          )
        ) : null}
      </Svg>
      {lvl >= 0.9 ? (
        <View style={[st.label, { backgroundColor: s.label, borderColor: s.band, top: H * 0.42, left: W * 0.14, right: W * 0.14, borderRadius: style === 'modern' ? 4 : 10, borderWidth: style === 'gift' ? 1.5 : 1 }]}>
          {style === 'heritage' ? <View style={[st.bandStrip, { backgroundColor: s.band }]} /> : null}
          <Text numberOfLines={1} adjustsFontSizeToFit style={[st.labelMain, { color: s.ink, fontSize: Math.max(10, size * 0.11) }]}>دبس التمر</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[st.labelSub, { color: style === 'gift' ? s.band : P.terracotta, fontSize: Math.max(8, size * 0.065) }]}>هجر · الأحساء</Text>
          {motif !== 'none' ? (
            <View style={st.motifRow}>
              {showRock ? <PatternArt kind="rock" size={Math.max(12, size * 0.1)} color={s.ink} bg={s.label} /> : null}
              {showArch ? <PatternArt kind="arch" size={Math.max(12, size * 0.1)} color={s.ink} bg={s.label} /> : null}
            </View>
          ) : null}
          {style === 'modern' ? <View style={[st.goldLine, { backgroundColor: s.band }]} /> : null}
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  shadow: { position: 'absolute', bottom: 0, height: 8, borderRadius: 8, backgroundColor: 'rgba(40,24,12,0.22)' },
  pointer: { position: 'absolute' },
  burst: { position: 'absolute', alignSelf: 'center' },
  label: { position: 'absolute', alignItems: 'center', paddingVertical: 4, paddingHorizontal: 2, overflow: 'hidden' },
  bandStrip: { position: 'absolute', top: 0, left: 0, right: 0, height: 3 },
  labelMain: { fontFamily: 'IBMPlexSansArabic_700Bold', textAlign: 'center', writingDirection: 'rtl', lineHeight: undefined },
  labelSub: { fontFamily: 'IBMPlexSansArabic_600SemiBold', textAlign: 'center', writingDirection: 'rtl' },
  motifRow: { flexDirection: 'row-reverse', gap: 3, marginTop: 1 },
  goldLine: { height: 1.5, width: '60%', marginTop: 2 },
});

/** Zig-zag + diamond stitch row inspired (loosely) by embroidered garment edging. Fictional, not a copy. */
function embroideryPath(x: number, y: number, w: number, h: number) {
  const step = h * 1.1;
  let d = '';
  for (let i = 0, cx = x; cx < x + w; i++, cx += step) {
    const m = y + h / 2;
    d += `M${cx} ${m} L${cx + step / 2} ${y + h * 0.2} L${cx + step} ${m} L${cx + step / 2} ${y + h * 0.8}Z `;
  }
  return d;
}

/** A standalone embroidered strip. */
export function EmbroideryArt({ design, width = 120, height = 18 }: { design: BishtDesign; width?: number; height?: number }) {
  const d = BISHT_DESIGNS.find((x) => x.key === design) ?? BISHT_DESIGNS[0];
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} testID={`embroidery-${design}`}>
      <Rect x={0} y={0} width={width} height={height} rx={4} fill={d.cloth} />
      <Rect x={0} y={1} width={width} height={1.6} fill={d.color} />
      <Rect x={0} y={height - 2.6} width={width} height={1.6} fill={d.color} />
      <Path d={embroideryPath(2, 3, width - 4, height - 6)} stroke={d.color} strokeWidth={1.4} fill="none" />
    </Svg>
  );
}

export type BishtSpot = 'collar' | 'front' | 'sleeve';
/** Fictional bisht (cloak) with embroidered edging; spots glow until inspected. */
export function BishtArt({ design = 'gold', size = 200, inspected = [], focus }: { design?: BishtDesign; size?: number; inspected?: BishtSpot[]; focus?: BishtSpot | null }) {
  const d = BISHT_DESIGNS.find((x) => x.key === design) ?? BISHT_DESIGNS[0];
  const cloak = design === 'gold' ? '#3A2F25' : design === 'palm' ? '#5C4A36' : '#8A6A48';
  const glow = (k: BishtSpot) => (inspected.includes(k) ? 0 : 0.5);
  const hl = (k: BishtSpot) => (focus === k ? 3 : 1.6);
  return (
    <Svg width={size} height={size * 1.1} viewBox="0 0 200 220" testID="bisht-garment">
      <Path d="M100 10 L58 22 L18 70 L8 150 L36 156 L44 92 L40 210 L160 210 L156 92 L164 156 L192 150 L182 70 L142 22Z" fill={cloak} />
      <Path d="M100 10 L58 22 L44 92 L40 210 L96 210 L96 40Z" fill="#000" opacity={0.08} />
      <Path d="M76 18 Q100 46 124 18" stroke={d.color} strokeWidth={6 * hl('collar') / 1.6} fill="none" />
      <Path d="M86 22 L96 210 M114 22 L104 210" stroke={d.color} strokeWidth={4 * hl('front') / 1.6} fill="none" />
      <Path d="M88 40 l-5 6 l5 6 l5 -6Z M90 80 l-5 6 l5 6 l5 -6Z M92 120 l-5 6 l5 6 l5 -6Z M112 40 l-5 6 l5 6 l5 -6Z M110 80 l-5 6 l5 6 l5 -6Z M108 120 l-5 6 l5 6 l5 -6Z" fill={d.color} />
      <Path d="M8 150 L36 156 M164 156 L192 150" stroke={d.color} strokeWidth={6 * hl('sleeve') / 1.6} />
      <Path d="M12 140 L34 145 M166 145 L188 140" stroke={d.color} strokeWidth={1.5} strokeDasharray="3 2" />
      <Circle cx={100} cy={30} r={14} fill="#F5D27A" opacity={glow('collar')} />
      <Circle cx={100} cy={110} r={14} fill="#F5D27A" opacity={glow('front')} />
      <Circle cx={22} cy={148} r={14} fill="#F5D27A" opacity={glow('sleeve')} />
    </Svg>
  );
}
