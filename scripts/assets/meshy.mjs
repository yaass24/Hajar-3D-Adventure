// Generates HAJAR hero assets with the Meshy API (https://docs.meshy.ai) and optimizes them as GLB.
//
//   MESHY_API_KEY=... node scripts/assets/meshy.mjs [slot ...]
//
// Runs only when MESHY_API_KEY is set (CI secret). It spends Meshy credits on the owner's account,
// so every finished asset is kept in assets/hero/ and is never regenerated unless its GLB is
// deleted. Task ids and prompts are recorded in assets/hero/meshy-tasks.json for licensing records.
//
// Licence note: under Meshy's terms, assets made on a paid plan belong to the account owner;
// assets made on the free plan are CC BY 4.0 (attribution to Meshy). Record the plan used in
// ASSET_LICENSES.md.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const KEY = process.env.MESHY_API_KEY;
if (!KEY) { console.log('[meshy] MESHY_API_KEY not set; skipping generation.'); process.exit(0); }

const API = 'https://api.meshy.ai/openapi';
const OUT = 'assets/hero';
const LOG = `${OUT}/meshy-tasks.json`;
const H = { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };
const log = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : {};

const PALM_STYLE = 'stylized realism, realistic proportions and materials, clean silhouette, game-ready asset, isolated, no ground plane, no pot, no base';
export const JOBS = {
  date_palm_a: {
    kind: 'text', polycount: 14000,
    prompt: `A mature Arabian date palm tree (Phoenix dactylifera) from the Al-Ahsa oasis in eastern Saudi Arabia. Single straight slender trunk about 4 meters tall covered in a regular diamond pattern of cut frond bases, fibrous collar under the crown, dense crown of about 30 long arching grey-green pinnate fronds with stiff narrow leaflets, a few dry brown lower fronds, three heavy hanging bunches of amber-brown Khalas dates on orange stalks below the crown. ${PALM_STYLE}`,
  },
  date_palm_b: {
    kind: 'text', polycount: 12000,
    prompt: `A young Arabian date palm tree (Phoenix dactylifera) in a farm in Al-Ahsa, Saudi Arabia. Short thick trunk about 2.5 meters tall with a diamond pattern of cut frond bases, full rounded crown of about 25 arching grey-green pinnate fronds with stiff narrow leaflets, no fruit. ${PALM_STYLE}`,
  },
  date_cluster: {
    kind: 'text', polycount: 4000,
    prompt: `A single hanging bunch of ripe Khalas dates from Al-Ahsa: a curved orange-yellow fruit stalk with many thin strands carrying about 80 glossy amber-brown oval dates, realistic, game-ready asset, isolated, no background`,
  },
  saud: {
    kind: 'image', image: 'assets/images/characters/saud.png', polycount: 16000, rig: true, height: 1.25,
    texturePrompt: 'Keep the exact character design, face, colors and traditional Saudi clothing from the reference image; stylized realism; game character',
  },
  nakhool: {
    kind: 'image', image: 'assets/images/characters/nakhool.png', polycount: 14000, rig: true, height: 1.1,
    texturePrompt: 'Keep the exact character design, colors and details from the reference image; stylized realism; game character',
  },
};

