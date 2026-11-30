# HAJAR — Professional 3D Asset Pipeline

This replaces the procedural-first approach. Visually important objects come from real asset files
(GLB / glTF 2.0 with PBR textures). Procedural geometry stays only as a fallback while a slot's file
is missing, and for colliders / minor background.

## 1. What is actually available, and who does what

| Tool | Status here | How it is used |
|---|---|---|
| Claude's workspace | **No network, no package installs.** Cannot download, buy, or run Blender / Meshy. | Writes the pipeline code, loaders, placement and integration. |
| GitHub Actions (your repo) | Has internet. Runs on every push to `feature/hajar-visual-upgrade`. | Downloads Poly Haven assets, runs `@gltf-transform/cli` (meshopt + WebP + decimation), installs **Blender** headless when FBX/BLEND files need converting, calls the **Meshy API** when you add a key, builds, type-checks, captures screenshots, deploys the isolated preview. |
| Poly Haven (CC0) | Free, automatic | Sky HDRI, scanned ground / plaster / wood textures, rocks, shrubs, grass. |
| ambientCG (CC0) | Free; not wired yet | Fallback texture source if a Poly Haven slot has no good match. |
| Meshy AI | **Needs your account + API key** (`MESHY_API_KEY` repo secret). Spends your credits. | Date palms, date clusters, Saud and Nakhool (image-to-3D from your own portraits + auto-rig, Mixamo skeleton, walk clip). |
| Tripo AI / manual Blender / purchase | Needs you | Drop the result into `assets/incoming/<slot>.glb|.gltf|.fbx|.blend`; CI imports it. |
| Cloudflare preview | **Needs `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` secrets** | Deploys a separate Worker `hajar-3d-adventure-preview`. Production Worker untouched. |

Nothing in this repository claims a tool was used unless its log in `review/logs/` (branch
`review/oasis-pilot`) shows it ran.

## 2. Folder structure

```
assets/
  environment/            CC0 assets fetched by scripts/assets/polyhaven.mjs
    hdri/                 sky_day.hdr
    textures/<slot>/      albedo.jpg, normal.jpg (OpenGL), rough.jpg
    models/               rock_large.glb, rock_small.glb, shrub.glb, grass.glb, crate.glb
    manifest.json         Poly Haven id, name, authors, licence, files, sizes
    index.ts              generated require() map (bundled by Metro)
  hero/                   generated / purchased hero models (optimized GLB)
    date_palm_a.glb …     slot names = HeroAssets in components/assets/assetTypes.ts
    meshy-tasks.json      Meshy task ids, prompts, credits (licence record)
    index.ts              generated require() map
  incoming/               put raw purchased / hand-made files here (not shipped)
```

Optimization applied to every model: `gltf-transform optimize --compress meshopt
--texture-compress webp --texture-size 1024` (+ `--simplify` ratios for scanned rocks / plants).

## 3. Runtime support (no new npm dependencies)

All loaders ship inside `three@0.163` already in the project: `GLTFLoader`, `MeshoptDecoder`
(WASM embedded, lazy-loaded on web only), `RGBELoader`, `SkeletonUtils`, `AnimationMixer`,
`PMREMGenerator`, `InstancedMesh`. Code: `components/assets/loaders.ts`, `AssetComponents.tsx`,
`components/oasis-3d/OasisAssetLayer.tsx`.

| Feature | Web (desktop, iPhone/iPad Safari, Android Chrome) | Native Expo app (App Store build) |
|---|---|---|
| GLB models, scanned textures, HDRI | Yes | **Falls back to the procedural pilot.** Hermes has no WebAssembly (meshopt) and Expo GL has no DOM image decoder for GLB textures. Required before App Store: export native variants without meshopt and with textures as separate files loaded through the existing `ExpoTextureLoader` (Phase 7 task). |
| Skinned characters + AnimationMixer | Yes | Same fallback (chibi characters) until the native path exists. |
| KTX2 / Basis | Not used yet (WebP inside GLB). KTX2 needs the Basis transcoder hosted with the build; planned for GPU-memory savings on iPhone. | — |
| Post-processing | Not added: `@react-three/postprocessing` has no Expo GL support. Tone mapping, IBL and soft shadows cover most of the gain. | — |

## 4. Assets you need to produce (hero assets)

Common rules for all: glTF 2.0 / GLB, Y-up, metres, origin at the base (feet / trunk base),
PBR metal-rough, textures power-of-two, no embedded lights / cameras, single material where possible.
Licence: owned by you (paid Meshy/Tripo plan, or purchase with a royalty-free licence that allows
use in a distributed app). Record the plan / store and order number in `ASSET_LICENSES.md`.

