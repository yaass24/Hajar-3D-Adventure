import { NakhoolFacts } from '@/components/NakhoolFacts';
import { entriesFor, STAGE_LANDMARK } from '@/constants/encyclopedia';
import { playSfx } from '@/constants/sound';
import { StageStamp } from '@/components/StageStamp';
import { UQAIR_INFO } from '@/constants/uqairInfo';
import React, { ReactNode, useEffect, useRef, useState } from 'react';
import { AppState, Image, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { palette as P } from '@/constants/colors';
import { nextStageId, previousStageId, StageInfo, stageNumber, STAGES } from '@/constants/content';
import { BISHT_DESIGNS, EMPTY_ADVENTURE, OASIS_DISCOVERY_LABELS, OASIS_DISCOVERY_POINTS, PACKAGING_STYLES } from '@/constants/adventure';
import { useGame } from '@/context/GameContext';
import { Card, GameButton, goToMap, T, tap, useEdges } from '@/components/ui';
import { EmbroideryArt, PatternArt, Pose, SyrupBottle, Sparkles } from '@/components/Characters';
import { Basket } from '@/components/Art';
import { UqairSceneArtwork } from '@/components/adventure-3d/UqairMapLandmark';
import { CameraMode, nextCameraMode } from '@/constants/cameraFollow';
import { usePrefs } from '@/constants/prefs';

export function useAdventure() {
  const { state } = useGame();
  return state.adventure ?? EMPTY_ADVENTURE;
}

/** Pause state that also auto-pauses when the app leaves the foreground. */
/** A phone held sideways: short screen, so the HUD and controls shrink to leave the scene visible. */
export function useCompactLandscape() {
  const { width, height } = useWindowDimensions();
  return width > height && height < 520;
}

/** Laptops, desktops and tablets: action buttons sit in a side column instead of spanning the screen. */
export function useWideScreen() {
  const { width } = useWindowDimensions();
  return width >= 900;
}

export function usePause() {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') setPaused(true);
    });
    return () => sub.remove();
  }, []);
  return [paused, setPaused] as const;
}

/** Fixed-step clock: ticks only while running; dt is clamped so resume never jumps. */
export function useGameClock(running: boolean, onTick: (dt: number) => void) {
  const cb = useRef(onTick);
  cb.current = onTick;
  useEffect(() => {
    if (!running) return;
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const dt = Math.min(now - last, 60);
      last = now;
      cb.current(dt);
    }, 33);
    return () => clearInterval(id);
  }, [running]);
}

const CAMERA_MODE_NAMES: Record<CameraMode, string> = {
  follow: 'تتبع',
  'first-person': 'أول',
  wide: 'واسع',
};

export function CameraModeButton({ mode, onChange, testID = 'camera-mode-button' }: {
  mode: CameraMode;
  onChange: (mode: CameraMode) => void;
  testID?: string;
}) {
  return <Pressable
    testID={testID}
    accessibilityRole="button"
    accessibilityLabel={`تغيير زاوية الكاميرا. الوضع الحالي: ${CAMERA_MODE_NAMES[mode]}`}
    onPress={() => onChange(nextCameraMode(mode))}
    style={st.cameraModeButton}
  >
    <Feather name="camera" size={15} color={P.cream} />
    <T weight="bold" style={st.cameraModeText}>{CAMERA_MODE_NAMES[mode]}</T>
  </Pressable>;
}

export function nextRoute(id: number) {
  const next = nextStageId(id);
  const n = next === undefined ? undefined : STAGES.find((x) => x.id === next);
  return n ? n.route : '/map';
}

export function SceneBackground({ stage, dim = 0.15 }: { stage: StageInfo; dim?: number }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {stage.key === 'uqair' ? <UqairSceneArtwork /> : stage.image ? <Image source={stage.image} style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} resizeMode="cover" /> : null}
      <LinearGradient colors={['rgba(30,20,10,0.55)', `rgba(30,20,10,${dim})`, `rgba(30,20,10,${dim})`, 'rgba(30,20,10,0.6)']} locations={[0, 0.22, 0.7, 1]} style={StyleSheet.absoluteFill} />
    </View>
  );
}

