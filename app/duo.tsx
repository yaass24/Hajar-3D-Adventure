import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { C } from '@/components/home/kit';
import { STAGES } from '@/constants/content';
import { STAGE_GUIDE, STAGE_INFO } from '@/constants/oasisWorld';
import { useGame } from '@/context/GameContext';
import { HUD, Joystick, KeyboardHint, useCompactLandscape } from '@/components/Game';
import { F, GameButton, GameNotice, T, tap, useEdges, useTransientNotice } from '@/components/ui';
import { useGamepadMovement, useInputProfile, useKeyboardMovement } from '@/hooks/useGameInput';
import { MoveInput } from '@/constants/input';
import { OasisView } from '@/components/oasis-3d/OasisView';
import { EnginePosition } from '@/components/oasis-3d/OasisScene';
import { createDuoRoom, DuoStatus, useDuoRoom } from '@/hooks/useDuoRoom';
import { choiceOf, DuoOasisProps, DuoPartner, DuoSelfRing, SLOT_COLOR } from '@/components/duo/DuoOasisProps';
import {
  Bin, BIN_NAMES, DUO_BUNCHES, DUO_HANDLES, DUO_PALMS, DUO_STAGES, DUO_TABLE, DUO_TARGET, isRoomCode, HARAH_FIELDS, HARAH_GATES, HARAH_STAGES, HARAH_VALVES, JAWATHA_BOARD, JAWATHA_CARDS, JAWATHA_EVENTS, JAWATHA_QUESTIONS, JAWATHA_SIGNS, MARKET_BUDGET, MARKET_ITEMS, MARKET_MOTIFS, MARKET_SHOPS, MarketItem, PALACE_PLACES, QARAH_SPOTS, QARAH_SYMBOLS, REACH, RoomView, Slot,
} from '@/shared/duo';
import { WorldView } from '@/components/adventure-3d/WorldView';
import { DuoPalaceProps, DuoQarahProps } from '@/components/duo/DuoQarahProps';

const SLOT_NAME: Record<Slot, string> = { p1: 'اللاعب الأول', p2: 'اللاعب الثاني' };
const ROLE: Record<Slot, string> = { p1: 'الحاصد', p2: 'الفارز' };
const QARAH_ROLE: Record<Slot, string> = { p1: 'مستكشف الكهف الغربي', p2: 'مستكشف الشق الشرقي' };
const PALACE_ROLE: Record<Slot, string> = { p1: 'يعرف بداية الجولة', p2: 'يعرف نهاية الجولة' };
const MARKET_ROLE: Record<Slot, string> = { p1: 'مشتري الممرات الغربية', p2: 'مشتري الممرات الشرقية' };
const JAWATHA_ROLE: Record<Slot, string> = { p1: 'قارئ لوحة البناء', p2: 'قارئ لوحة الجمعة' };
const HARAH_ROLE: Record<Slot, string> = { p1: 'بوابات الضفة الغربية ١–٣', p2: 'بوابات الضفة الشرقية ٤–٦' };
const SYMBOL_COLORS = ['#3E6B4E', '#D99A2B', '#2F6F9A', '#A0643A', '#7A4E9A', '#A8432F'];
const STATUS_TEXT: Record<DuoStatus, string> = {
  idle: '', connecting: 'جارٍ الاتصال…', online: 'متصل', reconnecting: 'انقطع الاتصال، نعيد المحاولة…',
  full: 'الغرفة ممتلئة: فيها لاعبان.', missing: 'الغرفة غير موجودة أو انتهت.', unsupported: 'المغامرة الثنائية تعمل في المتصفح.',
};

/** المغامرة الثنائية: a private online room for two players, then the cooperative stage. */
export default function Duo() {
  const params = useLocalSearchParams<{ room?: string }>();
  const initial = typeof params.room === 'string' && isRoomCode(params.room.toUpperCase()) ? params.room.toUpperCase() : null;
  const [code, setCode] = useState<string | null>(initial);
  const [name, setName] = useState('');
  const [joining, setJoining] = useState(false);
  const duo = useDuoRoom(code, name || 'مستكشف');
  const enter = (c: string) => { setCode(c); if (Platform.OS === 'web') router.setParams({ room: c }); };
  if (!code) return <Entry name={name} setName={setName} onCreate={async () => {
    setJoining(true);
    try { enter(await createDuoRoom()); } catch (e) { alert(String((e as Error).message)); } finally { setJoining(false); }
  }} onJoin={enter} busy={joining} />;
  if (duo.room?.phase === 'play' && duo.you) return duo.room.stage === 'qarah' ? <DuoQarah room={duo.room} you={duo.you} duo={duo} /> : duo.room.stage === 'palace' ? <DuoPalace room={duo.room} you={duo.you} duo={duo} /> : duo.room.stage === 'market' ? <DuoMarket room={duo.room} you={duo.you} duo={duo} /> : duo.room.stage === 'jawatha' ? <DuoJawatha room={duo.room} you={duo.you} duo={duo} /> : duo.room.stage === 'harah' ? <DuoHarah room={duo.room} you={duo.you} duo={duo} /> : <DuoOasis room={duo.room} you={duo.you} duo={duo} />;
  return <Lobby code={code} duo={duo} onLeave={() => { setCode(null); if (Platform.OS === 'web') router.setParams({ room: '' }); }} />;
}

