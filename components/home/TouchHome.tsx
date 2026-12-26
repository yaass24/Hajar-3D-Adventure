import React, { useState } from 'react';
import { Image, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useEdges } from '@/components/ui';
import { ar, ART_LABEL, Btn, C, DateIcon, HomeProps, IconTile, LANDSCAPE, shade, X } from './kit';

const fill = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 } as const;

function Points({ n, size = 18, height = 48 }: { n: number; size?: number; height?: number }) {
  return <View accessibilityLabel={`${ar(n)} نقطة`} style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 7, height, paddingHorizontal: 15, backgroundColor: C.ground, borderRadius: 13 }}>
    <DateIcon size={size + 3} /><X w="semi" style={{ fontSize: size, lineHeight: size * 1.5 }}>{ar(n)}</X>
  </View>;
}

/** iPad (and phones held sideways): a large play button under the right thumb and a swipeable row of stages. */
export function TabletHome(p: HomeProps) {
  const { width, height } = useWindowDimensions();
  const { top, bottom, left, right } = useEdges();
  const [sel, setSel] = useState(p.current);
  const s = p.stages[sel];
  const short = height < 560, tall = height > width;
  // Both characters stand between 32% and 62% of the picture; keep them clear of the title on the right.
  const imgW = Math.max(width * (tall ? 1.9 : 1.08), (height * (tall ? 0.62 : 0.87)) * 16 / 9), imgH = imgW * 9 / 16;
  const imgLeft = Math.max(width - imgW, Math.min(0, width * (tall ? 0.5 : 0.4) - imgW * 0.47));
  const action = s.locked ? 'كمّل اللي قبلها أول' : s.done ? 'العبها مرة ثانية' : p.hasSave ? 'كمّل اللعب' : 'ابدأ اللعب';
  const title = short ? 84 : Math.min(190, width * 0.17);
  return <View testID="home-tablet" style={{ flex: 1, backgroundColor: C.ground, overflow: 'hidden' }}>
    <Image testID="welcome-intro-art" source={LANDSCAPE} accessibilityLabel={ART_LABEL} style={{ position: 'absolute', width: imgW, height: imgH, left: imgLeft, top: tall ? height * 0.2 : 0 }} />
    {tall ? <LinearGradient pointerEvents="none" colors={[C.ground, C.ground, 'rgba(14,31,22,0)', 'rgba(14,31,22,0)', C.ground]} locations={[0, 0.2, 0.36, 0.64, 0.8]} style={fill} /> : <>
      <LinearGradient pointerEvents="none" start={{ x: 1, y: 0 }} end={{ x: 0, y: 0 }} colors={[shade(0.88), shade(0.7), shade(0)]} locations={[0, 0.24, 0.48]} style={fill} />
      <LinearGradient pointerEvents="none" start={{ x: 0, y: 1 }} end={{ x: 0, y: 0 }} colors={[C.ground, C.ground, 'rgba(14,31,22,0.85)', 'rgba(14,31,22,0)']} locations={[0, 0.14, 0.26, 0.44]} style={fill} /></>}
    <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-between', paddingTop: top + 12, paddingLeft: 26 + left, paddingRight: 26 + right }}>
      <Points n={p.points} size={20} height={short ? 48 : 58} />
      <View style={{ flexDirection: 'row-reverse', gap: 10 }}>
        <IconTile icon="map" label="خريطة الرحلة" size={short ? 48 : 58} onPress={() => p.go('/map')} />
        <IconTile icon="book-open" label="موسوعة هجر" size={short ? 48 : 58} onPress={() => p.go('/encyclopedia')} />
        <IconTile icon="award" label="الأختام" size={short ? 48 : 58} onPress={() => p.go('/achievements')} />
        <IconTile icon="sliders" label="الإعدادات" testID="settings-button" size={short ? 48 : 58} onPress={p.onSettings} />
      </View>
    </View>
    <View style={{ flex: 1, justifyContent: tall ? 'flex-start' : 'center', paddingRight: 34 + right }}>
      <X w="black" testID="home-title" accessibilityRole="header" style={{ fontSize: title, lineHeight: title * 1.2 }}>هجر</X>
      <X style={{ fontSize: short ? 17 : 25, lineHeight: short ? 26 : 38 }}>مغامرة في قلب الأحساء</X>
    </View>
    <View style={{ flexDirection: 'row-reverse', gap: 18, paddingRight: 26 + right, paddingBottom: bottom + 8 }}>
      <View style={{ width: Math.min(300, width * 0.32), gap: 10 }}>
        <Btn testID="continue-button" primary label={action} disabled={s.locked} size={s.locked || s.done ? 21 : short ? 24 : 32} onPress={() => (sel === p.current ? p.onContinue() : p.onStage(s))} style={{ minHeight: short ? 60 : 108, borderRadius: 20, paddingHorizontal: 14 }} />
        {short ? null : <View style={{ flexDirection: 'row-reverse', gap: 8 }}>
          <Btn testID="start-button" label="رحلة جديدة" size={17} onPress={p.onNew} style={{ flex: 1, minHeight: 54, borderRadius: 16, paddingHorizontal: 6 }} />
          <Btn testID="howto-button" label="طريقة اللعب" size={17} onPress={p.onHowTo} style={{ flex: 1, minHeight: 54, borderRadius: 16, paddingHorizontal: 6 }} />
        </View>}
        {short ? null : <Btn testID="duo-button" label="المغامرة الثنائية" icon="users" size={17} onPress={() => p.go('/duo')} style={{ minHeight: 54, borderRadius: 16, paddingHorizontal: 6 }} />}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        {short ? null : <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-between', paddingLeft: 26 }}>
          <X w="black" accessibilityLiveRegion="polite" style={{ fontSize: 21, lineHeight: 34 }}>{ar(sel + 1)}. {s.info.name}</X>
          <Pressable testID="credits-button" accessibilityRole="button" accessibilityLabel="عن اللعبة" onPress={p.onCredits} hitSlop={10}><X style={{ fontSize: 16, lineHeight: 34 }}>عن اللعبة</X></Pressable>
        </View>}
        <StageRow p={p} sel={sel} setSel={setSel} w={short ? 100 : 160} h={short ? 60 : 126} />
      </View>
    </View>
  </View>;
}

