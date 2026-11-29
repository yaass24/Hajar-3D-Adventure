# Changelog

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