function Entry({ name, setName, onCreate, onJoin, busy }: { name: string; setName: (s: string) => void; onCreate: () => void; onJoin: (c: string) => void; busy: boolean }) {
  const [join, setJoin] = useState('');
  const { top, bottom } = useEdges();
  const valid = isRoomCode(join.toUpperCase());
  return <ScrollView style={s.page} contentContainerStyle={[s.pageInner, { paddingTop: top + 18, paddingBottom: bottom + 24 }]}>
    <View style={s.headRow}>
      <Pressable accessibilityRole="button" accessibilityLabel="رجوع" onPress={() => router.back()} hitSlop={10}><Feather name="arrow-right" size={24} color={C.white} /></Pressable>
      <T weight="black" style={s.h1}>المغامرة الثنائية</T>
    </View>
    <T style={s.body}>لاعبان حقيقيان في غرفة خاصة على الإنترنت. كل لاعب له دور ومعلومات مختلفة، وما تنحل المهمة إلا بالتعاون.</T>
    <View style={s.card}>
      <T weight="bold" style={s.label}>اسمك في الغرفة</T>
      <TextInput testID="duo-name" value={name} onChangeText={t => setName(t.slice(0, 24))} placeholder="مثلًا: سعود" style={s.input} textAlign="right" />
    </View>
    <View style={s.card}>
      <T weight="black" style={s.h2}>إنشاء غرفة</T>
      <T style={s.small}>تحصل على كود ورابط دعوة ترسله لصديقك.</T>
      <GameButton testID="duo-create" label={busy ? 'جارٍ الإنشاء…' : 'إنشاء غرفة'} icon="plus" disabled={busy} onPress={onCreate} />
    </View>
    <View style={s.card}>
      <T weight="black" style={s.h2}>الانضمام إلى غرفة</T>
      <TextInput testID="duo-code" value={join} onChangeText={t => setJoin(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} placeholder="كود الغرفة" autoCapitalize="characters" style={[s.input, s.codeInput]} />
      <GameButton testID="duo-join" variant="cream" label="الانضمام إلى غرفة" icon="log-in" disabled={!valid} onPress={() => onJoin(join.toUpperCase())} />
    </View>
  </ScrollView>;
}

function Lobby({ code, duo, onLeave }: { code: string; duo: ReturnType<typeof useDuoRoom>; onLeave: () => void }) {
  const { top, bottom } = useEdges();
  const [copied, setCopied] = useState(false);
  const link = Platform.OS === 'web' && typeof window !== 'undefined' ? `${window.location.origin}/duo?room=${code}` : `/duo?room=${code}`;
  const me = duo.room?.players.find(p => p.slot === duo.you);
  const both = (duo.room?.players.length ?? 0) === 2;
  const allReady = both && duo.room!.players.every(p => p.ready && p.connected);
  return <ScrollView style={s.page} contentContainerStyle={[s.pageInner, { paddingTop: top + 18, paddingBottom: bottom + 24 }]} testID="duo-lobby">
    <View style={s.headRow}>
      <Pressable accessibilityRole="button" accessibilityLabel="مغادرة الغرفة" onPress={onLeave} hitSlop={10}><Feather name="arrow-right" size={24} color={C.white} /></Pressable>
      <T weight="black" style={s.h1}>غرفة المغامرة الثنائية</T>
    </View>
    <View style={[s.card, { alignItems: 'center' }]}>
      <T style={s.small}>كود الغرفة</T>
      <T weight="black" style={s.code} testID="duo-room-code">{code}</T>
      <GameButton testID="duo-copy" small variant="cream" icon="link" label={copied ? 'تم النسخ' : 'نسخ رابط الدعوة'} onPress={() => {
        if (Platform.OS === 'web') navigator.clipboard?.writeText(link).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }).catch(() => {});
      }} />
      <T style={[s.small, { textAlign: 'center' }]} selectable>{link}</T>
    </View>
    <T style={[s.small, { textAlign: 'center' }]} testID="duo-status">{`حالة الاتصال: ${STATUS_TEXT[duo.status]}`}</T>
    {(['p1', 'p2'] as Slot[]).map(slot => {
      const p = duo.room?.players.find(x => x.slot === slot);
      return <View key={slot} style={[s.player, { borderColor: SLOT_COLOR[slot] }]} testID={`duo-seat-${slot}`}>
        <View style={[s.dot, { backgroundColor: SLOT_COLOR[slot] }]} />
        <View style={{ flex: 1 }}>
          <T weight="bold" style={s.body}>{`${SLOT_NAME[slot]} · ${(duo.room?.stage === 'qarah' ? QARAH_ROLE : duo.room?.stage === 'palace' ? PALACE_ROLE : duo.room?.stage === 'market' ? MARKET_ROLE : duo.room?.stage === 'jawatha' ? JAWATHA_ROLE : duo.room?.stage === 'harah' ? HARAH_ROLE : ROLE)[slot]}${slot === duo.you ? ' (أنت)' : ''}`}</T>
          <T style={s.small}>{p ? `${p.name}${p.connected ? '' : ' · غير متصل'}` : 'بانتظار لاعب…'}</T>
        </View>
        <T weight="bold" style={{ color: p?.ready ? C.good : C.soft }}>{p ? (p.ready ? 'جاهز' : 'غير جاهز') : ''}</T>
      </View>;
    })}
    <View style={s.card}>
      <T weight="black" style={s.h2}>اختيار المرحلة</T>
      <View style={{ gap: 8 }}>{DUO_STAGES.map(st => <GameButton key={st.key} testID={`duo-stage-${st.key}`} small variant="cream" icon={duo.room?.stage === st.key ? 'check' : 'map'} label={st.name} onPress={() => duo.send({ t: 'stage', stage: st.key })} />)}</View>
      <T style={s.small}>{duo.room?.stage === 'harah'
        ? 'كل لاعب يتحكم بثلاث بوابات على ضفة، ولا يشوف بوابات شريكه. كل حقل تجيه قناتين، والقناة تجري بس إذا انفتحت بوابتها من الضفتين. الحقل يحتاج قناة وحدة: لو جته ثنتين يغرق. وفي الأخير ترفعون بوابة العين معًا.'
        : duo.room?.stage === 'jawatha'
        ? 'تحقيق تاريخي باحترام حول المسجد: كل لاعب معه بطاقتين من قصة المسجد ولوحة يقرأها. رتبوا الخط الزمني معًا، وبعدها كل واحد يجاوب عن اللوحة اللي قرأها شريكه.'
        : duo.room?.stage === 'market'
        ? `ميزانية مشتركة ${MARKET_BUDGET} ريال. كل لاعب يشتري من دكاكين ممراته بس، ويشوف أسعارها بس: قارنوا الأسعار بالكلام. الزجاجة شراء كبير يحتاج موافقة الثاني، وفي الأخير تتفقون على نقش الملصق.`
        : duo.room?.stage === 'palace'
        ? 'المرشد يهمس لكل لاعب بجزء من مسار الجولة: واحد يعرف البداية والثاني يعرف النهاية. تفاهموا على الترتيب، وكل محطة تنختم بس إذا كنتم الاثنين عندها.'
        : duo.room?.stage === 'qarah'
        ? 'كل لاعب في كهف. عتلتك تضيء جدار شريكك، فكل واحد يقرأ رموز الثاني. بعدها تضغطون حجري المزولة معًا، وعند الكتاب كل واحد يدخل الرموز اللي شافها شريكه.'
        : 'الحاصد يقطف من النخيل ولا يعرف أسماء مراحل النضج. الفارز عند الطاولة معه دليل النضج ويفرز. تفاهموا: كل عذق ما نضج يضيع. وفي النهاية ترفعون العربة معًا في نفس اللحظة.'}</T>
    </View>
    <GameButton testID="duo-hero" variant="ghost" small icon="user" label="اختر شخصيتك ولبسك" onPress={() => router.push('/characters' as never)} />
    {me ? <GameButton testID="duo-ready" label={me.ready ? 'غير جاهز' : 'جاهز'} icon={me.ready ? 'x' : 'check'} variant="cream" onPress={() => { duo.send({ t: 'ready', ready: !me.ready }); tap('success'); }} /> : null}
    <GameButton testID="duo-start" label="بدء المغامرة" icon="play" disabled={!allReady} onPress={() => duo.send({ t: 'start' })} />
    {!both ? <T style={[s.small, { textAlign: 'center' }]}>أرسل الرابط لصديقك. المغامرة تبدأ لما يكون اللاعبان جاهزين.</T> : null}
  </ScrollView>;
}

