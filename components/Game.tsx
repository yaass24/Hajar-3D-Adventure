import { UQAIR_INFO } from '@/constants/uqairInfo';
import React, { ReactNode, useEffect, useRef, useState } from 'react';
import { AppState, Image, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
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

export function useAdventure() {
  const { state } = useGame();
  return state.adventure ?? EMPTY_ADVENTURE;
}

/** Pause state that also auto-pauses when the app leaves the foreground. */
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

/** Nakhool as the palm-tree character from the game's key art, in a round gold-framed badge. */
export function NakhoolBadge({ size = 110, celebrate }: { size?: number; celebrate?: boolean }) {
  return <View style={{ alignItems: 'center', justifyContent: 'center' }} testID="nakhool-badge">
    {celebrate ? <View style={{ position: 'absolute' }}><Sparkles size={size * 1.5} /></View> : null}
    <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 4, borderColor: P.gold, backgroundColor: P.cream, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}>
      <Image source={require('@/assets/images/nakhool-badge.png')} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityLabel="نخول" />
    </View>
  </View>;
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
        <View style={{ alignItems: 'center' }}><NakhoolBadge size={110} /></View>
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
  const Row = ({ icon, title, value, children }: { icon: keyof typeof Feather.glyphMap; title: string; value: string; children?: ReactNode }) => (
    <View style={st.invRow}>
      <View style={st.invIcon}><Feather name={icon} size={18} color={P.cream} /></View>
      <View style={{ flex: 1 }}>
        <T weight="black" style={{ fontSize: 15 }}>{title}</T>
        <T style={{ fontSize: 14, color: P.inkSoft, lineHeight: 22 }}>{value}</T>
      </View>
      {children}
    </View>
  );
  return (
    <View testID="inventory" style={{ gap: 10 }}>
      <Row icon="sun" title="التمور المجموعة" value={adv.dates > 0 ? `${adv.dates.toLocaleString('ar-SA')} عذوق ناضجة` : 'لم تُجمع بعد'}>
        <Basket size={58} fill={adv.dates} />
      </Row>
      <Row icon="feather" title="عناصر التصميم" value={adv.patterns.length ? adv.patterns.map((p) => (p === 'rock' ? 'نقش الصخر' : 'نقش القوس')).join(' · ') : 'لا توجد نقوش بعد'}>
        <View style={{ flexDirection: 'row-reverse', gap: 4 }}>{adv.patterns.map((p) => <PatternArt key={p} kind={p} size={34} />)}</View>
      </Row>
      <Row icon="box" title="مواد التغليف" value={adv.container ? `عبوة زجاجية شفافة${adv.motif !== 'none' ? ' مع زخرفة مختارة' : ''}` : 'تُختار في سوق القيصرية'} />
      {adv.bishtDesign ? (
        <Row icon="scissors" title="إلهام التطريز" value={`${BISHT_DESIGNS.find((d) => d.key === adv.bishtDesign)?.name ?? ''} · من دكان البشوت في القيصرية`}>
          <EmbroideryArt design={adv.bishtDesign} width={56} height={16} />
        </Row>
      ) : null}
      {adv.oasisDiscoveries.length > 0 ? <Row icon="compass" title="اكتشافات الواحة" value={`${adv.oasisDiscoveries.map(d => OASIS_DISCOVERY_LABELS[d]).join('، ')} · ${(adv.oasisDiscoveries.length * OASIS_DISCOVERY_POINTS).toLocaleString('ar-SA')} نقاط استكشاف. ليست مكونات للدبس.`} /> : null}
      <Row icon="droplet" title="المنتج النهائي" value={hasProduct ? `دبس التمر · ${pk?.name ?? ''}` : 'يُصنع في مصنع دبس التمر'}>
        {hasProduct ? <SyrupBottle embroidery={adv.bishtDesign} style={adv.packaging} motif={adv.motif} size={44} /> : null}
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
            <T weight="black" style={{ fontSize: 21 }}>حقيبة الرحلة</T>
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
          <View style={{ alignItems: 'center' }}><NakhoolBadge size={70} /></View>
          <T weight="black" style={{ fontSize: 22, textAlign: 'center' }}>استراحة قصيرة</T>
          <T style={{ fontSize: 14, color: P.inkSoft, textAlign: 'center' }}>توقف الوقت والحركة. تقدّمك محفوظ.</T>
          {inv ? <InventoryPanel /> : null}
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
  return (
    <View style={[st.hud, { paddingTop: top + 4 }]}>
      <View testID="gameplay-header" style={st.hudHeader}>
        <View testID="gameplay-title" pointerEvents="none" style={st.hudTitle}>
          <T weight="semi" style={st.hudStageNumber}>{`المحطة ${stageNumber(stage.id).toLocaleString('ar-SA')} من ٧`}</T>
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
        <NakhoolBadge size={64} />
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
export function SceneIntro({ stage, done, onStart }: { stage: StageInfo; done: boolean; onStart: () => void }) {
  const { top, bottom } = useEdges();
  return (
    <View style={{ flex: 1 }} testID="stage-intro">
      <SceneBackground stage={stage} dim={0.1} />
      <View style={{ paddingTop: top + 8, paddingHorizontal: 14, flexDirection: 'row-reverse', justifyContent: 'space-between' }}>
        <Pressable testID="back-button" accessibilityLabel="رجوع" onPress={() => goToMap()} style={st.round}><Feather name="arrow-right" size={20} color={P.cream} /></Pressable>
        <View style={st.tag}><T weight="bold" style={{ color: P.cream, fontSize: 13 }}>{`المحطة ${stageNumber(stage.id).toLocaleString('ar-SA')} من ٧`}</T></View>
      </View>
      <View style={{ flex: 1 }} />
      <View style={[st.introCard, { paddingBottom: bottom + 16 }]}>
        <View style={{ flexDirection: 'row-reverse', alignItems: 'flex-end', gap: 8 }}>
          <NakhoolBadge size={84} />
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
  return (
    <View style={{ flex: 1 }} testID="stage-complete">
      {live ? <>{live}<LinearGradient pointerEvents="none" colors={['rgba(30,20,10,0.5)', 'rgba(30,20,10,0.15)', 'rgba(30,20,10,0.15)', 'rgba(30,20,10,0.5)']} locations={[0, 0.25, 0.7, 1]} style={StyleSheet.absoluteFill} /></> : <SceneBackground stage={stage} dim={0.4} />}
      <ScrollView contentContainerStyle={{ paddingTop: top + 20, paddingBottom: bottom + 20, paddingHorizontal: 18, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        <View style={{ alignItems: 'center' }}>
          <NakhoolBadge size={120} celebrate />
        </View>
        <Card style={{ alignItems: 'center' }}>
          <T weight="black" style={{ fontSize: 22, textAlign: 'center', color: P.palmDeep }}>{title}</T>
          {reward ? <View style={{ alignItems: 'center', paddingVertical: 8 }}><Sparkles size={160} />{reward}</View> : null}
          <T weight="bold" style={{ fontSize: 15, color: awarded ? P.terracotta : P.inkSoft, textAlign: 'center' }}>
            {awarded ? '+١٠٠ نقطة · فُتحت المحطة التالية' : 'إعادة لعب: النقاط ونتائج الحملة محفوظة كما هي'}
          </T>
        </Card>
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
        <GameButton testID="complete-map" label="خريطة الرحلة" icon="map" variant="cream" small onPress={() => goToMap()} />
        <GameButton testID="complete-replay" label="العب مرة أخرى" icon="rotate-ccw" variant="replay" small onPress={onReplay} />
      </ScrollView>
    </View>
  );
}

/** On web, a drag on the joystick must move the character, not scroll or zoom the page. */
const NO_PAGE_GESTURES = (Platform.OS === 'web' ? { touchAction: 'none', userSelect: 'none' } : {}) as object;

/** Shown in place of the joystick on a keyboard-and-mouse computer. */
export function KeyboardHint({ action = true }: { action?: boolean }) {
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
  introCard: { backgroundColor: P.cream, borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 18, gap: 10 },
  goalBox: { backgroundColor: P.sand, borderRadius: 18, padding: 12, gap: 4, borderWidth: 1, borderColor: P.dune },
  modalBack: { flex: 1, backgroundColor: P.overlay, justifyContent: 'center', padding: 18 },
  sheet: { backgroundColor: P.cream, borderRadius: 28, padding: 18, gap: 8, maxHeight: '90%', width: '100%', maxWidth: 420, alignSelf: 'center' },
  sheetHead: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  invRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, backgroundColor: P.sand, borderRadius: 16, padding: 10, borderWidth: 1, borderColor: P.dune },
  invIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: P.palm, alignItems: 'center', justifyContent: 'center' },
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
