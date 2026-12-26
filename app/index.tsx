import { LinearGradient } from 'expo-linear-gradient';
import { SettingsSheet } from '@/components/settings';
import { Feather } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { palette as P } from '@/constants/colors';
import { ConfirmModal, GameButton, T, useEdges } from '@/components/ui';
import { useGame } from '@/context/GameContext';
import { STAGES } from '@/constants/content';

const SKY_TOP = '#5CA8EF';

export default function Home() {
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useEdges();
  const compact = height < 780;
  // Sideways screens wide enough for two halves: art on one side, title and buttons on the other.
  const wide = width > height && width >= 900 && height >= 520;
  const { state, startGame, restart } = useGame();
  const [confirm, setConfirm] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const hasSave =
    state.started || state.completed.length > 0 || state.points > 0 || Object.keys(state.stageProgress).length > 0 || !!state.product;
  const fade = useRef(new Animated.Value(0)).current;
  // Sideways (iPad landscape, laptops) the column keeps at least 420px so the buttons never wrap.
  const frameWidth = height >= width ? width : Math.min(width, Math.max(420, height * (804 / 1748)), 508);
  // The art is placed from the panel's real position: Saud's and Nakhool's faces (Nakhool's chin is 86% down the picture)
  // sit just above the panel on every screen. The picture always covers the width; on tall screens it
  // grows so it also reaches the top, and on short phones only empty sky is trimmed off the top.
  const [panelTop, setPanelTop] = useState<number | null>(null);
  const CHIN = 0.73; // Nakhool's chin in the game render (he is shorter than Saud), so both faces clear the panel
  const coverH = frameWidth * (1920 / 1080);
  const introH = coverH;
  const introW = introH * (1080 / 1920);
  const introTop = panelTop === null ? 0 : Math.min(0, panelTop + 6 - CHIN * introH);

  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 650, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [fade]);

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
                <T style={styles.creditsCreator}>Created by: Yasmin Almomen</T>
                <T style={styles.copyright}>Date Palm model by evolveduk (Sketchfab), CC BY 4.0 · Desert rocks by Erroratten (Sketchfab), CC BY 4.0 · Factory equipment: Kenney (CC0) · Sand, grass and shrub textures: Poly Haven (CC0)</T>
                <T style={styles.copyright}>© 2026 Yasmin Almomen. All rights reserved.</T>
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

  const continueLabel = hasSave && state.completed.length > 0 ? `تابع المغامرة · ${state.completed.length.toLocaleString('ar-SA')}/${STAGES.length.toLocaleString('ar-SA')}` : 'ابدأ المغامرة';
  const onContinue = () => (hasSave ? router.push(introSeen ? '/map' : '/story') : freshStart());

  // Wide screens (laptops, desktops, iPad landscape): a full-screen composition instead of a phone column.
  if (wide) {
    // Full-screen game render; Saud and Nakhool stand on the left, the panel floats on the right.
    // Full-screen game render. It fills the width; on screens squarer than 16:9 (iPad landscape,
    // square windows) the sky continues above it instead of zooming in and cutting Saud off.
    const imgW = width;
    const imgH = imgW * (1080 / 1920);
    const imgTop = height - imgH;
    const panelW = Math.min(500, Math.max(400, width * 0.36));
    const big = height >= 900;
    return (
      <View style={[styles.appRoot, { alignItems: 'stretch', backgroundColor: SKY_TOP }]} testID="home-wide">
        <Image testID="welcome-intro-art" source={require('@/assets/images/home-game-landscape.jpg')} resizeMode="cover"
          style={{ position: 'absolute', width: imgW, height: imgH, left: 0, top: imgTop }}
          accessibilityLabel="سعود ونخول يرحبان بك في الأحساء" />
        {imgTop > 0 ? <LinearGradient pointerEvents="none" colors={[SKY_TOP, 'rgba(92,168,239,0)']} style={{ position: 'absolute', left: 0, right: 0, top: imgTop - 1, height: Math.min(80, imgH * 0.12) }} /> : null}
        <LinearGradient pointerEvents="none" start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} colors={['rgba(246,240,229,0)', 'rgba(246,240,229,0.55)']}
          style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: panelW + 120 }} />
        <Pressable testID="settings-button" accessibilityRole="button" accessibilityLabel="الإعدادات" onPress={() => setSettingsOpen(true)}
          style={({ pressed }) => [styles.settingsBtn, { left: 18, top: top + 16, opacity: pressed ? 0.7 : 1 }]}>
          <Feather name="settings" size={22} color={P.cream} />
        </Pressable>
        <ScrollView style={{ position: 'absolute', width: panelW + 56, right: 0, top: 0, bottom: 0 }}
          contentContainerStyle={{ minHeight: height, justifyContent: 'center', alignItems: 'center', paddingTop: top + 24, paddingBottom: bottom + 24, paddingRight: 32, paddingLeft: 24 }}
          bounces={false} showsVerticalScrollIndicator={false}>
          <Animated.View style={[styles.widePanel, { width: '100%', maxWidth: panelW, opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }]}>
            <T weight="black" style={[styles.wideTitle, big && { fontSize: 112, lineHeight: 140 }]} testID="home-title" accessibilityRole="header">هجر</T>
            <T weight="bold" style={[styles.wideSub, big && { fontSize: 28, lineHeight: 42 }]}>مغامرة في قلب الأحساء</T>
            <View style={[styles.titleDivider, { width: 190, marginTop: 14 }]} accessible={false}>
              <View style={[styles.dividerLine, { backgroundColor: P.gold }]} />
              <View style={[styles.dividerDiamond, { backgroundColor: P.gold }]} />
              <View style={[styles.dividerLine, { backgroundColor: P.gold }]} />
            </View>
            <T style={[styles.lead, styles.wideLead, big && { fontSize: 20, lineHeight: 32 }]}>اكتشف الأحساء، وعش مغامرة بين معالمها وتاريخها.</T>
            <View style={{ gap: 12, marginTop: 22, alignSelf: 'stretch' }}>
              <GameButton testID="continue-button" label={continueLabel} icon="play" variant="oasis" onPress={onContinue} style={{ minHeight: 60 }} contentStyle={{ minHeight: 56 }} />
              <View style={{ flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 12 }}>
                <GameButton testID="start-button" label="مغامرة جديدة" variant="cream" small outlined style={{ flex: 1, minHeight: 52, borderRadius: 28, backgroundColor: P.oasisGreen }} contentStyle={{ minHeight: 48, borderRadius: 26, paddingHorizontal: 10 }} onPress={() => (hasSave ? setConfirm(true) : freshStart())} />
                <GameButton testID="howto-button" label="طريقة اللعب" icon="info" variant="cream" small outlined style={{ flex: 1, minHeight: 52, borderRadius: 28, backgroundColor: P.oasisGreen }} contentStyle={{ minHeight: 48, borderRadius: 26, paddingHorizontal: 10 }} onPress={() => router.push('/how-to')} />
              </View>
              <GameButton testID="duo-button" label="المغامرة الثنائية" icon="users" variant="cream" small outlined style={{ minHeight: 52, borderRadius: 28, backgroundColor: P.oasisGreen }} contentStyle={{ minHeight: 48, borderRadius: 26, paddingHorizontal: 10 }} onPress={() => router.push('/duo' as never)} />
            </View>
            <Pressable testID="credits-button" accessibilityRole="button" accessibilityLabel="عن اللعبة" onPress={() => setCreditsOpen(true)}
              style={({ pressed }) => [styles.creditsLink, { marginTop: 18, opacity: pressed ? 0.65 : 1 }]}>
              <T weight="semi" style={[styles.creditsLinkText, { fontSize: 16 }]}>عن اللعبة</T>
            </Pressable>
            <T style={[styles.welcomeCopyright, { fontSize: 12, lineHeight: 18 }]} testID="welcome-copyright">© 2026 Yasmin Almomen</T>
          </Animated.View>
        </ScrollView>
        {overlays}
      </View>
    );
  }

  return (
    <View style={styles.appRoot}>
      {/* Wider screens: sky-to-floor colours of the art continue either side of the game column. */}
      {width > frameWidth ? <LinearGradient pointerEvents="none" colors={['#54A3ED', '#8FC3F2', '#CDAD78', '#CDAD78']} locations={[0, 0.42, 0.7, 1]} style={{ position: 'absolute', left: 0, top: 0, width, height }} /> : null}
      <View style={[styles.screenFrame, { width: frameWidth }]}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#54A3ED' }]} />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: Math.max(0, height - (introTop + introH)) + 90, backgroundColor: '#CDAD78' }} />
        <Image
          testID="welcome-intro-art"
          source={require('@/assets/images/home-game-portrait.jpg')}
          style={{ position: 'absolute', width: introW, height: introH, left: (frameWidth - introW) / 2, top: introTop }}
          resizeMode="cover"
          accessibilityLabel="سعود ونخول يرحبان بك في الأحساء"
        />
        <LinearGradient pointerEvents="none" colors={['rgba(205,173,120,0)', '#CDAD78']} style={{ position: 'absolute', left: 0, right: 0, top: introTop + introH - 90, height: 92 }} />
        <ScrollView
          style={StyleSheet.absoluteFill}
          contentContainerStyle={[
            styles.homeContent,
            { minHeight: height, paddingTop: top, paddingBottom: bottom + 18 },
          ]}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.homeHeader, compact && styles.homeHeaderCompact]}>
            <Pressable testID="settings-button" accessibilityRole="button" accessibilityLabel="الإعدادات" onPress={() => setSettingsOpen(true)}
              style={({ pressed }) => [styles.settingsBtn, { opacity: pressed ? 0.7 : 1 }]}>
              <Feather name="settings" size={22} color={P.cream} />
            </Pressable>
          </View>
          <Animated.View style={[styles.titleArea, compact && styles.titleAreaCompact, { opacity: fade }]}>
            <T weight="black" style={[styles.title, compact && styles.titleCompact]} testID="home-title" accessibilityRole="header">هجر</T>
            <T weight="bold" style={[styles.sub, compact && styles.subCompact]}>مغامرة في قلب الأحساء</T>
            <View style={[styles.titleDivider, compact && styles.titleDividerCompact]} accessible={false}>
              <View style={styles.dividerLine} />
              <View style={styles.dividerDiamond} />
              <View style={styles.dividerLine} />
            </View>
          </Animated.View>
          <View style={{ flexGrow: 1, minHeight: 8 }} />
          <Animated.View onLayout={e => { const y = e.nativeEvent.layout.y; setPanelTop(prev => (prev !== null && Math.abs(prev - y) < 2 ? prev : y)); }} style={[styles.body, { opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }]}>
            <View style={[styles.actionPanel, compact && styles.actionPanelCompact]}>
              <T style={[styles.lead, compact && styles.leadCompact]}>اكتشف الأحساء، وعش مغامرة بين معالمها وتاريخها.</T>
              <View style={{ gap: compact ? 6 : 8, marginTop: compact ? 6 : 8, alignSelf: 'stretch' }}>
                <GameButton testID="continue-button" label={continueLabel} icon="play" variant="oasis" onPress={onContinue} style={{ minHeight: compact ? 48 : 56 }} contentStyle={{ minHeight: compact ? 44 : 52 }} />
                <View style={{ flexDirection: 'row-reverse', alignItems: 'flex-start', gap: compact ? 8 : 9 }}>
                  <GameButton testID="start-button" label="مغامرة جديدة" variant="cream" small outlined style={{ flex: 1, minHeight: compact ? 44 : 50, borderRadius: compact ? 24 : 28, backgroundColor: P.oasisGreen }} contentStyle={{ minHeight: compact ? 40 : 46, borderRadius: compact ? 22 : 26, paddingHorizontal: compact ? 5 : 8 }} onPress={() => hasSave ? setConfirm(true) : freshStart()} />
                  <GameButton testID="howto-button" label="طريقة اللعب" icon="info" variant="cream" small outlined style={{ flex: 1, minHeight: compact ? 44 : 50, borderRadius: compact ? 24 : 28, backgroundColor: P.oasisGreen }} contentStyle={{ minHeight: compact ? 40 : 46, borderRadius: compact ? 22 : 26, paddingHorizontal: compact ? 5 : 8 }} onPress={() => router.push('/how-to')} />
                </View>
                <GameButton testID="duo-button" label="المغامرة الثنائية" icon="users" variant="cream" small outlined style={{ minHeight: compact ? 44 : 50, borderRadius: compact ? 24 : 28, backgroundColor: P.oasisGreen }} contentStyle={{ minHeight: compact ? 40 : 46, borderRadius: compact ? 22 : 26, paddingHorizontal: compact ? 5 : 8 }} onPress={() => router.push('/duo' as never)} />
              </View>
            </View>
            <Pressable
              testID="credits-button"
              accessibilityRole="button"
              accessibilityLabel="عن اللعبة"
              onPress={() => setCreditsOpen(true)}
              style={({ pressed }) => [styles.creditsLink, compact && styles.creditsLinkCompact, { opacity: pressed ? 0.65 : 1 }]}
            >
              <T weight="semi" style={[styles.creditsLinkText, compact && styles.creditsLinkTextCompact]}>عن اللعبة</T>
            </Pressable>
            <T style={styles.welcomeCopyright} testID="welcome-copyright">© 2026 Yasmin Almomen</T>
          </Animated.View>
        </ScrollView>
      </View>

      {overlays}
    </View>
  );
}

