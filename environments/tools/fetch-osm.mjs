#!/usr/bin/env node
// يحمّل بيانات كل موقع مرة واحدة ويحفظها في data/. الاستخدام: node tools/fetch-osm.mjs [id] [--force]
import { writeFile, readFile } from 'node:fs/promises';
import { SITES } from '../src/sites/index.js';
import { normalize } from './osm-normalize.mjs';
const args = process.argv.slice(2), force = args.includes('--force'), only = args.find((a) => !a.startsWith('--')), API = process.env.OVERPASS_URL || 'https://overpass-api.de/api/interpreter', wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function ask(query) { for (let i = 0; i < 4; i++) { const r = await fetch(API, { method: 'POST', headers: { 'User-Agent': 'hajar-environments/0.1 (educational game)' }, body: new URLSearchParams({ data: query }) }); if (r.ok) { const j = await r.json(); if (/error/i.test(j.remark || '')) throw new Error(j.remark); return j; } if (![429, 504].includes(r.status)) throw new Error('HTTP ' + r.status); console.log('  الخادم مشغول، إعادة بعد', 15 * (i + 1), 'ثانية'); await wait(15000 * (i + 1)); } throw new Error('الخادم ما استجاب'); }
let failed = 0;
for (const s of SITES) {
  if (s.indoor || (only && s.id !== only)) continue; if (s.id === 'farms') s.lat ??= null;
  if (s.lat == null) { if (s.find) { try { const j = await ask(`[out:json][timeout:60];nwr[name~"${s.find}"](25.25,49.45,25.70,49.90);out center tags;`); console.log(`${s.name}: ${j.elements.length} نتيجة. تأكد منها واكتب الإحداثيات في src/sites/index.js`); for (const e of j.elements) console.log('  ', e.tags.name, e.lat ?? e.center.lat, e.lon ?? e.center.lon, `https://www.openstreetmap.org/${e.type}/${e.id}`); } catch (e) { failed++; console.error(s.name, e.message); } await wait(3000); } else console.log(`${s.name}: بلا إحداثيات، تخطّيته`); continue; }
  const file = new URL(`../data/${s.id}.json`, import.meta.url);
  try { if (!force && !JSON.parse(await readFile(file, 'utf8')).meta.placeholder) { console.log(`${s.name}: محفوظ من قبل`); continue; } } catch { /* أول مرة */ }
  const dy = s.radius / 110574, dx = s.radius / (111320 * Math.cos((s.lat * Math.PI) / 180)), box = [s.lat - dy, s.lon - dx, s.lat + dy, s.lon + dx].map((v) => v.toFixed(6)).join(',');
  try { const d = normalize(await ask(`[out:json][timeout:90][bbox:${box}];(way[building];relation[building];way[highway];way[waterway];way[natural=water];relation[natural=water];way[landuse~"^(farmland|orchard|grass|meadow|farmyard|recreation_ground)$"];way[leisure~"^(park|garden)$"];way[historic];way[tourism];way[barrier~"^(wall|city_wall)$"];node[natural=tree];node[name][~"^(shop|amenity|historic|tourism)$"~"."];);out geom;`), s); await writeFile(file, JSON.stringify(d)); console.log(`${s.name}: ${d.buildings.length} مبنى، ${d.roads.length} شارع، ${d.green.length} مزرعة/حديقة`); } catch (e) { failed++; console.error(`${s.name}: فشل، ${e.message}`); }
  await wait(3000);
}
process.exit(failed ? 1 : 0);
