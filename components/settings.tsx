import React from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { usePrefs } from '@/constants/prefs';
import { GRAPHICS_LABELS, GRAPHICS_SETTINGS, GraphicsSetting } from '@/constants/graphicsQuality';
import { SCREEN_MODE_LABELS, SCREEN_MODES, ScreenModeSetting, SKY_LABELS, SKY_MODES, SkyMode } from '@/constants/prefs';
import { palette as P } from '@/constants/colors';
import { GameButton, T, useEdges } from '@/components/ui';

function Row({ label, value, onChange, testID }: { label: string; value: boolean; onChange: (v: boolean) => void; testID: string }) {
  return <View style={s.row}>
    <T weight="semi" style={s.label}>{label}</T>
    <Switch testID={testID} value={value} onValueChange={onChange}
      trackColor={{ false: '#B3AA9A', true: P.oasisGreen }} thumbColor={P.cream} {...({ activeThumbColor: P.cream } as object)} />
  </View>;
}

const GRAPHICS_HINT: Record<GraphicsSetting, string> = {
  auto: 'تختار اللعبة الجودة المناسبة لجهازك، وتخففها إذا ثقل اللعب.',
  low: 'للأجهزة الضعيفة: دقة أقل وظلال بسيطة وبدون مؤثرات متحركة.',
  medium: 'قياسي: توازن بين جمال المشهد وسلاسة اللعب.',
  high: 'ظلال أنعم وتفاصيل بيئة أكثر. للأجهزة الحديثة.',
  ultra: 'أعلى دقة وتفاصيل. للكمبيوترات القوية فقط.',
};

function SkyRow({ value, onChange }: { value: SkyMode; onChange: (v: SkyMode) => void }) {
  return <View style={s.block}>
    <T weight="semi" style={s.label}>الوقت والجو</T>
    <View style={s.segments} accessibilityRole="radiogroup" accessibilityLabel="الوقت والجو">
      {SKY_MODES.map(option => {
        const on = option === value;
        return <Pressable key={option} testID={`setting-sky-${option}`} onPress={() => onChange(option)}
          accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`الوقت والجو: ${SKY_LABELS[option]}`}
          style={({ pressed }) => [s.segment, on && s.segmentOn, { opacity: pressed ? 0.75 : 1 }]}>
          <T weight={on ? 'black' : 'regular'} style={[s.segmentText, on && s.segmentTextOn]}>{on ? '✓ ' : ''}{SKY_LABELS[option]}</T>
        </Pressable>;
      })}
    </View>
  </View>;
}

function ScreenModeRow({ value, onChange }: { value: ScreenModeSetting; onChange: (v: ScreenModeSetting) => void }) {
  return <View style={s.block}>
    <T weight="semi" style={s.label}>وضع الشاشة على اللابتوب</T>
    <View style={s.segments} accessibilityRole="radiogroup" accessibilityLabel="وضع الشاشة على اللابتوب">
      {SCREEN_MODES.map(option => {
        const on = option === value;
        return <Pressable key={option} testID={`setting-screen-${option}`} onPress={() => onChange(option)}
          accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`وضع الشاشة: ${SCREEN_MODE_LABELS[option]}`}
          style={({ pressed }) => [s.segment, on && s.segmentOn, { opacity: pressed ? 0.75 : 1 }]}>
          <T weight={on ? 'black' : 'regular'} style={[s.segmentText, on && s.segmentTextOn]}>{on ? '✓ ' : ''}{SCREEN_MODE_LABELS[option]}</T>
        </Pressable>;
      })}
    </View>
    <T style={s.hint}>التلقائي يحوّل الشاشة الرئيسية لوضع البلايستيشن إذا شبكت اليد وضغطت أي زر.</T>
  </View>;
}

/** Segmented quality picker: one tap, each option a large target, the current one marked by more than colour. */
function GraphicsRow({ value, onChange }: { value: GraphicsSetting; onChange: (v: GraphicsSetting) => void }) {
  return <View style={s.block}>
    <T weight="semi" style={s.label}>جودة الرسومات</T>
    <View style={s.segments} accessibilityRole="radiogroup" accessibilityLabel="جودة الرسومات">
      {GRAPHICS_SETTINGS.map(option => {
        const on = option === value;
        return <Pressable key={option} testID={`setting-graphics-${option}`} onPress={() => onChange(option)}
          accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`جودة الرسومات: ${GRAPHICS_LABELS[option]}`}
          style={({ pressed }) => [s.segment, on && s.segmentOn, { opacity: pressed ? 0.75 : 1 }]}>
          <T weight={on ? 'black' : 'regular'} style={[s.segmentText, on && s.segmentTextOn]}>{on ? '✓ ' : ''}{GRAPHICS_LABELS[option]}</T>
        </Pressable>;
      })}
    </View>
    <T style={s.hint}>{GRAPHICS_HINT[value]}</T>
  </View>;
}

