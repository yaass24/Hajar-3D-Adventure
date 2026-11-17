import React from 'react';
import { Modal, Pressable, StyleSheet, Switch, View } from 'react-native';
import { usePrefs } from '@/constants/prefs';
import { palette as P } from '@/constants/colors';
import { GameButton, T, useEdges } from '@/components/ui';

function Row({ label, value, onChange, testID }: { label: string; value: boolean; onChange: (v: boolean) => void; testID: string }) {
  return <View style={s.row}>
    <T weight="semi" style={s.label}>{label}</T>
    <Switch testID={testID} value={value} onValueChange={onChange}
      trackColor={{ false: '#B3AA9A', true: P.oasisGreen }} thumbColor={P.cream} {...({ activeThumbColor: P.cream } as object)} />
  </View>;
}

/** Bottom sheet with sound, music and vibration switches, and starting a new adventure. */
export function SettingsSheet({ visible, onClose, onNewAdventure }: { visible: boolean; onClose: () => void; onNewAdventure: () => void }) {
  const { bottom } = useEdges();
  const [prefs, update] = usePrefs();
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel="إغلاق الإعدادات" />
    <View style={[s.sheet, { paddingBottom: bottom + 18 }]} testID="settings-sheet" accessibilityViewIsModal>
      <View style={s.handle} />
      <T weight="black" style={s.title} accessibilityRole="header">الإعدادات</T>
      <Row testID="setting-sfx" label="المؤثرات الصوتية" value={prefs.sfx} onChange={v => update({ sfx: v })} />
      <Row testID="setting-music" label="الموسيقى" value={prefs.music} onChange={v => update({ music: v })} />
      <Row testID="setting-vibration" label="الاهتزاز" value={prefs.vibration} onChange={v => update({ vibration: v })} />
      <View style={s.resetCard}>
        <T weight="black" style={{ fontSize: 15, color: P.ink, textAlign: 'right' }}>مغامرة جديدة</T>
        <T style={{ fontSize: 13, lineHeight: 22, color: P.inkSoft, textAlign: 'right' }}>تمسح تقدّمك ونقاطك ومنتجك المحفوظ، وتبدأ الرحلة من الواحة.</T>
        <Pressable testID="settings-new-adventure" onPress={onNewAdventure} style={({ pressed }) => [s.resetBtn, { opacity: pressed ? 0.7 : 1 }]} accessibilityRole="button">
          <T weight="bold" style={{ color: P.terracottaDeep, fontSize: 15 }}>ابدأ من جديد</T>
        </Pressable>
      </View>
      <GameButton testID="settings-done" label="تم" onPress={onClose} />
    </View>
  </Modal>;
}

const s = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(16,16,16,0.35)' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, alignSelf: 'center', width: '100%', maxWidth: 520, marginHorizontal: 'auto', backgroundColor: P.cream, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10, gap: 4 },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: '#E2D4BC', marginBottom: 6 },
  title: { fontSize: 22, color: P.oasisGreen, textAlign: 'right', marginBottom: 4 },
  row: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderColor: '#EADFCC' },
  label: { fontSize: 16, color: P.ink },
  resetCard: { backgroundColor: '#F3EBDD', borderRadius: 18, padding: 14, gap: 6, marginTop: 14, marginBottom: 12 },
  resetBtn: { borderWidth: 1.5, borderColor: P.terracotta, borderRadius: 26, paddingVertical: 11, alignItems: 'center', marginTop: 4 },
});
