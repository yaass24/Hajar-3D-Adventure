import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * The playable explorer and outfit. Only the game's existing explorers are offered — Saud and the girl
 * explorer (assets/images/characters/girl.png) — in Hasawi clothing already used in the game.
 */
export type HeroKey = 'saud' | 'girl';
export type OutfitKey = 'stage' | 'ghutra' | 'shemagh' | 'bisht' | 'abaya' | 'abayaGold';
export interface HeroChoice { hero: HeroKey; outfit: OutfitKey }

export const HEROES: { key: HeroKey; name: string; note: string }[] = [
  { key: 'saud', name: 'سعود', note: 'المستكشف الأساسي' },
  { key: 'girl', name: 'المستكشفة', note: 'بالعباية والشيلة' },
];
export const OUTFITS: Record<HeroKey, { key: OutfitKey; name: string }[]> = {
  saud: [
    { key: 'stage', name: 'حسب المرحلة (الأصلي)' },
    { key: 'ghutra', name: 'ثوب وغترة بيضاء' },
    { key: 'shemagh', name: 'ثوب وشماغ أحمر' },
    { key: 'bisht', name: 'ثوب وبشت' },
  ],
  girl: [
    { key: 'abaya', name: 'عباية سوداء وشيلة' },
    { key: 'abayaGold', name: 'عباية بتطريز ذهبي وشيلة' },
  ],
};
export const DEFAULT_HERO: HeroChoice = { hero: 'saud', outfit: 'stage' };
export const validHero = (h: unknown, o: unknown): HeroChoice => {
  const hero: HeroKey = h === 'girl' ? 'girl' : 'saud';
  const outfit = OUTFITS[hero].some(x => x.key === o) ? (o as OutfitKey) : OUTFITS[hero][0].key;
  return { hero, outfit };
};

const KEY = 'hajar-hero-v1';
let current: HeroChoice = DEFAULT_HERO;
const listeners = new Set<(c: HeroChoice) => void>();
let loaded = false;
async function load() {
  if (loaded) return; loaded = true;
  try { const raw = await AsyncStorage.getItem(KEY); if (raw) { const p = JSON.parse(raw); current = validHero(p.hero, p.outfit); listeners.forEach(l => l(current)); } } catch { /* first run */ }
}
export function getHero() { return current; }
/** The saved choice, after it has been read from storage. */
export async function heroReady(): Promise<HeroChoice> { await load(); return current; }
export function setHero(c: HeroChoice) {
  current = validHero(c.hero, c.outfit);
  listeners.forEach(l => l(current));
  AsyncStorage.setItem(KEY, JSON.stringify(current)).catch(() => {});
}
/** The saved choice, kept in sync everywhere it is shown. */
export function useHero(): HeroChoice {
  const [c, set] = useState(current);
  useEffect(() => { listeners.add(set); load(); set(current); return () => { listeners.delete(set); }; }, []);
  return c;
}
