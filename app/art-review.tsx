import { SKY_MODES, SkyMode, usePrefs } from '@/constants/prefs';
import { ToyNpc3D, ToySaud3D } from '@/components/characters/ToySaud3D';
import { RenderedLook } from '@/components/rendering/RenderedLook';
import React, { useEffect, useRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { BUS_ARRIVAL, busCameraPose } from '@/components/adventure-3d/CityBus';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Canvas } from '@/components/oasis-3d/runtime';
import { NakhoolChibi3D, Npc3D, Saud3D } from '@/components/characters/Chibi3D';
import { OasisScene, EnginePosition } from '@/components/oasis-3d/OasisScene';
import { Finish, FinishProvider, StageEnvironment } from '@/components/adventure-3d/Environments';
import { OUTDOOR_GATE_Z, WORLD_STARTS, WorldKey } from '@/constants/adventure3dLayout';
import { PLAYER_START } from '@/constants/oasisWorld';
import { T } from '@/components/ui';
import { StatsProbe } from '@/components/rendering/StatsProbe';
import { HarahPreview, JawathaPreview } from '@/components/adventure-3d/NewStagesPreview';
import { AmiriyaPreview, AsfarPreview, BoothPreview, FarmsPreview } from '@/components/adventure-3d/ExpansionPreview';
import { palette } from '@/constants/colors';
import { costumeForLevel, MAIN_MENU_COSTUME, PLAYER_COSTUMES, PlayerCostumeKey } from '@/constants/playerCostumes';

/**
 * Read-only art review / capture route. Renders the real stage environments (same components as
 * gameplay) at fixed cameras. No game context, input, or save calls. Not linked from any menu.
 * Optional player closeup: ?closeup=player&costume=formal|farmer|explorer|merchant|worker|sailor (fixed camera, animated).
 * Query: ?stage=oasis|qarah|palace|market|factory|exhibition&look=current|proposed|pilot&view=overview|detail&capture=1
 * look=pilot (default) is the visual-upgrade pilot on the oasis; look=proposed is the previously shipped
 * oasis, for Before / After captures of the same camera. Other stages treat pilot as proposed.
 */