function DuoOasis({ room, you, duo }: { room: RoomView; you: Slot; duo: ReturnType<typeof useDuoRoom> }) {
  const stage = STAGES[0];
  const { state, setCameraMode } = useGame();
  const { bottom } = useEdges();
  const compact = useCompactLandscape();
  const partner: Slot = you === 'p1' ? 'p2' : 'p1';
  const mine = room.players.find(p => p.slot === you)!;
  const engine = useRef<EnginePosition>({ x: mine.x, z: mine.z, yaw: mine.yaw });
  const input = useRef<MoveInput>({ x: 0, y: 0 });
  const orbit = useRef(0);
  const [pos, setPos] = useState({ x: mine.x, z: mine.z, yaw: mine.yaw });
  const [ready, setReady] = useState(false);
  const [panel, setPanel] = useState<null | { kind: 'palm'; id: string } | { kind: 'table' }>(null);
  const { notice, showNotice } = useTransientNotice();
  const o = room.oasis;
  const sent = useRef({ x: mine.x, z: mine.z, yaw: mine.yaw, moving: false });
  const moving = useRef(false);
  const partnerSeat = room.players.find(p => p.slot === partner);

  // server events and errors → notices
  useEffect(() => { if (duo.event) { showNotice(duo.event.text); if (!duo.event.error) tap('success'); } }, [duo.event]);
  // correction from the server (a move it refused) snaps our position back
  useEffect(() => {
    const id = setInterval(() => {
      const e = engine.current, last = sent.current;
      if (Math.hypot(e.x - last.x, e.z - last.z) > 0.03 || Math.abs(e.yaw - last.yaw) > 0.05 || moving.current !== last.moving) {
        const m = Math.hypot(input.current.x, input.current.y) > 0.05;
        duo.send({ t: 'pos', x: e.x, z: e.z, yaw: e.yaw, moving: m });
        sent.current = { x: e.x, z: e.z, yaw: e.yaw, moving: m }; moving.current = m;
      }
    }, 100);
    return () => clearInterval(id);
  }, []);
  const active = ready && !panel && duo.status === 'online';
  if (Platform.OS === 'web' && typeof window !== 'undefined') (window as unknown as { __hajarDuoPlay: unknown }).__hajarDuoPlay = { active, ready, panel: !!panel, engine: engine.current, input: input.current };
  const nearPalm = you === 'p1' ? DUO_PALMS.map(p => ({ p, d: Math.hypot(p.x - pos.x, p.z - pos.z) })).filter(x => x.d < REACH.palm && DUO_BUNCHES.some(b => b.palm === x.p.id && !o.picked.includes(b.id))).sort((a, b) => a.d - b.d)[0]?.p : undefined;
  const nearTable = you === 'p2' && Math.hypot(DUO_TABLE.x - pos.x, DUO_TABLE.z - pos.z) < REACH.table;
  const nearHandle = o.bins.tamr.length >= DUO_TARGET && Math.hypot(DUO_HANDLES[you].x - pos.x, DUO_HANDLES[you].z - pos.z) < REACH.handle;
  const interact = () => {
    if (nearHandle) { duo.send({ t: 'act', a: { kind: 'lift' } }); return; }
    if (nearPalm) setPanel({ kind: 'palm', id: nearPalm.id });
    else if (nearTable) setPanel({ kind: 'table' });
  };
  const interactRef = useRef(interact); interactRef.current = interact;
  const { keyboard } = useKeyboardMovement(input, active, () => interactRef.current());
  const { gamepad } = useGamepadMovement(input, active, () => interactRef.current(), () => {}, () => {});
  const device = useInputProfile();
  const showJoystick = !keyboard && !gamepad && (device.touch || !device.finePointer);
  const lifted = useMemo(() => ({ p1: o.lift.p1 !== undefined && !o.done, p2: o.lift.p2 !== undefined && !o.done }), [o.lift, o.done]);

  const task = o.done ? 'وصل التمر للمخزن!'
    : o.bins.tamr.length >= DUO_TARGET ? 'قفوا عند مقابض العربة (الحلقات) وارفعوا معًا في نفس اللحظة.'
    : you === 'p1' ? (o.crate.length >= 4 ? 'الصندوق ممتلئ: انتظر شريكك يفرز.' : 'اقطف عذوق التمر الناضجة. اسأل شريكك عن الألوان: هو معه دليل النضج.')
    : (o.crate.length ? `في الصندوق ${o.crate.length.toLocaleString('ar-SA')} عذوق: افرزها عند الطاولة.` : 'انتظر عند طاولة الفرز، ووجّه الحاصد للعذوق الناضجة.');
  const hint = o.mistakes >= 2 && !o.done ? 'تلميح: التمر بني داكن مجعد قليلًا، والرطب نصفه أصفر ونصفه غامق، والخلال أصفر لامع، والكمري أخضر.' : null;

  if (o.done) return <View style={[s.page, s.pageInner, { justifyContent: 'center' }]} testID="duo-complete">
    <T weight="black" style={[s.h1, { textAlign: 'center' }]}>أحسنتم! أكملتم حصاد الواحة معًا</T>
    <T style={[s.body, { textAlign: 'center' }]}>{`صندوق التمر: ${o.bins.tamr.length.toLocaleString('ar-SA')} عذوق · الرطب للبيع الطازج: ${o.bins.fresh.length.toLocaleString('ar-SA')} · الأخطاء: ${o.mistakes.toLocaleString('ar-SA')}`}</T>
    <T style={[s.small, { textAlign: 'center' }]}>إنجاز تعاوني: «حصاد بيدين».</T>
    <GameButton testID="duo-back-lobby" label="الرجوع للغرفة وإعادة المرحلة" icon="rotate-ccw" onPress={() => duo.send({ t: 'lobby' })} />
  </View>;

  return <View style={s.root}>
    <OasisView engine={engine} input={input} orbit={orbit} cameraMode={state.cameraMode} active={active} picked={o.picked} limes={[]} harvest={null}
      onPosition={setPos} onReady={() => setReady(true)} onFailure={() => setReady(false)} onRetry={() => setReady(false)}
      extra={<>
        <DuoPartner slot={partner} pose={duo.poses} choice={choiceOf(partnerSeat)} />
        <DuoSelfRing slot={you} engine={engine} />
        <DuoOasisProps crate={o.crate.length} bins={{ tamr: o.bins.tamr.length, fresh: o.bins.fresh.length, reject: o.bins.reject.length }} lifted={lifted} />
      </>} />
    <HUD stage={stage} cameraMode={state.cameraMode} onCameraModeChange={setCameraMode} counter={`${o.bins.tamr.length.toLocaleString('ar-SA')}/${DUO_TARGET.toLocaleString('ar-SA')}`}
      objective={`${ROLE[you]}: ${task}`} onPause={() => duo.send({ t: 'lobby' })} />
    <View style={s.duoBar} testID="duo-hud">
      <View style={[s.dot, { backgroundColor: SLOT_COLOR[you] }]} /><T weight="bold" style={s.barText}>{`أنت: ${ROLE[you]}`}</T>
      <View style={[s.dot, { backgroundColor: SLOT_COLOR[partner] }]} /><T style={s.barText}>{`${partnerSeat?.name ?? 'شريكك'}${partnerSeat?.connected ? '' : ' · غير متصل'}`}</T>
      <T style={[s.barText, { opacity: 0.8 }]}>{`· ${STATUS_TEXT[duo.status]} · الأخطاء ${o.mistakes.toLocaleString('ar-SA')}`}</T>
    </View>
    {!partnerSeat?.connected ? <View style={s.warn}><T weight="bold" style={{ color: C.white, textAlign: 'center' }}>شريكك انقطع. التقدم محفوظ في الغرفة، وبيرجع لنفس النقطة.</T></View> : null}
    <View style={{ flex: 1 }} pointerEvents="none" />
    {hint ? <View style={s.hint}><T style={{ fontSize: 13, lineHeight: 20, color: C.white, textAlign: 'center' }}>{hint}</T></View> : null}
    {panel ? <View style={[s.card, s.panel]} testID={`duo-panel-${panel.kind}`}>
      <View style={s.headRow}>
        <T weight="black" style={[s.h2, { flex: 1 }]}>{panel.kind === 'palm' ? 'أي عذق تقطف؟' : 'طاولة الفرز'}</T>
        <Pressable testID="duo-close" onPress={() => setPanel(null)} hitSlop={10}><Feather name="x" size={22} color={C.soft} /></Pressable>
      </View>
      <ScrollView style={{ maxHeight: 300 }} contentContainerStyle={{ gap: 8 }}>
        {panel.kind === 'palm' ? <>
          <T style={s.small}>أنت ما تعرف أسماء المراحل: صف لشريكك اللون والقوام واسأله.</T>
          {DUO_BUNCHES.filter(b => b.palm === panel.id && !o.picked.includes(b.id)).map(b => <Pressable key={b.id} testID={`duo-pick-${b.id}`} style={s.row} onPress={() => { duo.send({ t: 'act', a: { kind: 'pick', bunch: b.id } }); setPanel(null); }}>
            <View style={[s.swatch, { backgroundColor: STAGE_INFO[b.stage].color }]} />
            <T style={[s.body, { flex: 1 }]}>{STAGE_INFO[b.stage].look}</T>
            <Feather name="scissors" size={18} color={C.yellow} />
          </Pressable>)}
        </> : <>
          <View style={s.guideRow}>{STAGE_GUIDE.map(g => <View key={g.name} style={{ flex: 1, alignItems: 'center' }}>
            <View style={[s.swatch, { backgroundColor: g.color, width: 16, height: 22 }]} /><T weight="bold" style={{ fontSize: 11, color: C.white }}>{g.name}</T><T style={{ fontSize: 9.5, textAlign: 'center', color: C.soft }}>{g.note}</T>
          </View>)}</View>
          {o.crate.length === 0 ? <T style={s.small}>الصندوق فاضي. وجّه الحاصد.</T> : null}
          {o.crate.map(id => { const b = DUO_BUNCHES.find(x => x.id === id)!; return <View key={id} style={[s.card, { padding: 8, gap: 6 }]}>
            <View style={s.row}><View style={[s.swatch, { backgroundColor: STAGE_INFO[b.stage].color }]} /><T style={[s.body, { flex: 1 }]}>{STAGE_INFO[b.stage].look}</T></View>
            <View style={[s.row, { flexWrap: 'wrap' }]}>{(['tamr', 'fresh', 'reject'] as Bin[]).map(bin => <GameButton key={bin} small variant="cream" testID={`duo-sort-${id}-${bin}`} label={BIN_NAMES[bin]} onPress={() => duo.send({ t: 'act', a: { kind: 'sort', bunch: id, bin } })} />)}</View>
          </View>; })}
        </>}
      </ScrollView>
    </View> : null}
    <GameNotice text={notice} offset={174} />
    <View style={[s.controls, { paddingBottom: bottom + 8 }]}>
      {showJoystick ? <Joystick size={compact ? 84 : 108} disabled={!active} onMove={(x, y) => { input.current = { x, y }; }} /> : <KeyboardHint controller={gamepad} />}
      <View style={{ flex: 1 }}>
        <GameButton testID="duo-interact" icon="mouse-pointer" disabled={!active || !(nearPalm || nearTable || nearHandle)}
          label={nearHandle ? 'ارفع العربة' : nearPalm ? 'اقطف من النخلة' : nearTable ? 'افرز العذوق' : you === 'p1' ? 'اقترب من نخلة فيها عذوق' : 'اقترب من طاولة الفرز'} onPress={interact} />
      </View>
    </View>
  </View>;
}

function SymbolChip({ i, small }: { i: number; small?: boolean }) {
  return <View style={[s.chip, { backgroundColor: SYMBOL_COLORS[i] }, small && { paddingHorizontal: 8, paddingVertical: 4 }]}><T weight="bold" style={{ color: '#FFF', fontSize: small ? 12 : 15 }}>{QARAH_SYMBOLS[i]}</T></View>;
}

