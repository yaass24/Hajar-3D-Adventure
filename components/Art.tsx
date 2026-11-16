import React, { useEffect, useRef } from 'react';
import { Animated, Image, Platform, Text, View } from 'react-native';

const REF_JAR = require('@/assets/images/reference-jar.png');
import Svg, { Circle, Ellipse, G, Path, Rect, Line } from 'react-native-svg';
import { palette as P } from '@/constants/colors';
import { HeritageKey, PackageKey, PACKAGES, PRODUCTS, ProductKey } from '@/constants/content';
const PRODUCT_NAMES = Object.fromEntries(Object.entries(PRODUCTS).map(([k, v]) => [k, v.name])) as Record<ProductKey, string>;
const PACKAGE_NAMES = Object.fromEntries(PACKAGES.map((p) => [p.key, p.name])) as Record<PackageKey, string>;

export type Mood = 'happy' | 'cheer' | 'think' | 'surprised';

/** نخول — the palm companion. Walking is enabled only by focused, motion-aware callers. */
export function Mascot({ size = 120, mood = 'happy', still, walking = false }: { size?: number; mood?: Mood; still?: boolean; walking?: boolean }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still && !walking) {
      a.setValue(0);
      return;
    }
    const nd = Platform.OS !== 'web' && !walking;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: walking ? 340 : 1700, useNativeDriver: nd }),
        Animated.timing(a, { toValue: 0, duration: walking ? 340 : 1700, useNativeDriver: nd }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [a, still, walking]);
  const rot = a.interpolate({ inputRange: [0, 1], outputRange: ['-2deg', '2deg'] });
  const ty = a.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.025] });
  return (
    <Animated.View style={{ transform: [{ translateY: ty }, { rotate: rot }] }}>
    <Svg width={size} height={size * 1.15} viewBox="0 0 120 138">
      {/* fronds */}
      <G>
        <Path d="M60 34 C40 10 14 14 4 30 C24 24 40 28 58 40Z" fill={P.palm} />
        <Path d="M60 34 C80 10 106 14 116 30 C96 24 80 28 62 40Z" fill={P.palm} />
        <Path d="M60 32 C50 6 30 0 18 6 C36 10 48 20 58 38Z" fill={P.palmLight} />
        <Path d="M60 32 C70 6 90 0 102 6 C84 10 72 20 62 38Z" fill={P.palmLight} />
        <Path d="M60 30 C58 12 62 4 66 0 C66 14 64 24 62 36Z" fill={P.leaf} />
        {mood === 'cheer' ? (
          <>
            <Path d="M58 40 C36 40 18 52 10 66 C28 56 44 52 58 48Z" fill={P.palm} />
            <Path d="M62 40 C84 40 102 52 110 66 C92 56 76 52 62 48Z" fill={P.palm} />
          </>
        ) : (
          <>
            <Path d="M58 40 C40 46 26 62 22 78 C34 64 46 56 58 50Z" fill={P.palm} />
            <Path d="M62 40 C80 46 94 62 98 78 C86 64 74 56 62 50Z" fill={P.palm} />
          </>
        )}
      </G>
      {/* date clusters */}
      <Circle cx={44} cy={50} r={5} fill={P.dateRipe} />
      <Circle cx={39} cy={55} r={4.5} fill={P.dateRipe} />
      <Circle cx={76} cy={50} r={5} fill={P.dateRipe} />
      <Circle cx={81} cy={55} r={4.5} fill={P.dateRipe} />
      {/* trunk body */}
      <Path d="M38 52 Q60 40 82 52 L86 122 Q60 134 34 122Z" fill={P.terracotta} />
      <Path d="M38 70 Q60 64 84 70 M37 88 Q60 82 85 88 M35 106 Q60 100 86 106" stroke={P.terracottaDeep} strokeWidth={2.5} fill="none" strokeLinecap="round" />
      <Path d="M44 56 Q42 90 42 118" stroke={P.gold} strokeWidth={3} opacity={0.35} fill="none" strokeLinecap="round" />
      {/* face */}
      <Ellipse cx={60} cy={80} rx={20} ry={17} fill={P.cream} />
      {mood === 'think' ? (
        <>
          <Path d="M49 77 h7 M64 77 h7" stroke={P.ink} strokeWidth={3} strokeLinecap="round" />
          <Path d="M54 89 Q60 87 66 89" stroke={P.ink} strokeWidth={2.5} fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <Circle cx={52} cy={77} r={3.4} fill={P.ink} />
          <Circle cx={68} cy={77} r={3.4} fill={P.ink} />
          <Circle cx={53} cy={76} r={1.1} fill={P.cream} />
          <Circle cx={69} cy={76} r={1.1} fill={P.cream} />
          {mood === 'surprised' ? <Ellipse cx={60} cy={89} rx={4} ry={5} fill={P.dateRipe} stroke={P.ink} strokeWidth={2} /> : <Path d={mood === 'cheer' ? 'M51 85 Q60 96 69 85Z' : 'M53 86 Q60 92 67 86'} stroke={P.ink} strokeWidth={2.5} fill={mood === 'cheer' ? P.dateRipe : 'none'} strokeLinecap="round" />}
        </>
      )}
      {mood !== 'think' ? (
        <Path d="M48 70 q4 -3 8 0 M64 70 q4 -3 8 0" stroke={P.date} strokeWidth={2} fill="none" strokeLinecap="round" />
      ) : (
        <Path d="M48 71 l8 -2 M64 69 l8 2" stroke={P.date} strokeWidth={2} fill="none" strokeLinecap="round" />
      )}
      <Circle cx={45} cy={85} r={3.5} fill={P.terracotta} opacity={0.45} />
      <Circle cx={75} cy={85} r={3.5} fill={P.terracotta} opacity={0.45} />
      {/* feet */}
      {walking ? null : <>
        <Ellipse cx={46} cy={128} rx={9} ry={5} fill={P.date} />
        <Ellipse cx={74} cy={128} rx={9} ry={5} fill={P.date} />
      </>}
    </Svg>
    {walking ? [0, 1].map((foot) => (
      <Animated.View key={foot} pointerEvents="none" style={{
        position: 'absolute',
        width: size * 0.15,
        height: size / 12,
        borderRadius: size / 12,
        backgroundColor: P.date,
        left: size * (foot ? 65 / 120 : 37 / 120),
        top: size * (123 / 120),
        transform: [{ translateY: a.interpolate({ inputRange: [0, 0.5, 1], outputRange: foot ? [-size * 0.05, 0, -size * 0.05] : [0, -size * 0.05, 0] }) }],
      }} />
    )) : null}
    </Animated.View>
  );
}

