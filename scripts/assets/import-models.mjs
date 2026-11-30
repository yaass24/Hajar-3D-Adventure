// Central asset library importer (replaces import-hero.mjs).
//
// 1. Put a delivered model in assets/incoming/ named by its inventory id, e.g.
//      assets/incoming/char.saud.glb   assets/incoming/oasis.palm-mature.glb
//    (.glb, .gltf with its files, .fbx or .blend; animation clips as <id>@walk.glb etc.)
// 2. node scripts/assets/import-models.mjs        (CI runs it on every build)
//
// Each file is checked against assets/inventory/assets.json, converted with Blender when it is
// FBX / BLEND, and written twice:
//   web:    assets/models/<category>/<id>.glb         meshopt + WebP textures <= 1024 px
//   native: assets/models-native/<category>/<id>.glb  KHR_mesh_quantization + PNG textures <= 1024 px
//           (Hermes has no WebAssembly for meshopt, and Expo GL decodes PNG/JPEG; see components/assets/nativeGltf.ts)
// Registries: assets/models/index.ts (web) and assets/models/index.native.ts (iOS / Android, picked by Metro).
// Nothing is approved here: approval is a manual edit of assets/inventory/approved.json. A report of triangle counts vs. budget is written to
// assets/models/import-report.json. Unknown ids are rejected (not silently added).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const IN = process.env.HAJAR_IN ?? 'assets/incoming', OUT = process.env.HAJAR_OUT ?? 'assets/models', OUT_NATIVE = process.env.HAJAR_OUT_NATIVE ?? 'assets/models-native';
const CLI = ['--yes', '@gltf-transform/cli@4'];
const inv = JSON.parse(fs.readFileSync('assets/inventory/assets.json', 'utf8'));
const byId = new Map(inv.assets.map(a => [a.id, a]));
const report = { importedAt: new Date().toISOString(), assets: [], rejected: [] };

/** Web (meshopt + WebP) and native (quantized + PNG) variants from one master file. */
function variants(src, out, outNative) {
  execFileSync('npx', [...CLI, 'optimize', src, out, '--compress', 'meshopt', '--texture-compress', 'webp', '--texture-size', '1024'], { stdio: 'inherit' });
  const tmp = `/tmp/native-${path.basename(out)}`;
  execFileSync('npx', [...CLI, 'optimize', src, tmp, '--compress', 'quantize', '--texture-compress', 'false', '--texture-size', '1024'], { stdio: 'inherit' });
  execFileSync('npx', [...CLI, 'png', tmp, outNative, '--formats', '*', '--slots', '*'], { stdio: 'inherit' });
}

const files = fs.existsSync(IN) ? fs.readdirSync(IN).filter(f => /\.(glb|gltf|fbx|blend)$/i.test(f)) : [];
for (const f of files) {
  const base = f.replace(/\.[^.]+$/, '');
  const [id, clip] = base.split('@');
  const a = byId.get(id);
  if (!a) { report.rejected.push({ file: f, reason: 'id not in assets/inventory/assets.json' }); continue; }
  let src = path.join(IN, f);
  const name = clip ? `${id}@${clip}.glb` : `${id}.glb`;
  const out = path.join(OUT, a.category, name), outNative = path.join(OUT_NATIVE, a.category, name);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.mkdirSync(path.dirname(outNative), { recursive: true });
  if (fs.existsSync(out) && fs.existsSync(outNative) && fs.statSync(out).mtimeMs > fs.statSync(src).mtimeMs) { report.assets.push({ id, clip, out, skipped: 'up to date' }); continue; }
  try {
    if (/\.(fbx|blend)$/i.test(f)) {
      const glb = `/tmp/import-${base}.glb`;
      const py = `import bpy,sys\nsrc,dst=sys.argv[-2],sys.argv[-1]\nif src.lower().endswith('.fbx'):\n    bpy.ops.wm.read_factory_settings(use_empty=True)\n    bpy.ops.import_scene.fbx(filepath=src)\nbpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_animations=True, export_apply=True)\n`;
      fs.writeFileSync('/tmp/hajar-convert.py', py);
      const args = /\.blend$/i.test(f) ? [src, '--background', '--python', '/tmp/hajar-convert.py', '--', src, glb] : ['--background', '--python', '/tmp/hajar-convert.py', '--', src, glb];
      execFileSync('blender', args, { stdio: 'inherit' });
      src = glb;
    }
    variants(src, out, outNative);
    // LODs for static models (characters keep full detail): medium 35 %, low 12 % of the triangles.
    if (!clip && a.category !== 'characters') {
      for (const [lod, ratio] of [[1, 0.35], [2, 0.12]]) {
        const simplified = `/tmp/lod${lod}-${base}.glb`;
        execFileSync('npx', [...CLI, 'simplify', src, simplified, '--ratio', String(ratio), '--error', '0.02'], { stdio: 'inherit' });
        variants(simplified, path.join(OUT, a.category, `${id}@lod${lod}.glb`), path.join(OUT_NATIVE, a.category, `${id}@lod${lod}.glb`));
      }
    }
    let triangles = null;
    try {
      const info = execFileSync('npx', [...CLI, 'inspect', out, '--format', 'csv'], { encoding: 'utf8' });
      const m = info.match(/glPrimitives[\s\S]*?(\d[\d,]*)\s*$/m);
      triangles = m ? Number(m[1].replace(/,/g, '')) : null;
    } catch { /* inspection is informative only */ }
    report.assets.push({ id, clip: clip ?? null, out, outNative, bytes: fs.statSync(out).size, nativeBytes: fs.statSync(outNative).size, triangles, budget: a.triangles, overBudget: triangles != null && triangles > a.triangles });
    console.log(`[import] ${f} -> ${out}`);
  } catch (e) {
    report.rejected.push({ file: f, reason: String(e).slice(0, 300) });
  }
}

// Registries of every model present in the library (bundled by Metro).
function registry(dir, relPrefix) {
  const present = [];
  for (const cat of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
    const d = path.join(dir, cat);
    if (!fs.statSync(d).isDirectory()) continue;
    for (const file of fs.readdirSync(d).filter(x => x.endsWith('.glb'))) present.push({ key: file.replace(/\.glb$/, ''), rel: `${relPrefix}/${cat}/${file}` });
  }
  const lines = ['// Generated by scripts/assets/import-models.mjs. Do not edit by hand.', "import type { AssetModule } from '@/components/assets/assetTypes';", '',
    '/** Every model in the library, keyed by inventory id (clips as id@clip). */', 'export const MODELS: Record<string, AssetModule> = {'];
  for (const p of present.sort((x, y) => x.key.localeCompare(y.key))) lines.push(`  '${p.key}': require('${p.rel}'),`);
  lines.push('};', '');
  return { present, text: lines.join('\n') };
}
fs.mkdirSync(OUT, { recursive: true });
const web = registry(OUT, '.');
const native = registry(OUT_NATIVE, path.relative(OUT, OUT_NATIVE).split(path.sep).join('/'));
fs.writeFileSync(path.join(OUT, 'index.ts'), web.text);
fs.writeFileSync(path.join(OUT, 'index.native.ts'), native.text);
fs.writeFileSync(path.join(OUT, 'import-report.json'), JSON.stringify(report, null, 2));
console.log(`[import] ${report.assets.length} imported/checked, ${report.rejected.length} rejected, ${web.present.length} web / ${native.present.length} native in library`);
if (process.env.HAJAR_STRICT && report.rejected.length) process.exit(1);