/** Right-to-left swipe row: the list is laid out mirrored, then each card is mirrored back. */
function StageRow({ p, sel, setSel, w, h }: { p: HomeProps; sel: number; setSel: (i: number) => void; w: number; h: number }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ transform: [{ scaleX: -1 }] }} contentContainerStyle={{ gap: 12, paddingVertical: 4 }} contentOffset={{ x: Math.max(0, (p.current - 2) * (w + 12)), y: 0 }}>
    {p.stages.map((x, i) => <Pressable key={x.info.key} testID={`home-stage-${x.info.key}`} accessibilityRole="button" accessibilityState={{ selected: i === sel }} accessibilityLabel={`${x.info.name}${x.locked ? '، مقفلة' : x.done ? '، مكتملة' : ''}`} onPress={() => setSel(i)}
      style={{ width: w, height: h, borderRadius: 17, overflow: 'hidden', backgroundColor: C.ground, borderWidth: i === sel ? 4 : 0, borderColor: C.yellow, transform: [{ scaleX: -1 }] }}>
      <Image source={x.info.mapImage ?? undefined} resizeMode="cover" style={{ width: '100%', height: '100%', opacity: x.locked ? 0.35 : 1 }} />
      {x.locked ? <View style={[fill, { alignItems: 'center', justifyContent: 'center' }]}><Feather name="lock" size={28} color={C.white} /></View> : null}
      {x.done ? <View style={{ position: 'absolute', left: 0, bottom: 0, backgroundColor: C.yellow, padding: 6, borderTopRightRadius: 12 }}><Feather name="check" size={20} color={C.ink} /></View> : null}
    </Pressable>)}
  </ScrollView>;
}

