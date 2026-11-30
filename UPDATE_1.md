# HAJAR — Update 1

Branch `feature/update-1` (PR #3, draft), stacked on PR #2 (`feature/hajar-visual-upgrade`, **not merged**, kept as the technical dependency).
Nothing is merged or deployed. Production (https://hajar-3d-adventure.platformy.workers.dev/) is unchanged.
Gameplay, story, puzzles and the save format (`hajar.progress.v1`) are unchanged. No external models, paid services or Meshy credits were used, and nothing was added to `assets/inventory/approved.json`.

## Changelog

### Batch 1 — characters (unified moderate-detail stylized style; Saud and Nakhool are the masters)
- `components/characters/characterShapes.ts`: one shape set for every human character:
  - a round head, with features placed on the curved face;
  - lathe-turned robes with soft folds;
  - an open bisht and vest with gold edge bands;
  - cloth drapes, tapered tube limbs and rounded feet.
- **Saud's ghutra is now fabric, not a helmet.** It has a wrinkled cloth cap with a slight front peak and two front tails falling over the shoulders. The back drape is irregular, folded and has a waving hem, and it ends above the bisht so the bisht stays visible from behind. The agal sits on the crown.
- **Nakhool:** the turned trunk has stepped bark and a lighter face patch, and the arms and legs are round. The crown is made of soft, subdivided leaves with a cupped midrib, lobed edges and a natural arc. These replace the flat, spiky blades.
- `HajarPerson` gains new head and garment kinds (cap, scarf with niqab, girl hair, abaya, dress). All 9 NPC roles in the game use the unified cast.
- Character review: a 13-character lineup at identical scale, lighting and ground (`/character-review?char=lineup`).

### Batch 2 — environments (all ten stages)
Scene-wide (all stages):
- **Per-stage lighting rework:** lower sun, warmer key light and cooler sky fill outdoors. Interiors are brighter and better balanced.
- **Distance haze** in the six outdoor stages, so backgrounds recede instead of ending in a hard edge.
- **Surface variation shader** (`components/rendering/surfaceDetail.ts`): world-space, low-frequency variation on the ground and every piece of architecture, plus darkening where walls meet the ground. It removes the flat, untextured "primitive" look without textures or extra draw calls. Characters are excluded.
- **Palette:** the white-grey walls of the palace and Jawatha mosque are now warm Al-Ahsa lime-plaster cream. No global colour filter is applied.
- `components/adventure-3d/Decor.tsx`: shared instanced grass tufts and shrubs (one draw call per type, density follows the graphics setting), bunting, a floor route guide, and planter palms.

Per stage:

| Stage | Change |
|---|---|
| Oasis | Shrub clusters beside the heritage house |
| Qarah | Desert shrubs between the rock towers (kept clear of the cave and light-slot puzzle areas) |
| Ibrahim Palace | Stone flagstone approach and courtyard; six planter palms along the approach (with colliders) |
| Qaisariya Market | Hanging lanterns on chains along the arcade |
| Factory | Floor route guide (done = green, next = gold) showing the line order |
| Exhibition | Festival bunting across the hall |
| Al-Uqair port | Six date palms on the landward edge (with colliders); desert shrubs |
| Jawatha | Four planter palms at the forecourt corners (with colliders); lawn tufts and shrubs |
| Ain Al-Harah | Grass tufts across the lawn |
| Farms | Grass tufts on the field margins; shrubs |

### Batch 3 — UI / UX / RTL / accessibility
- Feedback messages are now typed (info, success, error), each with an icon and colour, and announced to screen readers through a polite live region.
- The interaction prompt shows the control hint: **E** on keyboard, **✕** on gamepad. When the player is not near anything, it shows a navigation icon.
- Disabled buttons now have stronger contrast (opacity 0.45 → 0.62), so their labels stay readable.
- Arabic RTL layout and the IBM Plex Sans Arabic typeface are unchanged and were checked in every stage screenshot.

### Batch 4 — controls, animation, sound
- Quiet alternating footstep sounds while walking (respects the sound-effects setting).
- The companion and the palace guide turn smoothly instead of snapping.
- Gentler celebration hop; shorter stride for long robes.

### Batch 5 — validation and fixes
- New CI test `scripts/palaceCollision.test.ts`: it walks the player into each palace planter using the game's own movement code.
- New CI test `scripts/stageReach.test.ts`: every interaction point in all ten stages is still reachable from the stage start with the new colliders. It caught an Uqair collider in the wrong table, which is now fixed.

## Test matrix (final commit on `feature/update-1`)
| Check | Result | Evidence |
|---|---|---|
| TypeScript | PASS | CI `review/update-1` `typecheck=0` |
| Unit tests (graphics, approval gate, LOD) | PASS | CI |
| Palace planter collision, actual movement test | PASS | CI `palace_collision=0`. Every planter stops the player at x = ±4.48; the approach stays open; the guide's path avoids the planters |
| All interaction points reachable (10 stages) | PASS | CI `stage_reach=0` |
| Web production build | PASS | CI `web_build=0` |
| iOS Hermes bundle compiles | PASS | CI `ios_export=0` |
| Importer and native model path | PASS | CI |
| Cloudflare config checks | PASS | CI |
| All 10 stages render, start screen and walking (web, software GPU) | PASS (visual review of all 10) | Before/after screenshots of all 10 stages from the built game |
| Character review lineup (13) and Saud / Nakhool turnarounds | PASS (visual review) | Screenshots |
| Android release build, install, launch, POC and character screens (final character geometry, ef4095c) | PASS | `review/native-update-1`: android_build=0, install=0, poc=0, characters=0, app_alive=0; launch to POC done 150 s on a software-GL emulator |
| Real-device FPS / memory | NOT TESTED | Needs physical devices. Software-GPU FPS is not representative |
| iOS simulator / device runtime | NOT TESTED | Paid macOS run not approved |
| Preview deployment | BLOCKED | No Cloudflare preview secrets on the branch |
| `expo install --check` | FAIL (pre-existing) | Patch-level version mismatch, unchanged from PR #2 |

### Renderer statistics (web, graphics = high, start of each stage)
| Stage | Draw calls | Triangles | Texture MB |
|---|---|---|---|
| Oasis | 372 | 648k | 17.4 |
| Qarah | 203 | 139k | 8.3 |
| Palace | 204 | 84k | 0.2 |
| Market | 234 | 94k | 0.1 |
| Factory | 219 | 59k | 3.1 |
| Exhibition | 401 | 120k | 0.2 |
| Uqair | 637 (measured before the palm date clusters were removed) | 95k | 0.1 |
| Jawatha | 264 | 106k | 0 |
| Harah | 220 | 90k | 0 |
| Farms | 359 | 132k | 0 |

The before build exposes statistics only on the oasis stage: 381 calls and 634k triangles, compared with 372 calls and 648k triangles now.

## Known limitations
- The characters are still built in code. They are cohesive and rounder, but they don't match the reference sheets exactly, especially faces and hands.
- From the fixed opening camera, the environment changes are a clear improvement in lighting, materials and greenery, but they don't transform the scene. Several stages still have large open floor areas. A deeper re-composition of each stage, such as new buildings or terrain, would change layouts and is outside "preserve gameplay".
- Uqair and Exhibition have the highest draw-call counts. They should be checked on a low-end Android device.
- On a phone screen, the character review page's control panel covers the lower half of the model. This is a review tool, not gameplay.
- iOS runtime is NOT TESTED. Device performance is NOT TESTED.

## Rollback
Nothing is merged. After a future merge: `git revert -m 1 <merge-commit>`, or roll back the Cloudflare deployment (see DEPLOYMENT.md).
