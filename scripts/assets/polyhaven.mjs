// Downloads CC0 assets from Poly Haven (https://polyhaven.com, public API at api.polyhaven.com),
// optimizes them for real-time use and writes them into assets/environment/.
//
//   node scripts/assets/polyhaven.mjs            (needs internet; runs in CI)
//
// Output:
//   assets/environment/models/<slot>.glb        meshopt-compressed GLB, WebP textures, decimated
//   assets/environment/textures/<slot>/{albedo,normal,rough}.jpg
//   assets/environment/hdri/<slot>.hdr
//   assets/environment/manifest.json            every asset: Poly Haven id, name, authors, licence, files
//   assets/environment/index.ts                 generated require() map used by the game
//
// Poly Haven assets are CC0. Their API terms ask apps built on the *live API* for a "Powered by
// Poly Haven" credit; this script only downloads files once at build time, and the credit is kept
// in ASSET_LICENSES.md / THIRD_PARTY_NOTICES.md anyway.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const API = 'https://api.polyhaven.com';
const OUT = 'assets/environment';
const TMP = '/tmp/polyhaven';
const UA = { 'User-Agent': 'hajar-asset-pipeline/1.0 (build-time download)' };
/** Bump to make CI re-fetch everything (e.g. after changing resolutions). */
export const PIPELINE_VERSION = 2;

/**
 * Slots the oasis needs. `prefer` ids are tried first; if none exists, the best match by name / tag
 * terms within `categories` is used. Everything chosen is logged in the manifest for review.
 */
const SLOTS = [
  { slot: 'sky_day', type: 'hdris', res: '2k', prefer: ['kloofendal_48d_partly_cloudy_puresky', 'kloofendal_43d_clear_puresky', 'qwantani_puresky', 'kloppenheim_06_puresky'], terms: ['puresky', 'clear', 'sunny'], categories: ['skies'] },
  { slot: 'ground_sand', type: 'textures', res: '2k', prefer: ['aerial_beach_01', 'coast_sand_01', 'sand_01'], terms: ['sand', 'desert', 'dune'] },
  { slot: 'ground_soil', type: 'textures', res: '1k', prefer: ['brown_mud_02', 'dry_ground_01', 'brown_mud', 'forrest_ground_01'], terms: ['mud', 'soil', 'dirt', 'ground'] },
  { slot: 'ground_path', type: 'textures', res: '1k', prefer: ['gravelly_sand', 'dirt', 'dry_riverbed_rock'], terms: ['gravel', 'dirt', 'path'] },
  { slot: 'wall_plaster', type: 'textures', res: '1k', prefer: ['beige_wall_001', 'plastered_wall_02', 'yellow_plaster', 'clay_plaster'], terms: ['plaster', 'stucco', 'clay wall'] },
  { slot: 'wood_weathered', type: 'textures', res: '1k', prefer: ['weathered_planks', 'wood_planks_grey', 'old_planks_02', 'brown_planks_03'], terms: ['planks', 'weathered wood'] },
  { slot: 'rock_large', type: 'models', res: '2k', prefer: ['namaqualand_boulder_05', 'namaqualand_boulder_03', 'boulder_01'], terms: ['boulder'], simplify: 0.08 },
  { slot: 'rock_small', type: 'models', res: '1k', prefer: ['namaqualand_rocks_01', 'sand_rocks_small_01', 'rock_moss_set_01'], terms: ['rocks'], simplify: 0.15 },
  { slot: 'shrub', type: 'models', res: '1k', prefer: ['searsia_lucida', 'wild_rooibos_bush', 'shrub_01'], terms: ['bush', 'shrub'], simplify: 0.25 },
  { slot: 'grass', type: 'models', res: '1k', prefer: ['grass_medium_01', 'grass_medium_02'], terms: ['grass'], simplify: 0.4 },
  { slot: 'crate', type: 'models', res: '1k', prefer: ['wooden_crate_01', 'wooden_crate_02'], terms: ['crate'], simplify: 0.5 },
];

async function json(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}
async function download(url, file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  return file;
}

function pick(slot, list) {
  for (const id of slot.prefer) if (list[id]) return id;
  const scored = Object.entries(list).map(([id, a]) => {
    const hay = `${id} ${a.name} ${(a.tags ?? []).join(' ')} ${(a.categories ?? []).join(' ')}`.toLowerCase();
    const inCat = !slot.categories || slot.categories.some(c => (a.categories ?? []).includes(c));
    const score = slot.terms.reduce((s, t) => s + (hay.includes(t) ? 1 : 0), 0) + (inCat ? 0.5 : 0) + Math.min(1, (a.download_count ?? 0) / 1e5);
    return { id, score };
  }).filter(x => x.score >= 1.5).sort((a, b) => b.score - a.score);
  return scored[0]?.id ?? null;
}

