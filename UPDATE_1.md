# HAJAR — Update 1 (in progress)

Branch `feature/update-1`, stacked on PR #2 (`feature/hajar-visual-upgrade`, not merged). Production untouched.

## Changelog (milestone 1)
**Batch 1 — characters (done)**
- `components/characters/characterShapes.ts`: one shared shape set for every human character. It has a round head (no box heads) with features placed on the curved face, lathe-turned robes with soft folds, open bisht and vest with gold edge bands, ghutra/shemagh/scarf drapes, tapered tube limbs and rounded feet.
- `HajarPerson` rebuilt on it. New head and garment kinds: cap, scarf with niqab, girl hair, abaya, dress.
- All 9 in-game NPC roles now use the unified cast (the older NPC models are no longer shown in game): grandfather, Jawatha guide, farmer (red wizar), craftsman, host, nokhatha, friend, girl, mother.
- Nakhool: turned trunk with stepped bark, stepped lighter face area on the trunk surface, round limbs, fuller crown.
- Animation: gentler celebration hop, shorter stride for long robes.
- Character review: 13-character lineup at identical scale, light and ground.

**Batch 2 — environments (started)**
- Ibrahim Palace: stone approach and courtyard paving, six planter palms along the approach (with colliders).
- Ain Al-Harah: instanced grass tufts on the lawn (density follows the graphics level).
- `components/adventure-3d/Decor.tsx`: shared instanced decoration (one draw call, deterministic placement).

**Not done yet:** batch 2 for the other 8 stages, batch 3 (UI / HCI), batch 4 (gameplay polish, camera, sound), batch 5 (performance re-validation after the new decoration).

## Test matrix (milestone 1)
| Check | Result | Evidence |
|---|---|---|
| TypeScript | PASS | CI `review/update-1` status (commit ae3bdfc) |
| Unit tests (graphics, approval gate, LOD) | PASS | CI |
| Web production build | PASS | CI |
| iOS Hermes bundle compiles | PASS | CI `ios_export=0` |
| Importer + native model path | PASS | CI (unchanged code) |
| All 10 stages render with the new characters (web, software GPU) | PASS (visual review) | In-game screenshots of 8 stages from the built game |
| Character review page and lineup | PASS (visual review) | Screenshots |
| Collision with new palace planters | NOT TESTED (colliders added; not walked into) | — |
| Android release build | NOT TESTED in this milestone (characters only; PR #2 build passed) | — |
| Real-device FPS / memory | NOT TESTED | needs devices |
| iOS simulator | BLOCKED (paid macOS run not approved) | — |

## Known limitations
- The characters are still built in code. They are rounder and more consistent than before, but they don't match the reference sheets exactly (faces, cloth folds, hands). Imported sculpted models are planned for Update 2.
- Seen from behind in game, Saud's ghutra reads as a smooth shell.
- Nakhool's crown is fuller but still flatter than the reference.

## Rollback
Nothing is merged. To undo after a future merge: `git revert -m 1 <merge>` or roll back the Cloudflare deployment (see DEPLOYMENT.md).