type LookKey = 'current' | 'proposed' | 'pilot';
type StageKey = 'oasis' | WorldKey;
type ViewKey = 'overview' | 'detail' | 'map' | 'start' | 'bus' | OasisExtraView;
/** Extra oasis close-ups for the visual-upgrade pilot review (identical in both looks). */
type OasisExtraView = 'palms' | 'harvest' | 'channel' | 'lake' | 'house' | 'heroes' | 'heroes-close';
const OASIS_EXTRA: Record<OasisExtraView, Cam & { player?: { x: number; z: number; yaw: number } }> = {
  palms: { position: [-1.3, 2.3, 4.9], target: [-3.6, 2.7, 2.2], fov: 50 },
  harvest: { position: [-0.55, 1.95, 4.95], target: [-3.4, 1.9, 2.4], fov: 55, player: { x: -2.55, z: 3.15, yaw: -2.31 } },
  channel: { position: [5.6, 1.8, -2], target: [3.2, 0.2, -12], fov: 55 },
  lake: { position: [11.5, 2.6, -39.5], target: [-0.5, 0, -50], fov: 55 },
  house: { position: [-4.5, 2.4, -26.5], target: [-11.8, 2.2, -30], fov: 52 },
  // Saud (facing the camera, waving) and Nakhool together at the oasis entrance.
  heroes: { position: [-1.0, 1.55, 10.6], target: [-1.05, 0.95, 6.5], fov: 45, player: { x: -0.6, z: 6.5, yaw: 0 } },
  'heroes-close': { position: [-1.05, 1.25, 8.9], target: [-1.05, 0.95, 6.55], fov: 40, player: { x: -0.6, z: 6.5, yaw: 0 } },
};
const isOasisExtra = (v: string): v is OasisExtraView => v in OASIS_EXTRA;
type Cam = { position: [number, number, number]; target: [number, number, number]; fov: number };
const STAGES: [StageKey, string][] = [
  ['oasis', 'الواحة'], ['qarah', 'القارة'], ['palace', 'القصر'], ['market', 'القيصرية'], ['uqair', 'العقير'], ['factory', 'المصنع'], ['exhibition', 'المعرض'], ['jawatha', 'جواثا'], ['harah', 'عين الحارة'], ['farms', 'المزارع'], ['asfar', 'بحيرة الأصفر'],
];
const ART_REVIEW_CAMERAS: Record<StageKey, Record<'overview' | 'detail' | 'map', Cam>> = {
  oasis: {
    overview: { position: [-0.6, 7, 16.5], target: [-0.6, 1, 3.5], fov: 62 },
    detail: { position: [-1.2, 2.6, 5.2], target: [2.2, 1.2, -1.5], fov: 54 },
    map: { position: [-1.5, 9.5, -12], target: [-12.5, 2.4, -31], fov: 40 },
  },
  qarah: {
    overview: { position: [0, 6.2, 15.5], target: [0, 1.6, -2], fov: 54 },
    detail: { position: [1.6, 3.0, 5.6], target: [8.4, 2.0, -2], fov: 50 },
    map: { position: [0, 6.5, 20], target: [0, 2.8, -2], fov: 38 },
  },
  palace: {
    overview: { position: [-6.5, 7.6, 24.5], target: [-6.5, 3.2, 4], fov: 82 },
    detail: { position: [-1.2, 2.4, 0.5], target: [5.2, 2.6, -7], fov: 54 },
    map: { position: [-4.8, 6.1, 19.5], target: [-9.5, 5.3, 7.7], fov: 35 },
  },
  market: {
    overview: { position: [-1, 8.5, 27.6], target: [-1, 4.3, OUTDOOR_GATE_Z.market], fov: 86 },
    detail: { position: [12.6, 1.7, -4], target: [24, 1.4, -4], fov: 62 },
    map: { position: [3.6, 3.0, 31.5], target: [-0.6, 5.7, OUTDOOR_GATE_Z.market], fov: 38 },
  },
  uqair: {
    overview: { position: [4.8, 7.3, 14], target: [4.8, 2.1, -2], fov: 90 },
    detail: { position: [-5.5, 4.2, 6], target: [-7, 2.3, -1], fov: 50 },
    map: { position: [23, 3.6, -15], target: [6.5, 1.6, -2.5], fov: 42 },
  },
  factory: {
    overview: { position: [0, 7.5, 26.5], target: [0, 4.1, OUTDOOR_GATE_Z.factory], fov: 75 },
    detail: { position: [4.2, 3.0, 7.6], target: [9.2, 1.4, 3], fov: 52 },
    map: { position: [3.2, 3.0, 36], target: [-0.4, 4.6, OUTDOOR_GATE_Z.factory], fov: 38 },
  },
  jawatha: {
    overview: { position: [9, 9, 24], target: [2, 1.5, -2], fov: 50 },
    detail: { position: [-9, 2.2, 6.5], target: [-3.5, 2.6, -1], fov: 50 },
    map: { position: [10, 6, 22], target: [1, 2, -2], fov: 44 },
  },
  farms: {
    overview: { position: [12, 11, 24], target: [0, 0, -2], fov: 52 },
    detail: { position: [-6, 2.6, 6], target: [-9, 0.4, -3], fov: 50 },
    map: { position: [9, 8, 21], target: [-1, 0, -3], fov: 48 },
  },
  asfar: {
    overview: { position: [0, 9, 16], target: [0, 0, -14], fov: 62 },
    detail: { position: [2.5, 2.2, 2.5], target: [-2, 0.6, -10], fov: 55 },
    map: { position: [0, 10, 14], target: [0, 0, -16], fov: 58 },
  },
  harah: {
    overview: { position: [12, 10, 20], target: [1, 0, -2], fov: 52 },
    detail: { position: [9, 3.4, 13], target: [4, 0, 6], fov: 50 },
    map: { position: [11, 7, 16], target: [0, 0, -3], fov: 46 },
  },
  exhibition: {
    overview: { position: [0, 6, 15.5], target: [0, 1, -8], fov: 90 },
    detail: { position: [0, 2.4, -2.6], target: [0, 1.4, -10.5], fov: 52 },
    map: { position: [0, 8, 29], target: [0, 4.5, 14], fov: 48 },
  },
};
const BOTTLE = { packaging: 'heritage' as const, motif: 'both' as const, bishtDesign: null };
const NONE: string[] = [];
const noop = () => {};

