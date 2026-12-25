import { AdventureState, EMPTY_ADVENTURE, OasisDiscovery, PatternKey } from './adventure';
import { PackageKey, POINTS_PER_STAGE, ProductKey, StageId, STAGE_ORDER, STAGES } from './content';
import { entriesFor, isEncyId, STAGE_LANDMARK } from './encyclopedia';
import { CameraMode } from './cameraFollow';

export interface GameState {
  started: boolean;
  completed: StageId[];
  points: number;
  product: ProductKey | null;
  pkg: PackageKey | null;
  festivalSeen: boolean;
  stageProgress: Record<string, unknown>;
  adventure: AdventureState;
  cameraMode: CameraMode;
  /** موسوعة هجر: ids of the facts the player has discovered. */
  discoveries: string[];
}

export function emptyGame(): GameState {
  return {
    started: false, completed: [], points: 0, product: null, pkg: null,
    festivalSeen: false, stageProgress: {}, adventure: { ...EMPTY_ADVENTURE, patterns: [], oasisDiscoveries: [] }, cameraMode: 'follow', discoveries: [],
  };
}

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
const bounded = (value: unknown, max = 100, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.min(max, Math.round(value))) : fallback;

export function normalizeAdventure(value: unknown, completed: readonly number[] = []): AdventureState {
  const a = record(value);
  const legacy = value === undefined;
  const patterns: PatternKey[] = Array.isArray(a.patterns)
    ? [...new Set(a.patterns.filter((p): p is PatternKey => p === 'rock' || p === 'arch'))]
    : legacy ? [...(completed.includes(2) ? ['rock' as const] : []), ...(completed.includes(3) ? ['arch' as const] : [])] : [];
  return {
    introSeen: a.introSeen === true,
    nameSeen: a.nameSeen === true,
    dates: bounded(a.dates, 6, legacy && completed.includes(1) ? 6 : 0),
    patterns,
    container: a.container === 'glass' || (legacy && completed.includes(4)) ? 'glass' : null,
    packaging: a.packaging === 'modern' || a.packaging === 'gift' ? a.packaging : 'heritage',
    motif: a.motif === 'rock' || a.motif === 'arch' || a.motif === 'both' ? a.motif : 'none',
    bishtDesign: a.bishtDesign === 'gold' || a.bishtDesign === 'palm' || a.bishtDesign === 'sand' ? a.bishtDesign : null,
    oasisDiscoveries: Array.isArray(a.oasisDiscoveries)
      ? [...new Set(a.oasisDiscoveries.filter((d): d is OasisDiscovery => d === 'lime' || d === 'rice' || d === 'kanar' || d === 'lake'))] : [],
    rawScore: bounded(a.rawScore),
    productionScore: bounded(a.productionScore),
    visitorScore: bounded(a.visitorScore),
  };
}

/** Keep the same storage key and legacy product choices. Never auto-complete new stages. */
/** Stages inserted into the journey after release. */
const LATE_STAGES: StageId[] = [11];

export function normalizeGame(value: unknown): GameState {
  const v = record(value);
  const saved = Array.isArray(v.completed)
    ? new Set(v.completed.filter((n): n is StageId => Number.isInteger(n) && STAGE_ORDER.includes(n as StageId)))
    : new Set<StageId>();
  // The journey is played in order: a stage counts as finished only if every stage before it is finished.
  // (Saves from before a stage was inserted earlier in the journey keep the finished run up to the first gap.)
  // Stages added later (Al-Asfar Lake, 11) don't break the finished run of older saves.
  const gap = STAGE_ORDER.findIndex(id => !saved.has(id) && !LATE_STAGES.includes(id));
  const completed = (gap < 0 ? [...STAGE_ORDER] : STAGE_ORDER.slice(0, gap)).filter(id => !LATE_STAGES.includes(id) || saved.has(id)).sort((a, b) => a - b);
  return {
    started: v.started === true,
    completed,
    points: bounded(v.points, Number.MAX_SAFE_INTEGER, completed.length * POINTS_PER_STAGE),
    product: v.product === 'syrup' || v.product === 'paste' ? v.product : null,
    pkg: v.pkg === 'khoos' || v.pkg === 'clay' || v.pkg === 'door' ? v.pkg : null,
    festivalSeen: v.festivalSeen === true,
    stageProgress: record(v.stageProgress),
    adventure: normalizeAdventure(v.adventure, completed),
    cameraMode: v.cameraMode === 'first-person' || v.cameraMode === 'wide' ? v.cameraMode : 'follow',
    discoveries: Array.isArray(v.discoveries) ? [...new Set(v.discoveries.filter(isEncyId))]
      // older saves: the essentials of every finished stage count as discovered
      : completed.flatMap(id => essentialsOf(id)),
  };
}

export function stageUnlocked(completed: readonly number[], id: number): boolean {
  const index = STAGE_ORDER.indexOf(id as StageId);
  if (!Number.isInteger(id) || index < 0) return false;
  // Strict journey order: open only when every stage before it is finished (or it was finished already).
  if (completed.includes(id)) return true;
  return STAGE_ORDER.slice(0, index).every(previous => completed.includes(previous));
}

/** The essential (level 1) facts a stage teaches; they are recorded when the stage is finished. */
export function essentialsOf(id: number): string[] {
  const key = STAGES.find(st => st.id === id)?.key;
  const landmark = key ? STAGE_LANDMARK[key] : undefined;
  return landmark ? entriesFor(landmark, 1).map(e => e.id) : [];
}

export function addDiscoveries(state: GameState, ids: readonly string[]): GameState {
  const fresh = ids.filter(id => isEncyId(id) && !state.discoveries.includes(id));
  return fresh.length ? { ...state, discoveries: [...state.discoveries, ...fresh] } : state;
}

export function finishStage(state: GameState, id: StageId): GameState {
  if (!stageUnlocked(state.completed, id) || state.completed.includes(id)) return state;
  return addDiscoveries({
    ...state, started: true, completed: [...state.completed, id].sort((a, b) => a - b),
    points: state.points + POINTS_PER_STAGE,
  }, essentialsOf(id));
}
