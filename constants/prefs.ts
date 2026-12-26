import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GraphicsSetting, isGraphicsSetting } from './graphicsQuality';

// Player preferences (sound, vibration, graphics, motion), kept apart from game progress.
export type Prefs = {
  sfx: boolean;
  music: boolean;
  vibration: boolean;
  /** Graphics quality tier; 'auto' lets the game pick and step down if frames drop. */
  graphics: GraphicsSetting;
  /** Reduce camera motion: no circling stage intros, calmer camera follow. */
  reduceMotion: boolean;
  /** Time of day and weather for the 3D scenes. */
  sky: SkyMode;
  /** Title-screen layout on laptops: 'auto' switches to the PlayStation layout while a controller is connected. */
  screenMode: ScreenModeSetting;
};
export type ScreenModeSetting = 'auto' | 'laptop' | 'playstation';
export const SCREEN_MODES: ScreenModeSetting[] = ['auto', 'laptop', 'playstation'];
export const SCREEN_MODE_LABELS: Record<ScreenModeSetting, string> = { auto: 'تلقائي', laptop: 'لابتوب', playstation: 'بلايستيشن' };
export type SkyMode = 'day' | 'sunrise' | 'sunset' | 'rain';
export const SKY_MODES: SkyMode[] = ['sunrise', 'day', 'sunset', 'rain'];
export const SKY_LABELS: Record<SkyMode, string> = { sunrise: 'شروق', day: 'نهار', sunset: 'غروب', rain: 'مطر' };
const KEY = 'hajar.prefs.v1';
const DEFAULTS: Prefs = { sfx: true, music: true, vibration: true, graphics: 'auto', reduceMotion: false, sky: 'day', screenMode: 'auto' };

/** Keep only well-formed values from storage, so a damaged entry falls back to defaults field by field. */
function sanitize(raw: unknown): Prefs {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const bool = (key: 'sfx' | 'music' | 'vibration' | 'reduceMotion') => (typeof r[key] === 'boolean' ? r[key] as boolean : DEFAULTS[key]);
  return {
    sfx: bool('sfx'),
    music: bool('music'),
    vibration: bool('vibration'),
    reduceMotion: bool('reduceMotion'),
    graphics: isGraphicsSetting(r.graphics) ? r.graphics : DEFAULTS.graphics,
    sky: SKY_MODES.includes(r.sky as SkyMode) ? r.sky as SkyMode : DEFAULTS.sky,
    screenMode: SCREEN_MODES.includes(r.screenMode as ScreenModeSetting) ? r.screenMode as ScreenModeSetting : DEFAULTS.screenMode,
  };
}
let current: Prefs = DEFAULTS;
const listeners = new Set<(p: Prefs) => void>();
let loaded = false;

async function load() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) current = sanitize(JSON.parse(raw));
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