export function DateBunch({ ripe, size = 54 }: { ripe: boolean; size?: number }) {
  const c1 = ripe ? P.dateRipe : P.unripe;
  const c2 = ripe ? P.date : P.unripeGreen;
  const dots = [
    [20, 14], [30, 14], [15, 24], [25, 24], [35, 24], [20, 34], [30, 34], [25, 43],
  ];
  return (
    <Svg width={size} height={size} viewBox="0 0 50 52">
      <Path d="M25 0 L25 10 M25 4 L14 12 M25 4 L36 12" stroke={P.gold} strokeWidth={2.4} strokeLinecap="round" />
      {dots.map(([x, y], i) => (
        <Ellipse key={i} cx={x} cy={y} rx={5.5} ry={6.6} fill={i % 2 ? c1 : c2} />
      ))}
      {dots.slice(0, 4).map(([x, y], i) => (
        <Ellipse key={'h' + i} cx={x - 1.8} cy={y - 2.4} rx={1.4} ry={2} fill={P.cream} opacity={0.5} />
      ))}
    </Svg>
  );
}

export function PalmTree({ width, height }: { width: number; height: number }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 300 380" preserveAspectRatio="xMidYMax meet">
      <Path d="M138 120 Q130 260 120 380 L180 380 Q168 260 162 120Z" fill={P.terracotta} />
      {[150, 180, 210, 240, 270, 300, 330, 360].map((y) => (
        <Path key={y} d={`M${126 + (y - 120) * -0.03} ${y} Q150 ${y - 10} ${176 - (y - 120) * -0.03} ${y}`} stroke={P.terracottaDeep} strokeWidth={4} fill="none" strokeLinecap="round" />
      ))}
      <Path d="M150 110 C110 50 40 50 6 92 C50 74 100 86 146 122Z" fill={P.palm} />
      <Path d="M150 110 C190 50 260 50 294 92 C250 74 200 86 154 122Z" fill={P.palm} />
      <Path d="M150 108 C130 40 80 10 40 20 C90 34 120 70 146 118Z" fill={P.palmLight} />
      <Path d="M150 108 C170 40 220 10 260 20 C210 34 180 70 154 118Z" fill={P.palmLight} />
      <Path d="M148 112 C100 120 50 160 34 210 C70 170 110 146 150 126Z" fill={P.palm} />
      <Path d="M152 112 C200 120 250 160 266 210 C230 170 190 146 150 126Z" fill={P.palm} />
      <Path d="M150 104 C146 60 154 20 166 4 C164 44 160 80 154 116Z" fill={P.leaf} />
    </Svg>
  );
}