function OasisCapture({ finish, cam, showActors, upgrade, player, reviewAction, reviewCostume, rendered, viz }: { rendered?: boolean; viz?: boolean; finish: Finish; cam: Cam; showActors: boolean; upgrade: boolean; player?: { x: number; z: number; yaw: number }; reviewAction?: 'harvest' | 'wave'; reviewCostume?: PlayerCostumeKey }) {
  const engine = useRef<EnginePosition>(player ? { ...player } : { x: PLAYER_START.x, z: PLAYER_START.z, yaw: PLAYER_START.yaw });
  const input = useRef({ x: 0, y: 0 });
  return <OasisScene engine={engine} input={input} active={false} picked={NONE} limes={NONE} harvest={null}
    onPosition={noop} finish={finish} fixedCamera={{ position: cam.position, target: cam.target }} showActors={showActors} upgrade={upgrade} reviewAction={reviewAction} reviewCostume={reviewCostume} rendered={rendered} viz={viz} />;
}

export default function ArtReview() {
  const params = useLocalSearchParams<{ preview?: string; look?: string; view?: string; stage?: string; capture?: string; style?: string; cast?: string; sky?: string; closeup?: string; action?: string; side?: string; costume?: string; busAt?: string; cam?: string }>();
  // freeze the market bus arrival at a moment (seconds) for review captures
  if (params.busAt !== undefined) BUS_ARRIVAL.t = Number(params.busAt);
  const [, setSkyPref] = usePrefs();
  useEffect(() => { if (params.sky && SKY_MODES.includes(params.sky as SkyMode)) setSkyPref({ sky: params.sky as SkyMode }); }, [params.sky]);
  const insets = useSafeAreaInsets();
  const costume = Object.keys(PLAYER_COSTUMES).includes(params.costume ?? '') ? params.costume as PlayerCostumeKey : MAIN_MENU_COSTUME;
  if (params.closeup === 'lineup') return <Lineup angle={Number(params.action ?? 0) || 0} />;
  if (params.closeup === 'player') return <PlayerCloseup action={params.action} side={params.side} costume={costume} />;
  if (params.preview && params.preview in NEW_STAGE_CAMERAS) return <NewStagePreview which={params.preview as PreviewKey} view={params.view ?? 'overview'} />;
  const lookKey: LookKey = params.look === 'current' ? 'current' : params.look === 'proposed' ? 'proposed' : 'pilot';
  const look: Finish = lookKey === 'current' ? 'current' : 'proposed';
  const stage: StageKey = STAGES.some(([k]) => k === params.stage) ? params.stage as StageKey : 'qarah';
  const view: ViewKey = params.view === 'detail' || params.view === 'map' || params.view === 'start' || params.view === 'bus' ? params.view
    : stage === 'oasis' && params.view && isOasisExtra(params.view) ? params.view : 'overview';
  const capture = params.capture === '1';
  const set = (next: { look?: LookKey; view?: ViewKey; stage?: StageKey }) =>
    router.setParams({ look: next.look ?? lookKey, view: next.view ?? view, stage: next.stage ?? stage });
  // 'start' frames the scene like the follow camera at the stage's spawn point.
  const spawn = stage === 'oasis' ? PLAYER_START : WORLD_STARTS[stage];
  const dir = { x: Math.sin(spawn.yaw), z: Math.cos(spawn.yaw) };
  const extra = isOasisExtra(view) ? OASIS_EXTRA[view] : null;
  const camQ = params.cam ? params.cam.split(',').map(Number) : null;
  const cam: Cam = camQ && camQ.length >= 6 ? { position: [camQ[0], camQ[1], camQ[2]], target: [camQ[3], camQ[4], camQ[5]], fov: camQ[6] || 60 } : extra ?? (view === 'bus' ? (() => { const bp = busCameraPose(Number(params.busAt ?? 0)); return { position: bp.position, target: bp.target, fov: bp.inside ? 72 : 54 }; })() : view === 'start'
    ? { position: [spawn.x - dir.x * 5.6, 3.3, spawn.z - dir.z * 5.6], target: [spawn.x + dir.x * 6, 1.7, spawn.z + dir.z * 6], fov: 56 }
    : ART_REVIEW_CAMERAS[stage][view as 'overview' | 'detail' | 'map']);
  const top = (Platform.OS === 'web' ? 67 : insets.top) + 8;
  const bottom = (Platform.OS === 'web' ? 34 : insets.bottom) + 10;
  const title = STAGES.find(([k]) => k === stage)?.[1] ?? '';
  const exhibitionPreview = stage === 'exhibition';

  return <View style={s.root} testID="art-review">
    <Canvas key={`${stage}-${lookKey}-${view}-${params.style ?? ''}`} dpr={params.style === 'viz' ? 2 : 1} shadows gl={{ antialias: params.style === 'viz', preserveDrawingBuffer: true }} frameloop="always"
      camera={{ position: cam.position, fov: cam.fov, near: 0.1, far: 110 }}
      onCreated={({ camera }) => { camera.lookAt(...cam.target); camera.updateProjectionMatrix(); }}>
    {stage === 'oasis' ? <OasisCapture finish={look} cam={cam} showActors={view !== 'map' && view !== 'palms' && view !== 'channel' && view !== 'lake' && view !== 'house'} upgrade={lookKey === 'pilot'} rendered={params.style === 'rendered'} viz={params.style === 'viz' || params.style === undefined}
      player={extra?.player} reviewAction={view === 'harvest' ? 'harvest' : undefined}
      reviewCostume={view === 'heroes' || view === 'heroes-close' ? 'formal' : undefined} /> : <FinishProvider value={look}>
        <StageEnvironment stage={stage} completed={NONE} process={0} bottle={BOTTLE}
          placed={exhibitionPreview ? ['bottle', 'basket', 'panel'] : NONE}
          layout={exhibitionPreview ? 'podium' : null}
          decoration={exhibitionPreview ? 'heritage' : null} selected={null} />
        {view === 'overview' || view === 'start' ? <>
          {/* identical static figures in both looks; models unchanged */}
          <group position={[WORLD_STARTS[stage].x, 0, WORLD_STARTS[stage].z]} rotation={[0, WORLD_STARTS[stage].yaw, 0]}><ToySaud3D walking={false} costume={costumeForLevel(stage)} /></group>
          <group position={[WORLD_STARTS[stage].x + 0.9, 0, WORLD_STARTS[stage].z + 0.7]} rotation={[0, Math.PI, 0]}><NakhoolChibi3D /></group>
        </> : null}
      </FinishProvider>}
      {stage !== 'oasis' ? <RenderedLook smoothOnly /> : null}
      {params.cast ? <group position={[WORLD_STARTS[stage].x, 0, WORLD_STARTS[stage].z - 2.2]}>
        {(['grandfather', 'elder', 'nokhatha', 'farmer', 'friend', 'girl', 'mother', 'host', 'craftsman'] as const).map((k, i) =>
          <group key={k} position={[(i - 4) * 0.75, 0, 0]}><ToyNpc3D kind={k} action={i % 3 === 0 ? 'talk' : 'idle'} /></group>)}
      </group> : null}
      <StatsProbe />
    </Canvas>

    {capture && stage === 'exhibition' && view === 'map' ? <View pointerEvents="none" style={{ position: 'absolute', top: '35%', left: '10%', width: '80%', alignItems: 'center' }}>
      <T weight="bold" adjustsFontSizeToFit numberOfLines={1} style={{ width: '100%', color: '#583821', fontSize: 20, textAlign: 'center', writingDirection: 'rtl' }}>حويجتنا تمرنا .. يلا هبابك</T>
    </View> : null}

    {capture ? null : <>
      <View style={[s.head, { top }]} pointerEvents="box-none">
        <View style={s.card}>
          <T weight="black" style={s.title}>مراجعة فنية: {title}</T>
          <T style={s.note}>للمراجعة فقط. لا يؤثر على اللعب أو الحفظ.</T>
        </View>
      </View>
      <View style={[s.bar, { bottom }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.stages} style={s.stageScroll}>
          {STAGES.map(([k, t]) => <Pressable key={k} testID={`art-review-stage-${k}`} accessibilityRole="button" accessibilityState={{ selected: k === stage }}
            onPress={() => set({ stage: k })} style={[s.chip, k === stage && s.segOn]}>
            <T weight={k === stage ? 'bold' : 'regular'} style={[s.segText, k === stage && s.segTextOn]}>{t}</T>
          </Pressable>)}
        </ScrollView>
        <View style={s.row}>
          <Seg label="المشهد" items={stage === 'oasis'
            ? [['overview', 'عام'], ['start', 'اللاعب'], ['heroes', 'الشخصيات'], ['palms', 'النخيل'], ['harvest', 'الحصاد'], ['channel', 'الساقية'], ['lake', 'البحيرة'], ['house', 'البيت']]
            : [['overview', 'عام'], ['detail', 'قريب'], ['map', 'صورة الخريطة']]} value={view} onPick={v => set({ view: v as ViewKey })} />
          <Seg label="المظهر" items={stage === 'oasis' ? [['current', 'الأصلي'], ['proposed', 'المعتمد'], ['pilot', 'التطوير']] : [['current', 'الأصلي'], ['proposed', 'المعتمد']]}
            value={stage === 'oasis' ? lookKey : look} onPick={v => set({ look: v as LookKey })} />
          <Pressable accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={s.back} testID="art-review-back">
            <T weight="bold" style={s.backText}>رجوع</T>
          </Pressable>
        </View>
      </View>
    </>}
  </View>;
}

function PlayerCloseup({ action, side, costume }: { action?: string; side?: string; costume: PlayerCostumeKey }) {
  const act = (['harvest', 'craft', 'talk'] as const).find(a => a === action) ?? 'idle';
  const z = side === 'back' ? -3.1 : 3.1;
  return <View style={s.root} testID="art-review-closeup">
    <Canvas key={`closeup-${action}-${side}`} dpr={1} shadows gl={{ antialias: false, preserveDrawingBuffer: true }} frameloop="always"
      camera={{ position: [0.9, 1.45, z], fov: 38, near: 0.1, far: 50 }}
      onCreated={({ camera }) => { camera.lookAt(0, 0.95, 0); camera.updateProjectionMatrix(); }}>
      <color attach="background" args={['#D8E5D9']} />
      <hemisphereLight args={['#D9E4E2', '#6F7448', 1.55]} />
      <directionalLight position={[-3, 6, 4]} intensity={2.6} color="#FFE6C2" />
      <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[3, 24]} /><meshStandardMaterial color="#DCC9A5" /></mesh>
      <Saud3D costume={costume} walking={action === 'walk'} action={act} />
    </Canvas>
  </View>;
}

