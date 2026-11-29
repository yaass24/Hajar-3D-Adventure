# QA Test Report — feature/hajar-visual-upgrade

**Status: pilot build, not yet run.** The development environment for this pass could not install
packages or open the live site, so the game itself has **not** been launched. Only checks that were
really executed are marked Pass. Everything else is Not Tested and must be run before approval.

| Test Case ID | Feature | Test Steps | Expected Result | Actual Result | Pass / Fail / Not Tested | Severity | Notes |
|---|---|---|---|---|---|---|---|
| QA-001 | Graphics tier logic | `npx tsx scripts/graphicsQuality.test.ts` | 13 assertions pass | 13 / 13 pass | **Pass** | — | Auto pick, manual tiers, governor cap, background-tab frames |
| QA-002 | Graphics tier typing | `tsc --strict` on `constants/graphicsQuality.ts` alone | No errors | No errors | **Pass** | — | Standalone module only |
| QA-003 | Syntax of all changed files | TypeScript transpile of every changed `.ts/.tsx` | No syntax errors | No syntax errors | **Pass** | — | Not a full type check |
| QA-004 | Procedural textures | Generate all six texture sets at 512 px, tile 2×2, inspect | Seamless, no artefacts | Seamless; 0.4–1.0 s each (Node, desktop CPU) | **Pass** | — | Run with a stubbed three; GPU upload not exercised |
| QA-005 | Palm crown geometry | Build crown (20 fronds × 15 leaflets), rasterize side/top views | Reads as a date palm | 1,520 triangles; recognizable date-palm silhouette | **Pass** | — | CPU raster preview, not the game renderer |
| QA-006 | Full type check | `npm run typecheck` | No errors | — | Not Tested | High | Needs `npm install` |
| QA-007 | Web build | `npm run export:web` | Build succeeds | — | Not Tested | High | Needs `npm install` |
| QA-008 | Oasis loads | Start new journey → oasis | Scene renders, no console errors | — | Not Tested | Critical | |
| QA-009 | Harvest still works | Pick all ripe bunches | 6 ripe picked, unripe / damaged rejected, stalk disappears with bunch | — | Not Tested | Critical | Bunch data untouched |
| QA-010 | Collisions unchanged | Walk into every palm | Same blocking as `main` | — | Not Tested | High | Colliders untouched |
| QA-011 | Camera near palms | Walk under crowns | No sudden pull-in; player stays visible | — | Not Tested | Medium | Crowns are occluders as before |
| QA-012 | Shadows at the lake | Walk to Al-Asfar | Palms / signs cast shadows there | — | Not Tested | Medium | New follow-sun |
| QA-013 | Graphics setting | Settings → each tier | Applies without reload; saved after restart | — | Not Tested | High | |
| QA-014 | Auto downgrade | Throttle CPU 6× in DevTools, Auto | Steps down at most twice; never back up | — | Not Tested | Medium | |
| QA-015 | Reduce camera motion | Toggle on, start any stage | No circling intro | — | Not Tested | Medium | |
| QA-016 | Damaged preferences | Put `{"graphics":"x","sfx":"yes"}` in `hajar.prefs.v1` | Falls back to defaults per field | — | Not Tested | Low | Code path reviewed |
| QA-017 | Stages 2–10 regression | Play each stage | Look and behaviour as on `main` | — | Not Tested | High | Only renderer basics changed |
| QA-018 | Native Expo app | iOS / Android via Expo Go | Oasis renders (without IBL) | — | Not Tested | High | |
| QA-019 | Gamepad in settings | D-pad through new quality buttons | Focus ring reaches each option | — | Not Tested | Medium | Uses `accessibilityRole="button"` |
| QA-020 | Before / After captures | `/art-review?stage=oasis&look=proposed` vs `look=pilot`, all views | Same framing, clear difference | — | Not Tested | — | Deliverable for pilot review |
| QA-021 | Performance | Same device & camera, `main` vs branch | FPS, frame time, draw calls, load time recorded | — | Not Tested | High | Goes into `PERFORMANCE_REPORT.md` |