/** المرحلة ٢ الثنائية: two caves, crossed clues, a synchronized gate, and a code each player can only learn from the other. */
function DuoQarah({ room, you, duo }: { room: RoomView; you: Slot; duo: ReturnType<typeof useDuoRoom> }) {
  const stage = STAGES[1];
  const { state, setCameraMode } = useGame();
  const { bottom } = useEdges();
  const compact = useCompactLandscape();
  const partner: Slot = you === 'p1' ? 'p2' : 'p1';
  const mine = room.players.find(p => p.slot === you)!;
  const engine = useRef<{ x: number; z: number; yaw: number }>({ x: mine.x, z: mine.z, yaw: mine.yaw });
  const input = useRef<MoveInput>({ x: 0, y: 0 });
  const orbit = useRef(0);
  const [pos, setPos] = useState({ x: mine.x, z: mine.z });
  const [ready, setReady] = useState(false);
  const [entry, setEntry] = useState<number[]>([]);
  const [panelOpen, setPanelOpen] = useState(false);
  const { notice, showNotice } = useTransientNotice();
  const q = room.qarah;
  const partnerSeat = room.players.find(p => p.slot === partner);
  const sent = useRef({ x: mine.x, z: mine.z, yaw: mine.yaw, moving: false });
  useEffect(() => { if (duo.event) { showNotice(duo.event.text); if (!duo.event.error) tap('success'); } }, [duo.event]);
  useEffect(() => {
    const id = setInterval(() => {
      const e = engine.current, last = sent.current, m = Math.hypot(input.current.x, input.current.y) > 0.05;
      if (Math.hypot(e.x - last.x, e.z - last.z) > 0.03 || Math.abs(e.yaw - last.yaw) > 0.05 || m !== last.moving) {
        duo.send({ t: 'pos', x: e.x, z: e.z, yaw: e.yaw, moving: m }); sent.current = { x: e.x, z: e.z, yaw: e.yaw, moving: m };
      }
    }, 100);
    return () => clearInterval(id);
  }, []);
  const active = ready && !panelOpen && duo.status === 'online';
  if (Platform.OS === 'web' && typeof window !== 'undefined') (window as unknown as { __hajarDuoPlay: unknown }).__hajarDuoPlay = { active, ready, engine: engine.current };
  const near = (p: { x: number; z: number }, r: number) => Math.hypot(p.x - pos.x, p.z - pos.z) < r;
  const atLever = !q.levers[you] && near(QARAH_SPOTS.lever[you], 1.8);
  const atStone = q.levers.p1 && q.levers.p2 && !q.chamber && near(QARAH_SPOTS.stone[you], 1.4);
  const atPanel = q.chamber && !q.entered[you] && near(QARAH_SPOTS.panel[you], 1.6);
  const wall = room.qarahWall ?? null;
  const atWall = near(QARAH_SPOTS.lever[you], 3);
  const interact = () => {
    if (atLever) duo.send({ t: 'act', a: { kind: 'lever' } });
    else if (atStone) duo.send({ t: 'act', a: { kind: 'press' } });
    else if (atPanel) { setEntry([]); setPanelOpen(true); }
  };
  const interactRef = useRef(interact); interactRef.current = interact;
  const { keyboard } = useKeyboardMovement(input, active, () => interactRef.current());
  const { gamepad } = useGamepadMovement(input, active, () => interactRef.current(), () => {}, () => {});
  const device = useInputProfile();
  const showJoystick = !keyboard && !gamepad && (device.touch || !device.finePointer);
  const task = q.done ? 'انفتح الممر!'
    : !q.levers[you] ? (you === 'p1' ? 'ادخل الكهف الغربي (يسار) واسحب العتلة: بتضيء جدار شريكك.' : 'روح للشق الشرقي (يمين) واسحب العتلة: بتضيء جدار شريكك.')
    : !q.levers[partner] ? 'جدارك مظلم: انتظر شريكك يسحب عتلته.'
    : !q.chamber ? 'احفظ رموز جدارك وقلها لشريكك، بعدين قفوا على حجري المزولة واضغطوا معًا.'
    : !q.entered[you] ? 'عند الكتاب: أدخل الرموز اللي شافها شريكك على جداره، بالترتيب.'
    : 'بانتظار شريكك يدخل نصّه.';
  if (q.done) return <View style={[s.page, s.pageInner, { justifyContent: 'center' }]} testID="duo-complete">
    <T weight="black" style={[s.h1, { textAlign: 'center' }]}>حلّيتوا نقوش القارة معًا!</T>
    <T style={[s.body, { textAlign: 'center' }]}>{`الرمز: ${q.code.map(i => QARAH_SYMBOLS[i]).join(' · ')} · الأخطاء: ${q.mistakes.toLocaleString('ar-SA')}`}</T>
    <T style={[s.small, { textAlign: 'center' }]}>جبل القارة من صخور رسوبية، وتبقى حرارة مغاراته حوالي ٢٠° في الصيف. المصدر: سعوديبيديا</T>
    <GameButton testID="duo-back-lobby" label="الرجوع للغرفة" icon="rotate-ccw" onPress={() => duo.send({ t: 'lobby' })} />
  </View>;
  return <View style={s.root}>
    <WorldView stage="qarah" legacyPalace engine={engine} input={input} orbit={orbit} cameraMode={state.cameraMode} active={active}
      completed={[]} selected={null} nearbyId={null} process={0} bottle={{ packaging: 'heritage', motif: 'none', bishtDesign: null }} placed={[]} layout={null}
      onPosition={p => setPos(old => (Math.abs(old.x - p.x) + Math.abs(old.z - p.z) > 0.05 ? { x: p.x, z: p.z } : old))} onReady={() => setReady(true)} onFailure={() => setReady(false)} onRetry={() => setReady(false)}
      extra={<><DuoPartner slot={partner} pose={duo.poses} choice={choiceOf(partnerSeat)} /><DuoSelfRing slot={you} engine={engine} /><DuoQarahProps q={q} /></>} />
    <HUD stage={stage} cameraMode={state.cameraMode} onCameraModeChange={setCameraMode} counter={`${[q.levers.p1 && q.levers.p2, q.chamber, q.done].filter(Boolean).length.toLocaleString('ar-SA')}/٣`}
      objective={`${QARAH_ROLE[you]}: ${task}`} onPause={() => duo.send({ t: 'lobby' })} />
    <View style={s.duoBar} testID="duo-hud">
      <View style={[s.dot, { backgroundColor: SLOT_COLOR[you] }]} /><T weight="bold" style={s.barText}>{`أنت: ${QARAH_ROLE[you]}`}</T>
      <View style={[s.dot, { backgroundColor: SLOT_COLOR[partner] }]} /><T style={s.barText}>{`${partnerSeat?.name ?? 'شريكك'}${partnerSeat?.connected ? '' : ' · غير متصل'}`}</T>
      <T style={[s.barText, { opacity: 0.8 }]}>{`· ${STATUS_TEXT[duo.status]} · الأخطاء ${q.mistakes.toLocaleString('ar-SA')}`}</T>
    </View>
    {!partnerSeat?.connected ? <View style={s.warn}><T weight="bold" style={{ color: C.white, textAlign: 'center' }}>شريكك انقطع. التقدم محفوظ في الغرفة.</T></View> : null}
    <View style={{ flex: 1 }} pointerEvents="none" />
    {atWall && wall ? <View style={[s.card, s.panel]} testID="duo-wall">
      <T weight="bold" style={s.body}>{`النقوش على جدارك (${you === 'p1' ? 'الرمز ٣ و٤' : 'الرمز ١ و٢'}): قلها لشريكك بالترتيب`}</T>
      <View style={[s.row, { justifyContent: 'center' }]}>{wall.map((i, k) => <SymbolChip key={k} i={i} />)}</View>
    </View> : null}
    {panelOpen ? <View style={[s.card, s.panel]} testID="duo-code-panel">
      <View style={s.headRow}><T weight="black" style={[s.h2, { flex: 1 }]}>{`لوحة الرموز: ${you === 'p1' ? 'الرمز ١ و٢' : 'الرمز ٣ و٤'}`}</T>
        <Pressable onPress={() => setPanelOpen(false)} hitSlop={10}><Feather name="x" size={22} color={C.soft} /></Pressable></View>
      <T style={s.small}>هذي الرموز على جدار شريكك، مو جدارك. اسأله واختر بالترتيب.</T>
      <View style={[s.row, { justifyContent: 'center', minHeight: 34 }]}>{entry.map((i, k) => <SymbolChip key={k} i={i} small />)}</View>
      <View style={[s.row, { flexWrap: 'wrap', justifyContent: 'center' }]}>{QARAH_SYMBOLS.map((_, i) => <Pressable key={i} testID={`duo-sym-${i}`} onPress={() => {
        const next = [...entry, i].slice(0, 2); setEntry(next);
        if (next.length === 2) { duo.send({ t: 'act', a: { kind: 'code', symbols: next } }); setPanelOpen(false); }
      }}><SymbolChip i={i} /></Pressable>)}</View>
    </View> : null}
    <GameNotice text={notice} offset={174} />
    <View style={[s.controls, { paddingBottom: bottom + 8 }]}>
      {showJoystick ? <Joystick size={compact ? 84 : 108} disabled={!active} onMove={(x, y) => { input.current = { x, y }; }} /> : <KeyboardHint controller={gamepad} />}
      <View style={{ flex: 1 }}>
        <GameButton testID="duo-interact" icon="mouse-pointer" disabled={!active || !(atLever || atStone || atPanel)}
          label={atLever ? 'اسحب العتلة' : atStone ? 'اضغط الحجر' : atPanel ? 'افتح لوحة الرموز' : 'اقترب من الحلقة الملوّنة'} onPress={interact} />
      </View>
    </View>
  </View>;
}

