import React, { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { palette as P } from '@/constants/colors';

/** Illustrated interiors of قصر إبراهيم, drawn after reference photographs (whitewash, timber ceilings, arches). */
export type PalaceStop = 'courtyard' | 'corridor' | 'room';
export const VB_W = 360;
export const VB_H = 260;

const WHITE = '#FBF7EE';
const SHADE = '#E9E1D2';
const SHADE2 = '#D6CBB7';
const WOOD = '#8A5530';
const WOOD_D = '#5E3820';
const WOOD_L = '#B97A45';
const SKY = '#CFE2EA';
const FLOOR = '#E4D3B4';

function Lantern({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <G>
      <Line x1={x} y1={y - 26 * s} x2={x} y2={y} stroke={WOOD_D} strokeWidth={1.2} />
      <Path d={`M${x - 6 * s} ${y} H${x + 6 * s} L${x + 8 * s} ${y + 6 * s} V${y + 16 * s} L${x + 5 * s} ${y + 20 * s} H${x - 5 * s} L${x - 8 * s} ${y + 16 * s} V${y + 6 * s}Z`} fill={WOOD_D} />
      <Rect x={x - 5 * s} y={y + 7 * s} width={10 * s} height={8 * s} fill={P.gold} opacity={0.9} />
      <Circle cx={x} cy={y + 11 * s} r={14 * s} fill={P.gold} opacity={0.12} />
    </G>
  );
}

function Rafters({ x, y, w, h, n }: { x: number; y: number; w: number; h: number; n: number }) {
  return (
    <G>
      <Rect x={x} y={y} width={w} height={h} fill={WOOD} />
      {Array.from({ length: n }).map((_, i) => (
        <Rect key={i} x={x} y={y + (i * h) / n} width={w} height={h / n / 2} fill={i % 2 ? WOOD_L : WOOD_D} opacity={0.75} />
      ))}
    </G>
  );
}

function Courtyard() {
  const arch = (x: number) => `M${x} 112 V72 A32 32 0 0 1 ${x + 64} 72 V112Z`;
  return (
    <G>
      <Rect x={0} y={0} width={VB_W} height={VB_H} fill={SKY} />
      <Rect x={18} y={22} width={324} height={238} fill={WHITE} />
      {[34, 148, 262].map((x) => (
        <G key={x}>
          <Path d={arch(x)} fill={SHADE} />
          <Path d={`M${x + 4} 74 A28 20 0 0 1 ${x + 60} 74 V86 H${x + 4}Z`} fill={WOOD_L} />
          {[0, 1, 2, 3].map((i) => (
            <Line key={i} x1={x + 6} y1={76 + i * 3} x2={x + 58} y2={76 + i * 3} stroke={WOOD_D} strokeWidth={1} />
          ))}
          <Path d={`M${x + 22} 112 V100 A10 10 0 0 1 ${x + 42} 100 V112Z`} fill={WOOD} />
        </G>
      ))}
      <Rect x={18} y={112} width={324} height={14} fill={WHITE} />
      <Rect x={130} y={126} width={100} height={8} fill={WOOD} />
      <Path d="M138 260 V176 A42 42 0 0 1 222 176 V260Z" fill={SHADE2} />
      <Path d="M152 260 V186 A28 28 0 0 1 208 186 V260Z" fill="#B9AD98" />
      <Lantern x={180} y={150} s={0.8} />
      {/* double stairs */}
      <Path d="M18 260 V214 L122 132 H134 V260Z" fill={SHADE} />
      <Path d="M342 260 V214 L238 132 H226 V260Z" fill={SHADE} />
      {Array.from({ length: 8 }).map((_, i) => (
        <G key={i}>
          <Line x1={30 + i * 12} y1={205 - i * 9.5} x2={36 + i * 12} y2={205 - i * 9.5} stroke={SHADE2} strokeWidth={2} />
          <Line x1={330 - i * 12} y1={205 - i * 9.5} x2={324 - i * 12} y2={205 - i * 9.5} stroke={SHADE2} strokeWidth={2} />
        </G>
      ))}
      {[30, 70, 290, 314].map((x, i) => (
        <Path key={x} d={`M${x} 260 V${236 - (i % 2) * 6} A10 10 0 0 1 ${x + 20} ${236 - (i % 2) * 6} V260Z`} fill={SHADE2} />
      ))}
      <Path d="M150 260 L160 220 H200 L210 260Z" fill={FLOOR} opacity={0.7} />
    </G>
  );
}

function Corridor() {
  const arches = Array.from({ length: 6 }).map((_, i) => 1 - i * 0.15);
  return (
    <G>
      <Rect x={0} y={0} width={VB_W} height={VB_H} fill={WHITE} />
      <Path d="M0 0 H360 L250 120 H110Z" fill={WOOD} />
      {Array.from({ length: 11 }).map((_, i) => (
        <Line key={i} x1={i * 36} y1={0} x2={110 + i * 14} y2={120} stroke={i % 2 ? WOOD_L : WOOD_D} strokeWidth={3} />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <Line key={'h' + i} x1={30 + i * 25} y1={30 + i * 25} x2={330 - i * 25} y2={30 + i * 25} stroke={WOOD_D} strokeWidth={2} opacity={0.6} />
      ))}
      <Path d="M0 260 L110 170 H250 L360 260Z" fill={FLOOR} />
      <Path d="M150 170 L120 260 M210 170 L240 260" stroke={SHADE2} strokeWidth={1} />
      {arches.slice().reverse().map((s, j) => {
        const i = arches.length - 1 - j;
        const w = 330 * s;
        const x0 = 180 - w / 2;
        const x1 = 180 + w / 2;
        const bottom = 170 + 90 * s;
        const spring = bottom - 120 * s;
        const r = w / 2;
        return (
          <G key={i}>
            <Path d={`M${x0} ${bottom} V${spring} A${r} ${r * 0.62} 0 0 1 ${x1} ${spring} V${bottom}`} stroke={SHADE2} strokeWidth={18 * s + 2} fill="none" />
            <Path d={`M${x0} ${bottom} V${spring} A${r} ${r * 0.62} 0 0 1 ${x1} ${spring} V${bottom}`} stroke={WHITE} strokeWidth={16 * s} fill="none" />
            <Rect x={x0 - 9 * s} y={spring} width={18 * s} height={bottom - spring} fill={WHITE} />
            <Rect x={x0 - 11 * s} y={bottom - 6 * s} width={22 * s} height={6 * s} fill={SHADE} />
            <Rect x={x1 - 9 * s} y={spring} width={18 * s} height={bottom - spring} fill={WHITE} />
            <Rect x={x1 - 11 * s} y={bottom - 6 * s} width={22 * s} height={6 * s} fill={SHADE} />
          </G>
        );
      })}
      <Rect x={170} y={150} width={20} height={20} fill={WOOD} opacity={0.6} />
      <Lantern x={180} y={56} s={1.1} />
      <Lantern x={180} y={110} s={0.55} />
    </G>
  );
}

function Window({ x }: { x: number }) {
  return (
    <G>
      <Path d={`M${x - 6} 236 V140 A42 42 0 0 1 ${x + 90} 140 V236Z`} fill={SHADE} />
      <Path d={`M${x} 140 A36 36 0 0 1 ${x + 84} 140Z`} fill="#D8E6D0" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const a = Math.PI - (i * Math.PI) / 6;
        return <Line key={i} x1={x + 42} y1={140} x2={x + 42 + Math.cos(a) * 40} y2={140 - Math.sin(a) * 34} stroke={WOOD_D} strokeWidth={2} />;
      })}
      <Path d={`M${x} 140 A42 34 0 0 1 ${x + 84} 140`} stroke={WOOD_D} strokeWidth={3} fill="none" />
      <Rect x={x} y={140} width={84} height={90} fill={WOOD} />
      <Line x1={x + 42} y1={140} x2={x + 42} y2={230} stroke={WOOD_D} strokeWidth={2} />
      {[0, 1].map((c) => [0, 1, 2].map((r) => <Rect key={`${c}${r}`} x={x + 6 + c * 42} y={146 + r * 28} width={30} height={22} rx={2} fill="none" stroke={WOOD_D} strokeWidth={1.5} />))}
      <Circle cx={x + 38} cy={186} r={2} fill={P.gold} />
      <Circle cx={x + 46} cy={186} r={2} fill={P.gold} />
    </G>
  );
}

