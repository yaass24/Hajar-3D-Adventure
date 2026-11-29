import { useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { getPrefs, subscribePrefs, usePrefs } from '@/constants/prefs';
import { DeviceHints, GraphicsProfile, GraphicsSetting, resolveGraphics } from '@/constants/graphicsQuality';

/** What this device reports. Read once: none of it changes during a session. */
let hints: DeviceHints | null = null;
export function deviceHints(): DeviceHints {
  if (hints) return hints;
  const web = Platform.OS === 'web' && typeof window !== 'undefined';
  const nav = (typeof navigator !== 'undefined' ? navigator : undefined) as (Navigator & { deviceMemory?: number }) | undefined;
  hints = {
    native: Platform.OS !== 'web',
    coarsePointer: web && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches,
    cores: web && typeof nav?.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : undefined,
    memoryGB: web && typeof nav?.deviceMemory === 'number' ? nav.deviceMemory : undefined,
  };
  return hints;
}

/*
 * Governor downgrades are shared by every canvas for the rest of the session, so walking from one
 * stage to the next does not start over at a tier that already proved too heavy. Choosing a quality
 * by hand in the settings clears them.
 */
let downgrades = 0;
let lastSetting: GraphicsSetting = getPrefs().graphics;
const listeners = new Set<() => void>();
subscribePrefs(p => {
  if (p.graphics !== lastSetting) { lastSetting = p.graphics; downgrades = 0; listeners.forEach(l => l()); }
});

export function graphicsDowngrades() { return downgrades; }

/** Called by the frame-rate governor inside a canvas. Only affects the Auto setting. */
export function reportSlowFrames() {
  if (getPrefs().graphics !== 'auto') return;
  downgrades += 1;
  listeners.forEach(l => l());
}

/** Current graphics profile; re-renders when the setting or an Auto downgrade changes it. */
export function useGraphics(): GraphicsProfile {
  const [prefs] = usePrefs();
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const l = () => setVersion(v => v + 1);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  return useMemo(() => resolveGraphics(prefs.graphics, deviceHints(), downgrades), [prefs.graphics, version]);
}

/** Non-React read, for code that runs inside the frame loop. */
export function currentGraphics(): GraphicsProfile {
  return resolveGraphics(getPrefs().graphics, deviceHints(), downgrades);
}
