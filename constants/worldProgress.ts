import { GameState } from './progress';
import { PALACE_ROAM, PALACE_V2 } from './palaceSite';
import { SITE_STAGES } from './siteStages';
import { Position3D, validPosition } from './worldPhysics';
import { WORLD_STARTS } from './adventure3dLayout';
import { StageKey } from './content';

export type MissionValues = Record<string, number | string | boolean | number[] | string[]>;
export interface WorldProgress {
  version: 1;
  position: Position3D;
  done: string[];
  values: MissionValues;
  mistakes: number;
}
const object = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
const list = (v: unknown): string[] => Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : [];
const stations = ['wash', 'extract', 'filter', 'concentrate', 'fill'];
export const MISSION_IDS: Record<Exclude<StageKey, 'oasis'>, string[]> = {
  qarah: ['echo', 'light', 'shadow'],
  palace: ['guide', 'courtyard', 'corridor', 'room'],
  market: ['dates', 'paste', 'syrup', 'bisht', 'packaging'],
  uqair: ['meet', 'customs', 'khan', 'fardah', 'crate1', 'crate2', 'crate3', 'sort', 'load', 'prepare', 'approach', 'board', 'unload', 'voyage', 'arrived', 'return'],
  factory: stations,
  exhibition: ['booth', 'visitor0', 'visitor1', 'visitor2'],
  jawatha: ['guide', 'info1', 'info2', 'info3', 'timeline'],
  harah: ['farmer', 'spring', 'rivers', 'water'],
  farms: ['farmer', 'roses', 'lemon', 'rice', 'jameed'],
  asfar: ['guide', 'reserve', 'drain', 'birds'],
};
/** Six ordered port phases; discoveries and cargo remain individually saved sub-objectives. */
export function uqairMissionPhase(done: readonly string[]): number {
  if (done.includes('return')) return 6;
  if (done.includes('board') || done.includes('unload') || done.includes('load')) return 5;
  if (done.includes('sort')) return 4;
  if (['crate1', 'crate2', 'crate3'].every(id => done.includes(id))) return 3;
  if (['customs', 'khan', 'fardah'].every(id => done.includes(id))) return 2;
  return done.includes('meet') ? 1 : 0;
}
export const UQAIR_CARGO_SYMBOLS = ['palm', 'fabric', 'pottery'] as const;
export const UQAIR_SORT_MATCHES = ['khan', 'fardah', 'customs'] as const;
export function uqairCargoSorted(assignments: readonly string[]): boolean {
  return UQAIR_SORT_MATCHES.every((destination, i) => assignments[i] === destination);
}
export function readWorldProgress(stage: Exclude<StageKey, 'oasis'>, state: GameState): WorldProgress {
  const current = object(state.stageProgress[`3d.${stage}`]);
  const legacy = object(state.stageProgress[`v2.${stage}`]);
  let done = list(current.done), values = Object.fromEntries(Object.entries(object(current.values)).filter(([, v]) =>
    typeof v === 'string' || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) ||
    (Array.isArray(v) && v.every(x => typeof x === 'string' || (typeof x === 'number' && Number.isFinite(x))))
  )) as MissionValues;
  if (current.version === 1 && stage === 'uqair' && done.includes('load') && !done.includes('prepare')) {
    done.splice(done.indexOf('load') + 1, 0, 'prepare');
  }
  if (current.version !== 1) {
    values = {};
    if (stage === 'qarah') done = list(legacy.found).map(k => ({ sand: 'echo', tiles: 'light', wind: 'shadow' }[k] ?? k));
    if (stage === 'palace') done = ['guide', 'courtyard', 'corridor', 'room'].slice(0, typeof legacy.cp === 'number' ? Math.min(4, Math.max(0, legacy.cp) + 1) : 0);
    if (stage === 'market') {
      done = list(legacy.visited).map(x => x === 'whole' ? 'dates' : x).filter(x => ['dates', 'paste', 'syrup'].includes(x));
      if (legacy.bisht || state.adventure.bishtDesign) done.push('bisht');
      if (legacy.container) done.push('packaging');
      values.embroidery = typeof legacy.bisht === 'string' ? legacy.bisht : state.adventure.bishtDesign ?? 'gold';
      values.motif = state.adventure.motif;
      values.examined = list(legacy.inspected).map(x => ({ collar: 'الحافة الأمامية', front: 'الكتف', sleeve: 'طرف الكم' }[x] ?? x)).filter(x => ['الحافة الأمامية', 'الكتف', 'طرف الكم'].includes(x));
    }
    if (stage === 'factory') {
      const station = typeof legacy.station === 'number' ? Math.max(0, Math.min(4, Math.floor(legacy.station))) : 0;
      done = stations.slice(0, station);
      values = {
        removed: Array.isArray(legacy.removed) ? legacy.removed.filter(x => [1, 4, 6].includes(x)) as number[] : [],
        step: typeof legacy.step === 'number' ? Math.min(3, Math.max(0, legacy.step)) : 0,
        progress: typeof legacy.prog === 'number' ? Math.min(1, Math.max(0, legacy.prog)) : 0,
        fill: typeof legacy.fill === 'number' ? Math.min(1, Math.max(0, legacy.fill)) : 0,
        sealed: legacy.sealed === true,
        checks: Array.isArray(legacy.checks) ? legacy.checks.filter(x => [0, 1, 2].includes(x)) as number[] : [],
        packaging: typeof legacy.style === 'string' ? legacy.style : state.adventure.packaging,
        motif: typeof legacy.motif === 'string' ? legacy.motif : state.adventure.motif,
      };
    }
    if (stage === 'exhibition') {
      values.layout = typeof legacy.layout === 'string' ? legacy.layout : '';
      values.placed = list(legacy.placed).filter(x => ['bottle', 'basket', 'panel'].includes(x));
      const answers = Array.isArray(legacy.answers) ? legacy.answers.filter(x => x === 0 || x === 1) as number[] : [];
      values.answers = answers.slice(0, 3);
      answers.slice(0, 3).forEach((answer, i) => { values[`answer${i}`] = answer; });
      if (['visitors', 'final'].includes(String(legacy.phase))) done = ['booth', ...answers.slice(0, 3).map((_, i) => `visitor${i}`)];
    }
  }
  if (stage === 'uqair' && done.includes('return')) {
    // A previously completed port save remains completed after the delivery steps are expanded.
    done = [...new Set([...done, 'approach', 'board', 'unload', 'voyage', 'arrived'])];
    if (!Array.isArray(values.unloaded)) values.unloaded = ['crate1', 'crate2', 'crate3'];
  }
  return {
    version: 1,
    position: stage === 'palace' && PALACE_V2
      // the v2 palace is far larger; a spot saved in the old compact layout would land inside its walls, so start at the gate
      ? (current.position && typeof current.position === 'object' && Math.abs((current.position as { x?: number }).x ?? 0) > 13
        ? validPosition(current.position, WORLD_STARTS[stage], { minX: PALACE_ROAM.x0, maxX: PALACE_ROAM.x1, minZ: PALACE_ROAM.z0, maxZ: PALACE_ROAM.z1 })
        : { ...WORLD_STARTS[stage] })
      : SITE_STAGES[stage]
        // stage rebuilt on its site: a spot from the old compact layout means nothing there, start at the site's spawn
        ? (() => { const v = current.position as { x?: number; z?: number } | undefined, R = SITE_STAGES[stage]!.roam;
            return v && typeof v.x === 'number' && typeof v.z === 'number' && (Math.abs(v.x) > 13 || Math.abs(v.z) > 20)
              ? validPosition(current.position, WORLD_STARTS[stage], { minX: R.x0, maxX: R.x1, minZ: R.z0, maxZ: R.z1 }) : { ...WORLD_STARTS[stage] }; })()
        : validPosition(current.position, WORLD_STARTS[stage]),
    done: [...new Set(done)].filter(x => MISSION_IDS[stage].includes(x)),
    values,
    mistakes: typeof (current.version === 1 ? current.mistakes : legacy.mistakes) === 'number' && Number.isFinite(current.version === 1 ? current.mistakes : legacy.mistakes) ? Math.max(0, Math.min(1000, Math.floor(Number(current.version === 1 ? current.mistakes : legacy.mistakes)))) : 0,
  };
}
export function missionComplete(stage: Exclude<StageKey, 'oasis'>, progress: WorldProgress) {
  return MISSION_IDS[stage].every(id => progress.done.includes(id));
}