export function LockedStage({ stage }: { stage: StageInfo }) {
  const { top, bottom } = useEdges();
  const previous = previousStageId(stage.id);
  const prev = previous === undefined ? undefined : STAGES.find((x) => x.id === previous);
  return (
    <View style={{ flex: 1 }} testID="stage-locked">
      <SceneBackground stage={stage} dim={0.55} />
      <View style={{ flex: 1, padding: 22, paddingTop: top + 30, paddingBottom: bottom + 20, justifyContent: 'center', gap: 16 }}>
        <Card>
          <View style={{ flexDirection: 'row-reverse', gap: 8, alignItems: 'center' }}>
            <Feather name="lock" size={20} color={P.terracotta} />
            <T weight="black" style={{ fontSize: 20 }}>{`${stage.name} مغلقة`}</T>
          </View>
          <T style={{ fontSize: 16, lineHeight: 28 }}>{`أكمل ${prev?.name ?? 'المحطة السابقة'} أولًا، فكل محطة تضيف شيئًا لمنتج المعرض.`}</T>
        </Card>
        <GameButton testID="locked-map" label="العودة إلى الخريطة" icon="map" onPress={() => goToMap()} />
      </View>
    </View>
  );
}

export function InventoryPanel() {
  const { state } = useGame();
  const adv = useAdventure();
  const pk = PACKAGING_STYLES.find((x) => x.key === adv.packaging);
  const hasProduct = state.completed.includes(5);
  // Every row has the same shape: icon, text, and a fixed picture slot on the left.
  // Items not collected yet are faded with a lock, so the bag reads at a glance.
  const Row = ({ icon, title, value, got, children }: { icon: keyof typeof Feather.glyphMap; title: string; value: string; got: boolean; children?: ReactNode }) => (
    <View style={[st.invRow, !got && { opacity: 0.55 }]}>
      <View style={[st.invIcon, { backgroundColor: got ? P.oasisGreen : '#B3AA9A' }]}><Feather name={icon} size={18} color={P.cream} /></View>
      <View style={{ flex: 1 }}>
        <T weight="black" style={{ fontSize: 15 }}>{title}</T>
        <T style={{ fontSize: 13, color: P.inkSoft, lineHeight: 21 }} numberOfLines={2}>{value}</T>
      </View>
      <View style={st.invThumb}>{got ? (children ?? <Feather name="check" size={22} color={P.gold} />) : <Feather name="lock" size={18} color="#A79C8A" />}</View>
    </View>
  );
  const discoveries = adv.oasisDiscoveries.length;
  return (
    <View testID="inventory" style={{ gap: 8 }}>
      <Row icon="sun" title="التمور المجموعة" got={adv.dates > 0} value={adv.dates > 0 ? `${adv.dates.toLocaleString('ar-SA')} عذوق ناضجة` : 'تُجمع في واحة الأحساء'}>
        <Basket size={50} fill={adv.dates} />
      </Row>
      <Row icon="feather" title="عناصر التصميم" got={adv.patterns.length > 0} value={adv.patterns.length ? adv.patterns.map((p) => (p === 'rock' ? 'نقش الصخر' : 'نقش القوس')).join(' · ') : 'تُكتشف في القارة وقصر إبراهيم'}>
        {adv.patterns.length ? <View style={{ flexDirection: 'row-reverse', gap: 3 }}>{adv.patterns.map((p) => <PatternArt key={p} kind={p} size={28} />)}</View> : null}
      </Row>
      <Row icon="box" title="مواد التغليف" got={!!adv.container} value={adv.container ? `عبوة زجاجية شفافة${adv.motif !== 'none' ? ' مع زخرفة' : ''}` : 'تُختار في سوق القيصرية'} />
      <Row icon="scissors" title="إلهام التطريز" got={!!adv.bishtDesign} value={adv.bishtDesign ? `${BISHT_DESIGNS.find((d) => d.key === adv.bishtDesign)?.name ?? ''} · دكان البشوت` : 'من دكان البشوت في القيصرية'}>
        {adv.bishtDesign ? <EmbroideryArt design={adv.bishtDesign} width={52} height={15} /> : null}
      </Row>
      <Row icon="compass" title="اكتشافات الواحة" got={discoveries > 0} value={discoveries > 0 ? `${adv.oasisDiscoveries.map(d => OASIS_DISCOVERY_LABELS[d]).join('، ')} · ${(discoveries * OASIS_DISCOVERY_POINTS).toLocaleString('ar-SA')} نقطة` : 'استكشف الواحة لتجدها'} />
      <Row icon="droplet" title="المنتج النهائي" got={hasProduct} value={hasProduct ? `دبس التمر · ${pk?.name ?? ''}` : 'يُصنع في مصنع التمور'}>
        {hasProduct ? <SyrupBottle embroidery={adv.bishtDesign} style={adv.packaging} motif={adv.motif} size={40} /> : null}
      </Row>
    </View>
  );
}

