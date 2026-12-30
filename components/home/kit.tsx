import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, TextProps, TextStyle, View, ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { StageInfo } from '@/constants/content';
import { ScreenModeSetting } from '@/constants/prefs';

/** Title-screen palette: palm-shade green, khalal-date yellow, white. */
export const C = { ground: '#0E1F16', deep: '#08160E', yellow: '#F2C230', ink: '#14110A', white: '#FFFFFF', soft: '#D5DDD7', line: '#3B5244', off: '#2A3D32', panel: '#16291F', raised: '#20382B', bad: '#FF9B87', good: '#A9D96C' };
export const shade = (a: number) => `rgba(8,22,14,${a})`;
const FONT = { regular: 'Changa_400Regular', semi: 'Changa_600SemiBold', black: 'Changa_800ExtraBold' };
export const ar = (n: number) => n.toLocaleString('ar-SA');

export const LANDSCAPE = require('@/assets/images/home-game-landscape.jpg');
export const ART_LABEL = 'سعود وسارة ونخول يرحبون بك في الأحساء';

export type HomeStage = { info: StageInfo; index: number; done: boolean; locked: boolean };
export type HomeProps = {
  stages: HomeStage[];
  current: number;
  points: number;
  hasSave: boolean;
  onContinue: () => void;
  onNew: () => void;
  onStage: (s: HomeStage) => void;
  onHowTo: () => void;
  onSettings: () => void;
  onCredits: () => void;
  go: (path: string) => void;
  playstation: boolean;
  pad: boolean;
  setMode: (m: ScreenModeSetting) => void;
};

export function X({ w = 'regular', style, ...rest }: TextProps & { w?: keyof typeof FONT; style?: StyleProp<TextStyle> }) {
  return <Text {...rest} style={[{ fontFamily: FONT[w], color: C.white, textAlign: 'right', writingDirection: 'rtl' }, style]} />;
}

type FeatherName = keyof typeof Feather.glyphMap;
export function Btn({ label, onPress, testID, icon, primary, size = 20, disabled, style, onFocus }: {
  label: string; onPress: () => void; testID?: string; icon?: FeatherName; primary?: boolean; size?: number; disabled?: boolean; style?: StyleProp<ViewStyle>; onFocus?: () => void;
}) {
  const fg = primary ? C.ink : C.white;
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} onFocus={onFocus}
    style={({ pressed }) => [k.btn, { backgroundColor: primary ? C.yellow : C.ground, borderColor: primary ? C.yellow : C.white, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }, style]}>
    <X w={primary ? 'black' : 'semi'} style={{ color: fg, fontSize: size, lineHeight: size * 1.5, textAlign: 'center' }}>{label}</X>
    {icon ? <Feather name={icon} size={size} color={fg} style={icon === 'play' ? { transform: [{ scaleX: -1 }] } : undefined} /> : null}
  </Pressable>;
}

export function IconTile({ icon, label, onPress, testID, size = 52 }: { icon: FeatherName; label: string; onPress: () => void; testID?: string; size?: number }) {
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [k.tile, { width: size, height: size, opacity: pressed ? 0.7 : 1 }]}>
    <Feather name={icon} size={size * 0.46} color={C.white} />
  </Pressable>;
}

export function DateIcon({ size = 22, color = C.white }: { size?: number; color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M12 7c3 0 5 3 5 7s-2 7-5 7-5-3-5-7 2-7 5-7z" fill={color} /><Path d="M12 7V3M12 4l4-1" stroke={color} strokeWidth={2} fill="none" /></Svg>;
}

/** ✕ ○ □ △ drawn as on the controller. */
export function PadGlyph({ kind, size, color = C.white }: { kind: 'cross' | 'circle' | 'square' | 'triangle'; size: number; color?: string }) {
  const p = { stroke: color, strokeWidth: 2.4, fill: 'none' };
  return <Svg width={size} height={size} viewBox="0 0 28 28">
    <Circle cx={14} cy={14} r={12.5} stroke={color} strokeWidth={1.6} fill="none" />
    {kind === 'circle' ? <Circle cx={14} cy={14} r={5} {...p} /> : <Path {...p} d={{ cross: 'M9.5 9.5l9 9M18.5 9.5l-9 9', square: 'M9.5 9.5h9v9h-9z', triangle: 'M14 8.5l5.5 9.5h-11z' }[kind]} />}
  </Svg>;
}

/** Laptop / PlayStation switch shown on both laptop layouts, so the choice is never hidden in settings. */
export function ModeSwitch({ playstation, setMode, size = 16 }: { playstation: boolean; setMode: (m: ScreenModeSetting) => void; size?: number }) {
  return <View style={k.modes} accessibilityLabel="وضع الشاشة">
    {([['laptop', 'لابتوب', !playstation], ['playstation', 'بلايستيشن', playstation]] as const).map(([mode, label, on]) =>
      <Pressable key={mode} testID={`mode-${mode}`} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`وضع ${label}`} onPress={() => setMode(mode)}
        style={{ minHeight: Math.max(44, size * 2.3), paddingHorizontal: size, justifyContent: 'center', backgroundColor: on ? C.white : 'transparent' }}>
        <X w={on ? 'black' : 'regular'} style={{ fontSize: size, lineHeight: size * 1.5, color: on ? C.ground : C.white }}>{label}</X>
      </Pressable>)}
  </View>;
}

const k = StyleSheet.create({
  btn: { minHeight: 56, paddingHorizontal: 26, borderWidth: 2, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 10 },
  tile: { backgroundColor: C.ground, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  modes: { flexDirection: 'row-reverse', backgroundColor: C.ground, borderWidth: 1, borderColor: C.line },
});