export function Basket({ size = 120, fill = 0 }: { size?: number; fill?: number }) {
  const n = Math.min(fill, 6);
  return (
    <Svg width={size} height={size * 0.7} viewBox="0 0 120 84">
      <Path d="M20 30 Q60 -6 100 30" stroke={P.date} strokeWidth={5} fill="none" />
      {Array.from({ length: n * 2 }).map((_, i) => (
        <Ellipse key={i} cx={30 + ((i * 11) % 60)} cy={34 - Math.floor(i / 6) * 6} rx={6} ry={7} fill={i % 2 ? P.dateRipe : P.date} />
      ))}
      <Path d="M8 34 H112 L100 80 H20Z" fill={P.gold} />
      {[44, 54, 64, 74].map((y) => (
        <Line key={y} x1={10} y1={y} x2={110} y2={y} stroke={P.terracottaDeep} strokeWidth={2} opacity={0.5} />
      ))}
      {[30, 50, 70, 90].map((x) => (
        <Line key={x} x1={x} y1={36} x2={x - 2} y2={78} stroke={P.terracottaDeep} strokeWidth={2} opacity={0.35} />
      ))}
      <Rect x={6} y={30} width={108} height={7} rx={3.5} fill={P.terracotta} />
    </Svg>
  );
}

export function HeritageArt({ kind, size = 80 }: { kind: HeritageKey; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80">
      <Rect x={0} y={0} width={80} height={80} rx={18} fill={P.sky} />
      <Rect x={0} y={62} width={80} height={18} fill={P.dune} />
      {kind === 'dome' && (
        <G>
          <Rect x={16} y={42} width={48} height={24} fill={P.cream} stroke={P.dune} />
          <Path d="M18 44 Q40 4 62 44Z" fill={P.cream} stroke={P.dune} strokeWidth={1.5} />
          <Line x1={40} y1={12} x2={40} y2={4} stroke={P.gold} strokeWidth={2} />
          <Path d="M34 66 V56 Q40 48 46 56 V66Z" fill={P.date} />
        </G>
      )}
      {kind === 'arches' && (
        <G>
          <Rect x={6} y={30} width={68} height={36} fill={P.cream} stroke={P.dune} />
          {[10, 32, 54].map((x) => (
            <Path key={x} d={`M${x} 66 V48 Q${x + 8} 34 ${x + 16} 48 V66Z`} fill={P.terracotta} opacity={0.75} />
          ))}
        </G>
      )}
      {kind === 'tower' && (
        <G>
          <Rect x={4} y={44} width={72} height={22} fill={P.sandDeep} stroke={P.dune} />
          <Rect x={28} y={18} width={24} height={48} fill={P.sandDeep} stroke={P.dune} />
          {[28, 36, 44].map((x) => (
            <Rect key={x} x={x} y={12} width={6} height={7} fill={P.sandDeep} />
          ))}
          {[4, 14, 58, 68].map((x) => (
            <Rect key={x} x={x} y={39} width={6} height={6} fill={P.sandDeep} />
          ))}
          <Rect x={37} y={28} width={6} height={10} rx={3} fill={P.date} />
        </G>
      )}
    </Svg>
  );
}

