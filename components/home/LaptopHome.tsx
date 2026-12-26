import React, { useRef } from 'react';
import { Image, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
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

/** The laptop title screen: one screen like a game, not a scrolling website — header and the play menu over the oasis. */
export function LaptopHome(p: HomeProps) {
  const { width, height } = useWindowDimensions();
  const pad = Math.min(84, width * 0.055);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const at = useRef<Record<string, number>>({});
  const jump = (k: string) => scroll.current?.scrollTo({ y: at.current[k] ?? 0, animated: true });
  const inner = Math.min(width, 1500) - pad * 2, col = (inner - 30) / 4;
  const side = (width - inner) / 2;
  const h2 = { fontSize: 42, lineHeight: 62 };
  const cta = p.hasSave ? 'كمّل اللعب' : 'العب الآن';
  const heroH = height - 76;
  return <View testID="home-wide" style={{ flex: 1, backgroundColor: C.ground, overflow: 'hidden' }}>
    <View style={{ backgroundColor: C.ground, flexDirection: 'row-reverse', alignItems: 'center', gap: 28, height: 76, paddingHorizontal: side }}>
      <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 12 }}>
        <Image source={LOGO} style={{ width: 50, height: 50, borderRadius: 11 }} accessibilityLabel="أيقونة هجر" /><X w="black" style={{ fontSize: 36, lineHeight: 56 }}>هجر</X>
      </View>
      <View style={{ flexDirection: 'row-reverse', gap: 26, flex: 1 }}>
        <Link label="المراحل" onPress={() => p.go('/map')} /><Link label="الشخصيات" onPress={() => p.go('/characters')} /><Link label="الموسوعة" onPress={() => p.go('/encyclopedia')} /><Link label="الجواز" onPress={() => p.go('/passport')} />
      </View>
      {width >= 1060 ? <ModeSwitch playstation={false} setMode={p.setMode} /> : null}
      <Pressable testID="settings-button" accessibilityRole="button" accessibilityLabel="الإعدادات" onPress={p.onSettings} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Feather name="sliders" size={22} color={C.white} /></Pressable>
    </View>

    <View style={{ height: heroH, justifyContent: 'center', paddingHorizontal: side, overflow: 'hidden' }}>
      <Image testID="welcome-intro-art" source={LANDSCAPE} resizeMode="cover" accessibilityLabel={ART_LABEL} style={{ position: 'absolute', left: 0, top: 0, width, height: heroH }} />
      <LinearGradient pointerEvents="none" start={{ x: 1, y: 0 }} end={{ x: 0, y: 0 }} colors={[shade(0.94), shade(0.8), shade(0)]} locations={[0, 0.24, 0.46]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <X w="black" testID="home-title" accessibilityRole="header" style={{ fontSize: Math.min(210, width * 0.16), lineHeight: Math.min(250, width * 0.19) }}>هجر</X>
      <X style={{ fontSize: 23, lineHeight: 38, maxWidth: 400, alignSelf: 'flex-end' }}>ساعد سعود ونخول يجهّزون دبس الأحساء ويوصلونه لمعرض التمور.</X>
      <View style={{ flexDirection: 'row-reverse', gap: 12, marginTop: 24 }}>
        <Btn testID="continue-button" label={cta} icon="play" primary size={24} onPress={p.onContinue} style={{ minHeight: 62, paddingHorizontal: 34 }} />
        <Btn testID="duo-button" label="المغامرة الثنائية" icon="users" onPress={() => p.go('/duo')} style={{ minHeight: 62 }} />
        <Btn testID="howto-button" label="طريقة اللعب" onPress={p.onHowTo} style={{ minHeight: 62 }} />
      </View>
      <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 20, marginTop: 8 }}>
        {p.hasSave ? <X style={{ fontSize: 17, lineHeight: 28 }}>وقفت عند {p.stages[p.current].info.name}</X> : <X style={{ fontSize: 17, lineHeight: 28 }}>تشتغل من المتصفح بدون تحميل</X>}
        {p.hasSave ? <Link testID="start-button" label="رحلة جديدة" onPress={p.onNew} size={17} /> : null}
        <Link testID="credits-button" label="عن اللعبة" onPress={p.onCredits} size={17} />
      </View>
    </View>

  </View>;
}

function PadIcon() {
  return <Svg width={58} height={40} viewBox="0 0 92 64" fill="none"><Path d="M22 14h48c10 0 16 18 18 34 0 8-10 10-14 2l-6-10H24l-6 10c-4 8-14 6-14-2C6 32 12 14 22 14zM26 22v12M20 28h12" stroke={C.yellow} strokeWidth={4} strokeLinejoin="round" /><Circle cx={64} cy={28} r={5} stroke={C.yellow} strokeWidth={4} /></Svg>;
}
