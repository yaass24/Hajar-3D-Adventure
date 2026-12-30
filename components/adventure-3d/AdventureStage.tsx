import { C, shade } from '@/components/home/kit';
import { isSiteStage } from '@/constants/siteStages';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useGame } from '@/context/GameContext';
import { StageId, STAGES } from '@/constants/content';
import { BishtDesign, DesignMotif, finalScore, PackagingStyle } from '@/constants/adventure';
import { MISSION_IDS, MissionValues, missionComplete, readWorldProgress, uqairMissionPhase, WorldProgress } from '@/constants/worldProgress';
import { nearestNode } from '@/constants/worldPhysics';
import { WORLD_NODES, WORLD_STARTS, WorldKey } from '@/constants/adventure3dLayout';
import { HUD, Joystick, KeyboardHint, LockedStage, PauseMenu, SceneComplete, SceneIntro, usePause, useCompactLandscape, useWideScreen } from '@/components/Game';
import { useStageLessons } from '@/components/StageLessons';
import { useGamepadMovement, useInputProfile, useKeyboardMovement, usePauseKey } from '@/hooks/useGameInput';
import { MoveInput } from '@/constants/input';
import { GameButton, GameNotice, T, tap, useEdges, useTransientNotice } from '@/components/ui';
import { WorldHeartbeat, WorldView } from './WorldView';
import { MissionTasks } from './MissionTasks';
import { AchievementCard } from './AchievementCard';
import { UqairFishing } from './UqairFishing';
import { UQAIR_FISH_SPOT } from './UqairLandmarks';
import { ASFAR_INFO, FARMS_INFO, HARAH_INFO, JAWATHA_INFO } from '@/constants/newStagesInfo';