export function ProductArt({ product, size = 70 }: { product: ProductKey; size?: number }) {
  if (product === 'syrup') {
    const h = size;
    const w = (h * 116) / 199;
    return (
      <View style={{ width: w, height: h, overflow: 'hidden' }}>
        <Image source={REF_JAR} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
        <View style={{ position: 'absolute', left: (w * 20) / 116, width: (w * 76) / 116, top: (h * 156) / 199, height: (h * 15) / 199, backgroundColor: '#F2E6CC', alignItems: 'center', justifyContent: 'center' }}>
          {h >= 120 ? <Text style={{ fontFamily: 'IBMPlexSansArabic_700Bold', fontSize: Math.max(8, h * 0.05), lineHeight: Math.max(11, h * 0.07), color: P.date }}>تمر الأحساء</Text> : null}
        </View>
      </View>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 70 70">
      {(product as string) === 'syrup' ? (
        <G>
          <Path d="M26 8 H44 V18 Q56 24 56 40 V60 Q56 66 50 66 H20 Q14 66 14 60 V40 Q14 24 26 18Z" fill={P.dateDark} />
          <Rect x={24} y={4} width={22} height={8} rx={3} fill={P.terracotta} />
          <Path d="M20 40 H50 V54 H20Z" fill={P.cream} />
          <Ellipse cx={35} cy={47} rx={6} ry={4} fill={P.dateRipe} />
        </G>
      ) : (
        <G>
          <Ellipse cx={35} cy={54} rx={28} ry={10} fill={P.terracotta} />
          <Path d="M10 46 Q14 22 35 20 Q56 22 60 46 Q35 58 10 46Z" fill={P.date} />
          <Path d="M20 36 Q35 30 50 36" stroke={P.dateDark} strokeWidth={2.5} fill="none" />
          <Path d="M24 44 Q35 40 46 44" stroke={P.dateDark} strokeWidth={2.5} fill="none" />
        </G>
      )}
    </Svg>
  );
}

export function PackageArt({ kind, size = 90 }: { kind: PackageKey; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 90 90">
      {kind === 'khoos' && (
        <G>
          <Path d="M24 30 Q45 2 66 30" stroke={P.date} strokeWidth={4} fill="none" />
          <Path d="M10 30 H80 L72 84 H18Z" fill={P.gold} />
          {[40, 52, 64, 76].map((y, i) => (
            <Path key={y} d={`M12 ${y} H78`} stroke={i % 2 ? P.palm : P.terracotta} strokeWidth={5} />
          ))}
          {[24, 38, 52, 66].map((x) => (
            <Line key={x} x1={x} y1={32} x2={x} y2={82} stroke={P.terracottaDeep} strokeWidth={1.5} opacity={0.4} />
          ))}
        </G>
      )}
      {kind === 'clay' && (
        <G>
          <Rect x={33} y={6} width={24} height={10} rx={3} fill={P.terracottaDeep} />
          <Path d="M34 14 H56 Q56 24 66 32 Q82 46 72 70 Q64 86 45 86 Q26 86 18 70 Q8 46 24 32 Q34 24 34 14Z" fill={P.terracotta} />
          <Path d="M18 50 H72" stroke={P.cream} strokeWidth={3} />
          {[24, 36, 48, 60].map((x) => (
            <Path key={x} d={`M${x} 56 l6 -6 l6 6`} stroke={P.cream} strokeWidth={2} fill="none" />
          ))}
        </G>
      )}
      {kind === 'door' && (
        <G>
          <Rect x={10} y={14} width={70} height={70} rx={6} fill={P.date} />
          <Rect x={10} y={8} width={70} height={14} rx={4} fill={P.dateDark} />
          <Rect x={18} y={28} width={54} height={50} rx={3} fill="none" stroke={P.gold} strokeWidth={2} />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => <Circle key={`${r}${c}`} cx={30 + c * 15} cy={40 + r * 13} r={3.2} fill={P.gold} />),
          )}
          <Line x1={45} y1={28} x2={45} y2={78} stroke={P.gold} strokeWidth={1.5} />
        </G>
      )}
    </Svg>
  );
}

