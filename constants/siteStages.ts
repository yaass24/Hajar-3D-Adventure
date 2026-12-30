/**
 * Stages rebuilt on the environments pack (environments/src/sites): the site is the whole stage,
 * its own walls are the collision, its own people stand where the stage's NPC stood, and each
 * game mission is placed on one of the site's mission spots. Remove a stage from SITE_STAGES to get
 * its original environment back unchanged. Positions are three.js x/z of the site as built with the
 * bundled (placeholder) map data (tools/site-positions.mjs prints them).
 */
import type { WorldKey } from './adventure3dLayout';

export interface SiteStageSpec {
  /** environments pack id */
  site: string;
  start: { x: number; z: number; yaw: number };
  /** game mission id -> where it is in the site */
  nodes: Record<string, { x: number; z: number }>;
  /** walkable box around the site */
  roam: { x0: number; x1: number; z0: number; z1: number };
  /** where the old souq entrance board stands (three x/z), facing rot */
  souqSign?: { x: number; z: number; rot: number };
}

export const SITE_STAGES: Partial<Record<WorldKey, SiteStageSpec>> = {
  qarah: {
    site: 'qarah', start: { x: 2, z: 440, yaw: -3.105 },
    // up the canyon: rock samples at the pillar with a cap, the cave thermometer at the cave mouth, the map overlook at the carving
    nodes: { light: { x: -10, z: 334 }, echo: { x: 1, z: 229 }, shadow: { x: -4, z: 140.5 } },
    roam: { x0: -70, x1: 70, z0: 100, z1: 480 },
  },
  market: {
    site: 'qaisariya', start: { x: -34, z: 36, yaw: 2.356 },
    // the quest shops are date, date-paste and date-syrup shops in the two covered corridors, then the bisht shop and packaging
    nodes: { dates: { x: -8, z: 10.7 }, paste: { x: -8, z: 16.1 }, syrup: { x: 5, z: 5.4 }, bisht: { x: 5, z: 11 }, packaging: { x: 5, z: 21 } },
    roam: { x0: -60, x1: 30, z0: -140, z1: 140 },
    // the old stage's «سوق القيصرية» entrance board, beside the way in from the start
    souqSign: { x: -30.4, z: 28.2, rot: -0.785 },
  },
  factory: {
    site: 'factory', start: { x: -19, z: -0.8, yaw: 1.571 },
    // the hall's own line: washing tank, then the press (extraction), the sorting belt (filtering), the cooking tank (concentrating), packing
    nodes: { wash: { x: -10.6, z: -0.2 }, extract: { x: 11.4, z: -0.2 }, filter: { x: 0.4, z: -0.2 }, concentrate: { x: 14.6, z: -1.4 }, fill: { x: 22.4, z: -0.2 } },
    roam: { x0: -29, x1: 29, z0: -11, z1: 11 },
  },
  exhibition: {
    site: 'expo', start: { x: 0, z: 15, yaw: Math.PI },
    // the Hajar booth in the middle of the hall; three visitors wait in the aisle in front of it
    nodes: { booth: { x: 0, z: -0.6 }, visitor0: { x: -6, z: 3 }, visitor1: { x: 6, z: 3 }, visitor2: { x: 0, z: 9 } },
    roam: { x0: -27, x1: 27, z0: -19, z1: 19 },
  },
  jawatha: {
    site: 'jawatha', start: { x: 3, z: 32, yaw: -3.105 },
    // the guide at the gate in the low stone wall; every reading point stays outside the mosque itself
    nodes: { guide: { x: 6.6, z: 21 }, info1: { x: 48, z: 13 }, info2: { x: 3, z: 20.5 }, info3: { x: 10, z: 13 }, timeline: { x: 66, z: 8.4 } },
    roam: { x0: -60, x1: 90, z0: -50, z1: 50 },
  },
  harah: {
    site: 'ain-alharrah', start: { x: 0, z: 30, yaw: Math.PI },
    nodes: { farmer: { x: 28, z: -3.9 }, spring: { x: 0, z: 15.2 }, rivers: { x: 14.5, z: 12.5 }, water: { x: 23, z: 3 } },
    roam: { x0: -70, x1: 70, z0: -70, z1: 60 },
  },
  farms: {
    site: 'farms', start: { x: 0, z: 26, yaw: -2.856 },
    nodes: { farmer: { x: 14, z: -5 }, roses: { x: -6, z: 13 }, lemon: { x: 7.2, z: -12.4 }, rice: { x: -11.2, z: -9 }, jameed: { x: 14.8, z: 20 } },
    roam: { x0: -70, x1: 70, z0: -50, z1: 50 },
  },
  asfar: {
    site: 'asfar', start: { x: -0.39, z: 219.78, yaw: -2.84 },
    // the guide waits on the watching hill beside the binoculars
    nodes: { guide: { x: -7.48, z: 202.94 }, reserve: { x: -0.39, z: 213.5 }, drain: { x: 4.72, z: 180.82 }, birds: { x: -4.84, z: 201.49 } },
    roam: { x0: -150, x1: 150, z0: 100, z1: 300 },
  },
};

export const isSiteStage = (stage: string): stage is WorldKey => stage in SITE_STAGES;
