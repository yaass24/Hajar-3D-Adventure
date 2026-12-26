import { onSikka } from '@/constants/platform';
import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { focusPadOn, padDialogOpen } from '@/constants/gamepadUI';
import { readPad } from '@/constants/gamepadMap';
import { ar, ART_LABEL, C, DateIcon, HomeProps, LANDSCAPE, ModeSwitch, PadGlyph, shade, X } from './kit';

/**
 * PlayStation layout for laptops: tabs on L1 / R1, a row of stages where the focused one grows, and
 * the controller's buttons in the footer. Every hint is also clickable with the mouse.
 */
export function ConsoleHome(p: HomeProps) {
  const { width, height } = useWindowDimensions();
  // The layout is drawn on a 1920×1080 stage and scaled to the window; text never drops below 13px.
  const u = Math.min(width / 1920, height / 1080);
  const f = (n: number) => Math.max(13, n * u);
  const [sel, setSel] = useState(p.current);
  const s = p.stages[sel];
  const tabs = [
    { id: 'ps-tab-journey', label: 'الرحلة', go: () => p.go('/map') },
    { id: 'ps-tab-map', label: 'الخريطة', go: () => p.go('/map') },
    { id: 'ps-tab-passport', label: 'الجواز', go: () => p.go('/passport') },
    { id: 'ps-tab-achievements', label: 'الأختام', go: () => p.go('/achievements') },
    { id: 'settings-button', label: 'الإعدادات', go: p.onSettings },
  ];

  // Start with the stage the player stopped at under the controller's focus.
  useEffect(() => {
    const t = setTimeout(() => { if (p.pad && !padDialogOpen()) focusPadOn(`ps-stage-${p.current}`); }, 120);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.pad]);

  const keys = useRef<Record<number, () => void>>({});
  const tab = useRef(-1);
  useEffect(() => {
    const step = (d: number) => {
      tab.current = tab.current < 0 ? (d > 0 ? 0 : tabs.length - 1) : (tab.current + d + tabs.length) % tabs.length;
      focusPadOn(tabs[tab.current].id);
    };
    // The page reads right to left, so R1 (right shoulder) goes back a tab and L1 goes on.
    keys.current = { 2: p.onNew, 3: p.onHowTo, 4: () => step(1), 5: () => step(-1), 9: p.onSettings };
  });
  useEffect(() => {
    let raf = 0, armed = false;
    const was: Record<number, boolean> = {};
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const pad = readPad();
      if (!pad) return;
      for (const i of [2, 3, 4, 5, 9]) {
        const now = pad.buttons[i];
        // The first reading only records what is already held, so the press that woke the pad does nothing else.
        if (armed && now && !was[i] && !padDialogOpen()) keys.current[i]?.();
        was[i] = now;
      }
      armed = true;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const action = s.locked ? 'مقفلة: كمّل اللي قبلها' : s.done ? 'العبها مرة ثانية' : p.hasSave ? 'كمّل اللعب' : 'ابدأ اللعب';
  const play = () => (sel === p.current ? p.onContinue() : p.onStage(s));
  const hints = [
    { id: 'continue-button', kind: 'cross', label: action, on: play, hot: true },
    { id: 'start-button', kind: 'square', label: 'رحلة جديدة', on: p.onNew, hot: false },
    { id: 'howto-button', kind: 'triangle', label: 'طريقة اللعب', on: p.onHowTo, hot: false },
  ] as const;
  const shoulder = (t: string) => <View style={{ borderWidth: 1.5, borderColor: C.white, borderRadius: 8 * u + 2, paddingHorizontal: 14 * u }}><X style={{ fontSize: f(24), lineHeight: f(24) * 1.6, writingDirection: 'ltr' }}>{t}</X></View>;

  return <View testID="home-playstation" style={{ flex: 1, backgroundColor: C.ground, overflow: 'hidden' }}>
    <Image source={LANDSCAPE} resizeMode="cover" accessibilityLabel={ART_LABEL} style={{ position: 'absolute', left: 0, top: -0.06 * width, width, height: Math.max(width * 9 / 16, height + 0.06 * width) }} />
    <LinearGradient pointerEvents="none" start={{ x: 1, y: 0 }} end={{ x: 0, y: 0 }} colors={[shade(0.92), shade(0.76), shade(0)]} locations={[0, 0.24, 0.46]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
    <LinearGradient pointerEvents="none" start={{ x: 0, y: 1 }} end={{ x: 0, y: 0 }} colors={[C.ground, 'rgba(14,31,22,0.9)', 'rgba(14,31,22,0)']} locations={[0, 0.24, 0.48]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />

    <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 96 * u, paddingTop: 50 * u }}>
      <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 8 * u, backgroundColor: C.ground, paddingHorizontal: 22 * u }}>
        {p.pad ? shoulder('R1') : null}
        {tabs.map((t, i) => <Pressable key={t.id} testID={t.id} accessibilityRole="button" accessibilityLabel={t.label} onPress={t.go} onFocus={() => { tab.current = i; }}
          style={{ minHeight: Math.max(44, 66 * u), paddingHorizontal: 18 * u, justifyContent: 'center' }}>
          <X w={i === 0 ? 'black' : 'regular'} style={{ fontSize: f(28), lineHeight: f(28) * 1.5, borderBottomWidth: i === 0 ? 3 : 0, borderColor: C.yellow }}>{t.label}</X>
        </Pressable>)}
        {p.pad ? shoulder('L1') : null}
      </View>
      <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 16 * u }}>
        <ModeSwitch playstation setMode={p.setMode} size={f(24)} />
        <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 10 * u, backgroundColor: C.ground, paddingHorizontal: 22 * u, minHeight: Math.max(44, 66 * u) }}>
          <DateIcon size={f(28)} /><X w="semi" style={{ fontSize: f(28), lineHeight: f(28) * 1.5 }}>{ar(p.points)} نقطة</X>
        </View>
      </View>
    </View>

    <View style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: 96 * u, paddingBottom: 30 * u }}>
      <X w="black" testID="home-title" accessibilityRole="header" style={{ fontSize: 220 * u, lineHeight: 262 * u }}>هجر</X>
      <View accessibilityLiveRegion="polite" style={{ marginBottom: 34 * u }}>
        <X w="semi" style={{ color: C.yellow, fontSize: f(28), lineHeight: f(28) * 1.5 }}>المرحلة {ar(sel + 1)} من {ar(p.stages.length)}</X>
        <X w="black" style={{ fontSize: f(52), lineHeight: f(52) * 1.35 }}>{s.info.name}</X>
        <X style={{ fontSize: f(28), lineHeight: f(28) * 1.5 }}>{s.info.short}</X>
      </View>
      <View style={{ flexDirection: 'row-reverse', alignItems: 'flex-end', gap: 14 * u, height: 216 * u }}>
        {p.stages.map((x, i) => {
          const on = i === sel;
          return <Pressable key={x.info.key} testID={`ps-stage-${i}`} accessibilityRole="button" accessibilityLabel={`${x.info.name}${x.locked ? '، مقفلة' : x.done ? '، مكتملة' : ''}`}
            onFocus={() => { setSel(i); tab.current = -1; }} onHoverIn={() => setSel(i)} onPress={() => { setSel(i); if (i === p.current) p.onContinue(); else p.onStage(x); }}
            style={{ width: (on ? 372 : 132) * u, height: (on ? 212 : 132) * u, marginHorizontal: on ? 8 * u : 0, borderWidth: on ? Math.max(3, 6 * u) : 0, borderColor: C.white, backgroundColor: C.ground }}>
            <Image source={x.info.mapImage ?? undefined} resizeMode="cover" style={{ width: '100%', height: '100%', opacity: x.locked ? 0.35 : 1 }} />
            {x.locked ? <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}><Feather name="lock" size={f(36)} color={C.white} /></View> : null}
            {x.done ? <View style={{ position: 'absolute', left: 0, bottom: 0, backgroundColor: C.yellow, padding: 5 * u }}><Feather name="check" size={f(26)} color={C.ink} /></View> : null}
          </Pressable>;
        })}
      </View>
    </View>

    <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 96 * u, paddingBottom: 40 * u }}>
      <View style={{ flexDirection: 'row-reverse', gap: 40 * u, alignItems: 'center' }}>
        {hints.map(h => <Pressable key={h.id} testID={h.id} accessibilityRole="button" accessibilityLabel={h.label} onPress={h.on} style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 12 * u, minHeight: 44 }}>
          <PadGlyph kind={h.kind} size={f(44)} color={h.hot ? C.yellow : C.white} /><X w="semi" style={{ fontSize: f(28), lineHeight: f(28) * 1.5, color: h.hot ? C.yellow : C.white }}>{h.label}</X>
        </Pressable>)}
        <Pressable testID="credits-button" accessibilityRole="button" accessibilityLabel="عن اللعبة" onPress={p.onCredits} style={{ minHeight: 44, justifyContent: 'center' }}><X style={{ fontSize: f(28), lineHeight: f(28) * 1.5 }}>عن اللعبة</X></Pressable>
      </View>
      {onSikka() ? null : <X testID="welcome-copyright" style={{ fontSize: f(24), color: C.soft, writingDirection: 'ltr' }}>© 2026 Yasmin Almomen</X>}
    </View>
  </View>;
}