/** المرحلة ٣ الثنائية: split whispers from the guide, a route rebuilt together, and stamps that need both players present. */
function DuoPalace({ room, you, duo }: { room: RoomView; you: Slot; duo: ReturnType<typeof useDuoRoom> }) {
  const stage = STAGES[2];
  const { state, setCameraMode } = useGame();
  const { bottom } = useEdges();
  const compact = useCompactLandscape();
  const partner: Slot = you === 'p1' ? 'p2' : 'p1';
  const mine = room.players.find(p => p.slot === you)!;
  const engine = useRef<{ x: number; z: number; yaw: number }>({ x: mine.x, z: mine.z, yaw: mine.yaw });
  const input = useRef<MoveInput>({ x: 0, y: 0 });
  const orbit = useRef(0);
  const [pos, setPos] = useState({ x: mine.x, z: mine.z });
  const [ready, setReady] = useState(false);
  const { notice, showNotice } = useTransientNotice();
  const pal = room.palace;
  const partnerSeat = room.players.find(p => p.slot === partner);
  const sent = useRef({ x: mine.x, z: mine.z, yaw: mine.yaw, moving: false });
  useEffect(() => { if (duo.event) { showNotice(duo.event.text); if (!duo.event.error) tap('success'); } }, [duo.event]);
  useEffect(() => {
    const id = setInterval(() => {
      const e = engine.current, last = sent.current, m = Math.hypot(input.current.x, input.current.y) > 0.05;
      if (Math.hypot(e.x - last.x, e.z - last.z) > 0.03 || Math.abs(e.yaw - last.yaw) > 0.05 || m !== last.moving) {
        duo.send({ t: 'pos', x: e.x, z: e.z, yaw: e.yaw, moving: m }); sent.current = { x: e.x, z: e.z, yaw: e.yaw, moving: m };
      }
    }, 100);
    return () => clearInterval(id);
  }, []);
  const active = ready && duo.status === 'online';
  if (Platform.OS === 'web' && typeof window !== 'undefined') (window as unknown as { __hajarDuoPlay: unknown }).__hajarDuoPlay = { active, ready, engine: engine.current };
  const here = PALACE_PLACES.find(p => Math.hypot(p.x - pos.x, p.z - pos.z) < 2.6);
  const interact = () => { if (here) duo.send({ t: 'act', a: { kind: 'mark', place: here.id } }); };
  const interactRef = useRef(interact); interactRef.current = interact;
  const { keyboard } = useKeyboardMovement(input, active, () => interactRef.current());
  const { gamepad } = useGamepadMovement(input, active, () => interactRef.current(), () => {}, () => {});
  const device = useInputProfile();
  const showJoystick = !keyboard && !gamepad && (device.touch || !device.finePointer);
  if (pal.done) return <View style={[s.page, s.pageInner, { justifyContent: 'center' }]} testID="duo-complete">
    <T weight="black" style={[s.h1, { textAlign: 'center' }]}>أكملتوا جولة قصر إبراهيم!</T>
    <T style={[s.body, { textAlign: 'center' }]}>{`المسار: ${pal.route.map(i => PALACE_PLACES[i].name).join(' ← ')} · الأخطاء: ${pal.mistakes.toLocaleString('ar-SA')}`}</T>
    {PALACE_PLACES.map(p => <T key={p.id} style={[s.small, { textAlign: 'center' }]}>{`${p.name}: ${p.fact}`}</T>)}
    <T style={[s.small, { textAlign: 'center' }]}>المصدر: سعوديبيديا — قصر إبراهيم الأثري ومسجد القبة</T>
    <GameButton testID="duo-back-lobby" label="الرجوع للغرفة" icon="rotate-ccw" onPress={() => duo.send({ t: 'lobby' })} />
  </View>;
  return <View style={s.root}>
    <WorldView stage="palace" legacyPalace engine={engine} input={input} orbit={orbit} cameraMode={state.cameraMode} active={active}
      completed={['guide']} selected={null} nearbyId={null} process={0} bottle={{ packaging: 'heritage', motif: 'none', bishtDesign: null }} placed={[]} layout={null}
      onPosition={p => setPos(old => (Math.abs(old.x - p.x) + Math.abs(old.z - p.z) > 0.05 ? { x: p.x, z: p.z } : old))} onReady={() => setReady(true)} onFailure={() => setReady(false)} onRetry={() => setReady(false)}
      extra={<><DuoPartner slot={partner} pose={duo.poses} choice={choiceOf(partnerSeat)} /><DuoSelfRing slot={you} engine={engine} /><DuoPalaceProps places={PALACE_PLACES} stamped={pal.step} /></>} />
    <HUD stage={stage} cameraMode={state.cameraMode} onCameraModeChange={setCameraMode} counter={`${pal.step.toLocaleString('ar-SA')}/٣`}
      objective={`المحطة ${(pal.step + 1).toLocaleString('ar-SA')} من ٣: روحوا لها معًا واختموها.`} onPause={() => duo.send({ t: 'lobby' })} />
    <View style={s.duoBar} testID="duo-hud">
      <View style={[s.dot, { backgroundColor: SLOT_COLOR[you] }]} /><T weight="bold" style={s.barText}>{`أنت: ${PALACE_ROLE[you]}`}</T>
      <View style={[s.dot, { backgroundColor: SLOT_COLOR[partner] }]} /><T style={s.barText}>{`${partnerSeat?.name ?? 'شريكك'}${partnerSeat?.connected ? '' : ' · غير متصل'}`}</T>
      <T style={[s.barText, { opacity: 0.8 }]}>{`· ${STATUS_TEXT[duo.status]} · الأخطاء ${pal.mistakes.toLocaleString('ar-SA')}`}</T>
    </View>
    {!partnerSeat?.connected ? <View style={s.warn}><T weight="bold" style={{ color: C.white, textAlign: 'center' }}>شريكك انقطع. التقدم محفوظ في الغرفة.</T></View> : null}
    <View style={{ flex: 1 }} pointerEvents="none" />
    <View style={[s.card, s.panel]} testID="duo-clue"><T weight="bold" style={s.body}>{room.palaceClue ?? ''}</T><T style={s.small}>قل همستك لشريكك، واستنتجوا المحطة اللي في الوسط.</T></View>
    <GameNotice text={notice} offset={174} />
    <View style={[s.controls, { paddingBottom: bottom + 8 }]}>
      {showJoystick ? <Joystick size={compact ? 84 : 108} disabled={!active} onMove={(x, y) => { input.current = { x, y }; }} /> : <KeyboardHint controller={gamepad} />}
      <View style={{ flex: 1 }}>
        <GameButton testID="duo-interact" icon="mouse-pointer" disabled={!active || !here} label={here ? `اختم ${here.name}` : 'اقترب من حلقة محطة'} onPress={interact} />
      </View>
    </View>
  </View>;
}

