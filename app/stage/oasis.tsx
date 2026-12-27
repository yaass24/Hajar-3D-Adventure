import { C } from '@/components/home/kit';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { OASIS_FACT, STAGES } from '@/constants/content';
import { NAME_DIALOGUE, OasisDiscovery, OASIS_DISCOVERY_LABELS, OASIS_DISCOVERY_POINTS } from '@/constants/adventure';
import {
  BUNCH_TEXT, BUNCHES, STAGE_GUIDE, STAGE_INFO, FARMER, HARVEST_PALMS, HARVEST_TARGET, LIME_FARM_LABEL, LIME_PICKS, LIME_TARGET, LIME_TREES, OASIS_LEGACY_KEY, OASIS_LINES, OASIS_SAVE_KEY,
  OasisSaveV3, PLAYER_START, POS_SAVE_INTERVAL_MS, addDiscovery, harvestQuality, nearestInteractable,
  nextLimeOnTree, normalizeOasisSave, palmBunches, Interactable,
} from '@/constants/oasisWorld';
import { useGame } from '@/context/GameContext';
import { Basket } from '@/components/Art';
import { HUD, Joystick, LearnList, KeyboardHint, PauseMenu, SceneComplete, usePause, useCompactLandscape, useWideScreen } from '@/components/Game';
import { useStageLessons } from '@/components/StageLessons';
import { useGamepadMovement, useInputProfile, useKeyboardMovement, usePauseKey } from '@/hooks/useGameInput';
import { MoveInput } from '@/constants/input';
import { GameButton, GameNotice, T, tap, useEdges, useTransientNotice } from '@/components/ui';
import { OasisView } from '@/components/oasis-3d/OasisView';
import { EnginePosition, HarvestEvent } from '@/components/oasis-3d/OasisScene';

const stage = STAGES[0];
const LABELS = { palm: 'تمر', farmer: 'سلّم على الفلاح', lime: 'لومي حساوي', rice: 'أرز حساوي', kanar: 'اكتشف الكنار', name: 'حكاية اسم هجر', lake: 'استكشف بحيرة الأصفر' };