export function InventoryModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={st.modalBack}>
        <View style={st.sheet}>
          <View style={st.sheetHead}>
            <T weight="black" style={{ fontSize: 21, color: P.oasisGreen }}>حقيبة الرحلة</T>
            <Pressable testID="inventory-close" accessibilityLabel="إغلاق" onPress={onClose} hitSlop={10}><Feather name="x" size={24} color={P.date} /></Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingBottom: 6 }}><InventoryPanel /></ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function PauseMenu({ visible, onResume, onRetry }: { visible: boolean; onResume: () => void; onRetry: () => void }) {
  const [inv, setInv] = useState(false);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onResume}>
      <View style={st.modalBack}>
        <View style={st.sheet} testID="pause-menu">
          <T weight="black" style={{ fontSize: 22, textAlign: 'center' }}>استراحة قصيرة</T>
          <T style={{ fontSize: 14, color: P.inkSoft, textAlign: 'center' }}>توقف الوقت والحركة. تقدّمك محفوظ.</T>
          {inv ? <InventoryPanel /> : null}
          <PauseSettings />
          <View style={{ gap: 10, marginTop: 6 }}>
            <GameButton testID="pause-resume" label="استئناف" icon="play" onPress={onResume} small />
            <GameButton testID="pause-inventory" label={inv ? 'إخفاء الحقيبة' : 'الحقيبة'} icon="briefcase" variant="cream" onPress={() => setInv(!inv)} small />
            <GameButton testID="pause-retry" label="إعادة المحطة" icon="rotate-ccw" variant="cream" onPress={onRetry} small />
            <GameButton testID="pause-map" label="خريطة الرحلة" icon="map" variant="ghost" onPress={() => { onResume(); goToMap(); }} small />
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Quick sound switches inside the game, without leaving the stage. Same settings as the home screen sheet. */
function PauseSettings() {
  const [prefs, update] = usePrefs();
  const items: { key: 'sfx' | 'music' | 'vibration'; label: string; on: React.ComponentProps<typeof Feather>['name']; off: React.ComponentProps<typeof Feather>['name'] }[] = [
    { key: 'sfx', label: 'المؤثرات', on: 'volume-2', off: 'volume-x' },
    { key: 'music', label: 'الموسيقى', on: 'music', off: 'slash' },
  ];
  if (Platform.OS !== 'web' || (typeof navigator !== 'undefined' && 'vibrate' in navigator)) items.push({ key: 'vibration', label: 'الاهتزاز', on: 'smartphone', off: 'slash' });
  const allOff = !prefs.sfx && !prefs.music;
  return <View testID="pause-settings" style={st.pauseSettings}>
    <Pressable testID="pause-mute-all" accessibilityRole="switch" accessibilityState={{ checked: allOff }} accessibilityLabel="كتم كل الأصوات"
      onPress={() => update(allOff ? { sfx: true, music: true } : { sfx: false, music: false })}
      style={[st.pauseToggle, st.pauseToggleWide, allOff && st.pauseToggleOff]}>
      <Feather name={allOff ? 'volume-x' : 'volume-2'} size={18} color={allOff ? P.cream : P.palmDeep} />
      <T weight="bold" style={[st.pauseToggleText, allOff && { color: P.cream }]}>{allOff ? 'الصوت مكتوم' : 'كتم الصوت'}</T>
    </Pressable>
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {items.map(it => <Pressable key={it.key} testID={`pause-setting-${it.key}`} accessibilityRole="switch" accessibilityState={{ checked: prefs[it.key] }} accessibilityLabel={it.label}
        onPress={() => update({ [it.key]: !prefs[it.key] })} style={[st.pauseToggle, { flex: 1 }, !prefs[it.key] && st.pauseToggleDim]}>
        <Feather name={prefs[it.key] ? it.on : it.off} size={16} color={prefs[it.key] ? P.palmDeep : P.inkSoft} />
        <T weight="bold" style={[st.pauseToggleText, !prefs[it.key] && { color: P.inkSoft, textDecorationLine: 'line-through' }]}>{it.label}</T>
      </Pressable>)}
    </View>
  </View>;
}