/** Decorative dune band */
export function Dunes({ width, height = 80, color = P.dune }: { width: number; height?: number; color?: string }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 400 80" preserveAspectRatio="none">
      <Path d="M0 40 Q80 0 170 34 T400 26 V80 H0Z" fill={color} opacity={0.6} />
      <Path d="M0 60 Q120 30 240 56 T400 50 V80 H0Z" fill={color} />
    </Svg>
  );
}

/** Small cream line-art landmark glyphs for headers */
export function LandmarkIcon({ kind, size = 24, color = P.cream }: { kind: 'palm' | 'mountain' | 'fort' | 'arch'; size?: number; color?: string }) {
  const st = { stroke: color, strokeWidth: 1.8, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {kind === 'palm' && (
        <G>
          <Path d="M12 22 Q11 15 12 9" {...st} />
          <Path d="M12 9 Q7 5 3 8 M12 9 Q17 5 21 8 M12 9 Q9 3 5 3 M12 9 Q15 3 19 3 M12 9 Q8 9 5 13 M12 9 Q16 9 19 13" {...st} />
        </G>
      )}
      {kind === 'mountain' && <Path d="M2 20 L7 11 L10 14 L14 6 L22 20 Z M6 20 Q8 17 10 20 M13 20 Q15 16 17 20" {...st} />}
      {kind === 'fort' && <Path d="M3 21 V10 H6 V8 H8 V10 H10 V4 H14 V10 H16 V8 H18 V10 H21 V21 Z M10 21 V16 Q12 13 14 16 V21" {...st} />}
      {kind === 'arch' && <Path d="M3 21 V11 Q3 4 12 4 Q21 4 21 11 V21 M7 21 V12 Q7 8 12 8 Q17 8 17 12 V21 M11 21 V14 Q12 12 13 14 V21" {...st} />}
    </Svg>
  );
}

/** Shared packaged product: package art with a real Arabic product label on its front, plus a readable tag. */
export function PackagedProduct({ product, kind, size = 150, showTag = true }: { product: ProductKey; kind: PackageKey | null; size?: number; showTag?: boolean }) {
  const name = PRODUCT_NAMES[product];
  const fs = Math.max(13, size * 0.1);
  const labelTop = kind === 'khoos' ? 0.5 : kind === 'clay' ? 0.48 : 0.42;
  return (
    <View style={{ alignItems: 'center', gap: 8 }}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'flex-end' }}>
        {kind ? (
          <>
            <PackageArt kind={kind} size={size} />
            <View style={{ position: 'absolute', top: size * labelTop, left: size * 0.2, right: size * 0.2, backgroundColor: P.cream, borderRadius: 8, borderWidth: 2, borderColor: P.gold, paddingVertical: 2, alignItems: 'center' }}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: 'IBMPlexSansArabic_700Bold', fontSize: fs, lineHeight: fs * 1.45, color: P.dateDark, textAlign: 'center' }}>{name}</Text>
            </View>
            <View style={{ position: 'absolute', top: size * 0.04, right: -size * 0.04 }}>
              <ProductArt product={product} size={size * 0.34} />
            </View>
          </>
        ) : (
          <ProductArt product={product} size={size * 0.9} />
        )}
      </View>
      {showTag ? (
        <View style={{ backgroundColor: P.dateDark, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 4, alignItems: 'center' }}>
          <Text style={{ fontFamily: 'IBMPlexSansArabic_700Bold', fontSize: 15, lineHeight: 24, color: P.cream, textAlign: 'center' }}>{name}</Text>
          <Text style={{ fontFamily: 'IBMPlexSansArabic_600SemiBold', fontSize: 13, lineHeight: 20, color: P.gold, textAlign: 'center' }}>
            {kind ? `${PACKAGE_NAMES[kind]} · تمر الأحساء` : 'لم تختر التغليف بعد'}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