/** Every character side by side for visual review against the character sheet. */
function Lineup({ angle = 0 }: { angle?: number }) {
  const npcs = ['grandfather', 'mother', 'friend', 'nokhatha', 'girl', 'elder', 'host'] as const;
  return <View style={s.root} testID="art-review-lineup">
    <Canvas dpr={1} shadows gl={{ antialias: true, preserveDrawingBuffer: true }} frameloop="always"
      camera={{ position: [Math.sin(angle) * 13, 2.4, Math.cos(angle) * 13], fov: 40, near: 0.1, far: 60 }}
      onCreated={({ camera }) => { camera.lookAt(0, 1.0, 0); camera.updateProjectionMatrix(); }}>
      <color attach="background" args={['#F6EFE2']} />
      <hemisphereLight args={['#FFFFFF', '#C9B48E', 1.5]} />
      <directionalLight position={[-3, 6, 6]} intensity={2.4} color="#FFF1DC" castShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[30, 30]} /><meshStandardMaterial color="#EADFC9" /></mesh>
      <group position={[-1.2, 0, 2.2]} scale={1.25}><Saud3D costume="formal" action="wave" /></group>
      <group position={[0.4, 0, 2.2]} scale={1.25}><NakhoolChibi3D pose="wave" /></group>
      {npcs.map((k, i) => <group key={k} position={[-3.6 + i * 1.2, 0, -0.6]}><Npc3D kind={k} /></group>)}
    </Canvas>
  </View>;
}

