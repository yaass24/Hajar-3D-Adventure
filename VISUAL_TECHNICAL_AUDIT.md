# هجر | HAJAR — Visual & Technical Audit

**Branch:** `feature/hajar-visual-upgrade` · **Baseline:** `main` @ `aaf9c2b` (tagged `backup/pre-visual-upgrade-2026-11-29`)
**Date:** 2026-11-29 · **Scope:** Phase 0 (audit) of the visual upgrade brief.

> **How this audit was done, and its limits.** Every finding below comes from reading the source in
> this repository. The audit environment had no package installs and no access to the live site, so the
> game was **not run**, no frame rates were measured, and no screenshots were taken. Statements about
> how things *look* are inferred from geometry, materials and lighting code and are marked
> *(inferred)*. Measured performance figures are still owed (see §9).

---

## 1. Project at a glance

| Item | Finding |
|---|---|
| Size | ~14,400 lines TS/TSX, 6.7 MB repo; 3D is fully procedural (no `.glb`/`.gltf` files, no image textures on 3D surfaces except two signs) |
| Stack | Expo 58, React Native 0.88, React 19.3, three 0.163, @react-three/fiber 9.8, TypeScript 6 |
| 3D entry points | `components/oasis-3d/OasisView.tsx` (Stage 1), `components/adventure-3d/WorldView.tsx` (Stages 2–10), plus decorative canvases on Home / map cards |
| Stage art | `components/adventure-3d/Environments.tsx` (1,033 lines, 9 stages), `UqairEnvironment.tsx`, `NewStagesPreview.tsx`, `ExpansionPreview.tsx` |
| Characters | `components/characters/Chibi3D.tsx` — procedural chibi rigs built from primitives, animated in `useFrame` (no skeleton / AnimationMixer) |
| Audio | `constants/sound.ts` — synthesized with Web Audio; ships no audio files (no licensing exposure; web only) |
| Save data | `context/GameContext.tsx` + `constants/progress.ts` — AsyncStorage, normalized on load (`normalizeGame`) |
| Review tooling | `app/art-review.tsx` renders the real scenes at fixed cameras with "current / proposed" looks — ideal for Before / After captures |

## 2. Why the game looks like a prototype — root causes, in priority order

### P1 — Geometry: almost everything is a raw primitive (High impact)

- About **677** `<mesh>` / material declarations across `components/`, overwhelmingly `boxGeometry`, `cylinderGeometry`, `sphereGeometry`, `dodecahedronGeometry` with 5–9 segments.
- **86** uses of `flatShading`. Combined with low segment counts this produces the faceted "low-poly kit" look the brief rules out.
- The hero asset of the game, the date palm (`components/oasis-3d/models.tsx → Palm3D`), is a stack of 7-sided instanced cylinders for the trunk, a dodecahedron "heart", **nine flat paddle fronds** with a zig-zag edge, and six brown **boxes** standing in for date bunches. It is used in Stages 1, 2, 9 and the previews, so it alone sets the visual tone of a large part of the game.
- Date bunches (`DateCluster`) are 19 spheres of 7×5 segments with no fruit stalk; on harvest palms they float about 0.9 m below the crown *(inferred from `BUNCHES[].y` 2.0–2.4 m vs. crown height 3.36 m)*.

### P2 — Materials: flat colour, no texture maps, no reflections (High)

- Only one tiny texture generator exists (`oasis-3d/materials.ts → makeTexture`): **64×64 px**, per-pixel white noise, no mipmapping settings, no normal or roughness maps. The 100 m oasis ground repeats it 22× — visible tiling and shimmering at grazing angles *(inferred)*.
- Every other surface is `meshStandardMaterial` with a single `color` and a constant `roughness` (mostly `1`). Stone, wood, sand, metal and fabric differ only by colour → "plastic" look.
- **No environment map anywhere** (`scene.environment` is never set). Standard/Physical materials therefore get no image-based light: metals in the factory, water, glossy dates and glazed bottles have nothing to reflect.
- Materials are declared inline in JSX, so each mesh gets its own material instance (hundreds per stage), which multiplies GPU state changes.

### P3 — Lighting: one fixed sun + hemisphere fill (High)

- Stages use a hemisphere light + one directional light (`Environments.tsx → StageLights`, `OasisScene.tsx`). No IBL, no contact/ambient occlusion, no baked light.
- **The oasis shadow box is fixed** (`shadow-camera` −16…16 × 14…−24) while the walkable stage runs to z = −62. Everything north of z ≈ −24 — the heritage house, the trail, Al-Asfar lake — renders **without sun shadows**.
- Stages 2–10 (`StageLights`) use a 1024 px shadow map over a **fixed** 30 × 36 m box centred near the stage start; areas outside it (e.g. the far side of the souq or the port) get no sun shadows, and inside it one shadow texel is ≈3 cm — acceptable, but soft *(inferred)*.
- In the oasis, a traversal sets `castShadow = true` on **every** standard mesh, including the 100 m ground plane, water and path slabs — wasted shadow-map draw calls.
- Interior point lights are used for mood (palace, souq, factory, exhibition) and are fine; they are unshadowed by design.