export function AdventureStage({ id }: { id: Exclude<StageId, 1> }) {
  const stage = STAGES.find(item => item.id === id)!;
  const world = stage.key as WorldKey, key = `3d.${world}`;
  const { state, isUnlocked, isCompleted, setStageProgress, setCameraMode, setAdventure, setProduct, completeStage, markFestival } = useGame();
  const adv = state.adventure;
  const done = isCompleted(id);
  const [data, setData] = useState<WorldProgress>(() => {
    const saved = readWorldProgress(world, state);
    if (!saved.values.packaging) saved.values.packaging = adv.packaging;
    if (!saved.values.motif) saved.values.motif = adv.motif;
    if (!saved.values.embroidery) saved.values.embroidery = adv.bishtDesign ?? 'gold';
    return saved;
  });
  const live = useRef(data); live.current = data;
  const [phase, setPhase] = useState<'intro' | 'bus' | 'play' | 'done'>(() => done ? 'done' : world === 'uqair' && data.done.length > 0 ? 'play' : 'intro');
  const phaseRef = useRef(phase); phaseRef.current = phase;
  const [fishing, setFishing] = useState(false);
  const [panel, setPanel] = useState<string | null>(null);
  useEffect(() => {
    if (world !== 'qarah' || panel !== 'light' || !data.done.includes('light')) return;
    const timer = setTimeout(() => setPanel(null), 1200);
    return () => clearTimeout(timer);
  }, [world, panel, data.done]);
  const [paused, setPaused] = usePause();
  const [focused, setFocused] = useState(false);
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0);
  const [awarded, setAwarded] = useState(false);
  const initialMessage = world === 'uqair'
    ? 'ابدأ بمقابلة النوخذة، ثم اتبع علامات الجمارك والخان والفرضة.'
    : 'حرّك شخصيتك واستكشف المكان. نخول يمشي معك، والعلامات تدلّك على القرائن.';
  const [message, setMessage] = useState(initialMessage);
  const { notice, showNotice, hideNotice } = useTransientNotice();
  const engine = useRef({ ...data.position });
  const input = useRef<MoveInput>({ x: 0, y: 0 }), orbit = useRef(0);
  const [heartbeat, setHeartbeat] = useState<WorldHeartbeat>({ ...data.position, guideX: 0, guideZ: 7, label: { x: 0, y: 0, visible: false } });
  const save = useRef(setStageProgress); save.current = setStageProgress;
  const replay = useRef(done);
  const arrivalAnnounced = useRef(false);
  const lastSaved = useRef(0);
  const { bottom, left: insetLeft, right: insetRight } = useEdges();
  const { width: screenWidth } = useWindowDimensions();
  const completeLock = useRef(false);
  const write = useCallback(() => {
    if (!replay.current && phaseRef.current === 'play') save.current(key, { ...live.current, position: { ...engine.current } });
  }, [key]);
  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => { setFocused(false); input.current = { x: 0, y: 0 }; write(); };
  }, [write]));
  useEffect(() => {
    if (phase !== 'play') return;
    const timer = setTimeout(write, 350);
    return () => clearTimeout(timer);
  }, [data, phase, write]);
  useEffect(() => { if (paused) { input.current = { x: 0, y: 0 }; write(); } }, [paused, write]);
  useEffect(() => {
    if (world !== 'uqair' || phase !== 'play' || !ready || arrivalAnnounced.current) return;
    arrivalAnnounced.current = true;
    showNotice(live.current.done.includes('meet')
      ? 'رجعنا لميناء العقير. أكمل رحلتك من حيث توقفت.'
      : 'وصلنا ميناء العقير! هنا كانت السفن تنقل البضائع بين البلدان.');
  }, [world, phase, ready, showNotice]);
  const voyagePending = world === 'uqair' && data.done.includes('voyage') && !data.done.includes('arrived');
  const sailing = voyagePending;
  const animateSailing = sailing && phase === 'play' && !paused && !panel && ready && !failed;
  // Required reading waits while a task panel is open or the dhow is at sea.
  const lessons = useStageLessons(stage.key, data.done.filter(id => MISSION_IDS[world].includes(id)).length, MISSION_IDS[world].length, phase === 'play' && focused && !paused && !panel && ready && !failed && !voyagePending);
  const active = phase === 'play' && focused && !paused && !panel && ready && !failed && !voyagePending && !lessons.pending;
  const interactRef = useRef<() => void>(() => {});
  const finishRef = useRef<null | (() => void)>(null);
  const { keyboard } = useKeyboardMovement(input, active, () => interactRef.current());
  const { gamepad } = useGamepadMovement(input, active, () => interactRef.current(), () => setPaused(p => !p), () => finishRef.current?.());
  usePauseKey(() => { if (phase === 'play' && !lessons.pending) setPaused(p => !p); });
  const device = useInputProfile();
  // The joystick is for touch. Once the keyboard is in use, or on a mouse-only computer, a key hint
  // takes its place; touching the screen brings the joystick back on a hybrid device.
  const compact = useCompactLandscape();
  const wideScreen = useWideScreen();
  const showJoystick = !keyboard && !gamepad && (device.touch || !device.finePointer);
  const next = MISSION_IDS[world].find(n => !data.done.includes(n));
  const selected = panel ?? next ?? null;
  const node = WORLD_NODES[world].find(n => n.id === panel);
  const eligible = WORLD_NODES[world].filter(n => {
    if (data.done.includes(n.id)) return false;
    if (world === 'uqair') {
      const discoveries = ['customs', 'khan', 'fardah'];
      const crates = ['crate1', 'crate2', 'crate3'];
      if (!data.done.includes('meet')) return n.id === 'meet';
      if (discoveries.some(id => !data.done.includes(id))) return discoveries.includes(n.id);
      if (crates.some(id => !data.done.includes(id))) return crates.includes(n.id);
      if (!data.done.includes('sort')) return n.id === 'sort';
      if (!data.done.includes('load')) return n.id === 'load';
      if (!data.done.includes('approach')) return n.id === 'approach';
      if (!data.done.includes('board')) return n.id === 'board';
      if (!data.done.includes('unload')) return n.id === 'unload';
      if (!data.done.includes('voyage')) return n.id === 'voyage';
      if (!data.done.includes('arrived')) return false;
      return n.id === 'return';
    }
    if (world === 'palace' || world === 'factory') return n.id === next;
    if (world === 'exhibition') return n.id === 'booth' || (data.done.includes('booth') && n.id === next);
    // New stages: meet the host first, then the discoveries in any order, then the challenge.
    // Farms: greet the farmer first, then the four corners of the farm in any order.
    if (world === 'farms') return data.done.includes('farmer') ? n.id !== 'farmer' : n.id === 'farmer';
    if (world === 'jawatha' || world === 'harah' || world === 'asfar') {
      const host = world === 'harah' ? 'farmer' : 'guide';
      const finale = world === 'jawatha' ? 'timeline' : world === 'asfar' ? 'birds' : 'water';
      const infos = world === 'jawatha' ? ['info1', 'info2', 'info3'] : world === 'asfar' ? ['reserve', 'drain'] : ['spring', 'rivers'];
      if (!data.done.includes(host)) return n.id === host;
      if (infos.some(id => !data.done.includes(id))) return infos.includes(n.id);
      return n.id === finale;
    }
    return true;
  }).map(n => world === 'palace' && n.id === 'guide' ? { ...n, x: heartbeat.guideX, z: heartbeat.guideZ } : n);
  let nearby = nearestNode(heartbeat, eligible, world === 'uqair' && next === 'board' ? 0.48 : world === 'uqair' && ['unload', 'voyage'].includes(next ?? '') ? 0.9 : 2.5);
  if (nearby && world === 'palace' && nearby.id !== 'guide' && Math.hypot(heartbeat.guideX - nearby.x, heartbeat.guideZ - nearby.z) > 1) nearby = null;
  const interactNearby = () => {
    if (!nearby || !active) return;
    input.current = { x: 0, y: 0 };
    if (world === 'uqair' && ['customs', 'khan', 'fardah'].includes(nearby.id)) { solve(nearby.id); return; }
    if (world === 'uqair' && ['crate1', 'crate2', 'crate3'].includes(nearby.id)) { solve(nearby.id); return; }
    if ((world === 'jawatha' && ['info1', 'info2', 'info3'].includes(nearby.id)) || (world === 'harah' && ['spring', 'rivers'].includes(nearby.id)) || (world === 'asfar' && ['reserve', 'drain'].includes(nearby.id))) { solve(nearby.id); return; }
    setPanel(nearby.id);
  };
  // ✕ / E: interact with what is close; with nothing close and every task done, it saves the stage.
  interactRef.current = () => { if (finishRef.current && (!nearby || data.done.includes(nearby.id))) finishRef.current(); else if (nearby) interactNearby(); else if (finishRef.current) finishRef.current(); };
  const allDone = missionComplete(world, data);
  const motif = String(data.values.motif ?? adv.motif) as DesignMotif;
  const packaging = ['heritage', 'modern', 'gift'].includes(String(data.values.packaging)) ? data.values.packaging as PackagingStyle : adv.packaging;
  const embroidery = ['gold', 'palm', 'sand'].includes(String(data.values.embroidery)) ? data.values.embroidery as BishtDesign : adv.bishtDesign;
  const availableMotifs: DesignMotif[] = ['none', ...(adv.patterns.includes('rock') ? ['rock' as const] : []), ...(adv.patterns.includes('arch') ? ['arch' as const] : []), ...(adv.patterns.length >= 2 ? ['both' as const] : [])];
  const commit = (newData: WorldProgress) => { live.current = newData; setData(newData); };
  const change = (name: string, value: MissionValues[string]) => {
    commit({ ...live.current, values: { ...live.current.values, [name]: value } });
    if (world === 'uqair' && name === 'unloaded') { input.current = { x: 0, y: 0 }; setPanel(null); }
  };
  const fail = (text: string) => { tap('warn'); setMessage(text); commit({ ...live.current, mistakes: live.current.mistakes + 1 }); };
  const solve = (target: string, values: MissionValues = {}) => {
    if (live.current.done.includes(target)) return;
    const added = target === 'load' && world === 'uqair' ? [target, 'prepare'] : [target];
    const updated = { ...live.current, done: [...live.current.done, ...added], values: { ...live.current.values, ...values } };
    commit(updated);
    if (world !== 'qarah' || target !== 'light') setPanel(null);
    input.current = { x: 0, y: 0 }; tap('success');
    const landmarkLines: Record<string, string> = {
      customs: 'هنا كانت تُفحص البضائع القادمة والمغادرة من الميناء.',
      khan: 'الخان مكان يستريح فيه التجار والمسافرون أثناء رحلاتهم.',
      fardah: 'الفرضة هي المكان اللي تُحمّل فيه البضائع على السفن.',
    };
    const discovered = ['customs', 'khan', 'fardah'].filter(id => updated.done.includes(id)).length;
    const collected = ['crate1', 'crate2', 'crate3'].filter(id => updated.done.includes(id)).length;
    const loaded = Array.isArray(updated.values.loaded) ? updated.values.loaded.length : 0;
    const successMessage = world === 'uqair' && landmarkLines[target]
      ? discovered === 3
        ? `${landmarkLines[target]} اكتملت المعالم ٣/٣. نحتاج ثلاثة صناديق دبس قبل تبحر السفينة.`
        : `${landmarkLines[target]} المعالم المكتشفة: ${discovered.toLocaleString('ar-SA')}/٣`
      : world === 'uqair' && target === 'meet' ? 'حياك الله في ميناء العقير! يلا نكتشفه ونجهّز السفينة.'
      : world === 'uqair' && target.startsWith('crate') ? `صناديق الدبس: ${collected.toLocaleString('ar-SA')}/٣`
      : world === 'uqair' && target === 'sort' ? 'تم تصنيف الصناديق في وجهاتها الصحيحة.'
      : world === 'uqair' && target === 'load' ? `تم تحميل الصناديق: ${loaded.toLocaleString('ar-SA')}/٣ · خلصنا! السفينة صارت جاهزة للإبحار!`
      : world === 'uqair' && target === 'approach' ? 'وصلت إلى نقطة الصعود. اتبع الممر الخشبي إلى سطح السفينة.'
      : world === 'uqair' && target === 'board' ? 'صعدت إلى ظهر المركب. توجّه إلى منطقة الحمولة لتفريغ الصناديق.'
      : world === 'uqair' && target === 'unload' ? 'اكتمل تجهيز الصناديق الثلاثة. حان وقت تسليم الطلبية.'
      : world === 'uqair' && target === 'voyage' ? 'أبحرت السفينة نحو الهند لتسليم الدبس إلى سفينة التاجر.'
      : world === 'uqair' && target === 'return' ? 'أحسنت! اكتملت رحلة ميناء العقير.'
      : world === 'jawatha' && target.startsWith('info') ? `${JAWATHA_INFO[target as 'info1' | 'info2' | 'info3']} اللوحات: ${['info1', 'info2', 'info3'].filter(id => updated.done.includes(id)).length.toLocaleString('ar-SA')}/٣`
      : world === 'jawatha' && target === 'guide' ? 'اقرأ اللوحات الثلاث حول المسجد.'
      : world === 'jawatha' && target === 'timeline' ? 'أحسنت! رتّبت تاريخ مسجد جواثا بالتسلسل الصحيح.'
      : world === 'harah' && (target === 'spring' || target === 'rivers') ? HARAH_INFO[target]
      : world === 'harah' && target === 'farmer' ? 'اكتشف حوض العين وأنهارها قبل بوابات الري.'
      : world === 'harah' && target === 'water' ? 'ارتوت مجموعات النخل الثلاث! أحسنت إدارة الماء.'
      : world === 'asfar' && (target === 'reserve' || target === 'drain') ? ASFAR_INFO[target]
      : world === 'asfar' && target === 'guide' ? 'اقرأ لوحة المحمية ولوحة ماء الواحة، ثم امشِ إلى المنظار عند الشاطئ.'
      : world === 'asfar' && target === 'birds' ? 'رصدت طيور بحيرة الأصفر! أنت الحين مستكشف طيور.'
      : world === 'farms' && target === 'farmer' ? 'اقطف الورد، واجمع اللومي، واكتشف حقل الأرز وركن الجميد.'
      : world === 'farms' && target === 'roses' ? 'باقة ورد حساوي جاهزة للمعرض!'
      : world === 'farms' && target === 'lemon' ? 'سلة لومي حساوي أخضر! يعطيك العافية.'
      : world === 'farms' && (target === 'rice' || target === 'jameed') ? FARMS_INFO[target]
      : world === 'palace' ? 'اكتشفنا القرينة! اتبع الجد للعلامة التالية.'
      : target.startsWith('visitor') ? 'سُجلت ملاحظة الزائر. تابع الجولة.'
      : 'اكتشاف جديد محفوظ. تابع العلامة التالية.';
    setMessage(successMessage);
    showNotice(successMessage);
    if (!replay.current) {
      save.current(key, { ...updated, position: { ...engine.current } });
      if (world === 'market' && target === 'bisht') setAdventure({ bishtDesign: String(updated.values.embroidery) as BishtDesign });
    }
  };
  const finishReady = allDone && !paused && ready && !failed && !lessons.pending;
  useEffect(() => { finishRef.current = finishReady ? finish : null; });
  const finish = () => {
    if (!missionComplete(world, live.current) || completeLock.current) return;
    completeLock.current = true;
    if (!done && !replay.current) {
      if (world === 'qarah') setAdventure({ patterns: [...new Set([...adv.patterns, 'rock' as const])] });
      if (world === 'palace') setAdventure({ patterns: [...new Set([...adv.patterns, 'arch' as const])] });
      if (world === 'market') setAdventure({ container: 'glass', motif, bishtDesign: embroidery });
      if (world === 'factory') {
        setAdventure({ packaging, motif, productionScore: Math.max(0, 100 - live.current.mistakes * 5) });
        setProduct('syrup', packaging === 'gift' ? 'khoos' : packaging === 'modern' ? 'door' : 'clay');
      }
      if (world === 'exhibition') {
        const correct = [0, 1, 2].reduce((sum, i) => sum + (live.current.values[`answer${i}`] === 1 ? 1 : 0), 0);
        setAdventure({ visitorScore: Math.round(correct / 3 * 90) + (packaging === 'gift' ? 10 : 0) });
        markFestival();
      }
      save.current(key, { ...live.current, position: { ...engine.current } });
      setAwarded(completeStage(id));
    }
    phaseRef.current = 'done'; setPhase('done');
  };
  const reset = () => {
    completeLock.current = false; setPaused(false); setPanel(null);
    arrivalAnnounced.current = false; orbit.current = 0; hideNotice(); setMessage(initialMessage); setAwarded(false);
    replay.current = done;
    const clean: WorldProgress = { version: 1, position: { ...WORLD_STARTS[world] }, done: [], values: { packaging: adv.packaging, motif: adv.motif, embroidery: adv.bishtDesign ?? 'gold' }, mistakes: 0 };
    engine.current = { ...clean.position }; commit(clean); setHeartbeat({ ...clean.position, guideX: 0, guideZ: 7, label: { x: 0, y: 0, visible: false } });
    setAttempt(n => n + 1); setReady(false); setFailed(false);
    phaseRef.current = 'play'; setPhase('play');
    if (!done) save.current(key, clean);
  };
  const retry = () => { setAttempt(n => n + 1); setReady(false); setFailed(false); };
  const onPosition = (position: WorldHeartbeat) => {
    setHeartbeat(position);
    if (Date.now() - lastSaved.current > 3000) { lastSaved.current = Date.now(); write(); }
  };
  const onVoyageArrive = () => {
    if (!live.current.done.includes('voyage') || live.current.done.includes('arrived')) return;
    const updated = { ...live.current, done: [...live.current.done, 'arrived'], position: { ...engine.current } };
    commit(updated);
    if (!replay.current) save.current(key, updated);
    const text = 'وصل الدبس إلى الهند وتسلّمه التاجر، وعادت السفينة إلى ميناء العقير. انزل وتحدث مع النوخذة.';
    setMessage(text); showNotice(text);
  };
  if (!isUnlocked(id)) return <LockedStage stage={stage} />;
  const worldView = <WorldView key={`${world}-${attempt}`} stage={world} engine={engine} input={input} orbit={orbit} cameraMode={state.cameraMode} active={active} intro={phase === 'intro'} busRide={phase === 'bus'} onBusDone={() => { if (phaseRef.current === 'bus') { engine.current = { ...engine.current, x: -1.5, z: 18.6, yaw: Math.PI }; phaseRef.current = 'play'; setPhase('play'); } }} sailing={sailing} animateSailing={animateSailing} onVoyageArrive={onVoyageArrive}
        completed={data.done} selected={selected}
        nearbyId={nearby?.id ?? null}
         process={world === 'harah' ? (data.done.includes('water') ? 7 : Number(data.values.gates ?? 0) || 0) : Math.min(1, Math.max(0, Number(world === 'factory' && next === 'fill' ? data.values.fill ?? 0 : world === 'uqair' && Array.isArray(data.values.loaded) ? Math.max(0, data.values.loaded.length - (Array.isArray(data.values.unloaded) ? data.values.unloaded.length : 0)) / 3 : data.values.progress ?? 0)))}
        bottle={{ packaging, motif, bishtDesign: embroidery }}
        placed={Array.isArray(data.values.placed) ? data.values.placed as string[] : []}
        layout={typeof data.values.layout === 'string' ? data.values.layout : null}
        decoration={typeof data.values.decoration === 'string' ? data.values.decoration : null}
        onPosition={onPosition} onReady={() => setReady(true)} onFailure={() => setFailed(true)} onRetry={retry} />;
  // The finish card sits over the live scene, right where the player stopped.
  // The stage opens on the live scene: Saud and Nakhool standing at the start while the camera circles them.
  if (phase === 'intro') return <View style={{ flex: 1 }}>
    <View style={StyleSheet.absoluteFill} pointerEvents="none">{worldView}</View>
    <SceneIntro live stage={stage} done={done} onStart={() => {
      // Al-Qaisariya always opens with the bus ride, on a first visit and on a replay.
      // (the bus ride belongs to the original souk street; the rebuilt souk starts on foot at its gate)
      if (done) { reset(); if (world === 'market' && !isSiteStage(world)) { phaseRef.current = 'bus'; setPhase('bus'); } }
      else if (world === 'market' && !isSiteStage(world)) { phaseRef.current = 'bus'; setPhase('bus'); }
      else { phaseRef.current = 'play'; setPhase('play'); }
    }} />
  </View>;
  // Al-Qaisariya: Saud boards the city bus down the street and rides it to the souk gate.
  if (phase === 'bus') return <View style={{ flex: 1 }}>
    <View style={StyleSheet.absoluteFill} pointerEvents="none">{worldView}</View>
    <View style={{ position: 'absolute', top: 18, left: 0, right: 0, alignItems: 'center' }} pointerEvents="none">
      <T weight="bold" style={{ fontSize: 17, color: C.white, backgroundColor: shade(0.86), paddingHorizontal: 18, paddingVertical: 8, borderRadius: 8, overflow: 'hidden' }}>سعود يركب حافلة الأحساء إلى سوق القيصرية</T>
    </View>
    <Pressable testID="skip-bus" accessibilityRole="button" accessibilityLabel="تخطي الرحلة" onPress={() => { phaseRef.current = 'play'; setPhase('play'); }}
      style={{ position: 'absolute', bottom: 24, left: 24, minHeight: 44, paddingHorizontal: 18, justifyContent: 'center', borderRadius: 8, backgroundColor: shade(0.86) }}>
      <T weight="bold" style={{ fontSize: 15, color: C.white }}>تخطي ←</T>
    </Pressable>
  </View>;
  if (phase === 'done') return <SceneComplete live={<View style={StyleSheet.absoluteFill} pointerEvents="none">{worldView}</View>} stage={stage} title={world === 'exhibition' ? 'رحلة هجر اكتملت' : world === 'uqair' ? 'أحسنت! اكتملت رحلة ميناء العقير.' : `أكملت ${stage.name}!`} awarded={awarded}
    fact={world === 'exhibition' ? `قدّمت زجاجتك المحفوظة للزوار. النتيجة تجمع تقدمك وجودة الحصاد والإنتاج وقرارات العرض: ${finalScore(state.points, adv).toLocaleString('ar-SA')} نقطة.` : world === 'uqair' ? 'أنهيت رحلة الشحنة من مباني الميناء إلى المركب. المشهد مبسّط للعب ولا يُقدّم بوصفه مخططًا أثريًا.' : stage.contribution}
     onReplay={reset} reward={world === 'exhibition' ? <View style={{ gap: 12 }}><AchievementCard /><AchievementShare score={finalScore(state.points, adv)} /></View> : undefined} />;
  return <View style={s.root}>
    <View style={StyleSheet.absoluteFill}>
      {worldView}
    </View>
    {layoutWorldSigns((heartbeat.signs ?? []), screenWidth).map(sign => {
      const entrance = sign.id === 'exhibition-entrance';
      const finished = !entrance && data.done.includes(sign.id);
      return <View key={sign.id} pointerEvents="none" style={[s.worldSign, entrance && s.exhibitionWorldSign, finished && s.worldSignDone, { left: sign.left, top: sign.top, width: sign.w }]}>
        <T weight="bold" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: entrance ? C.white : C.white, fontSize: entrance ? 14 : 12, textAlign: 'center', writingDirection: 'rtl' }}>{finished ? `✓ ${sign.name}` : sign.name}</T>
      </View>;
    })}
    <HUD lessons stage={stage} cameraMode={state.cameraMode} onCameraModeChange={setCameraMode}
      objective={allDone ? 'اكتملت مهام المكان. احفظ إنجازك وانتقل.' : world === 'uqair' ? uqairObjective(data, nearby?.id) : world === 'palace' && next !== 'guide' ? 'امشِ خلف الجد، وانتظره عند القرينة قبل التفاعل.' : WORLD_NODES[world].find(n => n.id === next)?.name ?? stage.goal}
      counter={world === 'uqair' ? uqairCounter(data, panel) : `${data.done.length.toLocaleString('ar-SA')}/${MISSION_IDS[world].length.toLocaleString('ar-SA')}`} onPause={() => setPaused(true)} />
    <View style={{ flex: 1 }} pointerEvents="box-none">
      {heartbeat.label.visible && ready && !(heartbeat.signs ?? []).some(sg => sg.id === selected) ? <View pointerEvents="none" style={[s.marker, { left: Math.max(8, Math.min(heartbeat.label.x - 70, screenWidth - 168)), top: Math.max(8, heartbeat.label.y - 180) }]}><T weight="bold" style={{ fontSize: 12, color: C.white }}>{WORLD_NODES[world].find(n => n.id === selected)?.name}</T></View> : null}
      {!ready && !failed ? <View style={s.loading}><View style={s.loadingCard}><ActivityIndicator color={C.white} size="large" /><T weight="bold" style={{ color: C.white, textAlign: 'center', fontSize: 16 }}>جاري تجهيز {stage.name}…</T><T style={{ color: 'rgba(255,250,241,0.8)', textAlign: 'center', fontSize: 13 }}>قد يستغرق ذلك لحظات على بعض الأجهزة</T></View></View> : null}
    </View>
    <GameNotice text={notice} />
      <View style={[s.controls, (compact || wideScreen) && s.controlsCompact, wideScreen && !compact && { minHeight: 132 }, { paddingBottom: compact ? Math.max(6, bottom) : bottom + 8, paddingLeft: 12 + insetLeft, paddingRight: 12 + insetRight }]}>
        <View style={{ alignItems: 'center' }}>
          {showJoystick ? <Joystick disabled={!active} size={compact ? 84 : 96} onMove={(x, y) => { input.current = { x, y }; }} /> : <KeyboardHint controller={gamepad} />}
        </View>
      <View style={[{ flex: 1, gap: 6 }, compact && s.actionsCompact, wideScreen && !compact && [s.actionsWide, { bottom: bottom + 10, right: 16 + insetRight }]]}>
        {(nearby || world !== 'uqair') ? <GameButton variant="action" label={nearby ? nearby.name : 'اقترب من علامة للتفاعل'} icon="mouse-pointer" testID="world-interact" disabled={!active || !nearby} onPress={interactNearby} /> : null}
        {world === 'market' && !isSiteStage(world) && active && heartbeat.z > 16.5 ? <GameButton small label="اركب الحافلة" icon="truck" variant="cream" testID="market-bus" onPress={() => { input.current = { x: 0, y: 0 }; phaseRef.current = 'bus'; setPhase('bus'); }} /> : null}
        {world === 'uqair' && active && Math.hypot(heartbeat.x - UQAIR_FISH_SPOT.x, heartbeat.z - UQAIR_FISH_SPOT.z) < 2.4 ? <GameButton small label="صيد السمك" icon="anchor" variant="cream" testID="uqair-fishing" onPress={() => { input.current = { x: 0, y: 0 }; setFishing(true); }} /> : null}
        {allDone ? <GameButton variant="action" label={world === 'exhibition' ? 'اعرض نتيجة رحلتك' : 'احفظ إنجاز المحطة'} testID="world-finish" onPress={finish} disabled={!finishReady} /> : null}
      </View>
    </View>
    {world === 'uqair' ? <UqairFishing visible={fishing} onClose={() => setFishing(false)} caught={Array.isArray(data.values.fish) ? data.values.fish as string[] : []}
      onCatch={id => { const had = Array.isArray(live.current.values.fish) ? live.current.values.fish as string[] : []; if (!had.includes(id)) { change('fish', [...had, id]); write(); } }} /> : null}
    <Modal visible={!!node && !paused} transparent animationType="slide" onRequestClose={() => setPanel(null)}>
      <View style={s.modalBack}>
        <View style={[s.sheet, { paddingBottom: bottom + 12 }]}>
          <View style={s.panelHeader}><T weight="black" style={{ fontSize: 19, flex: 1 }}>{node?.name}</T>
            <Pressable accessibilityRole="button" accessibilityLabel="العودة إلى المشهد" testID="world-close-task" onPress={() => setPanel(null)} hitSlop={10}><Feather name="x" size={24} color={C.white} /></Pressable>
          </View>
          <T style={{ fontSize: 11, color: C.soft }}>نشاط تعليمي ضمن مشهد خيالي مستلهم من الأحساء</T>
          {message ? <T testID="task-feedback" weight="medium" style={{ fontSize: 14, lineHeight: 22, color: C.yellow }}>{message}</T> : null}
          <ScrollView contentContainerStyle={{ gap: 12, paddingVertical: 12 }}>
            {node && !paused ? <MissionTasks stage={world} node={node} data={data} change={change} solve={solve} fail={fail} announce={showNotice} availableMotifs={availableMotifs} /> : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
    {lessons.card}
    <PauseMenu visible={paused} onResume={() => setPaused(false)} onRetry={reset} />
  </View>;
}
function uqairObjective(data: WorldProgress, nearby?: string) {
  if (!data.done.includes('meet')) return 'تحدث إلى النوخذة.';
  if (['customs', 'khan', 'fardah'].some(id => !data.done.includes(id))) return 'اكتشف معالم الميناء الثلاثة.';
  if (['crate1', 'crate2', 'crate3'].some(id => !data.done.includes(id))) return 'اجمع ثلاثة صناديق دبس.';
  if (!data.done.includes('sort')) return 'صنّف كل صندوق إلى وجهته.';
  if (!data.done.includes('load')) return 'حمّل الصناديق على السفينة.';
  if (!data.done.includes('approach')) return 'توجّه إلى السفينة.';
  if (!data.done.includes('board')) return 'اصعد إلى سطح السفينة.';
  if (!data.done.includes('unload')) return 'فرّغ شحنة الدبس.';
  if (!data.done.includes('prepare')) return 'تأكّد من جاهزية السفينة.';
  if (!data.done.includes('voyage')) return 'اصعد إلى السفينة وأبحر إلى الهند لتسليم الطلبية.';
  if (!data.done.includes('arrived')) return 'السفينة تبحر لتسليم الطلبية ثم تعود إلى العقير.';
  if (!data.done.includes('return')) return nearby === 'return' ? 'تحدث مع النوخذة.' : 'ارجع إلى النوخذة.';
  return 'أحسنت! اكتملت رحلة ميناء العقير.';
}
function uqairCounter(data: WorldProgress, panel?: string | null) {
  const done = data.done;
  if (!done.includes('meet')) return `${uqairMissionPhase(done).toLocaleString('ar-SA')}/٦`;
  if (done.includes('meet') && !['customs', 'khan', 'fardah'].every(id => done.includes(id))) {
    const discoveries = ['customs', 'khan', 'fardah'].filter(id => done.includes(id)).length;
    return `٢/٦ · المعالم المكتشفة ${discoveries.toLocaleString('ar-SA')}/٣`;
  }
  if (!['crate1', 'crate2', 'crate3'].every(id => done.includes(id))) {
    const crates = ['crate1', 'crate2', 'crate3'].filter(id => done.includes(id)).length;
    return `٣/٦ · صناديق الدبس ${crates.toLocaleString('ar-SA')}/٣`;
  }
  if (!done.includes('sort')) return '٤/٦';
  if (!done.includes('load')) {
    const loaded = Array.isArray(data.values.loaded) ? data.values.loaded.length : 0;
    return `٥/٦ · تم تحميل الصناديق ${loaded.toLocaleString('ar-SA')}/٣`;
  }
  if (!done.includes('approach')) return '٥/٦ · توجّه إلى السفينة';
  if (!done.includes('board')) return '٥/٦ · اصعد إلى سطح السفينة';
  if (!done.includes('unload')) {
    const unloaded = Array.isArray(data.values.unloaded) ? data.values.unloaded.length : 0;
    return `الصناديق: ${unloaded.toLocaleString('ar-SA')}/٣`;
  }
  if (!done.includes('voyage')) return '٥/٦ · تسليم الطلبية';
  if (!done.includes('arrived')) return '٥/٦ · تسليم الطلبية والعودة';
  return done.includes('return') ? '٦/٦ · اكتملت رحلة ميناء العقير' : '٦/٦ · عُد إلى النوخذة';
}
function AchievementShare({ score }: { score: number }) {
  const [feedback, setFeedback] = useState('');
  const text = `رحلة هجر اكتملت! استكشفت الأحساء وصنعت دبس التمر وعرضته في جناح هجر. نتيجتي: ${score.toLocaleString('ar-SA')} نقطة.`;
  const share = async () => {
    try {
      if (Platform.OS === 'web') {
        if (navigator.share) await navigator.share({ title: 'رحلة هجر اكتملت', text });
        else if (navigator.clipboard) { await navigator.clipboard.writeText(text); setFeedback('نُسخت النتيجة؛ يمكنك لصقها ومشاركتها.'); }
        else setFeedback(text);
      } else await Share.share({ message: text });
    } catch { setFeedback('لم تتم المشاركة. نتيجتك محفوظة؛ يمكنك إعادة المحاولة.'); }
  };
  return <View style={{ gap: 10 }}><GameButton testID="share-achievement" label="شارك إنجازك" icon="share-2" onPress={share} />{feedback ? <T>{feedback}</T> : null}</View>;
}
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.raised },
  worldSignDone: { opacity: 0.72, borderColor: 'rgba(184,138,69,0.5)' },
  worldSign: { position: 'absolute', maxWidth: 170, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: C.raised, borderRadius: 8, borderWidth: 1, borderColor: C.line },
  exhibitionWorldSign: { width: 250, maxWidth: '90%', paddingHorizontal: 4, paddingVertical: 0, backgroundColor: 'transparent', borderWidth: 0, borderRadius: 0 },
  marker: { position: 'absolute', maxWidth: 160, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: C.raised },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingCard: { alignItems: 'center', gap: 8, paddingHorizontal: 24, paddingVertical: 18, borderRadius: 8, backgroundColor: shade(0.86), maxWidth: 300 },
  controlsCompact: { backgroundColor: 'transparent', paddingTop: 4, justifyContent: 'space-between' },
  actionsCompact: { flex: 0, width: 300 },
  actionsWide: { position: 'absolute', right: 16, width: 380 },
  controls: { flexDirection: 'row', gap: 12, paddingHorizontal: 12, paddingTop: 8, alignItems: 'center' },
  modalBack: { flex: 1, backgroundColor: shade(0.4), justifyContent: 'flex-end' },
  sheet: { maxHeight: '68%', minHeight: 250, backgroundColor: C.panel, padding: 18, borderTopLeftRadius: 10, borderTopRightRadius: 10, gap: 5 },
  panelHeader: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12 },
});