function Seg({ label, items, value, onPick }: { label: string; items: [string, string][]; value: string; onPick: (v: string) => void }) {
  return <View style={s.segWrap}>
    <T weight="semi" style={s.segLabel}>{label}</T>
    <View style={s.seg} accessibilityRole="radiogroup">
      {items.map(([k, t]) => {
        const on = k === value;
        return <Pressable key={k} testID={`art-review-${k}`} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${label}: ${t}`}
          onPress={() => onPick(k)} style={[s.segBtn, on && s.segOn]}>
          <T weight={on ? 'bold' : 'regular'} style={[s.segText, on && s.segTextOn]}>{t}</T>
        </Pressable>;
      })}
    </View>
  </View>;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.sky },
  head: { position: 'absolute', left: 12, right: 12, alignItems: 'flex-end' },
  card: { backgroundColor: 'rgba(255,250,241,0.92)', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8, maxWidth: 360 },
  title: { fontSize: 16, color: palette.ink, textAlign: 'right' },
  note: { fontSize: 12, color: palette.inkSoft, textAlign: 'right' },
  bar: { position: 'absolute', left: 12, right: 12, gap: 8 },
  stageScroll: { flexGrow: 0 },
  stages: { flexDirection: 'row-reverse', gap: 6, backgroundColor: 'rgba(58,38,24,0.78)', borderRadius: 12, padding: 3 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 9 },
  row: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end', justifyContent: 'center' },
  segWrap: { alignItems: 'flex-end' },
  segLabel: { fontSize: 11, color: palette.cream, marginBottom: 3, textShadowColor: palette.shadow, textShadowRadius: 4 },
  seg: { flexDirection: 'row-reverse', backgroundColor: 'rgba(58,38,24,0.78)', borderRadius: 12, padding: 3 },
  segBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 9, minWidth: 64, alignItems: 'center' },
  segOn: { backgroundColor: palette.cream },
  segText: { fontSize: 14, color: palette.cream },
  segTextOn: { color: palette.ink },
  back: { backgroundColor: palette.terracotta, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
  backText: { color: palette.cream, fontSize: 14 },
});

/** Proposed stages 8 and 9, previewed with fixed cameras before they join the game. */
type PreviewKey = 'jawatha' | 'harah' | 'farms' | 'asfar' | 'amiriya' | 'booth';
const NEW_STAGE_CAMERAS: Record<PreviewKey, Record<string, Cam>> = {
  jawatha: {
    overview: { position: [9, 9, 24], target: [2, 1.5, -2], fov: 50 },
    start: { position: [0, 3.3, 19.1], target: [0, 1.9, 7.5], fov: 56 },
    detail: { position: [-9, 2.2, 6.5], target: [-3.5, 2.6, -1], fov: 50 },
    aerial: { position: [12, 26, 26], target: [11, 0, -3], fov: 48 },
  },
  harah: {
    overview: { position: [12, 10, 20], target: [1, 0, -2], fov: 52 },
    start: { position: [-1.5, 3.3, 18.6], target: [-1.5, 1.2, 7], fov: 56 },
    detail: { position: [9, 3.4, 13], target: [4, 0, 6], fov: 50 },
    aerial: { position: [0, 30, 18], target: [1, 0, -1], fov: 48 },
  },
  farms: {
    start: { position: [0, 3.3, 19.6], target: [0, 1.2, 8], fov: 56 },
    overview: { position: [14, 12, 22], target: [0, 0, -2], fov: 52 },
    detail: { position: [-6, 2.4, 6], target: [-9, 0.6, -2], fov: 50 },
    aerial: { position: [0, 32, 20], target: [0, 0, -2], fov: 50 },
  },
  asfar: {
    start: { position: [0, 3.6, 9], target: [0, 1.2, -4], fov: 56 },
    overview: { position: [16, 9, 14], target: [0, 1, -12], fov: 52 },
    detail: { position: [-4, 2.2, -2], target: [2, 1.5, -12], fov: 52 },
    aerial: { position: [0, 40, 22], target: [0, 0, -14], fov: 50 },
  },
  amiriya: {
    start: { position: [0, 3.3, 14.6], target: [0, 2.6, 2], fov: 56 },
    overview: { position: [11, 6, 16], target: [0, 3.2, -6], fov: 50 },
    detail: { position: [-3, 2, 3], target: [0, 2.2, -5.5], fov: 52 },
    aerial: { position: [10, 22, 18], target: [0, 1, -4], fov: 48 },
  },
  booth: {
    start: { position: [0, 2.6, 7.8], target: [0, 1.4, -1.5], fov: 54 },
    overview: { position: [6, 4.2, 8], target: [0, 1.2, -1.5], fov: 50 },
    detail: { position: [-3, 1.8, 2.4], target: [-1.5, 1.1, -1.5], fov: 50 },
    aerial: { position: [0, 9, 6], target: [0, 0.8, -1.2], fov: 50 },
  },
};

function NewStagePreview({ which, view }: { which: PreviewKey; view: string }) {
  const cam = NEW_STAGE_CAMERAS[which][view] ?? NEW_STAGE_CAMERAS[which].overview;
  return <View style={s.root} testID="art-review-preview">
    <Canvas key={`${which}-${view}`} dpr={1} shadows gl={{ antialias: false, preserveDrawingBuffer: true }} frameloop="always"
      camera={{ position: cam.position, fov: cam.fov, near: 0.1, far: 140 }}
      onCreated={({ camera }) => { camera.lookAt(...cam.target); camera.updateProjectionMatrix(); }}>
      {which === 'jawatha' ? <JawathaPreview actors={view !== 'aerial'} /> : which === 'harah' ? <HarahPreview actors={view !== 'aerial'} />
        : which === 'farms' ? <FarmsPreview actors={view !== 'aerial'} /> : which === 'asfar' ? <AsfarPreview actors={view !== 'aerial'} />
          : which === 'amiriya' ? <AmiriyaPreview actors={view !== 'aerial'} /> : <BoothPreview count={view === 'start' ? 4 : 10} />}
    </Canvas>
  </View>;
}
