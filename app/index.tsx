import { onSikka } from '@/constants/platform';
import { C, shade } from '@/components/home/kit';
import { SettingsSheet } from '@/components/settings';
import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { ConfirmModal, GameButton, T, tap, useEdges } from '@/components/ui';
import { useGame } from '@/context/GameContext';
import { STAGES } from '@/constants/content';
import { useScreenMode, useTouchFirst } from '@/hooks/useScreenMode';
import { HomeProps } from '@/components/home/kit';
import { ConsoleHome } from '@/components/home/ConsoleHome';
import { LaptopHome } from '@/components/home/LaptopHome';
import { PhoneHome, TabletHome } from '@/components/home/TouchHome';

/** Title screen: one identity, a layout per device (PlayStation mode, laptop website, iPad, phone). */
export default function Home() {
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useEdges();
  const touch = useTouchFirst();
  const mode = useScreenMode();
  const { state, startGame, restart, isUnlocked, isCompleted } = useGame();
  const [confirm, setConfirm] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const hasSave =
    state.started || state.completed.length > 0 || state.points > 0 || Object.keys(state.stageProgress).length > 0 || !!state.product;

  const freshStart = () => {
    startGame();
    router.push('/story');
  };
  const introSeen = !!state.adventure?.introSeen;

  const overlays = <>
      {creditsOpen ? (
        <Modal transparent animationType="fade" onRequestClose={() => setCreditsOpen(false)}>
          <View style={[styles.creditsOverlay, { paddingTop: top + 20, paddingBottom: bottom + 20 }]}>
            <ScrollView
              style={[styles.creditsScroll, { maxHeight: Math.max(180, height - top - bottom - 40) }]}
              contentContainerStyle={styles.creditsScrollContent}
              bounces={false}
            >
              <View style={styles.creditsCard} accessibilityViewIsModal testID="credits-panel">
                <T weight="black" style={styles.creditsTitle} accessibilityRole="header">عن اللعبة</T>
                <T weight="semi" style={styles.creditsTagline} testID="about-tagline">من أرض الحضارات «الحسا» إلى العالم 🌴</T>
                <T style={styles.creditsDescription} testID="about-description">«هجر | HAJAR» لعبة مغامرات ثلاثية الأبعاد مستوحاة من تاريخ الأحساء وتراثها، تأخذ اللاعب في رحلة تفاعلية لاستكشاف معالمها وهويتها المحلية.</T>
                {onSikka() ? null : <T style={styles.creditsCreator}>Created by: Yasmin Almomen</T>}
                <T style={styles.copyright}>Date Palm model by evolveduk (Sketchfab), CC BY 4.0 · Desert rocks by Erroratten (Sketchfab), CC BY 4.0 · Factory equipment: Kenney (CC0) · Sand, grass and shrub textures: Poly Haven (CC0)</T>
                {onSikka() ? null : <T style={styles.copyright}>© 2026 Yasmin Almomen. All rights reserved.</T>}
                <GameButton testID="close-credits" label="إغلاق" variant="cream" small onPress={() => setCreditsOpen(false)} />
              </View>
            </ScrollView>
          </View>
        </Modal>
      ) : null}

      <SettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} onNewAdventure={() => { setSettingsOpen(false); setConfirm(true); }} />
      <ConfirmModal
        visible={confirm}
        title="مغامرة جديدة؟"
        message="سيُمسح تقدّمك ونقاطك ومنتجك المحفوظ، وتبدأ الرحلة من الواحة."
        confirmLabel="نعم، ابدأ من جديد"
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          restart();
          router.push('/story');
        }}
      />
  </>;

  const stages = STAGES.map((info, index) => ({ info, index, done: isCompleted(info.id), locked: !isUnlocked(info.id) }));
  const next = stages.findIndex(s => !s.done && !s.locked);
  const props: HomeProps = {
    stages,
    current: next < 0 ? stages.length - 1 : next,
    points: state.points,
    hasSave,
    onContinue: () => { tap(); if (hasSave) router.push(introSeen ? '/map' : '/story'); else freshStart(); },
    onNew: () => { tap(); if (hasSave) setConfirm(true); else freshStart(); },
    onStage: s => {
      if (s.locked) { tap('warn'); return; }
      tap();
      if (!hasSave) freshStart();
      else router.push((introSeen ? s.info.route : '/story') as never);
    },
    onHowTo: () => { tap(); router.push('/how-to'); },
    onSettings: () => { tap(); setSettingsOpen(true); },
    onCredits: () => { tap(); setCreditsOpen(true); },
    go: path => { tap(); router.push(path as never); },
    playstation: mode.playstation,
    pad: mode.pad,
    setMode: mode.setMode,
  };

  const landscape = width > height;
  const laptop = !touch && width >= 900;
  const Layout = landscape && width >= 900 && height >= 480 && mode.playstation ? ConsoleHome
    : laptop ? LaptopHome
    : width >= 700 ? TabletHome : PhoneHome;
  return (
    <View style={styles.root}>
      <Layout {...props} />
      {overlays}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E1F16' },
  creditsOverlay: { flex: 1, backgroundColor: shade(0.78), paddingHorizontal: 24, justifyContent: 'center' },
  creditsScroll: { flexGrow: 0, width: '100%', maxWidth: 420, alignSelf: 'center' },
  creditsScrollContent: { flexGrow: 1, justifyContent: 'center' },
  creditsCard: { backgroundColor: C.panel, borderRadius: 8, borderWidth: 1, borderColor: C.line, paddingHorizontal: 22, paddingVertical: 20, gap: 11 },
  creditsTitle: { fontSize: 22, lineHeight: 32, color: C.white, textAlign: 'center' },
  creditsTagline: { fontSize: 17, lineHeight: 26, color: C.white, textAlign: 'center' },
  creditsDescription: { fontSize: 15, lineHeight: 25, color: C.white, textAlign: 'center', writingDirection: 'rtl' },
  creditsCreator: { fontSize: 12, lineHeight: 18, color: C.white, textAlign: 'center', writingDirection: 'ltr', marginTop: 2 },
  copyright: { fontSize: 11, lineHeight: 18, color: C.soft, textAlign: 'center', writingDirection: 'ltr', marginBottom: 2 },
});