### P4 — Renderer configuration (Medium)

- Tone mapping, output colour space and shadow filtering are **left to R3F defaults** (ACES Filmic, sRGB, PCF-soft). The defaults are reasonable, but exposure is never tuned per stage and nothing is explicit.
- `renderPixelRatio()` caps DPR at 1.5 (touch) / 1.75 (desktop) for every device — no way to go lower on weak phones or higher on strong desktops.
- MSAA always on; no anisotropic filtering anywhere.
- No graphics quality setting, no frame-rate–based adaptation.

### P5 — Environment composition (Medium)

- Ground is a single flat colour plane per stage; no variation where water, palms or paths are.
- Backdrop palms are the same model at random heights; no ground cover, no irrigation basins, no fruit stalks — "trees placed on an empty floor" *(inferred)*.
- Water (channel, lake, sea at Al-Uqair) is a flat `meshStandard/Physical` plane with no motion.

### P6 — Characters & animation (Medium; Phase 4)

- Saud, Nakhool and NPCs are procedural chibi figures animated with sine waves in `useFrame`. There is no skeleton, no blending and no foot planting. Walking speed and leg cycle are not coupled to ground speed *(inferred)*.
- Upgrading to rigged glTF characters needs external authoring (Blender / Mixamo-compatible rigs) that could not be done here; see §8.

### P7 — Images (Medium; Phase 5)

| Asset set | Resolution | Note |
|---|---|---|
| `map-renders/*.jpg` (10) | 960×420 | Upscaled on wide desktop / iPad layouts |
| `stage-renders/*.jpg` (6) | 800×1000 | **Four stages have none** (`uqair`, `jawatha`, `harah`, `farms` are `null` in `constants/content.ts → SCENES`) |
| `characters/*.png` (16) | 512×512 | Fine for portraits; soft on Retina iPad |
| `home-game-*.jpg` | 1920×1080 / 1080×1920 | Acceptable |

These must be re-captured from the upgraded 3D scenes (the brief forbids misleading renders), so they come after the stages themselves are upgraded.

## 3. Things that are already good and must be kept

- Clean separation of pure logic (`constants/oasisWorld.ts`, `worldPhysics.ts`, `cameraFollow.ts`) from rendering — testable and safe to build on.
- Camera system already has damping, obstruction ray-casts (`cameraObstruction.ts`), first-person mode and look-drag.
- Robust failure handling: `Safe3D` / `RenderBoundary` keep progress safe when WebGL fails, and say so in Arabic.
- Canvases switch to `frameloop="demand"` when not active; hidden screens unmount their canvas.
- Gamepad navigation (`constants/gamepadUI.ts`) works off ARIA roles, so new UI built with `accessibilityRole="button"` is reachable by controller automatically.
- Save data is normalized on load; synthesized audio means zero audio licensing risk.

## 4. Other findings

| # | Area | Finding | Severity |
|---|---|---|---|
| A1 | Preferences | `constants/prefs.ts` spread stored JSON over defaults without validation: a damaged value (e.g. `"sfx":"yes"`) would flow into the app. | Low — **fixed** on the branch |
| A2 | Settings | No graphics, reduced-motion or camera-sensitivity options; settings reachable only from the home screen, not the pause menu. | Medium — graphics + reduced motion **added**; pause-menu access open |
| A3 | Motion | Stage intros always circle the camera around the player; no way to opt out (motion sickness). | Medium — **fixed** ("تقليل حركة الكاميرا") |
| A4 | Privacy | `expo-location` is used only on `app/geography.tsx` on request, foreground only, background disabled, with an honest Arabic purpose string. | OK |
| A5 | Secrets | No API keys / tokens found in the repo; deployment is static assets only (`wrangler.jsonc`). | OK |
| A6 | Version | README says "الإصدار 2"; `package.json` says `1.1.0`. Left unchanged pending your decision (brief §27). | Open |
| A7 | Tests | No automated test runner in `package.json`. Pure-logic modules are testable; a first test file was added (`scripts/graphicsQuality.test.ts`). | Medium |
| A8 | Licensing | `LICENSE` claims all assets as Yasmin Almomen's. True for the code-generated geometry; libraries (three, R3F, Expo, IBM Plex Sans Arabic — OFL) need a `THIRD_PARTY_NOTICES.md`. | Medium — open |

## 5. Fix plan by priority (brief order: models → textures → lighting → environment → animation → UI → performance)

