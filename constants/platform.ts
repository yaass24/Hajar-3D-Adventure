import { Platform } from 'react-native';

/**
 * True when the game is opened from the SIKKA77 games platform (?from=sikka77). The choice is kept for the
 * browser tab, so it holds as the player moves between screens. The platform shows the studio's own credits,
 * so the in-game copyright line is left out there; everything else is the same live game.
 */
export function onSikka(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  try {
    const from = new URLSearchParams(window.location.search).get('from');
    if (from === 'sikka77') window.sessionStorage.setItem('hajar-from', 'sikka77');
    return window.sessionStorage.getItem('hajar-from') === 'sikka77';
  } catch { return false; }
}