/** المرحلة ٤ الثنائية: a shared budget, prices only you can see, a big purchase that needs both, and one agreed label. */
function DuoMarket({ room, you, duo }: { room: RoomView; you: Slot; duo: ReturnType<typeof useDuoRoom> }) {
  const stage = STAGES[3];
  const { state, setCameraMode } = useGame();
  const { bottom } = useEdges();
  const compact = useCompactLandscape();
  const partner: Slot = you === 'p1' ? 'p2' : 'p1';
  const mine = room.players.find(p => p.slot === you)!;
  const engine = useRef<{ x: number; z: number; yaw: number }>({ x: mine.x, z: mine.z, yaw: mine.yaw });
  const input = useRef<MoveInput>({ x: 0, y: 0 });
  const orbit = useRef(0);
  const [pos, setPos] = useState({ x: mine.x, z: mine.z });
  const [ready, setReady] = useState(false);
  const [panel, setPanel] = useState<string | null>(null);
  const { notice, showNotice } = useTransientNotice();
  const m = room.market;
  const partnerSeat = room.players.find(p => p.slot === partner);
  const sent = useRef({ x: mine.x, z: mine.z, yaw: mine.yaw, moving: false });
  useEffect(() => { if (duo.event) { showNotice(duo.event.text); if (!duo.event.error) tap('success'); } }, [duo.event]);
  useEffect(() => {
    const id = setInterval(() => {
      const e = engine.current, last = sent.current, mv = Math.hypot(input.current.x, input.current.y) > 0.05;
      if (Math.hypot(e.x - last.x, e.z - last.z) > 0.03 || Math.abs(e.yaw - last.yaw) > 0.05 || mv !== last.moving) {
        duo.send({ t: 'pos', x: e.x, z: e.z, yaw: e.yaw, moving: mv }); sent.current = { x: e.x, z: e.z, yaw: e.yaw, moving: mv };
      }
    }, 100);
    return () => clearInterval(id);
  }, []);
  const active = ready && !panel && duo.status === 'online';
  if (Platform.OS === 'web' && typeof window !== 'undefined') (window as unknown as { __hajarDuoPlay: unknown }).__hajarDuoPlay = { active, ready, engine: engine.current };
  const myShops = MARKET_SHOPS.filter(x => x.slot === you);
  const here = myShops.find(x => Math.hypot(x.x - pos.x, x.z - pos.z) < 2.6);
  const interact = () => { if (here) setPanel(here.id); };
  const interactRef = useRef(interact); interactRef.current = interact;
  const { keyboard } = useKeyboardMovement(input, active, () => interactRef.current());
  const { gamepad } = useGamepadMovement(input, active, () => interactRef.current(), () => {}, () => {});
  const device = useInputProfile();
  const showJoystick = !keyboard && !gamepad && (device.touch || !device.finePointer);
  const left = MARKET_BUDGET - m.spent;
  const needs = (Object.keys(MARKET_ITEMS) as MarketItem[]).filter(k => !m.bought[k]);
  if (m.done) return <View style={[s.page, s.pageInner, { justifyContent: 'center' }]} testID="duo-complete">
    <T weight="black" style={[s.h1, { textAlign: 'center' }]}>هوية منتجكم جاهزة!</T>
    <T style={[s.body, { textAlign: 'center' }]}>{`صرفتوا ${m.spent.toLocaleString('ar-SA')} من ${MARKET_BUDGET.toLocaleString('ar-SA')} ريال · النقش: ${MARKET_MOTIFS[m.motif.p1 ?? 0]} · الأخطاء: ${m.mistakes.toLocaleString('ar-SA')}`}</T>
    <T style={[s.small, { textAlign: 'center' }]}>الدبس سائل كثيف: يحتاج زجاجة وغطاء محكم، والملصق يعرّف المستهلك بالاسم والمكونات.</T>
    <GameButton testID="duo-back-lobby" label="الرجوع للغرفة" icon="rotate-ccw" onPress={() => duo.send({ t: 'lobby' })} />
  </View>;
  const shop = panel ? MARKET_SHOPS.find(x => x.id === panel) : undefined;
  return <View style={s.root}>
    <WorldView stage="market" legacyPalace engine={engine} input={input} orbit={orbit} cameraMode={state.cameraMode} active={active}
      completed={[]} selected={null} nearbyId={null} process={0} bottle={{ packaging: 'heritage', motif: 'none', bishtDesign: null }} placed={[]} layout={null}
      onPosition={p => setPos(old => (Math.abs(old.x - p.x) + Math.abs(old.z - p.z) > 0.05 ? { x: p.x, z: p.z } : old))} onReady={() => setReady(true)} onFailure={() => setReady(false)} onRetry={() => setReady(false)}
      extra={<><DuoPartner slot={partner} pose={duo.poses} choice={choiceOf(partnerSeat)} /><DuoSelfRing slot={you} engine={engine} /><DuoPalaceProps places={myShops} stamped={0} /></>} />
    <HUD stage={stage} cameraMode={state.cameraMode} onCameraModeChange={setCameraMode} counter={`${left.toLocaleString('ar-SA')} ر`}
      objective={needs.length ? `ناقصكم: ${needs.map(k => MARKET_ITEMS[k]).join('، ')}. دكاكينك عليها حلقة صفراء.` : 'المواد جاهزة: اتفقوا على نقش الملصق.'} onPause={() => duo.send({ t: 'lobby' })} />
    <View style={s.duoBar} testID="duo-hud">
      <View style={[s.dot, { backgroundColor: SLOT_COLOR[you] }]} /><T weight="bold" style={s.barText}>{`أنت: ${MARKET_ROLE[you]}`}</T>
      <View style={[s.dot, { backgroundColor: SLOT_COLOR[partner] }]} /><T style={s.barText}>{`${partnerSeat?.name ?? 'شريكك'}${partnerSeat?.connected ? '' : ' · غير متصل'}`}</T>
      <T style={[s.barText, { opacity: 0.8 }]}>{`· باقي ${left.toLocaleString('ar-SA')} ريال · الأخطاء ${m.mistakes.toLocaleString('ar-SA')}`}</T>
    </View>
    <View style={{ flex: 1 }} pointerEvents="none" />
    {m.pending && m.pending.by === partner ? <View style={[s.card, s.panel, { borderColor: C.yellow }]} testID="duo-approve">
      <T weight="bold" style={s.body}>{`شريكك يبي يشتري ${MARKET_ITEMS[m.pending.item]} بـ${m.pending.price.toLocaleString('ar-SA')} ريال. توافق؟`}</T>
      <View style={[s.row, { justifyContent: 'center' }]}>
        <GameButton small testID="duo-approve-yes" icon="check" label="أوافق" onPress={() => duo.send({ t: 'act', a: { kind: 'approve' } })} />
        <GameButton small variant="cream" testID="duo-approve-no" icon="x" label="لا، فيه أرخص" onPress={() => duo.send({ t: 'act', a: { kind: 'reject' } })} />
      </View>
    </View> : null}
    {needs.length === 0 ? <View style={[s.card, s.panel]} testID="duo-motif">
      <T weight="bold" style={s.body}>نقش الملصق: لازم تختارون نفس النقش</T>
      <View style={[s.row, { flexWrap: 'wrap', justifyContent: 'center' }]}>{MARKET_MOTIFS.map((name, i) => <GameButton key={name} small variant={m.motif[you] === i ? undefined : 'cream'} testID={`duo-motif-${i}`} label={name} onPress={() => duo.send({ t: 'act', a: { kind: 'motif', motif: i } })} />)}</View>
    </View> : null}
    {shop ? <View style={[s.card, s.panel]} testID="duo-shop">
      <View style={s.headRow}><T weight="black" style={[s.h2, { flex: 1 }]}>{shop.name}</T><Pressable onPress={() => setPanel(null)} hitSlop={10}><Feather name="x" size={22} color={C.soft} /></Pressable></View>
      <T style={s.small}>هذي أسعار دكانك بس. شريكك يشوف أسعار دكاكينه، فقارنوا قبل لا تشترون.</T>
      {(Object.entries(shop.offers) as [MarketItem, number][]).map(([item, price]) => <View key={item} style={[s.row, { justifyContent: 'space-between' }]}>
        <T style={s.body}>{`${MARKET_ITEMS[item]} · ${price.toLocaleString('ar-SA')} ريال`}</T>
        <GameButton small variant="cream" testID={`duo-buy-${shop.id}-${item}`} disabled={!!m.bought[item]} label={m.bought[item] ? 'انشرت' : 'اشترِ'} onPress={() => { duo.send({ t: 'act', a: { kind: 'buy', item, shop: shop.id } }); setPanel(null); }} />
      </View>)}
    </View> : null}
    <GameNotice text={notice} offset={174} />
    <View style={[s.controls, { paddingBottom: bottom + 8 }]}>
      {showJoystick ? <Joystick size={compact ? 84 : 108} disabled={!active} onMove={(x, y) => { input.current = { x, y }; }} /> : <KeyboardHint controller={gamepad} />}
      <View style={{ flex: 1 }}>
        <GameButton testID="duo-interact" icon="shopping-bag" disabled={!active || !here} label={here ? `ادخل ${here.name}` : 'روح لدكان عليه حلقة صفراء'} onPress={interact} />
      </View>
    </View>
  </View>;
}

