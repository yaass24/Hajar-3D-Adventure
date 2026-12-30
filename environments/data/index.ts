// Bundled map data per site (placeholders until fetch:osm is run). Indoor sites and Ain al-Harrah have none.
import oasis from './oasis.json';
import qarah from './qarah.json';
import qasr from './qasr-ibrahim.json';
import qaisariya from './qaisariya.json';
import jawatha from './jawatha.json';
import farms from './farms.json';
import asfar from './asfar.json';
import uqair from './uqair.json';
export const SITE_DATA: Record<string, object | null> = {
  oasis, qarah, 'qasr-ibrahim': qasr, qaisariya, jawatha, farms, asfar, uqair,
  'ain-alharrah': null, factory: null, expo: null,
};