/** Phone held upright: title on top, characters in the middle, play under the thumb, tabs at the bottom. */
export function PhoneHome(p: HomeProps) {
  const { width: full, height } = useWindowDimensions();
  const { top, bottom } = useEdges();
  const width = Math.min(full, 520);
  const compact = height < 720;
  const title = compact ? 84 : 112;
  // The characters' heads sit 36.5% down the picture; place them just under the title on every height.
  const headY = top + 108 + title * 1.2;
  const panelY = height - bottom - (compact ? 208 : 226);
  const imgH = Math.max(width * 1.3, Math.min(width * 1.85, (panelY - headY) / 0.42)), imgW = imgH * 16 / 9;
  const imgTop = headY - 0.365 * imgH;
  const cur = p.stages[p.current];
  return <View testID="home-phone" style={{ flex: 1, backgroundColor: C.ground, alignItems: 'center' }}>
    <View style={{ flex: 1, width, overflow: 'hidden' }}>
      <Image testID="welcome-intro-art" source={LANDSCAPE} accessibilityLabel={ART_LABEL} style={{ position: 'absolute', width: imgW, height: imgH, top: imgTop, left: width / 2 - imgW * 0.472 }} />
      <LinearGradient pointerEvents="none" colors={[C.ground, 'rgba(14,31,22,0.82)', 'rgba(14,31,22,0)']} locations={[0.2, 0.62, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: headY + 10 }} />
      <LinearGradient pointerEvents="none" colors={['rgba(14,31,22,0)', C.ground]} style={{ position: 'absolute', left: 0, right: 0, top: panelY - 50, height: 100 }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: panelY + 49, bottom: 0, backgroundColor: C.ground }} />
      <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-between', paddingHorizontal: 14, paddingTop: top }}>
        <Points n={p.points} /><IconTile icon="sliders" label="الإعدادات" testID="settings-button" size={48} onPress={p.onSettings} />
      </View>
      <View style={{ flex: 1, paddingHorizontal: 22 }}>
        <X w="black" testID="home-title" accessibilityRole="header" style={{ fontSize: title, lineHeight: title * 1.2 }}>هجر</X>
        <X style={{ fontSize: 18, lineHeight: 27 }}>مغامرة في قلب الأحساء</X>
      </View>
      <View style={{ paddingHorizontal: 16, gap: 4 }}>
        <X w="semi" numberOfLines={1} style={{ fontSize: 16, lineHeight: 26, paddingHorizontal: 6 }}>{p.hasSave ? `وقفت عند المرحلة ${ar(p.current + 1)}، ${cur.info.name}` : 'تبدأ الرحلة من واحة الأحساء'}</X>
        <Btn testID="continue-button" primary icon="play" size={25} label={p.hasSave ? 'كمّل اللعب' : 'ابدأ اللعب'} onPress={p.onContinue} style={{ minHeight: compact ? 58 : 66, borderRadius: 18 }} />
        <Btn testID="duo-button" icon="users" size={18} label="المغامرة الثنائية" onPress={() => p.go('/duo')} style={{ minHeight: 50, borderRadius: 16 }} />
        <View style={{ flexDirection: 'row-reverse', justifyContent: 'center', gap: 6 }}>
          {([['start-button', 'رحلة جديدة', p.onNew], ['howto-button', 'طريقة اللعب', p.onHowTo], ['credits-button', 'عن اللعبة', p.onCredits]] as const).map(([id, l, on]) =>
            <Pressable key={id} testID={id} accessibilityRole="button" accessibilityLabel={l} onPress={on} style={({ pressed }) => ({ flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><X w="semi" style={{ fontSize: 16, lineHeight: 26, textAlign: 'center' }}>{l}</X></Pressable>)}
        </View>
      </View>
      <View testID="home-footer" style={{ flexDirection: 'row-reverse', backgroundColor: C.deep, paddingBottom: Math.max(0, bottom - 6) }}>
        {([['map', 'الرحلة', '/map'], ['book', 'الموسوعة', '/encyclopedia'], ['bookmark', 'الجواز', '/passport'], ['award', 'الأختام', '/achievements']] as const).map(([icon, l, to]) =>
          <Pressable key={to} accessibilityRole="button" accessibilityLabel={l} onPress={() => p.go(to)} style={({ pressed }) => ({ flex: 1, minHeight: 64, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
            <Feather name={icon} size={22} color={C.white} /><X style={{ fontSize: 14, lineHeight: 22 }}>{l}</X>
          </Pressable>)}
      </View>
    </View>
  </View>;
}