function Room() {
  return (
    <G>
      <Rect x={0} y={0} width={VB_W} height={VB_H} fill={WHITE} />
      <Path d="M300 80 L360 50 V260 H300Z" fill={SHADE} />
      <Path d="M314 230 V140 A16 16 0 0 1 346 132 V222Z" fill={SHADE2} />
      <Rafters x={0} y={0} w={360} h={80} n={7} />
      <Rect x={0} y={78} width={360} height={4} fill={WOOD_D} />
      {[80, 230].map((x) => (
        <Rect key={x} x={x} y={82} width={26} height={30} fill={SHADE} />
      ))}
      <Rect x={150} y={118} width={44} height={36} fill={SHADE} />
      <Window x={48} />
      <Window x={196} />
      <Rect x={0} y={236} width={360} height={24} fill={FLOOR} />
      <Lantern x={118} y={78} s={1.2} />
    </G>
  );
}

const HOT: Record<PalaceStop, { x: number; y: number; w: number; h: number }> = {
  courtyard: { x: 30, y: 36, w: 300, h: 80 },
  corridor: { x: 70, y: 4, w: 220, h: 70 },
  room: { x: 44, y: 98, w: 252, h: 136 },
};

function Pulse({ active }: { active: boolean }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    const nd = Platform.OS !== 'web';
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: 700, useNativeDriver: nd }),
        Animated.timing(a, { toValue: 0, duration: 700, useNativeDriver: nd }),
      ]),
      { iterations: 8 },
    );
    loop.start();
    return () => loop.stop();
  }, [a, active]);
  if (!active) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 18, borderWidth: 3, borderColor: P.gold, borderStyle: 'dashed', opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }) }}
    />
  );
}