| Priority | Fix | Where | Status on this branch |
|---|---|---|---|
| 1 | Replace the block palm with a detailed date palm (trunk with cut frond bases, pinnate fronds, fruit stalks, wind) | new `oasis-3d/HeritagePalm3D.tsx` | **Done for the oasis pilot** |
| 2 | Procedural PBR texture sets (albedo + normal + roughness, tiling, mipmapped) for sand, farm soil, paths, wet mud, palm bark, water ripples | new `rendering/proceduralTextures.ts` | **Done** (used by the oasis) |
| 3 | Image-based sky light (PMREM), explicit tone mapping / exposure / colour space, anisotropic filtering | new `rendering/SceneRendering.tsx → RendererSetup` | **Done**; IBL on the oasis (web), renderer basics on all stages |
| 3 | Sun whose shadow box follows the player, texel-snapped; shadow resolution per tier; flat ground excluded from shadow casting | `SceneRendering.tsx → FollowSun`, `OasisScene.tsx` | **Done for the oasis** |
| 4 | Ground variation (irrigated earth around palms / channel / lake shore), irrigation basins, ground cover, animated channel and lake water | new `oasis-3d/OasisSurfaces.tsx` | **Done for the oasis** |
| 5 | Graphics tiers Low / Medium / High / Ultra / Auto with frame-rate governor; saved with preferences | new `constants/graphicsQuality.ts`, `hooks/useGraphics.ts`, `components/settings.tsx` | **Done** |
| 6 | Apply the approved look to Stages 2–10 | `Environments.tsx`, etc. | Waiting for pilot approval (brief §28) |
| 7 | Characters & animation | `Chibi3D.tsx` | Phase 4; needs external rigging (see §8) |
| 8 | Re-capture stage and map images from the upgraded scenes; fill the four missing stage renders | `assets/images/*` | After Phase 3 |

## 6. Oasis pilot — what changed (Phase 1 + 2)

Gameplay is untouched: palm heights, collider radii, bunch positions, interaction radii and the save format are identical. All new meshes are decorative and have no colliders.

- **Palms:** `HeritagePalm3D` — smooth tapered trunk with flared base and staggered cut frond bases (bark texture + normal map + geometric rings), fibrous collar, 12–24 fronds in three layers with folded leaflets, muted date-palm grey-green, some drying tips on old fronds, optional hanging date bunches. Leaflet flutter runs in the vertex shader; geometry and materials are shared, so a palm is 3–4 draw calls instead of ~10.
- **Fruit stalks (العرجون):** gameplay date bunches now hang from a curved stalk to the crown.
- **Ground:** 2 m–6 m tiling PBR sand plus broad vertex-colour variation; packed-earth paths; muddy channel banks; earth basins around each harvest palm.
- **Water:** channel and Al-Asfar lake use a glossy water material with a scrolling ripple normal map that reflects the generated sky.
- **Light:** generated sky environment (web), lowered hemisphere fill, player-following sun with texel snapping — the lake and heritage house now get shadows.
- **Ground cover:** up to 900 instanced grass tufts on banks, around basins and along the lake shore (none on Low), kept off paths, interaction markers and the name stone.
- **Comparison:** `/art-review?stage=oasis&look=proposed` (shipped look) vs `&look=pilot` (upgrade), same cameras.

## 7. Risks to check during review

1. **Brightness / colour balance** of IBL + lowered hemisphere light has not been seen on screen. Exposure is one number (`RendererSetup exposure` in `OasisScene.tsx`) and the environment brightness is in `SceneRendering.tsx → ENV_PRESETS`.
2. **Start-up time:** textures are generated on the device on first entry (≈0.4–1 s per 512 px texture on a desktop CPU in Node; phones use 256 px). Should be measured on a mid-range phone.
3. **Native app (Expo GL):** IBL is disabled on native by design; everything else uses standard three features, but has not been run on a device.
4. Frond leaves cast shadows; on Low the shadow map is 512 px, which may look noisy under palms.

## 8. Requires external tools (not claimed as done)

| Asset | Why external | Spec |
|---|---|---|
| Rigged Saud / Nakhool / NPCs | Skeleton, skinning and animation clips need Blender (or Mixamo-compatible rigs) | glTF 2.0 `.glb`, ≤ 8k tris each, 1 skinned mesh, ≤ 40 bones, clips: idle, walk, run, turn-in-place, interact, pick-up, talk, look-around, celebrate; 1k PBR textures; must match the current costumes in `constants/playerCostumes.ts` |
| Photogrammetry-grade rock for Jabal Al-Qarah | Needs licensed scans or sculpting | KTX2-compressed 2k maps, LOD0 ≤ 30k tris, LOD1 ≤ 8k |
| Wooden dhow for Al-Uqair | Hull/rigging modelling | ≤ 20k tris, sail as separate mesh for wind |

Generation prompts and integration steps for these will be part of Phase 3/4 planning once the pilot is approved.

## 9. Measurements still owed

Before / After on the same device and camera: average FPS, frame time, draw calls (`renderer.info.render.calls`), triangles, texture memory, stage load time, web build size. None are claimed in this report.