/** In-stage heads-up display. */
export function HUD({ stage, objective, counter, onPause, cameraMode, onCameraModeChange, cameraButtonTestID }: {
  stage: StageInfo;
  objective: string;
  counter?: string;
  onPause: () => void;
  cameraMode?: CameraMode;
  onCameraModeChange?: (mode: CameraMode) => void;
  cameraButtonTestID?: string;
}) {
  const { top } = useEdges();
  const compact = useCompactLandscape();
  if (compact) return (
    <View style={[st.hud, st.hudCompact, { paddingTop: Math.max(4, top) }]}>
      <View testID="gameplay-header" style={st.hudCompactRow}>
        <Pressable testID="pause-button" accessibilityLabel="إيقاف مؤقت" onPress={() => { tap(); onPause(); }} style={[st.round, st.roundSmall]} hitSlop={6}>
          <Feather name="pause" size={16} color={P.cream} />
        </Pressable>
        <View testID="hud-objective" style={[st.objective, st.objectiveCompact]}>
          <Feather name="flag" size={12} color={P.gold} />
          <T weight="medium" numberOfLines={1} style={[st.objectiveText, { fontSize: 12.5, lineHeight: 18 }]}>{objective}</T>
          {counter ? <View style={st.objectiveCounter} testID="hud-counter">
            <T weight="black" numberOfLines={1} style={st.objectiveCounterText}>{counter}</T>
          </View> : null}
        </View>
        <View testID="gameplay-title" pointerEvents="none" style={{ maxWidth: 170 }}>
          <T weight="black" numberOfLines={1} style={[st.hudStageName, { fontSize: 14, lineHeight: 19 }]}>{stage.name}</T>
        </View>
        {cameraMode && onCameraModeChange ? <CameraModeButton mode={cameraMode} onChange={onCameraModeChange} testID={cameraButtonTestID} /> : null}
      </View>
      <NakhoolFacts stageKey={stage.key} compact />
    </View>
  );
  return (
    <View style={[st.hud, { paddingTop: top + 4 }]}>
      <View testID="gameplay-header" style={st.hudHeader}>
        <View testID="gameplay-title" pointerEvents="none" style={st.hudTitle}>
          <T weight="semi" style={st.hudStageNumber}>{`المحطة ${stageNumber(stage.id).toLocaleString('ar-SA')} من ${STAGES.length.toLocaleString('ar-SA')}`}</T>
          <T weight="black" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={st.hudStageName}>{stage.name}</T>
        </View>
        <View style={st.hudLeftControl}>
        <Pressable testID="pause-button" accessibilityLabel="إيقاف مؤقت" onPress={() => { tap(); onPause(); }} style={st.round} hitSlop={6}>
          <Feather name="pause" size={20} color={P.cream} />
        </Pressable>
        </View>
        {cameraMode && onCameraModeChange ? <View style={st.hudRightControl}>
          <CameraModeButton mode={cameraMode} onChange={onCameraModeChange} testID={cameraButtonTestID} />
        </View> : null}
      </View>
      <View style={st.objective} testID="hud-objective">
        <Feather name="flag" size={14} color={P.gold} />
        <T weight="medium" style={st.objectiveText}>{objective}</T>
        {counter ? <View style={st.objectiveCounter} testID="hud-counter">
          <T weight="black" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72} style={st.objectiveCounterText}>{counter}</T>
        </View> : null}
      </View>
      <NakhoolFacts stageKey={stage.key} />
    </View>
  );
}