export function PalaceScene({
  stop,
  width,
  hotspotActive,
  solved,
  onHotspot,
  hotspotLabel,
  children,
}: {
  stop: PalaceStop;
  width: number;
  hotspotActive: boolean;
  solved: boolean;
  onHotspot: () => void;
  hotspotLabel: string;
  children?: React.ReactNode;
}) {
  const k = width / VB_W;
  const h = VB_H * k;
  const hs = HOT[stop];
  return (
    <View style={{ width, height: h, borderRadius: 26, overflow: 'hidden', backgroundColor: WHITE, borderWidth: 1, borderColor: P.dune }}>
      <Svg width={width} height={h} viewBox={`0 0 ${VB_W} ${VB_H}`}>
        {stop === 'courtyard' ? <Courtyard /> : stop === 'corridor' ? <Corridor /> : <Room />}
      </Svg>
      <Pressable
        testID={`palace-hotspot-${stop}`}
        accessibilityRole="button"
        accessibilityLabel={hotspotLabel}
        disabled={!hotspotActive}
        onPress={onHotspot}
        style={{ position: 'absolute', left: hs.x * k, top: hs.y * k, width: hs.w * k, height: hs.h * k, borderRadius: 18, backgroundColor: solved ? 'rgba(61,90,42,0.12)' : 'transparent' }}
      >
        <Pulse active={hotspotActive} />
      </Pressable>
      {children}
    </View>
  );
}

/** الجد — grandfather in white thobe, dark bisht and ghutra, with a cane */
export function Grandpa({ size = 110 }: { size?: number }) {
  return (
    <Svg width={size * 0.62} height={size} viewBox="0 0 62 100">
      <Ellipse cx={31} cy={97} rx={18} ry={3} fill="rgba(58,38,24,0.18)" />
      <Path d="M18 38 Q31 32 44 38 L47 94 H15Z" fill="#FFFDF8" stroke={SHADE2} strokeWidth={0.8} />
      <Path d="M14 36 Q20 32 26 36 L22 94 H10Z" fill="#2E2620" />
      <Path d="M48 36 Q42 32 36 36 L40 94 H52Z" fill="#2E2620" />
      <Path d="M14 36 L10 94 M48 36 L52 94" stroke={P.gold} strokeWidth={1.2} />
      <Line x1={52} y1={50} x2={56} y2={96} stroke={WOOD_D} strokeWidth={2.4} strokeLinecap="round" />
      <Path d="M48 52 Q53 50 53 54" stroke="#E8C9A4" strokeWidth={4} strokeLinecap="round" fill="none" />
      <Ellipse cx={31} cy={20} rx={9} ry={11} fill="#E8C9A4" />
      <Path d="M23 23 Q31 40 39 23 Q35 27 31 27 Q27 27 23 23Z" fill="#F1EFEA" />
      <Path d="M27 16 h3 M33 16 h3" stroke={P.ink} strokeWidth={1.4} strokeLinecap="round" />
      <Path d="M28 22 Q31 24 34 22" stroke={P.ink} strokeWidth={1} fill="none" />
      <Path d="M19 18 Q20 5 31 5 Q42 5 43 18 L46 40 Q40 34 39 22 Q31 12 23 22 Q22 34 16 40Z" fill="#FFFFFF" stroke={SHADE2} strokeWidth={0.8} />
      <Path d="M21 10 Q31 4 41 10" stroke="#1F1A16" strokeWidth={3} fill="none" strokeLinecap="round" />
    </Svg>
  );
}
