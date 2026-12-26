import React, { useRef } from 'react';
import { Image, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { ART_LABEL, Btn, C, HomeProps, LANDSCAPE, ModeSwitch, shade, X } from './kit';

const LOGO = require('@/assets/images/web-icons/icon-512.png');
// Column spans of the stage gallery on a four-column grid (every row adds up to four).
const SPANS = [2, 1, 1, 1, 1, 2, 2, 1, 1, 2, 2];

function Link({ label, onPress, testID, size = 18 }: { label: string; onPress: () => void; testID?: string; size?: number }) {
  return <Pressable testID={testID} accessibilityRole="link" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
    {({ hovered }: { pressed: boolean; hovered?: boolean }) => <X style={{ fontSize: size, lineHeight: size * 1.6, textDecorationLine: hovered ? 'underline' : 'none' }}>{label}</X>}
  </Pressable>;
}

/** The website layout for a laptop with a mouse: header, hero, stages, characters, devices and footer. */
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
  const heroH = Math.max(560, height - 76);
  return <ScrollView ref={scroll} testID="home-wide" style={{ flex: 1, backgroundColor: C.ground }} stickyHeaderIndices={[0]}>
    <View style={{ backgroundColor: C.ground, flexDirection: 'row-reverse', alignItems: 'center', gap: 28, height: 76, paddingHorizontal: side }}>
      <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 12 }}>
        <Image source={LOGO} style={{ width: 50, height: 50, borderRadius: 11 }} accessibilityLabel="أيقونة هجر" /><X w="black" style={{ fontSize: 36, lineHeight: 56 }}>هجر</X>
      </View>
      <View style={{ flexDirection: 'row-reverse', gap: 26, flex: 1 }}>
        <Link label="المراحل" onPress={() => jump('stages')} /><Link label="الشخصيات" onPress={() => jump('cast')} /><Link label="الموسوعة" onPress={() => p.go('/encyclopedia')} /><Link label="الجواز" onPress={() => p.go('/passport')} />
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
      </View>
    </View>

    <View onLayout={e => { at.current.stages = e.nativeEvent.layout.y - 76; }} style={{ paddingHorizontal: side, paddingVertical: 60 }}>
      <X w="black" accessibilityRole="header" style={[h2, { marginBottom: 20 }]}>الرحلة من الواحة إلى المعرض</X>
      <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 10 }}>
        {p.stages.map((s, i) => { const span = SPANS[i] ?? 1; return <Pressable key={s.info.key} testID={`home-stage-${s.info.key}`} accessibilityRole="button" accessibilityLabel={`${s.info.name}${s.locked ? '، مقفلة' : ''}`} onPress={() => p.onStage(s)}
          style={({ pressed }) => ({ width: Math.floor(col * span + 10 * (span - 1)), height: span === 4 ? 300 : 236, overflow: 'hidden', opacity: pressed ? 0.85 : 1 })}>
          <Image source={s.info.mapImage ?? undefined} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
          <View style={{ position: 'absolute', right: 0, bottom: 0, maxWidth: '100%', backgroundColor: C.ground, paddingHorizontal: 16, paddingVertical: 7 }}>
            <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 8 }}><X w="black" style={{ fontSize: 19, lineHeight: 29 }}>{s.info.name}</X>{s.done || s.locked ? <Feather name={s.done ? 'check' : 'lock'} size={17} color={s.done ? C.yellow : C.soft} /> : null}</View>
            <X style={{ fontSize: 15, lineHeight: 23 }}>{s.info.short}</X>
          </View>
        </Pressable>; })}
      </View>
    </View>

    <View onLayout={e => { at.current.cast = e.nativeEvent.layout.y - 76; }} style={{ backgroundColor: C.yellow, paddingHorizontal: side, flexDirection: 'row-reverse', alignItems: 'center', height: 390, overflow: 'hidden' }}>
      <View style={{ flex: 1, gap: 12 }}>
        <X w="black" accessibilityRole="header" style={[h2, { color: C.ink }]}>مين معك في الرحلة؟</X>
        <X style={{ color: C.ink, fontSize: 20, lineHeight: 34 }}><X w="black" style={{ color: C.ink }}>سعود</X> هو أنت: بشت أسود وعقال، ويمشي وين ما توجّهه.</X>
        <X style={{ color: C.ink, fontSize: 20, lineHeight: 34 }}><X w="black" style={{ color: C.ink }}>نخول</X> نخلة صغيرة يعرف كل زاوية في الأحساء، ويدلّك لو ضعت الطريق.</X>
      </View>
      <View style={{ flex: 1.1, flexDirection: 'row-reverse', justifyContent: 'center', alignItems: 'flex-end', height: 390 }}>
        <Image source={require('@/assets/images/home/saud.png')} accessibilityLabel="سعود" style={{ width: 207, height: 430, marginBottom: -58 }} />
        <Image source={require('@/assets/images/home/nakhool.png')} accessibilityLabel="نخول" style={{ width: 199, height: 350, marginBottom: -26 }} />
      </View>
    </View>

    <View style={{ paddingHorizontal: side, paddingVertical: 54 }}>
      <X w="black" accessibilityRole="header" style={[h2, { marginBottom: 18 }]}>العبها على جهازك</X>
      <View style={{ flexDirection: 'row-reverse', gap: 44 }}>
        {([['monitor', 'لابتوب', 'بالكيبورد والماوس، من المتصفح مباشرة.'], ['tablet', 'آيباد وجوال', 'عصا تحكم على الشاشة، وأزرار كبيرة تحت إبهامك.'], ['zap', 'يد البلايستيشن', 'اشبك اليد واضغط أي زر، والشاشة تتحول لوضع البلايستيشن.']] as const).map(([icon, t, d]) =>
          <View key={t} style={{ flex: 1, alignItems: 'flex-end', gap: 4 }}>{icon === 'zap' ? <PadIcon /> : <Feather name={icon} size={40} color={C.yellow} />}<X w="black" style={{ fontSize: 24, lineHeight: 38 }}>{t}</X><X style={{ fontSize: 17, lineHeight: 29, color: C.soft }}>{d}</X></View>)}
      </View>
    </View>

    <View style={{ backgroundColor: C.deep, paddingHorizontal: side, paddingTop: 40, paddingBottom: 22 }} testID="home-footer">
      <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-between', gap: 40 }}>
        <View>
          <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 18 }}><Image source={LOGO} style={{ width: 104, height: 104, borderRadius: 23 }} accessibilityLabel="" /><X w="black" style={{ fontSize: 84, lineHeight: 112, color: C.yellow }}>هجر</X></View>
          <X style={{ fontSize: 17, lineHeight: 30, marginTop: 6 }}>من أرض الحضارات «الحسا» إلى العالم</X>
        </View>
        {([['اللعبة', [['خريطة الرحلة', () => p.go('/map')], ['القصة', () => p.go('/story')], ['الإنجازات', () => p.go('/achievements')]]], ['الأحساء', [['الموسوعة', () => p.go('/encyclopedia')], ['الخريطة الجغرافية', () => p.go('/geography')], ['معنى الاسم', () => p.go('/about-name')]]], ['المشروع', [['عن اللعبة والتراخيص', p.onCredits]]]] as [string, [string, () => void][]][]).map(([t, links]) =>
          <View key={t}><X w="black" style={{ fontSize: 18, lineHeight: 30 }}>{t}</X>{links.map(([l, on]) => <Link key={l} label={l} onPress={on} size={17} testID={l.startsWith('عن') ? 'credits-button' : undefined} />)}</View>)}
      </View>
      <View style={{ borderTopWidth: 1, borderColor: C.line, marginTop: 24, paddingTop: 14 }}><X testID="welcome-copyright" style={{ fontSize: 15, textAlign: 'left', writingDirection: 'ltr', color: C.soft }}>© 2026 Yasmin Almomen</X></View>
    </View>
  </ScrollView>;
}

function PadIcon() {
  return <Svg width={58} height={40} viewBox="0 0 92 64" fill="none"><Path d="M22 14h48c10 0 16 18 18 34 0 8-10 10-14 2l-6-10H24l-6 10c-4 8-14 6-14-2C6 32 12 14 22 14zM26 22v12M20 28h12" stroke={C.yellow} strokeWidth={4} strokeLinejoin="round" /><Circle cx={64} cy={28} r={5} stroke={C.yellow} strokeWidth={4} /></Svg>;
}
