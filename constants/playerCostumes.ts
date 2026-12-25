import type { StageKey } from './content';

export type PlayerCostumeKey = 'farmer' | 'explorer' | 'formal' | 'merchant' | 'worker' | 'sailor' | 'nakhuda';
export type PlayerLevelKey = StageKey;
export type HeadwearStyle = 'light-drape' | 'farmer-shemagh' | 'ghutra' | 'kufi' | 'crochet-cap';
export type GarmentStyle = 'thobe' | 'agricultural' | 'workwear' | 'shirt';
export type FootwearStyle = 'traditional-sandals' | 'closed-work';

export interface PlayerCostumeConfig {
  fabricColor: string;
  headwear: HeadwearStyle;
  headwearColor: string;
  garmentStyle?: GarmentStyle;
  footwear?: FootwearStyle;
  agal: boolean;
  bisht: boolean;
  beltColor?: string;
  vestColor?: string;
  apronColor?: string;
  lowerWrap?: 'izar';
  waistWrap?: 'red-checkered' | 'blue-checkered';
  shoulderCloth?: 'blue-striped';
  shortSleeves?: boolean;
}

/** Stage-to-costume mapping follows stage identity, not display order; costumes are not saved. */
export const STAGE_COSTUMES: Readonly<Record<StageKey, PlayerCostumeKey>> = {
  oasis: 'farmer',
  qarah: 'explorer',
  palace: 'formal',
  market: 'merchant',
  uqair: 'sailor',
  factory: 'worker',
  exhibition: 'formal',
  jawatha: 'formal',
  harah: 'farmer',
  farms: 'farmer',
  asfar: 'formal',
};

/** When the player is shown outside a level, use the formal heritage outfit. */
export const MAIN_MENU_COSTUME: PlayerCostumeKey = 'formal';

export const PLAYER_COSTUMES: Readonly<Record<PlayerCostumeKey, PlayerCostumeConfig>> = {
  farmer: {
    fabricColor: '#EAE1D0', headwear: 'farmer-shemagh', headwearColor: '#F0E9DC',
    garmentStyle: 'agricultural', footwear: 'traditional-sandals',
    agal: false, bisht: false, lowerWrap: 'izar',
  },
  explorer: {
    fabricColor: '#D9C8A8', headwear: 'light-drape', headwearColor: '#E6D9C1',
    agal: false, bisht: false, beltColor: '#725338',
  },
  formal: {
    fabricColor: '#F7F7F4', headwear: 'ghutra', headwearColor: '#FBFBF9',
    agal: true, bisht: true,
  },
  merchant: {
    fabricColor: '#F6F1E6', headwear: 'ghutra', headwearColor: '#FBF8F0',
    agal: true, bisht: false, vestColor: '#79583E',
  },
  worker: {
    fabricColor: '#E9DFCD', headwear: 'kufi', headwearColor: '#F4EFE5',
    garmentStyle: 'workwear', footwear: 'closed-work',
    agal: false, bisht: false, apronColor: '#B7AD9C',
  },
  sailor: {
    fabricColor: '#F7F3EA', headwear: 'crochet-cap', headwearColor: '#FBF8F0',
    garmentStyle: 'shirt', footwear: 'traditional-sandals',
    agal: false, bisht: false, waistWrap: 'red-checkered', shortSleeves: true,
  },
  nakhuda: {
    fabricColor: '#F7F3EA', headwear: 'crochet-cap', headwearColor: '#FBF8F0',
    garmentStyle: 'shirt', footwear: 'traditional-sandals',
    agal: false, bisht: false, waistWrap: 'blue-checkered', shoulderCloth: 'blue-striped',
  },
};

export function costumeForLevel(level: PlayerLevelKey): PlayerCostumeKey {
  return STAGE_COSTUMES[level];
}