const styles = StyleSheet.create({
  widePanel: { alignItems: 'center', backgroundColor: 'rgba(246,240,229,0.94)', borderRadius: 28, paddingHorizontal: 28, paddingVertical: 26, borderWidth: 1, borderColor: 'rgba(220,199,159,0.9)', shadowColor: '#1D3A2B', shadowOpacity: 0.22, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  wideTitle: { fontSize: 92, lineHeight: 116, color: P.oasisGreen, textAlign: 'center', fontFamily: 'IBMPlexSansArabic_700Bold' },
  wideSub: { fontSize: 24, lineHeight: 36, color: P.palmDeep, textAlign: 'center' },
  wideLead: { fontSize: 18, lineHeight: 29, maxWidth: 420, marginTop: 18 },
  settingsBtn: { position: 'absolute', left: 14, top: 10, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(41,77,59,0.85)', borderWidth: 1.5, borderColor: 'rgba(246,240,229,0.6)', alignItems: 'center', justifyContent: 'center' },
  appRoot: { flex: 1, alignItems: 'center', backgroundColor: P.sand },
  screenFrame: { flex: 1, position: 'relative', overflow: 'hidden', backgroundColor: P.sand },
  homeContent: { flexGrow: 1, paddingHorizontal: 12, justifyContent: 'flex-start' },
  homeHeader: { position: 'relative', minHeight: 16, justifyContent: 'center', zIndex: 5 },
  homeHeaderCompact: { minHeight: 0 },
  titleArea: { alignItems: 'center', paddingHorizontal: 20, paddingTop: 1, paddingBottom: 8 },
  titleAreaCompact: { paddingBottom: 4 },
  title: { fontSize: 68, lineHeight: 86, color: '#FFFFFF', textAlign: 'center', fontFamily: 'IBMPlexSansArabic_700Bold', textShadowColor: 'rgba(25,60,40,0.75)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 3 } },
  titleCompact: { fontSize: 56, lineHeight: 68 },
  sub: { fontSize: 19, lineHeight: 30, color: '#FFFFFF', textAlign: 'center', marginTop: 2, textShadowColor: 'rgba(25,60,40,0.7)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 } },
  subCompact: { fontSize: 15, lineHeight: 24, marginTop: 0 },
  titleDivider: { width: 154, marginTop: 8, marginBottom: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  titleDividerCompact: { width: 132, marginTop: 5, marginBottom: 0 },
  dividerLine: { flex: 1, height: 1.5, backgroundColor: 'rgba(255,255,255,0.85)' },
  dividerDiamond: { width: 8, height: 8, backgroundColor: '#FFFFFF', transform: [{ rotate: '45deg' }] },
  body: { width: '100%', maxWidth: 508, alignSelf: 'center', paddingHorizontal: 8, alignItems: 'center', marginTop: 0 },
  actionPanel: { width: '100%', paddingHorizontal: 14, paddingVertical: 9, alignItems: 'center', backgroundColor: P.heritageCream, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(220,199,159,0.9)', shadowColor: P.shadow, shadowOpacity: 0.2, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 6 },
  actionPanelCompact: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 21 },
  lead: { fontSize: 15, lineHeight: 22, color: P.inkSoft, textAlign: 'center', maxWidth: 285 },
  leadCompact: { fontSize: 14, lineHeight: 19, maxWidth: 260 },
  creditsLink: { minHeight: 30, paddingHorizontal: 16, justifyContent: 'center', alignSelf: 'center', marginTop: 8, backgroundColor: 'transparent', borderWidth: 0, borderRadius: 0, shadowOpacity: 0, elevation: 0 },
  creditsLinkCompact: { minHeight: 27, marginTop: 5, paddingHorizontal: 12 },
  creditsLinkText: { fontSize: 14, color: P.oasisGreen, textAlign: 'center' },
  creditsLinkTextCompact: { fontSize: 13 },
  welcomeCopyright: { fontSize: 10, lineHeight: 15, color: P.palmDeep, textAlign: 'center', writingDirection: 'ltr', marginBottom: 1 },
  creditsOverlay: { flex: 1, backgroundColor: P.overlay, paddingHorizontal: 24, justifyContent: 'center' },
  creditsScroll: { flexGrow: 0, width: '100%', maxWidth: 420, alignSelf: 'center' },
  creditsScrollContent: { flexGrow: 1, justifyContent: 'center' },
  creditsCard: { backgroundColor: P.cream, borderRadius: 24, borderWidth: 1, borderColor: P.dune, paddingHorizontal: 22, paddingVertical: 20, gap: 11 },
  creditsTitle: { fontSize: 22, lineHeight: 32, color: P.dateDark, textAlign: 'center' },
  creditsTagline: { fontSize: 17, lineHeight: 26, color: P.oasisGreen, textAlign: 'center' },
  creditsDescription: { fontSize: 15, lineHeight: 25, color: P.dateDark, textAlign: 'center', writingDirection: 'rtl' },
  creditsCreator: { fontSize: 12, lineHeight: 18, color: P.date, textAlign: 'center', writingDirection: 'ltr', marginTop: 2 },
  copyright: { fontSize: 11, lineHeight: 18, color: P.inkSoft, textAlign: 'center', writingDirection: 'ltr', marginBottom: 2 },
});
