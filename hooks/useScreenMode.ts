import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { readPad } from '@/constants/gamepadMap';
import { usePrefs } from '@/constants/prefs';

/** True while a controller is connected. Browsers only reveal one after its first button press. */
export function usePadConnected() {
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const check = () => setConnected(!!readPad());
    check();
    window.addEventListener('gamepadconnected', check);
    window.addEventListener('gamepaddisconnected', check);
    // Some browsers skip the events when the pad was already awake before the page opened.
    const timer = setInterval(check, 1000);
    return () => { window.removeEventListener('gamepadconnected', check); window.removeEventListener('gamepaddisconnected', check); clearInterval(timer); };
  }, []);
  return connected;
}

/** Whether laptops should show the PlayStation layout: the player's choice, or the controller when set to auto. */
export function useScreenMode() {
  const [prefs, update] = usePrefs();
  const pad = usePadConnected();
  const playstation = prefs.screenMode === 'playstation' || (prefs.screenMode === 'auto' && pad);
  return { playstation, pad, setting: prefs.screenMode, setMode: (screenMode: typeof prefs.screenMode) => update({ screenMode }) };
}

/** A finger-first device (iPad, phone), as opposed to a laptop with a mouse. */
export function useTouchFirst() {
  const [touch, setTouch] = useState(Platform.OS !== 'web');
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.matchMedia) return;
    const q = window.matchMedia('(pointer: coarse)');
    const apply = () => setTouch(q.matches);
    apply();
    q.addEventListener?.('change', apply);
    return () => q.removeEventListener?.('change', apply);
  }, []);
  return touch;
}