/** Nakhool's speech strip (bottom of play screens). */
export function Speech({ text, pose = 'idle', hint, children }: { text: string; pose?: Pose; hint?: string; children?: ReactNode }) {
  const { bottom } = useEdges();
  const [showHint, setShowHint] = useState(false);
  return (
    <View style={[st.speechWrap, { paddingBottom: bottom + 8 }]}>
      {children}
      <View style={st.speechRow}>
        <View style={st.speech} testID="nakhool-speech">
          <T weight="medium" style={{ fontSize: 15, lineHeight: 24 }}>{showHint && hint ? hint : text}</T>
          {hint ? (
            <Pressable testID="hint-button" onPress={() => setShowHint(!showHint)} hitSlop={8} style={st.hintBtn}>
              <Feather name="help-circle" size={14} color={P.terracotta} />
              <T weight="semi" style={{ fontSize: 13, color: P.terracotta }}>{showHint ? 'إخفاء التلميح' : 'تلميح'}</T>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

/** Stage intro over the environment art. */
export function SceneIntro({ stage, done, onStart, live = false }: { stage: StageInfo; done: boolean; onStart: () => void; live?: boolean }) {
  const { top, bottom } = useEdges();
  return (
    <View style={{ flex: 1 }} testID="stage-intro">
      {live ? <LinearGradient pointerEvents="none" colors={['rgba(30,20,10,0.45)', 'rgba(30,20,10,0)', 'rgba(30,20,10,0)', 'rgba(30,20,10,0.35)']} locations={[0, 0.18, 0.6, 1]} style={StyleSheet.absoluteFill} /> : <SceneBackground stage={stage} dim={0.1} />}
      <View style={{ paddingTop: top + 8, paddingHorizontal: 14, flexDirection: 'row-reverse', justifyContent: 'space-between' }}>
        <Pressable testID="back-button" accessibilityLabel="رجوع" onPress={() => goToMap()} style={st.round}><Feather name="arrow-right" size={20} color={P.cream} /></Pressable>
        <View style={st.tag}><T weight="bold" style={{ color: P.cream, fontSize: 13 }}>{`المحطة ${stageNumber(stage.id).toLocaleString('ar-SA')} من ${STAGES.length.toLocaleString('ar-SA')}`}</T></View>
      </View>
      <View style={{ flex: 1 }} />
      <View style={[st.introCard, { paddingBottom: bottom + 16 }]}>
        <View style={{ flexDirection: 'row-reverse', alignItems: 'flex-end', gap: 8 }}>
          <View style={{ flex: 1, paddingBottom: 8 }}>
            <T weight="semi" style={{ color: P.terracotta, fontSize: 13 }}>{stage.short}</T>
            <T weight="black" style={{ fontSize: 26, color: P.dateDark, lineHeight: 42 }}>{stage.name}</T>
          </View>
        </View>
        <T weight="semi" style={{ fontSize: 16, lineHeight: 28 }}>{`نخول: «${stage.intro}»`}</T>
        {stage.key === 'uqair' ? <View style={{ gap: 6 }}>
          <T style={{ fontSize: 14, lineHeight: 25, color: P.inkSoft }}>{UQAIR_INFO.intro}</T>
          <GameButton testID="open-about-uqair" label="اقرأ عن العقير" icon="book-open" variant="cream" small onPress={() => router.push('/about-uqair' as never)} />
        </View> : null}
        <LearnList stageKey={stage.key} mode="intro" />
        <View style={st.goalBox}>
          <View style={{ flexDirection: 'row-reverse', gap: 6, alignItems: 'center' }}>
            <Feather name="flag" size={16} color={P.terracotta} />
            <T weight="black" style={{ color: P.terracotta, fontSize: 15 }}>المهمة</T>
          </View>
          <T style={{ fontSize: 15, lineHeight: 26 }}>{stage.goal}</T>
          <T weight="bold" style={{ fontSize: 13, color: P.palm }}>{`يضيف للمعرض: ${stage.contribution}`}</T>
        </View>
        {done ? <T style={{ fontSize: 13, color: P.inkSoft }}>أكملت هذه المحطة سابقًا. العب مجددًا للمتعة؛ نتائج حملتك الأصلية ونقاطك محفوظة ولن تتغير.</T> : null}
        <GameButton testID="start-stage" label={done ? 'العب مجددًا' : 'ابدأ'} icon="play" onPress={onStart} />
      </View>
    </View>
  );
}

export function SceneComplete({ stage, title, fact, nameFact, awarded, reward, onReplay, live }: { stage: StageInfo; title: string; fact?: string; nameFact?: string; awarded: boolean; reward?: ReactNode; onReplay: () => void; live?: ReactNode }) {
  const { top, bottom } = useEdges();
  const nextId = nextStageId(stage.id);
  const next = nextId === undefined ? undefined : STAGES.find((x) => x.id === nextId);
  useEffect(() => { const t = setTimeout(() => playSfx('stamp'), 350); return () => clearTimeout(t); }, []);
  return (
    <View style={{ flex: 1 }} testID="stage-complete">
      {live ? <>{live}<LinearGradient pointerEvents="none" colors={['rgba(30,20,10,0.5)', 'rgba(30,20,10,0.15)', 'rgba(30,20,10,0.15)', 'rgba(30,20,10,0.5)']} locations={[0, 0.25, 0.7, 1]} style={StyleSheet.absoluteFill} /></> : <SceneBackground stage={stage} dim={0.4} />}
      <ScrollView contentContainerStyle={{ paddingTop: top + 20, paddingBottom: bottom + 20, paddingHorizontal: 18, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        <Card style={{ alignItems: 'center' }}>
          <T weight="black" style={{ fontSize: 22, textAlign: 'center', color: P.palmDeep }}>{title}</T>
          {/* Every stage awards its own stamp, like the Al-Uqair port stamp. */}
          <View style={{ alignItems: 'center', paddingVertical: 8 }}><Sparkles size={160} />{reward ?? <StageStamp stage={stage.key} />}</View>
          <T weight="bold" style={{ fontSize: 15, color: awarded ? P.terracotta : P.inkSoft, textAlign: 'center' }}>
            {awarded ? '+١٠٠ نقطة · فُتحت المحطة التالية' : 'إعادة لعب: النقاط ونتائج الحملة محفوظة كما هي'}
          </T>
        </Card>
        <LearnList stageKey={stage.key} mode="summary" />
        {fact ? (
          <Card>
            <View style={{ flexDirection: 'row-reverse', gap: 6, alignItems: 'center' }}>
              <Feather name="book-open" size={16} color={P.terracotta} />
              <T weight="black" style={{ color: P.terracotta, fontSize: 15 }}>هل تعلم؟</T>
            </View>
            <T style={{ fontSize: 15, lineHeight: 26 }}>{fact}</T>
          </Card>
        ) : null}
        {nameFact ? <Card>
          <View style={{ flexDirection: 'row-reverse', gap: 6, alignItems: 'center' }}>
            <Feather name="book-open" size={16} color={P.terracotta} />
            <T weight="black" style={{ color: P.terracotta, fontSize: 15 }}>عن اسم هجر</T>
          </View>
          <T style={{ fontSize: 15, lineHeight: 26 }}>{nameFact}</T>
        </Card> : null}
        <GameButton testID="complete-continue" label={next ? `إلى ${next.name}` : 'خريطة الرحلة'} icon="arrow-left" onPress={() => next ? router.replace(next.route as never) : goToMap()} />
        {next ? <GameButton testID="complete-map" label="خريطة الرحلة" icon="map" variant="cream" small onPress={() => goToMap()} />
          : <GameButton testID="complete-achievements" label="أختام الرحلة" icon="award" variant="cream" small onPress={() => router.push('/achievements' as never)} />}
        <GameButton testID="complete-replay" label="العب مرة أخرى" icon="rotate-ccw" variant="replay" small onPress={onReplay} />
      </ScrollView>
    </View>
  );
}

/** What the stage teaches: a short list before playing, and the learning summary (with sources) after it. */
export function LearnList({ stageKey, mode }: { stageKey: string; mode: 'intro' | 'summary' }) {
  const landmark = STAGE_LANDMARK[stageKey];
  if (!landmark) return null;
  const essentials = entriesFor(landmark, 1), extras = entriesFor(landmark, 2);
  if (!essentials.length) return null;
  if (mode === 'intro') return <View style={st.learnBox} testID="stage-learn-goals">
    <View style={{ flexDirection: 'row-reverse', gap: 6, alignItems: 'center' }}>
      <Feather name="book-open" size={16} color={P.palm} />
      <T weight="black" style={{ color: P.palm, fontSize: 15 }}>بتتعلم في هذه المحطة</T>
    </View>
    {essentials.map(e => <T key={e.id} style={{ fontSize: 14, lineHeight: 23 }}>{`• ${e.title}`}</T>)}
    <T style={{ fontSize: 12.5, color: P.inkSoft }}>{`واسأل نخول «هل تعلم؟» أثناء اللعب عن ${extras.length.toLocaleString('ar-SA')} معلومات إضافية.`}</T>
  </View>;
  return <Card>
    <View style={{ flexDirection: 'row-reverse', gap: 6, alignItems: 'center' }}>
      <Feather name="check-circle" size={16} color={P.palm} />
      <T weight="black" style={{ color: P.palm, fontSize: 16 }}>ملخص ما تعلّمته</T>
    </View>
    {essentials.map(e => <View key={e.id} style={{ gap: 2, paddingVertical: 4 }}>
      <T weight="bold" style={{ fontSize: 14.5, color: P.palmDeep }}>{e.title}</T>
      <T style={{ fontSize: 14, lineHeight: 23 }}>{e.short}</T>
      <T style={{ fontSize: 11.5, color: P.inkSoft }}>{`المصدر: ${e.source.name}`}</T>
    </View>)}
    <GameButton testID="summary-open-ency" label="افتح موسوعة هجر" icon="book" variant="cream" small onPress={() => router.push('/encyclopedia' as never)} />
  </Card>;
}

/** On web, a drag on the joystick must move the character, not scroll or zoom the page. */
const NO_PAGE_GESTURES = (Platform.OS === 'web' ? { touchAction: 'none', userSelect: 'none' } : {}) as object;

/** Shown in place of the joystick on a keyboard-and-mouse computer. */
export function KeyboardHint({ action = true, controller = false }: { action?: boolean; controller?: boolean }) {
  if (controller) return <View testID="controller-hint" accessibilityLabel="تحكم يد اللعب: العصا اليسرى أو الأسهم للمشي، و X للتفاعل، و Options للإيقاف" style={st.keys}>
    <Feather name="target" size={22} color={P.palmDeep} />
    <T weight="bold" style={st.keyText}>{'العصا للمشي · ✕ للتفاعل'}</T>
  </View>;
  return <View testID="keyboard-hint" accessibilityLabel="تحكم لوحة المفاتيح: الأسهم أو W A S D للمشي والدوران، و E أو Enter للتفاعل" style={st.keys}>
    <View style={st.keyRow}>
      <View style={st.keyCap}><Feather name="arrow-up" size={14} color={P.palmDeep} /></View>
    </View>
    <View style={st.keyRow}>
      <View style={st.keyCap}><Feather name="arrow-right" size={14} color={P.palmDeep} /></View>
      <View style={st.keyCap}><Feather name="arrow-down" size={14} color={P.palmDeep} /></View>
      <View style={st.keyCap}><Feather name="arrow-left" size={14} color={P.palmDeep} /></View>
    </View>
    <T weight="bold" style={st.keyText}>{action ? 'للمشي · E للتفاعل' : 'للمشي'}</T>
  </View>;
}

/** Virtual joystick using PanResponder; reports a normalized vector. */
export function Joystick({ onMove, size = 120, disabled }: { onMove: (x: number, y: number) => void; size?: number; disabled?: boolean }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const cb = useRef(onMove);
  cb.current = onMove;
  const dis = useRef(disabled);
  dis.current = disabled;
  const r = size / 2;
  useEffect(() => {
    if (disabled) { setKnob({ x: 0, y: 0 }); cb.current(0, 0); }
  }, [disabled]);
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, g) => {
        if (dis.current) return;
        let x = g.dx, y = g.dy;
        const d = Math.hypot(x, y);
        const max = r * 0.6;
        if (d > max) { x = (x / d) * max; y = (y / d) * max; }
        setKnob({ x, y });
        cb.current(x / max, y / max);
      },
      onPanResponderRelease: () => { setKnob({ x: 0, y: 0 }); cb.current(0, 0); },
      onPanResponderTerminate: () => { setKnob({ x: 0, y: 0 }); cb.current(0, 0); },
    }),
  ).current;
  return (
    <View testID="joystick" {...pan.panHandlers} style={[st.joy, NO_PAGE_GESTURES, { width: size, height: size, borderRadius: r }]}>
      <View style={[st.knob, { width: size * 0.42, height: size * 0.42, borderRadius: size, transform: [{ translateX: knob.x }, { translateY: knob.y }] }]}>
        <Feather name="move" size={18} color={P.palmDeep} />
      </View>
    </View>
  );
}

export const gs = StyleSheet.create({
  fill: { flex: 1, backgroundColor: P.dateDark },
});

const st = StyleSheet.create({
  hudCompact: { paddingBottom: 5, borderBottomLeftRadius: 14, borderBottomRightRadius: 14 },
  hudCompactRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36 },
  roundSmall: { width: 34, height: 34, borderRadius: 17 },
  objectiveCompact: { flex: 1, width: undefined, paddingVertical: 3 },
  pauseSettings: { gap: 8, marginTop: 4 },
  pauseToggle: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 40, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1.5, borderColor: P.palm, backgroundColor: P.cream },
  pauseToggleWide: { minHeight: 44 },
  pauseToggleOff: { backgroundColor: P.palmDeep, borderColor: P.palmDeep },
  pauseToggleDim: { borderColor: '#CDBFA8', backgroundColor: '#F1EADD' },
  pauseToggleText: { fontSize: 13, color: P.palmDeep },
  hud: { paddingHorizontal: 12, paddingBottom: 9, gap: 6, backgroundColor: P.palmDeep, borderBottomLeftRadius: 18, borderBottomRightRadius: 18, borderBottomWidth: 1, borderColor: 'rgba(255,250,241,0.18)' },
  hudHeader: { height: 48, width: '100%', position: 'relative', alignItems: 'center', justifyContent: 'center' },
  hudTitle: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 56, gap: 0 },
  hudStageNumber: { color: P.sand, fontSize: 11, lineHeight: 14, textAlign: 'center', writingDirection: 'rtl' },
  hudStageName: { color: P.cream, fontSize: 18, lineHeight: 23, textAlign: 'center', writingDirection: 'rtl', maxWidth: '100%' },
  hudLeftControl: { position: 'absolute', left: 0, top: 2, zIndex: 2 },
  hudRightControl: { position: 'absolute', right: 0, top: 7, zIndex: 2 },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(42,64,25,0.85)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,250,241,0.3)' },
  tag: { backgroundColor: 'rgba(42,64,25,0.85)', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, alignSelf: 'center' },
  counter: { backgroundColor: P.gold, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 2, borderColor: P.cream },
  objective: { width: '100%', flexDirection: 'row-reverse', alignItems: 'center', gap: 7, backgroundColor: P.palm, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 1, borderColor: 'rgba(255,250,241,0.24)' },
  objectiveText: { color: P.cream, fontSize: 14, flex: 1, lineHeight: 20, textAlign: 'right', writingDirection: 'rtl' },
  objectiveCounter: { maxWidth: '42%', flexShrink: 1, backgroundColor: P.gold, borderRadius: 14, paddingHorizontal: 7, paddingVertical: 4, borderWidth: 1, borderColor: P.cream },
  objectiveCounterText: { color: P.dateDark, fontSize: 11, textAlign: 'center' },
  speechWrap: { paddingHorizontal: 10, gap: 8 },
  speechRow: { flexDirection: 'row-reverse', alignItems: 'flex-end', gap: 4 },
  speech: { flex: 1, backgroundColor: P.cream, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: P.dune, marginBottom: 10, gap: 2 },
  hintBtn: { flexDirection: 'row-reverse', gap: 4, alignItems: 'center', alignSelf: 'flex-start', paddingTop: 2 },
  introCard: { backgroundColor: P.cream, borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 18, gap: 10, width: '100%', maxWidth: 620, alignSelf: 'center' },
  goalBox: { backgroundColor: P.sand, borderRadius: 18, padding: 12, gap: 4, borderWidth: 1, borderColor: P.dune },
  learnBox: { backgroundColor: '#EEF3E2', borderRadius: 18, padding: 12, gap: 4, borderWidth: 1, borderColor: '#C9D7AE' },
  modalBack: { flex: 1, backgroundColor: P.overlay, justifyContent: 'center', padding: 18 },
  sheet: { backgroundColor: P.cream, borderRadius: 28, padding: 18, gap: 8, maxHeight: '90%', width: '100%', maxWidth: 420, alignSelf: 'center' },
  sheetHead: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  invRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, backgroundColor: P.sand, borderRadius: 16, padding: 10, borderWidth: 1, borderColor: P.dune },
  invIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: P.palm, alignItems: 'center', justifyContent: 'center' },
  invThumb: { width: 64, height: 48, borderRadius: 12, backgroundColor: '#FFFDF7', borderWidth: 1, borderColor: '#E7D9C3', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  keys: { alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 16, backgroundColor: 'rgba(255,250,241,0.82)', borderWidth: 1, borderColor: P.gold, minWidth: 96 },
  keyRow: { flexDirection: 'row', gap: 3 },
  keyCap: { width: 26, height: 24, borderRadius: 6, backgroundColor: P.cream, borderWidth: 1, borderBottomWidth: 3, borderColor: 'rgba(41,77,59,0.35)', alignItems: 'center', justifyContent: 'center' },
  keyText: { fontSize: 11, lineHeight: 16, color: P.palmDeep, textAlign: 'center' },
  joy: { backgroundColor: 'rgba(255,250,241,0.28)', borderWidth: 2, borderColor: 'rgba(255,250,241,0.7)', alignItems: 'center', justifyContent: 'center' },
  knob: { backgroundColor: P.cream, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 4, elevation: 3 },
  cameraModeButton: { minWidth: 52, height: 34, paddingHorizontal: 9, borderRadius: 17, backgroundColor: P.palmDeep, borderWidth: 1, borderColor: 'rgba(255,250,241,0.65)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  cameraModeText: { color: P.cream, fontSize: 10 },
});

export const isWeb = Platform.OS === 'web';