/** المرحلة ٥ الثنائية: split timeline cards, one sign each, and questions about the sign only the partner read. */
function DuoJawatha({ room, you, duo }: { room: RoomView; you: Slot; duo: ReturnType<typeof useDuoRoom> }) {
  const stage = STAGES[4];
  const { state, setCameraMode } = useGame();
  const { bottom } = useEdges();
  const compact = useCompactLandscape();
  const partner: Slot = you === 'p1' ? 'p2' : 'p1';
  const mine = room.players.find(p => p.slot === you)!;
  const engine = useRef<{ x: number; z: number; yaw: number }>({ x: mine.x, z: mine.z, yaw: mine.yaw });
  const input = useRef<MoveInput>({ x: 0, y: 0 });
  const orbit = useRef(0);
  const [pos, setPos] = useState({ x: mine.x, z: mine.z });
  const [ready, setReady] = useState(false);
  const [card, setCard] = useState<number | null>(null);
  const { notice, showNotice } = useTransientNotice();
  const j = room.jawatha;
  const partnerSeat = room.players.find(p => p.slot === partner);
  const sent = useRef({ x: mine.x, z: mine.z, yaw: mine.yaw, moving: false });
  useEffect(() => { if (duo.event) { showNotice(duo.event.text); if (!duo.event.error) tap('success'); } }, [duo.event]);
  useEffect(() => {
    const id = setInterval(() => {
      const e = engine.current, last = sent.current, mv = Math.hypot(input.current.x, input.current.y) > 0.05;
      if (Math.hypot(e.x - last.x, e.z - last.z) > 0.03 || Math.abs(e.yaw - last.yaw) > 0.05 || mv !== last.moving) {
        duo.send({ t: 'pos', x: e.x, z: e.z, yaw: e.yaw, moving: mv }); sent.current = { x: e.x, z: e.z, yaw: e.yaw, moving: mv };
      }
    }, 100);
    return () => clearInterval(id);
  }, []);
  const active = ready && duo.status === 'online';
  if (Platform.OS === 'web' && typeof window !== 'undefined') (window as unknown as { __hajarDuoPlay: unknown }).__hajarDuoPlay = { active, ready, engine: engine.current };
  const atBoard = Math.hypot(JAWATHA_BOARD.x - pos.x, JAWATHA_BOARD.z - pos.z) < 3;
  const sign = JAWATHA_SIGNS[you];
  const atSign = Math.hypot(sign.x - pos.x, sign.z - pos.z) < 2.6;
  const { keyboard } = useKeyboardMovement(input, active, () => {});
  const { gamepad } = useGamepadMovement(input, active, () => {}, () => {}, () => {});
  const device = useInputProfile();
  const showJoystick = !keyboard && !gamepad && (device.touch || !device.finePointer);
  const myCards = JAWATHA_CARDS[you].filter(c => !j.placed.includes(c));
  const q = JAWATHA_QUESTIONS[you];
  if (j.done) return <View style={[s.page, s.pageInner, { justifyContent: 'center' }]} testID="duo-complete">
    <T weight="black" style={[s.h1, { textAlign: 'center' }]}>اكتملت قصة مسجد جواثا</T>
    {JAWATHA_EVENTS.map((e, i) => <T key={i} style={[s.body, { textAlign: 'center' }]}>{`${(i + 1).toLocaleString('ar-SA')}. ${e}`}</T>)}
    <T style={[s.small, { textAlign: 'center' }]}>{`الأخطاء: ${j.mistakes.toLocaleString('ar-SA')} · المصادر: سعوديبيديا، عكاظ`}</T>
    <GameButton testID="duo-back-lobby" label="الرجوع للغرفة" icon="rotate-ccw" onPress={() => duo.send({ t: 'lobby' })} />
  </View>;
  return <View style={s.root}>
    <WorldView stage="jawatha" legacyPalace engine={engine} input={input} orbit={orbit} cameraMode={state.cameraMode} active={active}
      completed={['guide']} selected={null} nearbyId={null} process={0} bottle={{ packaging: 'heritage', motif: 'none', bishtDesign: null }} placed={[]} layout={null}
      onPosition={p => setPos(old => (Math.abs(old.x - p.x) + Math.abs(old.z - p.z) > 0.05 ? { x: p.x, z: p.z } : old))} onReady={() => setReady(true)} onFailure={() => setReady(false)} onRetry={() => setReady(false)}
      extra={<><DuoPartner slot={partner} pose={duo.poses} choice={choiceOf(partnerSeat)} /><DuoSelfRing slot={you} engine={engine} /><DuoPalaceProps places={[JAWATHA_BOARD, sign]} stamped={j.timeline ? 1 : 0} /></>} />
    <HUD stage={stage} cameraMode={state.cameraMode} onCameraModeChange={setCameraMode} counter={`${j.placed.filter(v => v !== null).length.toLocaleString('ar-SA')}/٤`}
      objective={!j.timeline ? 'اقرأ لوحتك (حلقة صفراء)، وحط بطاقاتك على لوحة الخط الزمني عند المرشد بالترتيب.' : j.answered[you] ? 'بانتظار شريكك يجاوب.' : 'جاوب عن اللوحة اللي قرأها شريكك: اسأله.'} onPause={() => duo.send({ t: 'lobby' })} />
    <View style={s.duoBar} testID="duo-hud">
      <View style={[s.dot, { backgroundColor: SLOT_COLOR[you] }]} /><T weight="bold" style={s.barText}>{`أنت: ${JAWATHA_ROLE[you]}`}</T>
      <View style={[s.dot, { backgroundColor: SLOT_COLOR[partner] }]} /><T style={s.barText}>{`${partnerSeat?.name ?? 'شريكك'}${partnerSeat?.connected ? '' : ' · غير متصل'}`}</T>
      <T style={[s.barText, { opacity: 0.8 }]}>{`· الأخطاء ${j.mistakes.toLocaleString('ar-SA')}`}</T>
    </View>
    <View style={{ flex: 1 }} pointerEvents="none" />
    {atSign ? <View style={[s.card, s.panel]} testID="duo-sign"><T weight="bold" style={s.body}>{sign.text}</T><T style={s.small}>هذي اللوحة تقرأها أنت بس. شريكك بيحتاجها في السؤال الأخير.</T></View> : null}
    {atBoard && !j.timeline ? <View style={[s.card, s.panel]} testID="duo-board">
      <T weight="bold" style={s.body}>الخط الزمني (من الأقدم)</T>
      {j.placed.map((v, i) => <Pressable key={i} testID={`duo-slot-${i}`} disabled={v !== null || card === null} onPress={() => { if (card !== null) { duo.send({ t: 'act', a: { kind: 'place', card, slot: i } }); setCard(null); } }}
        style={[s.row, { padding: 8, borderWidth: 1, borderColor: card !== null && v === null ? C.yellow : C.line, borderRadius: 6 }]}>
        <T weight="black" style={{ color: C.yellow }}>{(i + 1).toLocaleString('ar-SA')}</T>
        <T style={[s.body, { flex: 1 }]}>{v === null ? (card !== null ? 'حط البطاقة هنا' : '—') : JAWATHA_EVENTS[v]}</T>
      </Pressable>)}
      <T style={s.small}>بطاقاتك (اختر وحدة وبعدين خانتها):</T>
      {myCards.map(c => <GameButton key={c} small variant={card === c ? undefined : 'cream'} testID={`duo-card-${c}`} label={JAWATHA_EVENTS[c]} onPress={() => setCard(c)} />)}
    </View> : null}
    {j.timeline && !j.answered[you] ? <View style={[s.card, s.panel]} testID="duo-question">
      <T weight="bold" style={s.body}>{q.q}</T>
      {q.options.map((o, i) => <GameButton key={i} small variant="cream" testID={`duo-answer-${i}`} label={o} onPress={() => duo.send({ t: 'act', a: { kind: 'answer', choice: i } })} />)}
    </View> : null}
    <GameNotice text={notice} offset={174} />
    <View style={[s.controls, { paddingBottom: bottom + 8 }]}>
      {showJoystick ? <Joystick size={compact ? 84 : 108} disabled={!active} onMove={(x, y) => { input.current = { x, y }; }} /> : <KeyboardHint controller={gamepad} />}
    </View>
  </View>;
}

