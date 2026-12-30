// سجل المواقع الإحدى عشرة بترتيب اللعبة
import * as oasis from './oasis.js'; import * as qarah from './qarah.js'; import * as qasr from './qasrIbrahim.js'; import * as qais from './qaisariya.js'; import * as jaw from './jawatha.js'; import * as ain from './ain.js'; import * as farms from './farms.js'; import * as asfar from './asfar.js'; import * as factory from './factory.js'; import * as uqair from './uqair.js'; import * as expo from './expo.js';
export const ATTRIBUTION = '© OpenStreetMap contributors';
export const SITES = [[oasis, oasis.buildOasis], [qarah, qarah.buildQarah], [qasr, qasr.buildQasrIbrahim], [qais, qais.buildQaisariya], [jaw, jaw.buildJawatha], [ain, ain.buildAin], [farms, farms.buildFarms], [asfar, asfar.buildAsfar], [factory, factory.buildFactory], [uqair, uqair.buildUqair], [expo, expo.buildExpo]].map(([m, build]) => ({ ...m.SITE, sources: m.SOURCES, dimensions: m.DIMENSIONS, build }));
/** id أو رقم الترتيب 1-11. options: { data, quality, createCharacter } */
export function createSite(id, options = {}) { const s = SITES.find((x) => x.id === id || x.order === id); if (!s) throw new Error('موقع غير معروف: ' + id); return s.build(options); }
