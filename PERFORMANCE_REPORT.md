# Performance Report — Oasis pilot

All numbers below were **measured** by `scripts/capture-review.mjs` in GitHub Actions
(`review/report.json` on branch `review/oasis-pilot`), 960×540 / 1280×720, device pixel ratio 1,
**software WebGL (SwiftShader, CPU)**. Software rendering makes absolute FPS meaningless (0.5–5 FPS);
compare draw calls and triangles, and use FPS only between builds. Real-device FPS has not been
measured yet: open the preview with `?perf=1` on an iPhone / iPad / Android / desktop to read it.

## Overview camera (`/art-review?stage=oasis&view=overview`, High tier)

| Build | Draw calls | Triangles in view | SwiftShader FPS | Notes |
|---|---|---|---|---|
| Shipped oasis (`main`) | 1,101 | 118,897 | 2.2 | ~10 draw calls per block palm |
| Procedural pilot (run 1) | 924 | 240,093 | 0.7 | detailed palms, shared materials |
| + Poly Haven assets, grass patch instanced (run 3) | 376 | **17,757,386** | 1.3 | grass "patch" is 1.6M tris — defect |
| + grass removed, rocks/shrubs decimated, instanced grove (run 4) | **380** | **635,727** | 1.0 | current |

Current build, other cameras (run 4): player start 367 calls / 621k tris · palm close-up 160 / 549k ·
harvest 239 / 573k · channel 196 / 543k · lake 78 / 468k · heritage house 29 / 472k.

Graphics tiers (run 4, overview): Low 379 calls / 447k tris (2.4 FPS) · High 380 / 636k ·
Ultra 380 / 700k (0.7 FPS).

## Findings and next steps

1. Draw calls fell by about two thirds against the shipped scene (instancing, shared materials).
2. Triangles are ~5× the shipped scene. Most come from palm crowns (1,500 tris × ~100 palms) and
   the decimated shrubs. Next: distance LOD for crowns (Low/Medium use 7-leaflet fronds beyond
   15 m), cap shrubs at 6k tris, frustum-culled grove chunks.
3. Low still renders 447k triangles: Low should drop the background grove density by half.
4. Web download added by the asset pipeline: ~15 MB (HDR sky 5.3 MB is the largest; a 1k HDR
   would be ~1.4 MB). To be cut before release.
5. Native app: the GLB / HDR path is disabled on native (see ASSET_PIPELINE.md), so the native
   build renders the procedural pilot only.