/** المرحلة ٦ الثنائية: two banks of valves, channels that need both, fields that flood with too much water. */
function DuoHarah({ room, you, duo }: { room: RoomView; you: Slot; duo: ReturnType<typeof useDuoRoom> }) {
  const stage = STAGES[5];
  const { state, setCameraMode } = useGame();
  const { bottom } = useEdges();
  const compact = useCompactLandscape();
  const partner: Slot = you === 'p1' ? 'p2' : 'p1';
  const mine = room.players.find(p => p.slot === you)!;
  const engine = useRef<{ x: number; z: number; yaw: number }>({ x: mine.x, z: mine.z, yaw: mine.yaw });
  const input = useRef<MoveInput>({ x: 0, y: 0 });
  const orbit = useRef(0);
  const [pos, setPos] = useState({ x: mine.x, z: mine.z });
  const [ready, setReady] = useState(false);
  const { notice, showNotice } = useTransientNotice();
  const h = room.harah, flow = room.harahFlow ?? { A: 0, B: 0, C: 0, D: 0 }, open = room.harahMine ?? [];
  const partnerSeat = room.players.find(p => p.slot === partner);
  const sent = useRef({ x: mine.x, z: mine.z, yaw: mine.yaw, moving: false });
  useEffect(() => { if (duo.event) { showNotice(duo.event.text); if (!duo.event.error) tap('success'); } }, [duo.event]);
  useEffect(() => {
    const id = setInterval(() => {
      const e = engine.current, last = sent.current, mv = Math.hypot(input.current.x, input.current.y) > 0.05;
      if (Math.hypot(e.x - last.x, e.z - last.z) > 0.03 || Math.abs(e.yaw - last.yaw) > 0.05 || mv !== last.moving) {
        duo.send({ t: 'pos', x: e.x, z: e.z, yaw: e.yaw, moving: mv }); sent.current = { x: e.x, z: e.z, yaw: e.yaw, moving: mv };
      }
    }, 100);
    return () => clearInterval(id);
  }, []);
  const active = ready && duo.status === 'online';
  if (Platform.OS === 'web' && typeof window !== 'undefined') (window as unknown as { __hajarDuoPlay: unknown }).__hajarDuoPlay = { active, ready, engine: engine.current };
  const myValves = Object.entries(HARAH_VALVES).filter(([, v]) => v.slot === you).map(([k, v]) => ({ n: Number(k), ...v }));
  const nearValve = myValves.find(v => Math.hypot(v.x - pos.x, v.z - pos.z) < 1.8);
  const atGate = Math.hypot(HARAH_GATES[you].x - pos.x, HARAH_GATES[you].z - pos.z) < 1.6;
  const interact = () => { if (nearValve) duo.send({ t: 'act', a: { kind: 'valve', valve: nearValve.n } }); else if (atGate) duo.send({ t: 'act', a: { kind: 'release' } }); };
  const interactRef = useRef(interact); interactRef.current = interact;
  const { keyboard } = useKeyboardMovement(input, active, () => interactRef.current());
  const { gamepad } = useGamepadMovement(input, active, () => interactRef.current(), () => {}, () => {});
  const device = useInputProfile();
  const showJoystick = !keyboard && !gamepad && (device.touch || !device.finePointer);
  const need = HARAH_STAGES[h.stage];
  if (h.done) return <View style={[s.page, s.pageInner, { justifyContent: 'center' }]} testID="duo-complete">
    <T weight="black" style={[s.h1, { textAlign: 'center' }]}>وصل ماء عين الحارة للحقول الأربعة!</T>
    <T style={[s.body, { textAlign: 'center' }]}>{`الأخطاء: ${h.mistakes.toLocaleString('ar-SA')}`}</T>
    <T style={[s.small, { textAlign: 'center' }]}>كانت أنهار عين الحارة تسقي نخيل المبرز والشعبة والبطالية. (نموذج الري هنا مبسّط للعب.)</T>
    <GameButton testID="duo-back-lobby" label="الرجوع للغرفة" icon="rotate-ccw" onPress={() => duo.send({ t: 'lobby' })} />
  </View>;
  const places = [...myValves, HARAH_GATES[you]];
  return <View style={s.root}>
    <WorldView stage="harah" legacyPalace engine={engine} input={input} orbit={orbit} cameraMode={state.cameraMode} active={active}
      completed={['farmer']} selected={null} nearbyId={null} process={0} bottle={{ packaging: 'heritage', motif: 'none', bishtDesign: null }} placed={[]} layout={null}
      onPosition={p => setPos(old => (Math.abs(old.x - p.x) + Math.abs(old.z - p.z) > 0.05 ? { x: p.x, z: p.z } : old))} onReady={() => setReady(true)} onFailure={() => setReady(false)} onRetry={() => setReady(false)}
      extra={<><DuoPartner slot={partner} pose={duo.poses} choice={choiceOf(partnerSeat)} /><DuoSelfRing slot={you} engine={engine} /><DuoPalaceProps places={places} stamped={0} /></>} />
    <HUD stage={stage} cameraMode={state.cameraMode} onCameraModeChange={setCameraMode} counter={`${(h.stage + 1).toLocaleString('ar-SA')}/٢`}
      objective={`المرحلة ${(h.stage + 1).toLocaleString('ar-SA')}: كل حقل من (${need.map(f => HARAH_FIELDS[f].name).join('، ')}) يحتاج قناة وحدة. بعدها ارفعوا بوابة العين معًا.`} onPause={() => duo.send({ t: 'lobby' })} />
    <View style={s.duoBar} testID="duo-hud">
      <View style={[s.dot, { backgroundColor: SLOT_COLOR[you] }]} /><T weight="bold" style={s.barText}>{`أنت: ${HARAH_ROLE[you]}`}</T>
      <View style={[s.dot, { backgroundColor: SLOT_COLOR[partner] }]} /><T style={s.barText}>{`${partnerSeat?.name ?? 'شريكك'}${partnerSeat?.connected ? '' : ' · غير متصل'}`}</T>
      <T style={[s.barText, { opacity: 0.8 }]}>{`· الأخطاء ${h.mistakes.toLocaleString('ar-SA')}`}</T>
    </View>
    <View style={{ flex: 1 }} pointerEvents="none" />
    <View style={[s.card, s.panel]} testID="duo-water">
      <T weight="bold" style={s.body}>{`بواباتك المفتوحة: ${open.length ? open.map(n => n.toLocaleString('ar-SA')).join('، ') : 'ولا وحدة'}`}</T>
      {(Object.keys(HARAH_FIELDS) as ('A' | 'B' | 'C' | 'D')[]).map(f => <View key={f} style={[s.row, { opacity: need.includes(f) ? 1 : 0.5 }]}>
        <T style={[s.small, { flex: 1 }]}>{`${HARAH_FIELDS[f].name}: قنوات ${HARAH_FIELDS[f].feeds.map(([a, b]) => `(${a.toLocaleString('ar-SA')}+${b.toLocaleString('ar-SA')})`).join(' أو ')}`}</T>
        <T weight="bold" style={{ color: flow[f] === 1 ? C.good : flow[f] > 1 ? C.bad : C.soft }}>{flow[f] === 1 ? 'مرتوي' : flow[f] > 1 ? 'يغرق' : 'عطشان'}</T>
      </View>)}
    </View>
    <GameNotice text={notice} offset={174} />
    <View style={[s.controls, { paddingBottom: bottom + 8 }]}>
      {showJoystick ? <Joystick size={compact ? 84 : 108} disabled={!active} onMove={(x, y) => { input.current = { x, y }; }} /> : <KeyboardHint controller={gamepad} />}
      <View style={{ flex: 1 }}>
        <GameButton testID="duo-interact" icon="droplet" disabled={!active || !(nearValve || atGate)} label={nearValve ? `${open.includes(nearValve.n) ? 'سكّر' : 'افتح'} البوابة ${nearValve.n.toLocaleString('ar-SA')}` : atGate ? 'ارفع بوابة العين' : 'روح لبوابة عليها حلقة صفراء'} onPress={interact} />
      </View>
    </View>
  </View>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.ground },
  pageInner: { padding: 18, gap: 14, maxWidth: 680, width: '100%', alignSelf: 'center' },
  headRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  h1: { fontSize: 26, color: C.white, flex: 1, textAlign: 'right', fontFamily: 'Changa_800ExtraBold' },
  h2: { fontSize: 18, color: C.white, textAlign: 'right', fontFamily: 'Changa_800ExtraBold' },
  body: { fontSize: 15, lineHeight: 24, textAlign: 'right', color: C.white },
  small: { fontSize: 13, lineHeight: 20, color: C.soft, textAlign: 'right' },
  label: { fontSize: 14, textAlign: 'right', color: C.white },
  card: { backgroundColor: C.panel, borderRadius: 8, padding: 14, gap: 10, borderWidth: 1, borderColor: C.line },
  input: { borderWidth: 1.5, borderColor: C.line, borderRadius: 8, padding: 12, fontSize: 16, backgroundColor: C.deep, color: C.white, fontFamily: F.medium },
  codeInput: { textAlign: 'center', letterSpacing: 6, fontSize: 22 },
  code: { fontSize: 40, letterSpacing: 8, color: C.yellow, fontFamily: 'Changa_800ExtraBold' },
  player: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, backgroundColor: C.panel, borderRadius: 8, padding: 12, borderWidth: 1.5 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  root: { flex: 1, backgroundColor: C.ground },
  duoBar: { position: 'absolute', bottom: 168, alignSelf: 'center', flexDirection: 'row-reverse', alignItems: 'center', gap: 6, backgroundColor: 'rgba(8,22,14,0.86)', borderRadius: 8, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, paddingVertical: 6, maxWidth: '94%', flexWrap: 'wrap', justifyContent: 'center' },
  barText: { color: C.white, fontSize: 12.5 },
  warn: { position: 'absolute', bottom: 210, alignSelf: 'center', backgroundColor: '#B23A24', borderRadius: 8, padding: 10, maxWidth: '90%' },
  hint: { marginHorizontal: 16, marginBottom: 8, backgroundColor: C.panel, borderRadius: 8, padding: 10, borderWidth: 1, borderColor: C.yellow },
  panel: { marginHorizontal: 12, marginBottom: 8 },
  row: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  swatch: { width: 22, height: 32, borderRadius: 10 },
  guideRow: { flexDirection: 'row-reverse', gap: 4, backgroundColor: C.deep, borderRadius: 8, padding: 6 },
  controls: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, paddingHorizontal: 12 },
  chip: { borderRadius: 6, paddingHorizontal: 12, paddingVertical: 7 },
});
