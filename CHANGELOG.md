# Changelog

## Unreleased: the map returns, lessons inside the stages
- The journey map has its winding sand road again, over illustrated farm plots, palms and a canal, with a drawing of each landmark.
- The encyclopedia section is gone. Its facts are now each stage's ordered, required instructions: they open before each task and all must be read before the stage can be finished. A button in the stage reopens the ones already read. The old link goes to the map.
- The two-player game never stops for them; there the same button lists them all.

## Unreleased: title screen per device
- New title screen with one identity and four layouts: laptop website (header, stages, characters, footer), PlayStation mode, iPad and phone.
- PlayStation mode turns on by itself when a controller is connected to a laptop; players can also pick لابتوب / بلايستيشن on the screen or in Settings.
- In PlayStation mode: □ new journey, △ how to play, L1 / R1 tabs, Options settings.
- Every other screen now shares that identity: one header with sections (a bottom bar on phones), new journey map, encyclopedia, passport, stamps, how-to, story, stage start / play / pause / finish, mission panels, settings and dialogs.
- In-stage HUD takes two small corners instead of a full-width bar; the action button turns yellow when something is in reach.
- On the journey map, ✕ starts the next stage.
- New app icon in the game's yellow and palm-green theme.

## Unreleased — `feature/hajar-visual-upgrade` (not deployed)

Version number intentionally not changed: README says "الإصدار 2", `package.json` says `1.1.0`;
to be decided by the owner before release.

### Phase 0 — audit
- `VISUAL_TECHNICAL_AUDIT.md`: root causes of the prototype look, with file locations and priorities.
- Backup tag `backup/pre-visual-upgrade-2026-11-29` on the last `main` commit.

### Phase 1 — rendering foundation (all stages)
- Graphics quality: Low / Medium / High / Ultra / Auto (`constants/graphicsQuality.ts`, `hooks/useGraphics.ts`),
  saved with the other preferences. Auto never picks Ultra and steps down at most twice if a stage runs below 36 FPS.
- Canvas resolution, MSAA, shadow filtering and anisotropic filtering now follow the tier.
- `RendererSetup`: explicit ACES Filmic tone mapping, exposure and sRGB output; frees shared textures when a stage closes.
- Settings: graphics quality picker and "تقليل حركة الكاميرا" (skips the circling stage intro). Settings sheet scrolls on short screens.
- Preferences are validated field by field when loaded.

### Phase 2 — oasis pilot (Stage 1 only)
- New detailed date palm `HeritagePalm3D` (cut frond bases, pinnate fronds, wind in the shader, date bunches), 3–4 draw calls per palm.
- Fruit stalks connect gameplay date bunches to the crown.
- Procedural PBR textures (sand, soil, path, mud, bark, water ripples) with normal and roughness maps.
- Ground colour variation, irrigation basins around palms, instanced ground cover, animated channel and lake water.
- Generated sky environment light (web) and a sun whose shadows follow the player (the lake area now has shadows).
- `/art-review` gains a "التطوير" look on the oasis for Before / After captures; the previous look stays available.

## Overhaul groundwork (asset library, Art Bible, inventory)
- `HAJAR_ART_BIBLE.md`: one visual standard for characters, environment, palette, lighting, animation, acceptance criteria.
- `assets/inventory/assets.json` → `ASSET_INVENTORY.md`: 61 assets across all characters and 10 stages, each with reference, generation prompt, geometry, textures, triangle budget, animations, export format, drop path and fallback.
- Central library: `assets/incoming/<id>.glb` → `scripts/assets/import-models.mjs` (Blender for FBX/BLEND, meshopt + WebP) → `assets/models/<category>/`, generated `assets/models/index.ts`, triangle report.
- Approval gate: a delivered model replaces its code-built fallback only when its id is in `assets/inventory/approved.json`.
- Saud, Nakhool, every NPC role and the oasis palms now go through library slots (fallback = current code-built models, so nothing changes until models are delivered).
- References moved to `assets/references/` (+ environment crops from the master sheet).
- Graphics menu: Auto / Low / Standard / High (Ultra kept internally for old saves).
- `DEPLOYMENT.md`: preview, release and rollback.
- No professional GLB assets are included yet: they have to be generated or modelled outside this environment.