async function call(method, url, body) {
  const r = await fetch(`${API}${url}`, { method, headers: H, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${url} -> ${r.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : {};
}
async function wait(url, label) {
  const started = Date.now();
  for (;;) {
    const t = await call('GET', url);
    if (t.status === 'SUCCEEDED') return t;
    if (t.status === 'FAILED' || t.status === 'CANCELED') throw new Error(`${label} ${t.status}: ${JSON.stringify(t.task_error)}`);
    if (Date.now() - started > 40 * 60 * 1000) throw new Error(`${label} timed out`);
    await new Promise(res => setTimeout(res, 10000));
  }
}
async function download(url, file) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`download ${r.status}`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
}
function optimize(src, out) {
  execFileSync('npx', ['--yes', '@gltf-transform/cli@4', 'optimize', src, out, '--compress', 'meshopt', '--texture-compress', 'webp', '--texture-size', '1024'], { stdio: 'inherit' });
}
const save = () => fs.writeFileSync(LOG, JSON.stringify(log, null, 2));

async function run(slot) {
  const job = JOBS[slot];
  const out = `${OUT}/${slot}.glb`;
  if (fs.existsSync(out)) { console.log(`[meshy] ${slot}: exists, skipped`); return; }
  const rec = (log[slot] ??= { slot, createdAt: new Date().toISOString(), prompt: job.prompt ?? job.texturePrompt, source: job.image ?? null });
  let task;
  if (job.kind === 'text') {
    rec.previewId ??= (await call('POST', '/v2/text-to-3d', { mode: 'preview', prompt: job.prompt, ai_model: 'latest', should_remesh: true, topology: 'triangle', target_polycount: job.polycount, target_formats: ['glb'] })).result;
    save();
    await wait(`/v2/text-to-3d/${rec.previewId}`, `${slot} preview`);
    rec.refineId ??= (await call('POST', '/v2/text-to-3d', { mode: 'refine', preview_task_id: rec.previewId, enable_pbr: true, target_formats: ['glb'] })).result;
    save();
    task = await wait(`/v2/text-to-3d/${rec.refineId}`, `${slot} refine`);
  } else {
    const data = `data:image/png;base64,${fs.readFileSync(job.image).toString('base64')}`;
    rec.imageTaskId ??= (await call('POST', '/v1/image-to-3d', { image_url: data, ai_model: 'latest', should_texture: true, enable_pbr: true, texture_prompt: job.texturePrompt, should_remesh: true, topology: 'triangle', target_polycount: job.polycount, pose_mode: 'a-pose', target_formats: ['glb'] })).result;
    save();
    task = await wait(`/v1/image-to-3d/${rec.imageTaskId}`, `${slot} image-to-3d`);
  }
  rec.consumedCredits = (rec.consumedCredits ?? 0) + (task.consumed_credits ?? 0);
  const raw = `/tmp/meshy/${slot}.raw.glb`;
  await download(task.model_urls.glb, raw);
  if (job.rig) {
    try {
      rec.rigId ??= (await call('POST', '/v1/rigging', { input_task_id: rec.imageTaskId, height_meters: job.height, skeleton_template: 'mixamo' })).result;
      save();
      const rig = await wait(`/v1/rigging/${rec.rigId}`, `${slot} rigging`);
      const r = rig.result ?? rig;
      await download(r.rigged_character_glb_url, raw);
      if (r.basic_animations?.walking_glb_url) {
        await download(r.basic_animations.walking_glb_url, `/tmp/meshy/${slot}_walk.raw.glb`);
        optimize(`/tmp/meshy/${slot}_walk.raw.glb`, `${OUT}/${slot}_walk.glb`);
      }
      rec.rigged = true;
    } catch (e) {
      rec.rigError = String(e).slice(0, 300);
      console.warn(`[meshy] ${slot}: rigging failed, keeping the static model: ${rec.rigError}`);
    }
  }
  optimize(raw, out);
  rec.finishedAt = new Date().toISOString();
  save();
  console.log(`[meshy] ${slot}: done`);
}

fs.mkdirSync(OUT, { recursive: true });
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(JOBS);
const results = await Promise.allSettled(wanted.map(run));
results.forEach((r, i) => { if (r.status === 'rejected') { console.error(`[meshy] ${wanted[i]} failed: ${r.reason}`); (log[wanted[i]] ??= {}).error = String(r.reason).slice(0, 400); } });
save();

// Regenerate the bundling index from what exists on disk.
const present = fs.readdirSync(OUT).filter(f => f.endsWith('.glb')).map(f => f.replace(/\.glb$/, ''));
const lines = ['// Generated by scripts/assets/meshy.mjs / scripts/assets/import-hero.mjs. Do not edit by hand.', "import type { HeroAssets } from '@/components/assets/assetTypes';", '', 'export const HERO_ASSETS: HeroAssets = {'];
for (const slot of present) lines.push(`  ${slot}: require('./${slot}.glb'),`);
lines.push('};', '');
fs.writeFileSync(`${OUT}/index.ts`, lines.join('\n'));
