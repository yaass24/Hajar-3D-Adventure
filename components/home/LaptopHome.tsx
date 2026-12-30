import React, { useRef } from 'react';
import { Image, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
type FeatherName = React.ComponentProps<typeof Feather>['name'];
import { ar, ART_LABEL, Btn, C, HomeProps, LANDSCAPE, ModeSwitch, shade, X } from './kit';

const LOGO = require('@/assets/images/web-icons/icon-512.png');
// Column spans of the stage gallery on a four-column grid (every row adds up to four).
/** A tidy grid: equal cards in rows of four; the closing pavilion spans two so the last row ends flush. */
const SPANS = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2];

function Link({ label, onPress, testID, size = 18 }: { label: string; onPress: () => void; testID?: string; size?: number }) {
  return <Pressable testID={testID} accessibilityRole="link" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
    {({ hovered }: { pressed: boolean; hovered?: boolean }) => <X style={{ fontSize: size, lineHeight: size * 1.6, textDecorationLine: hovered ? 'underline' : 'none' }}>{label}</X>}
  </Pressable>;
}

/**
 * The laptop title screen, like a game's: no website header or nav bar. The oasis fills the screen,
 * the title and a vertical game menu sit on the right; settings and the controller switch are small corner icons.
 */
export function LaptopHome(p: HomeProps) {
  const { width, height } = useWindowDimensions();
  const side = Math.max(36, width * 0.06);
  const cta = p.hasSave ? 'كمّل اللعب' : 'ابدأ اللعب';
  const menu: [string, string, () => void, FeatherName?][] = [
    ['duo-button', 'المغامرة الثنائية', () => p.go('/duo'), 'users'],
    ['characters-button', 'الشخصيات', () => p.go('/characters'), 'user'],
    ['map-button', 'خريطة المراحل', () => p.go('/map'), 'map'],
    ['howto-button', 'طريقة اللعب', p.onHowTo, 'help-circle'],
  ];
  return <View testID="home-wide" style={{ flex: 1, backgroundColor: C.ground, overflow: 'hidden' }}>
    <Image testID="welcome-intro-art" source={LANDSCAPE} resizeMode="cover" accessibilityLabel={ART_LABEL} style={{ position: 'absolute', left: 0, top: 0, width, height }} />
    <LinearGradient pointerEvents="none" start={{ x: 1, y: 0 }} end={{ x: 0, y: 0 }} colors={[shade(0.95), shade(0.82), shade(0)]} locations={[0, 0.28, 0.5]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
    <View style={{ position: 'absolute', top: 18, left: 18, flexDirection: 'row', alignItems: 'center', gap: 10, zIndex: 5 }}>
      <Pressable testID="settings-button" accessibilityRole="button" accessibilityLabel="الإعدادات" onPress={p.onSettings} style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', backgroundColor: shade(0.7), borderWidth: 1, borderColor: C.line }}><Feather name="sliders" size={21} color={C.white} /></Pressable>
      {width >= 1000 ? <ModeSwitch playstation={false} setMode={p.setMode} /> : null}
    </View>
    <View pointerEvents="box-none" style={{ flex: 1, justifyContent: 'center', paddingRight: side, alignItems: 'flex-end' }}>
      <View style={{ width: 78, height: 5, borderRadius: 3, backgroundColor: C.yellow, marginBottom: 6 }} />
      <X w="black" testID="home-title" accessibilityRole="header" style={{ fontSize: Math.min(168, height * 0.2), lineHeight: Math.min(196, height * 0.235) }}>هجر</X>
      <X w="black" style={{ fontSize: Math.min(34, height * 0.042), lineHeight: Math.min(48, height * 0.06), color: C.yellow, marginBottom: 10 }}>الإصدار الثاني</X>
      <X style={{ fontSize: 18, lineHeight: 29, maxWidth: Math.min(400, width * 0.34), marginBottom: 20, color: C.soft }}>ساعد سعود وسارة ونخول يجهّزون دبس الأحساء ويوصلونه لمعرض التمور.</X>
      <View style={{ width: Math.min(400, width * 0.34), gap: 8 }}>
        <Btn testID="continue-button" label={cta} icon="play" primary size={24} onPress={p.onContinue} style={{ minHeight: 64 }} />
        {p.hasSave ? <X style={{ fontSize: 14, lineHeight: 22, color: C.soft, marginBottom: 4 }}>{`وقفت عند ${p.stages[p.current].info.name}`}</X> : null}
        {menu.map(([id, label, on, icon]) => <MenuItem key={id} testID={id} label={label} icon={icon} onPress={on} />)}
        <View style={{ flexDirection: 'row-reverse', gap: 8, marginTop: 6 }}>
          {p.hasSave ? <Btn testID="start-button" label="رحلة جديدة" icon="refresh-cw" size={16} onPress={p.onNew} style={{ flex: 1, minHeight: 46 }} /> : null}
          <Btn testID="credits-button" label="عن اللعبة" icon="info" size={16} onPress={p.onCredits} style={{ flex: 1, minHeight: 46 }} />
        </View>
      </View>
    </View>
  </View>;
}

/** A game-menu button: dark panel with an icon; hover/focus lights it yellow. */
function MenuItem({ label, icon, onPress, testID }: { label: string; icon?: FeatherName; onPress: () => void; testID: string }) {
  const [hot, setHot] = React.useState(false);
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} onHoverIn={() => setHot(true)} onHoverOut={() => setHot(false)} onFocus={() => setHot(true)} onBlur={() => setHot(false)}
    style={({ pressed }) => ({ flexDirection: 'row-reverse', alignItems: 'center', gap: 12, minHeight: 50, paddingHorizontal: 16, borderWidth: 1, borderColor: hot || pressed ? C.yellow : C.line, borderRightWidth: 4, borderRightColor: hot || pressed ? C.yellow : C.line, backgroundColor: hot || pressed ? C.raised : shade(0.78) })}>
    {icon ? <Feather name={icon} size={19} color={hot ? C.yellow : C.white} /> : null}
    <X w="semi" style={{ fontSize: 19, lineHeight: 30, color: hot ? C.yellow : C.white }}>{label}</X>
  </Pressable>;
}

function PadIcon() {
  return <Svg width={58} height={40} viewBox="0 0 92 64" fill="none"><Path d="M22 14h48c10 0 16 18 18 34 0 8-10 10-14 2l-6-10H24l-6 10c-4 8-14 6-14-2C6 32 12 14 22 14zM26 22v12M20 28h12" stroke={C.yellow} strokeWidth={4} strokeLinejoin="round" /><Circle cx={64} cy={28} r={5} stroke={C.yellow} strokeWidth={4} /></Svg>;
}
