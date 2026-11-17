import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Player preferences (sound effects, music, vibration), kept apart from game progress.
export type Prefs = { sfx: boolean; music: boolean; vibration: boolean };
const KEY = 'hajar.prefs.v1';
const DEFAULTS: Prefs = { sfx: true, music: true, vibration: true };
let current: Prefs = DEFAULTS;
const listeners = new Set<(p: Prefs) => void>();
let loaded = false;

async function load() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) current = { ...DEFAULTS, ...JSON.parse(raw) };
    listeners.forEach(l => l(current));
  } catch { /* keep defaults */ }
}
load();

/** Read without React (used by haptic feedback). */
export function getPrefs() { return current; }

export function usePrefs(): [Prefs, (patch: Partial<Prefs>) => void] {
  const [p, setP] = useState(current);
  useEffect(() => { listeners.add(setP); return () => { listeners.delete(setP); }; }, []);
  const update = (patch: Partial<Prefs>) => {
    current = { ...current, ...patch };
    listeners.forEach(l => l(current));
    AsyncStorage.setItem(KEY, JSON.stringify(current)).catch(() => {});
  };
  return [p, update];
}


/** Listen for preference changes outside React (music follows the switch). */
export function subscribePrefs(fn: (p: Prefs) => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