const gltfTransform = (...args) => execFileSync('npx', ['--yes', '@gltf-transform/cli@4', ...args], { stdio: 'inherit' });

const manifest = { version: PIPELINE_VERSION, generatedAt: new Date().toISOString(), source: 'Poly Haven (polyhaven.com), CC0 1.0', assets: [] };
const lists = {};
for (const type of ['hdris', 'textures', 'models']) lists[type] = await json(`${API}/assets?t=${type}`);
fs.mkdirSync(TMP, { recursive: true });
fs.rmSync(OUT + '/textures', { recursive: true, force: true });
fs.writeFileSync(`${TMP}/catalogue-sizes.json`, JSON.stringify(Object.fromEntries(Object.entries(lists).map(([k, v]) => [k, Object.keys(v).length]))));

for (const slot of SLOTS) {
  const id = pick(slot, lists[slot.type]);
  if (!id) { console.warn(`[polyhaven] no match for ${slot.slot}`); manifest.assets.push({ slot: slot.slot, missing: true }); continue; }
  const info = lists[slot.type][id];
  const files = await json(`${API}/files/${id}`);
  const entry = { slot: slot.slot, type: slot.type, polyhavenId: id, name: info.name, authors: Object.keys(info.authors ?? {}), license: 'CC0 1.0', url: `https://polyhaven.com/a/${id}`, files: [] };
  try {
    if (slot.type === 'hdris') {
      const f = files.hdri?.[slot.res]?.hdr ?? files.hdri?.['1k']?.hdr;
      const out = `${OUT}/hdri/${slot.slot}.hdr`;
      await download(f.url, out); entry.files.push(out);
    } else if (slot.type === 'textures') {
      const map = { albedo: ['Diffuse', 'diff'], normal: ['nor_gl', 'Normal'], rough: ['Rough', 'rough'] };
      for (const [kind, keys] of Object.entries(map)) {
        const key = keys.find(k => files[k]);
        const f = key && (files[key][slot.res]?.jpg ?? files[key]['1k']?.jpg ?? files[key][slot.res]?.png);
        if (!f) continue;
        const out = `${OUT}/textures/${slot.slot}/${kind}.jpg`;
        await download(f.url, out); entry.files.push(out);
      }
    } else {
      const g = files.gltf?.[slot.res]?.gltf ?? files.gltf?.['1k']?.gltf;
      const dir = `${TMP}/${id}`;
      const src = await download(g.url, `${dir}/${path.basename(new URL(g.url).pathname)}`);
      for (const [rel, inc] of Object.entries(g.include ?? {})) await download(inc.url, `${dir}/${rel}`);
      const out = `${OUT}/models/${slot.slot}.glb`;
      fs.mkdirSync(path.dirname(out), { recursive: true });
      const opt = ['optimize', src, out, '--compress', 'meshopt', '--texture-compress', 'webp', '--texture-size', '1024'];
      if (slot.simplify) opt.push('--simplify', 'true', '--simplify-ratio', String(slot.simplify), '--simplify-error', '0.002');
      gltfTransform(...opt);
      entry.files.push(out);
      entry.sourceTriangles = info.polycount ?? null;
    }
    entry.bytes = entry.files.reduce((n, f) => n + fs.statSync(f).size, 0);
  } catch (e) {
    entry.error = String(e).slice(0, 300);
  }
  manifest.assets.push(entry);
  console.log(`[polyhaven] ${slot.slot} <- ${id} (${entry.files.length} files${entry.error ? ', ERROR ' + entry.error : ''})`);
}

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(`${OUT}/manifest.json`, JSON.stringify(manifest, null, 2));

// Generated module so Metro bundles exactly the files that exist.
const lines = ['// Generated by scripts/assets/polyhaven.mjs. Do not edit by hand.', "import type { EnvironmentAssets } from '@/components/assets/assetTypes';", '', 'export const ENVIRONMENT_ASSETS: EnvironmentAssets = {'];
for (const a of manifest.assets) {
  if (!a.files?.length || a.error) continue;
  if (a.type === 'textures') {
    const parts = a.files.map(f => `${path.basename(f, '.jpg')}: require('./textures/${a.slot}/${path.basename(f)}')`);
    lines.push(`  ${a.slot}: { ${parts.join(', ')} },`);
  } else lines.push(`  ${a.slot}: require('./${a.type === 'hdris' ? 'hdri' : 'models'}/${a.slot}.${a.type === 'hdris' ? 'hdr' : 'glb'}'),`);
}
lines.push('};', '');
fs.writeFileSync(`${OUT}/index.ts`, lines.join('\n'));
console.log('[polyhaven] done');