export default function Oasis() {
  const orbit = useRef(0);
  const [farmLabel, setFarmLabel] = useState({ x: 0, y: 0, visible: false });
  const [farmerPosition, setFarmerPosition] = useState({ x: FARMER.x, z: FARMER.z });
  const [width, setWidth] = useState(390);
  const { state, isCompleted, completeStage, setAdventure, setStageProgress, setCameraMode } = useGame();
  const adv = state.adventure, done = isCompleted(1), { bottom, left: insetLeft, right: insetRight } = useEdges();
  const initial = useRef(normalizeOasisSave(
    state.stageProgress[OASIS_SAVE_KEY],
    state.stageProgress[OASIS_LEGACY_KEY] ?? state.stageProgress.oasis,
  )).current;
  const [data, setData] = useState<OasisSaveV3>(() => ({ ...initial, picked: done ? [] : initial.picked }));
  const live = useRef(data), engine = useRef<EnginePosition>({ ...initial.pos });
  const input = useRef<MoveInput>({ x: 0, y: 0 });
  const [position, setPosition] = useState({ ...initial.pos });
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro');
  const [paused, setPaused] = usePause();
  const [focused, setFocused] = useState(true);
  const [ready, setReady] = useState(false);
  const [panel, setPanel] = useState<Interactable | null>(null);
  const { notice, showNotice, hideNotice } = useTransientNotice();
  const [harvest, setHarvest] = useState<HarvestEvent | null>(null);
  const [round, setRound] = useState(0), [awarded, setAwarded] = useState(false);
  const started = useRef(false);
  const writer = useRef(setStageProgress); writer.current = setStageProgress;
  const persist = useCallback(() => {
    if (started.current) writer.current(OASIS_SAVE_KEY, { ...live.current, pos: { ...engine.current } });
  }, []);
  const commit = (next: OasisSaveV3) => { live.current = next; setData(next); persist(); };
  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => { setFocused(false); input.current = { x: 0, y: 0 }; persist(); };
  }, [persist]));
  useEffect(() => {
    if (paused) { input.current = { x: 0, y: 0 }; persist(); }
  }, [paused, persist]);
  useEffect(() => {
    if (phase !== 'play' || paused || !focused) return;
    const id = setInterval(persist, POS_SAVE_INTERVAL_MS);
    return () => clearInterval(id);
  }, [phase, paused, focused, persist]);
  const lessons = useStageLessons('oasis', data.picked.length, HARVEST_TARGET, ready && phase === 'play' && !paused && focused && !panel);
  const active = ready && phase === 'play' && !paused && focused && !panel && !lessons.pending;
  const nearby = nearestInteractable(position, {
    ...data, farmer: farmerPosition, limeDone: adv.oasisDiscoveries.includes('lime'), nameAvailable: !adv.nameSeen,
  });
  const discover = (which: OasisDiscovery) => {
    const next = addDiscovery(adv.oasisDiscoveries, which);
    if (next) {
      setAdventure({ oasisDiscoveries: next });
      showNotice(`اكتشاف جديد: ${OASIS_DISCOVERY_LABELS[which]} · +${OASIS_DISCOVERY_POINTS.toLocaleString('ar-SA')} نقطة. خارج وصفة الدبس.`);
      tap('success');
    } else showNotice(`اكتشاف ${OASIS_DISCOVERY_LABELS[which]} محفوظ. ما تتكرر المكافأة.`);
    setPanel(null);
  };
  const interact = () => {
    if (!nearby || !active) return;
    input.current = { x: 0, y: 0 };
    if (nearby.kind === 'lime') {
      const id = nextLimeOnTree(nearby.id, data.limes);
      if (!id || data.limes.length >= LIME_TARGET) return;
      const limes = [...data.limes, id];
      commit({ ...data, limes, limeStage: limes.length >= LIME_TARGET ? 'ready' : 'collecting' });
      const tree = LIME_TREES.find(t => t.id === nearby.id)!, fruit = LIME_PICKS.find(p => p.id === id)!;
      engine.current.yaw = Math.atan2(tree.x - engine.current.x, tree.z - engine.current.z);
      setHarvest({ at: Date.now() / 1000, kind: 'lime', source: { x: tree.x + Math.sin(fruit.angle), y: fruit.y, z: tree.z + Math.cos(fruit.angle) } });
      showNotice(limes.length >= LIME_TARGET ? 'سلة اللومي اكتملت. ارجع للفلاح.' : `اللومي: ${limes.length.toLocaleString('ar-SA')}/٦.`);
      tap('success');
    } else {
      if (nearby.kind === 'name') setAdventure({ nameSeen: true });
      setPanel(nearby);
    }
  };
  const pickBunch = (id: string) => {
    const b = BUNCHES.find(x => x.id === id);
    if (!b || data.picked.includes(id) || data.picked.length >= HARVEST_TARGET) return;
    if (b.kind !== 'ripe') {
      if (!data.rejected.includes(id)) commit({ ...data, mistakes: data.mistakes + 1, rejected: [...data.rejected, id] });
      showNotice(STAGE_INFO[b.stage].verdict); tap('warn'); setPanel(null); return;
    }
    const picked = [...data.picked, id];
    commit({ ...data, picked });
    showNotice(picked.length >= HARVEST_TARGET ? 'اكتملت سلة التمر: ٦ عذوق في مرحلة التمر، جاهزة للخزن والتصنيع.' : STAGE_INFO.tamr.verdict);
    const palm = HARVEST_PALMS.find(p => p.id === b.palm)!;
    engine.current.yaw = Math.atan2(palm.x - engine.current.x, palm.z - engine.current.z);
    setHarvest({ at: Date.now() / 1000, kind: 'date', source: { x: palm.x + Math.sin(b.angle) * 0.6, y: b.y, z: palm.z + Math.cos(b.angle) * 0.6 } }); tap('success'); setPanel(null);
  };
  const finish = () => {
    if (data.picked.length < HARVEST_TARGET || phase !== 'play') return;
    if (!done) {
      setAdventure({ dates: HARVEST_TARGET, rawScore: harvestQuality(data.picked.length, data.mistakes) });
      setAwarded(completeStage(1));
      setStageProgress(OASIS_LEGACY_KEY, null);
    } else setAwarded(false);
    persist(); input.current = { x: 0, y: 0 }; setPhase('done');
  };
  const reset = () => {
    const next = normalizeOasisSave(undefined);
    // Explicit discoveries are campaign inventory; retry doesn't erase them or award them again.
    orbit.current = 0; engine.current = { ...PLAYER_START }; input.current = { x: 0, y: 0 };
    commit(next); setPosition({ ...PLAYER_START }); setFarmLabel({ x: 0, y: 0, visible: false }); setFarmerPosition({ x: FARMER.x, z: FARMER.z });
    setPanel(null); setPaused(false); hideNotice(); setHarvest(null); setReady(false); setAwarded(false); setRound(n => n + 1); setPhase('play');
  };
  const interactRef = useRef(interact);
  const finishPadRef = useRef<() => void>(() => {});
  // ✕ / E: interact with what is close; with nothing close and the basket full, it finishes the stage.
  const canFinish = data.picked.length >= HARVEST_TARGET && !panel && !paused && !lessons.pending;
  // With a full basket, ✕ by a palm finishes too (there is nothing left to pick).
  interactRef.current = () => { if (canFinish && (!nearby || nearby.kind === 'palm')) finish(); else if (nearby) interact(); };
  finishPadRef.current = () => { if (canFinish) finish(); };
  const { keyboard } = useKeyboardMovement(input, active, () => interactRef.current());
  const { gamepad } = useGamepadMovement(input, active, () => interactRef.current(), () => setPaused(p => !p), () => finishPadRef.current());
  usePauseKey(() => { if (phase === 'play' && !lessons.pending) setPaused(p => !p); });
  const device = useInputProfile();
  // The joystick is for touch. Once the keyboard is in use, or on a mouse-only computer, a key hint
  // takes its place; touching the screen brings the joystick back on a hybrid device.
  const compact = useCompactLandscape();
  const wideScreen = useWideScreen();
  const showJoystick = !keyboard && !gamepad && (device.touch || !device.finePointer);
  if (phase === 'done') return <SceneComplete stage={stage} title="تمور الخلاص جاهزة للمصنع!" fact={OASIS_FACT} nameFact={NAME_DIALOGUE}
    awarded={awarded} reward={<Basket size={130} fill={6} />} onReplay={reset} />;
  return <View style={s.root} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
    <OasisView key={round} engine={engine} input={input} orbit={orbit} cameraMode={state.cameraMode} active={active} intro={phase === 'intro'} picked={data.picked} limes={data.limes}
      harvest={harvest} onPosition={setPosition} onFarmLabel={setFarmLabel} onFarmerPosition={setFarmerPosition} onReady={() => setReady(true)} onFailure={() => { setReady(false); input.current = { x: 0, y: 0 }; }}
      onRetry={() => { setReady(false); setRound(n => n + 1); }} />
    <LinearGradient pointerEvents="none" colors={['rgba(23,49,30,0.65)', 'rgba(23,49,30,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 200 }} />
    {false && farmLabel.visible && phase === 'play' ? <View pointerEvents="none" testID="oasis-lime-farm-label" style={[s.farmLabel, { left: Math.max(8, Math.min(width - 192, farmLabel.x - 92)), top: Math.max(150, farmLabel.y - 35) }]}>
      <T weight="bold" style={{ color: C.white, fontSize: 13, textAlign: 'center' }}>{LIME_FARM_LABEL.text}</T>
    </View> : null}
    <HUD lessons stage={stage} cameraMode={state.cameraMode} onCameraModeChange={setCameraMode} cameraButtonTestID="oasis-camera-mode-button" counter={`${data.picked.length.toLocaleString('ar-SA')}/٦`}
      objective={phase === 'intro' ? 'مهمتك: اجمع ٦ عذوق خلاص ناضجة.' : 'اقترب من النخيل، ثم اقطف العذوق الناضجة.'}
      onPause={() => { persist(); setPaused(true); }} />
    <View style={{ flex: 1 }} pointerEvents="none" />
    {phase === 'intro' ? <View style={[s.card, s.introCard, { marginBottom: bottom + 12 }]} testID="oasis-3d-intro">
      {/* The text scrolls when the screen is short, so the start button is always in sight. */}
      <ScrollView style={s.introText} contentContainerStyle={{ gap: 10 }}>
      <T weight="black" style={s.title}>امشِ في واحة الأحساء</T>
      <T style={s.body}>{OASIS_LINES.start}</T>
      <LearnList stageKey="oasis" mode="intro" />
      <T style={s.small}>{device.touch && !device.finePointer ? 'عصا التحكم للمشي، وزر التفاعل يظهر قرب النخلة.' : 'عصا التحكم للمشي (أو الأسهم وW A S D على الكمبيوتر)، وزر التفاعل يظهر قرب النخلة (أو اضغط E). ويد البلايستيشن: العصا للمشي و✕ للتفاعل، و△ ينهي المرحلة لما تكتمل السلة.'}</T>
      <T style={[s.small, { fontSize: 10, lineHeight: 16 }]}>{OASIS_LINES.sceneNote}</T>
      </ScrollView>
      <GameButton label={ready ? done ? 'استكشف وأعد اللعب' : 'ادخل الواحة' : 'بانتظار المشهد ثلاثي الأبعاد'} disabled={!ready} testID="start-stage" icon="play" onPress={() => { started.current = true; setPhase('play'); persist(); }} />
    </View> : <>
      {panel ? <View style={[s.card, s.interaction]} testID={`oasis-panel-${panel.kind}`}>
        <View style={s.row}><T weight="black" style={[s.title, { flex: 1 }]}>{LABELS[panel.kind]}</T>
          <Pressable testID="oasis-close-panel" accessibilityRole="button" accessibilityLabel="إغلاق الحوار" onPress={() => setPanel(null)} hitSlop={10}><Feather name="x" size={24} color={C.white} /></Pressable></View>
        <ScrollView style={{ maxHeight: 310 }} contentContainerStyle={{ gap: 10, paddingBottom: 6 }}>
          {panel.kind === 'palm' ? <>
            <T weight="black" style={s.title}>أي عذق وصل مرحلة التمر؟</T>
            <T style={s.small}>نخول: «للمصنع والمعرض نبي تمر يتحمل الخزن. تفحّص اللون والقوام واختر العذق اللي في مرحلة التمر.»</T>
            <View style={s.guide} testID="oasis-stage-guide">
              <T weight="bold" style={s.small}>دليل مراحل النضج (من الأصغر للأنضج)</T>
              <View style={s.guideRow}>{STAGE_GUIDE.map((g, i) => <View key={g.name} style={s.guideCell}>
                <View style={[s.guideDot, { backgroundColor: g.color }]} />
                <T weight="bold" style={s.guideName}>{`${(i + 1).toLocaleString('ar-SA')}. ${g.name}`}</T>
                <T style={s.guideNote}>{g.note}</T>
              </View>)}</View>
              <T style={s.guideNote}>المصدر: منظمة الأغذية والزراعة (فاو) — ثمار النخيل</T>
            </View>
            {palmBunches(panel.id, data.picked).map(b => <Pressable key={b.id} testID={`oasis-bunch-${b.id}`} accessibilityRole="button" accessibilityLabel={`اقطف: ${STAGE_INFO[b.stage].look}`} onPress={() => pickBunch(b.id)} style={s.bunch}>
              <View style={[s.fruitSwatch, { backgroundColor: STAGE_INFO[b.stage].color }]} />
              <T style={[s.body, { flex: 1 }]}>{data.rejected.includes(b.id) ? `${STAGE_INFO[b.stage].name}: ${STAGE_INFO[b.stage].look}` : STAGE_INFO[b.stage].look}</T>
              <Feather name={data.rejected.includes(b.id) ? 'alert-circle' : 'download'} size={21} color={C.white} />
            </Pressable>)}
            {data.picked.length >= HARVEST_TARGET ? <T style={s.small}>سلتك ممتلئة؛ اترك باقي التمر على النخلة.</T> : null}
          </> : panel.kind === 'farmer' ? <>
            <T style={s.body}>نخول: «{OASIS_LINES.farmerSpot}»</T>
            <T weight="bold" style={s.body}>الفلاح · شخصية خيالية</T>
            <T style={s.body}>{adv.oasisDiscoveries.includes('lime') ? OASIS_LINES.farmerAfter : data.limes.length >= LIME_TARGET ? OASIS_LINES.farmerThanks : data.limeStage === 'none' ? OASIS_LINES.farmerAsk : OASIS_LINES.farmerBusy}</T>
            {!adv.oasisDiscoveries.includes('lime') ? data.limes.length >= LIME_TARGET ?
              <GameButton testID="lime-deliver" label="سلّم اللومي وسجّل الاكتشاف" onPress={() => discover('lime')} /> :
              <GameButton testID="lime-accept" label={data.limeStage === 'none' ? 'أساعدك أجمع اللومي' : 'أكمل جمع اللومي'} onPress={() => { commit({ ...data, limeStage: 'collecting' }); showNotice('اجمع ٦ حبات لومي، ثم ارجع للفلاح.'); setPanel(null); }} /> : null}
          </> : panel.kind === 'rice' ? <>
            <T weight="black" style={s.title}>أرز حساوي</T>
            <T style={s.body}>نخول: «{OASIS_LINES.rice}»</T>
            <T style={s.small}>{OASIS_LINES.riceFact}</T>
            <GameButton testID="discover-rice" label="سجّل اكتشاف أرز حساوي" onPress={() => discover('rice')} />
          </> : panel.kind === 'kanar' ? <>
            <T weight="black" style={s.title}>الكنار</T><T style={s.body}>نخول: «{OASIS_LINES.kanar}»</T>
            <GameButton testID="discover-kanar" label="سجّل الكنار" onPress={() => discover('kanar')} />
          </> : panel.kind === 'name' ? <View testID="name-note">
            <T style={s.body}>نخول: «{NAME_DIALOGUE}»</T>
            <GameButton testID="name-note-dismiss" label="نكمل المغامرة" onPress={() => setPanel(null)} />
          </View> : panel.kind === 'lake' ? <>
            <T weight="black" style={s.title}>بحيرة الأصفر</T>
            <T style={s.body}>نخول: «{OASIS_LINES.lakeSpot}»</T>
            <T style={s.small}>{OASIS_LINES.lakeFact}</T>
            <T style={s.small}>{OASIS_LINES.lakeObserve}</T>
            <T style={s.small}>لترجع إلى بستان الواحة، امشِ عكس الدرب الرملي الواضح.</T>
            <GameButton
              testID="discover-lake"
              label={adv.oasisDiscoveries.includes('lake') ? 'اكتشاف البحيرة محفوظ' : 'سجّل اكتشاف البحيرة'}
              disabled={adv.oasisDiscoveries.includes('lake')}
              onPress={() => discover('lake')}
            />
          </> : null}
        </ScrollView>
      </View> : null}
      <View style={[s.statusStrip, compact && s.statusStripCompact]} testID="oasis-progress-strip">
        <T weight="semi" numberOfLines={2} style={{ color: C.white, fontSize: 13, lineHeight: 20, textAlign: 'center' }}>
          {`التمر ${data.picked.length.toLocaleString('ar-SA')}/٦ · الجودة ${harvestQuality(data.picked.length, data.mistakes).toLocaleString('ar-SA')}/١٠٠`}
        </T>
      </View>
      {false ? <View style={s.lakeHint} testID="lake-guidance">
        <T weight="medium" style={{ color: C.white, fontSize: 14, lineHeight: 21, textAlign: 'center' }}>{OASIS_LINES.lakeGuide}</T>
      </View> : null}
      <GameNotice text={notice} offset={174} />
      <View style={[s.controls, (compact || wideScreen) && s.controlsCompact, wideScreen && !compact && { minHeight: 132 }, { paddingBottom: compact ? Math.max(6, bottom) : bottom + 8, paddingLeft: 12 + insetLeft, paddingRight: 12 + insetRight }]}>
        <View style={{ alignItems: 'center' }}>
          {showJoystick ? <Joystick size={compact ? 84 : 108} disabled={!active} onMove={(x, y) => { input.current = { x, y }; }} /> : <KeyboardHint controller={gamepad} />}
        </View>
        <View style={[{ flex: 1, gap: 7 }, compact && s.actionsCompact, wideScreen && !compact && [s.actionsWide, { bottom: bottom + 10, right: 16 + insetRight }]]}>
          <GameButton variant="action" testID="oasis-interact" label={nearby ? LABELS[nearby.kind] : 'اقترب من عنصر للتفاعل'} onPress={interact} disabled={!nearby || !active} icon="mouse-pointer" />
          {data.picked.length >= HARVEST_TARGET ? <GameButton variant="action" testID="oasis-finish" label="احفظ التمر وأنهِ المرحلة" onPress={finish} disabled={!canFinish} /> : null}
        </View>
      </View>
    </>}
    {lessons.card}
    <PauseMenu visible={paused} onResume={() => setPaused(false)} onRetry={reset} />
  </View>;
}
const s = StyleSheet.create({
  farmLabel: { position: 'absolute', backgroundColor: C.raised, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, maxWidth: 184 },
  root: { flex: 1, backgroundColor: C.ground },
  card: { backgroundColor: C.panel, marginHorizontal: 12, borderRadius: 8, padding: 16, borderWidth: 1, borderColor: C.line, gap: 10 },
  introCard: { flexShrink: 1 },
  introText: { flexGrow: 0, flexShrink: 1 },
  interaction: { marginBottom: 6 },
  title: { fontSize: 19, lineHeight: 30 }, body: { fontSize: 14, lineHeight: 24 },
  small: { fontSize: 12, lineHeight: 20, color: C.soft },
  row: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  statusStripCompact: { alignSelf: 'center', maxWidth: 420, paddingVertical: 3 },
  statusStrip: { alignSelf: 'center', backgroundColor: 'rgba(8,22,14,0.86)', borderRadius: 8, paddingHorizontal: 22, paddingVertical: 7, maxWidth: 420 },
  lakeHint: { backgroundColor: C.panel, borderColor: C.line, borderWidth: 1, borderRadius: 8, marginHorizontal: 18, marginTop: 5, paddingHorizontal: 12, paddingVertical: 6 },
  controlsCompact: { backgroundColor: 'transparent', paddingTop: 4, justifyContent: 'space-between' },
  actionsCompact: { flex: 0, width: 300 },
  actionsWide: { position: 'absolute', right: 16, width: 380 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingTop: 8 },
  bunch: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, padding: 10, borderRadius: 8, backgroundColor: C.ground },
  fruitSwatch: { width: 22, height: 32, borderRadius: 8 },
  guide: { backgroundColor: C.panel, borderRadius: 8, padding: 8, gap: 6 },
  guideRow: { flexDirection: 'row-reverse', gap: 4 },
  guideCell: { flex: 1, alignItems: 'center', gap: 2 },
  guideDot: { width: 16, height: 22, borderRadius: 8 },
  guideName: { fontSize: 11, textAlign: 'center' },
  guideNote: { fontSize: 9.5, lineHeight: 14, textAlign: 'center', color: C.soft },
});