/** Bottom sheet with sound, vibration, graphics and motion settings, and starting a new adventure. */
export function SettingsSheet({ visible, onClose, onNewAdventure }: { visible: boolean; onClose: () => void; onNewAdventure: () => void }) {
  const { bottom } = useEdges();
  const [prefs, update] = usePrefs();
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel="إغلاق الإعدادات" />
    <View style={[s.sheet, { paddingBottom: bottom + 18 }]} testID="settings-sheet" accessibilityViewIsModal>
      <View style={s.handle} />
      <T weight="black" style={s.title} accessibilityRole="header">الإعدادات</T>
      <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 4 }} showsVerticalScrollIndicator={false}>
      <Row testID="setting-sfx" label="المؤثرات الصوتية" value={prefs.sfx} onChange={v => update({ sfx: v })} />
      <Row testID="setting-music" label="الموسيقى" value={prefs.music} onChange={v => update({ music: v })} />
      <Row testID="setting-vibration" label="الاهتزاز" value={prefs.vibration} onChange={v => update({ vibration: v })} />
      <Row testID="setting-reduce-motion" label="تقليل حركة الكاميرا" value={prefs.reduceMotion} onChange={v => update({ reduceMotion: v })} />
      <GraphicsRow value={prefs.graphics} onChange={v => update({ graphics: v })} />
      <SkyRow value={prefs.sky} onChange={v => update({ sky: v })} />
      {Platform.OS === 'web' ? <ScreenModeRow value={prefs.screenMode} onChange={v => update({ screenMode: v })} /> : null}
      <View style={s.resetCard}>
        <T weight="black" style={{ fontSize: 15, color: P.ink, textAlign: 'right' }}>مغامرة جديدة</T>
        <T style={{ fontSize: 13, lineHeight: 22, color: P.inkSoft, textAlign: 'right' }}>تمسح تقدّمك ونقاطك ومنتجك المحفوظ، وتبدأ الرحلة من الواحة.</T>
        <Pressable testID="settings-new-adventure" onPress={onNewAdventure} style={({ pressed }) => [s.resetBtn, { opacity: pressed ? 0.7 : 1 }]} accessibilityRole="button">
          <T weight="bold" style={{ color: P.terracottaDeep, fontSize: 15 }}>ابدأ من جديد</T>
        </Pressable>
      </View>
      <GameButton testID="settings-done" label="تم" onPress={onClose} />
      </ScrollView>
    </View>
  </Modal>;
}

const s = StyleSheet.create({
  backdrop: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(16,16,16,0.35)' },
  sheet: { position: 'absolute', maxHeight: '92%', left: 0, right: 0, bottom: 0, alignSelf: 'center', width: '100%', maxWidth: 520, backgroundColor: P.cream, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, gap: 4 },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: '#E2D4BC', marginBottom: 6 },
  title: { fontSize: 22, color: P.oasisGreen, textAlign: 'right', marginBottom: 4 },
  row: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderColor: '#EADFCC' },
  label: { fontSize: 16, color: P.ink, textAlign: 'right' },
  block: { paddingVertical: 12, gap: 8, borderBottomWidth: 1, borderColor: '#EADFCC' },
  segments: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6 },
  segment: { minHeight: 44, minWidth: 58, flexGrow: 1, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1.5, borderColor: '#DCCDB3', backgroundColor: '#FBF6EC', alignItems: 'center', justifyContent: 'center' },
  segmentOn: { borderColor: P.oasisGreen, backgroundColor: '#E5EEDC' },
  segmentText: { fontSize: 14, color: P.inkSoft },
  segmentTextOn: { color: P.oasisGreen },
  hint: { fontSize: 12.5, lineHeight: 20, color: P.inkSoft, textAlign: 'right' },
  resetCard: { backgroundColor: '#F3EBDD', borderRadius: 18, padding: 14, gap: 6, marginTop: 14, marginBottom: 12 },
  resetBtn: { borderWidth: 1.5, borderColor: P.terracotta, borderRadius: 26, paddingVertical: 11, alignItems: 'center', marginTop: 4 },
});
