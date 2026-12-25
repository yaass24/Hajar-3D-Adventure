import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PackageKey, ProductKey, StageId } from '@/constants/content';
import { AdventureState } from '@/constants/adventure';
import { CameraMode } from '@/constants/cameraFollow';
import { emptyGame, finishStage, GameState, normalizeAdventure, normalizeGame, stageUnlocked, addDiscoveries } from '@/constants/progress';

export type { GameState } from '@/constants/progress';

const KEY = 'hajar.progress.v1';

const EMPTY = emptyGame();

type Status = 'loading' | 'ready' | 'error';

interface Ctx {
  state: GameState;
  status: Status;
  saveError: boolean;
  reload: () => void;
  retrySave: () => void;
  startGame: () => void;
  completeStage: (id: StageId) => boolean;
  isUnlocked: (id: StageId) => boolean;
  isCompleted: (id: StageId) => boolean;
  setStageProgress: (key: string, value: unknown) => void;
  setCameraMode: (mode: CameraMode) => void;
  setAdventure: (patch: Partial<AdventureState>) => void;
  setProduct: (p: ProductKey, pkg: PackageKey) => void;
  markFestival: () => void;
  restart: () => void;
  /** Record encyclopedia facts as discovered. */
  discover: (ids: string[]) => void;
}

const GameContext = createContext<Ctx | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState>(EMPTY);
  const [status, setStatus] = useState<Status>('loading');
  const [saveError, setSaveError] = useState(false);
  const latest = useRef<GameState>(EMPTY);
  const writes = useRef<Promise<void>>(Promise.resolve());
  const saveVersion = useRef(0);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const raw = await AsyncStorage.getItem(KEY);
      const parsed = raw ? normalizeGame(JSON.parse(raw)) : emptyGame();
      latest.current = parsed;
      setState(parsed);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const persist = useCallback(async (s: GameState) => {
    const version = ++saveVersion.current;
    // Serialize snapshots so a slow earlier write cannot overwrite newer progress.
    const write = writes.current.catch(() => {}).then(() => AsyncStorage.setItem(KEY, JSON.stringify(s)));
    writes.current = write;
    try {
      await write;
      if (version === saveVersion.current) setSaveError(false);
    } catch {
      if (version === saveVersion.current) setSaveError(true);
    }
  }, []);

  const update = useCallback(
    (fn: (s: GameState) => GameState) => {
      const next = fn(latest.current);
      latest.current = next;
      setState(next);
      persist(next);
    },
    [persist],
  );

  const value = useMemo<Ctx>(() => {
    const isCompleted = (id: StageId) => state.completed.includes(id);
    return {
      state,
      status,
      saveError,
      reload: load,
      retrySave: () => persist(latest.current),
      startGame: () => update((s) => ({ ...s, started: true })),
      completeStage: (id) => {
        const next = finishStage(latest.current, id);
        if (next === latest.current) return false;
        update(() => next);
        return true;
      },
      isUnlocked: (id) => stageUnlocked(state.completed, id),
      isCompleted,
      setStageProgress: (key, v) =>
        update((s) => ({ ...s, stageProgress: { ...s.stageProgress, [key]: v } })),
      setCameraMode: (mode) => update((s) => ({ ...s, cameraMode: mode })),
      setAdventure: (patch) => update((s) => ({ ...s, adventure: normalizeAdventure({ ...s.adventure, ...patch }) })),
      setProduct: (product, pkg) => update((s) => ({ ...s, product, pkg })),
      markFestival: () => update((s) => ({ ...s, festivalSeen: true })),
      restart: () => update(() => ({ ...emptyGame(), started: true })),
      discover: (ids) => update((s) => addDiscoveries(s, ids)),
    };
  }, [state, status, saveError, load, persist, update]);

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const c = useContext(GameContext);
  if (!c) throw new Error('useGame must be used within GameProvider');
  return c;
}