/**
 * Place the floating place-name labels without overlaps: nearest first (lowest on screen),
 * each label sized to its name; one that would cover another is lifted above it, and dropped
 * if there is still no room. Also keeps labels inside the screen edges.
 */
function layoutWorldSigns(signs: { id: string; name: string; x: number; y: number }[], screenW: number) {
  const placed: { id: string; name: string; left: number; top: number; w: number; h: number }[] = [];
  const order = [...signs].sort((a, b) => b.y - a.y);
  for (const sg of order) {
    const entrance = sg.id === 'exhibition-entrance';
    const w = entrance ? 250 : Math.min(170, Math.max(64, 26 + sg.name.length * 7.6)), h = entrance ? 36 : 30;
    const left = Math.max(6, Math.min(screenW - w - 6, sg.x - w / 2));
    let top = sg.y - h / 2, ok = false;
    for (let tries = 0; tries < 3 && !ok; tries++) {
      const hit = placed.find(p => left < p.left + p.w + 4 && left + w + 4 > p.left && top < p.top + p.h + 3 && top + h + 3 > p.top);
      if (!hit) ok = true; else top = hit.top - h - 4;
    }
    if (ok && top > 70) placed.push({ id: sg.id, name: sg.name, left, top, w, h });
  }
  return placed;
}