### 4.1 `date_palm_a` — mature Khalas date palm (highest priority)
- **Prompt (Meshy text-to-3D, already in `scripts/assets/meshy.mjs`):** "A mature Arabian date palm tree (Phoenix dactylifera) from the Al-Ahsa oasis in eastern Saudi Arabia. Single straight slender trunk about 4 meters tall covered in a regular diamond pattern of cut frond bases, fibrous collar under the crown, dense crown of about 30 long arching grey-green pinnate fronds with stiff narrow leaflets, a few dry brown lower fronds, three heavy hanging bunches of amber-brown Khalas dates on orange stalks below the crown. Stylized realism, realistic proportions and materials, clean silhouette, game-ready asset, isolated, no ground plane, no pot, no base."
- **References:** photos of farmed palms in Al-Ahsa (Al-Oyun, Al-Qarah farms) — trunk with cut bases (كرب), no skirt of dead fronds.
- **Size:** 5.0–5.5 m total height, trunk Ø 0.45 m at base. **Polygons:** 10–15k tris (LOD0); optional LOD1 4k. **Textures:** 1k–2k base colour, normal, ORM; fronds with alpha-tested leaflets acceptable. **Animation:** none (wind is done in the shader).
- **Purchase alternative:** CGTrader "Phoenix Dactylifera Palm Tree" (game-ready, 10 variants, LOD0–3, ≤6.1k polys each, glTF, royalty-free, ~$19) — pick a 5–8 m variant.
- **Destination:** `assets/incoming/date_palm_a.glb` (or generated straight into `assets/hero/`).
- **Integration:** automatic. `OasisPalms` instances it for every oasis palm and scales it to the crown height gameplay expects.

### 4.2 `date_palm_b` — young palm, no fruit
Prompt in `meshy.mjs`. 3–3.5 m, 8–12k tris, same textures. Alternates with variant A.

### 4.3 `date_cluster` — Khalas bunch (عذق)
Prompt in `meshy.mjs`. 0.6 m long, 2–4k tris, 1k textures. Will replace `DateCluster` (ripe); unripe / damaged are colour variants of the same mesh.

### 4.4 `saud` and 4.5 `nakhool` — the main characters
- **Method:** Meshy image-to-3D from **your own** portraits `assets/images/characters/saud.png` / `nakhool.png` (front) — add the `-back.png` views with Meshy multi-image for better fidelity — then auto-rig (Mixamo skeleton) + walking clip. Already scripted.
- **Must keep:** face, proportions, colours, traditional clothing exactly as in the approved portraits. Review the generated model before approval; regenerate if identity drifts.
- **Size:** Saud 1.25 m, Nakhool 1.1 m. **Polygons:** 12–16k tris. **Textures:** 1k–2k PBR. **Skeleton:** Mixamo-compatible humanoid, ≤ 65 bones, no fingers needed.
- **Animations:** idle, walk (in place, 1.0 m/s cycle), run (optional), turn-in-place, pick-up / harvest (reach up), talk (gesture loop), look-around, celebrate. Get them from Mixamo (free with an Adobe account; Mixamo animations may be used in commercial games) or Meshy's animation library; export as GLB with only the armature + clips: `assets/incoming/saud_walk.glb`, `saud_idle.glb`, …
- **Integration:** `OasisSaud` / `OasisNakhool` switch to `SkinnedCharacter` automatically (AnimationMixer, cross-fade walk ↔ rest).

### 4.6 Later stages (after the oasis is approved)

| Slot | Asset | Prompt essentials | Tris | Textures | Notes |
|---|---|---|---|---|---|
| `house_heritage` | Two-storey Al-Ahsa mud-brick farm house with arcade | "traditional Al-Ahsa mud-brick (طين) two-storey farmhouse, plastered walls, wooden roof beams protruding, arched arcade, carved wooden door, small triangular wall openings" | 20k | 2k plaster + wood | Modular kit preferred (wall, arch, door, window) |
| `door_najdi`, `window_mashrabiya` | Carved wooden door / window | Al-Ahsa / Najdi painted wooden door with metal studs | 3k each | 1k | Instance across stages |
| `qarah_rock_*` | Jabal Al-Qarah formations | "eroded sandstone mesa with vertical fissures and narrow caves, limestone and sandstone layers, Al-Qarah mountain Al-Ahsa" | 30k LOD0 / 8k LOD1 | 2k tiling + detail normal | Or scanned CC0 rock + custom sculpt in Blender |
| `dhow_boom` | Traditional wooden sailing boat (Uqair) | "traditional Gulf wooden dhow (boom), teak planks, lateen sail separate, ropes, no modern parts" | 20k | 2k | Purchase alternative: CGTrader "Arabian Dhow Ship" (48k tris, PBR, royalty-free) — decimate to 20k |
| `factory_*` | Date syrup machinery | Stainless steel tanks, press, pipes | 10k each | 1k metal PBR | |
| `booth_*`, `product_*` | Exhibition booths, dibs bottles, packaging | Use the in-game packaging designs as texture references | 2–8k | 1k | Packaging must reflect the player's choices |
| `rose_hasawi`, `lumi`, `rice_hasawi`, `jameed` | Agricultural products | Botanically correct per `CULTURAL_REFERENCES.md` | 2–6k | 1k | |

## 5. Performance budget (oasis, per frame)

| Item | Budget |
|---|---|
| Draw calls | ≤ 250 on High, ≤ 150 on Low |
| Triangles in view | ≤ 600k High, ≤ 250k Low |
| Texture memory | ≤ 150 MB High (1k WebP decoded ≈ 4 MB each + mips), ≤ 80 MB Low |
| Download added to the web build | ≤ 15 MB for the oasis |

Measured numbers per build are in `review/report.json` on branch `review/oasis-pilot`
(software rendering in CI — use them to compare builds; device FPS comes from `?perf=1`).
