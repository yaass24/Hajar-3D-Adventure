# Asset Licenses — هجر | HAJAR

Register of every non-code asset used by the game. Updated on `feature/hajar-visual-upgrade`.
Library code (three.js, React Three Fiber, Expo, etc.) belongs in `THIRD_PARTY_NOTICES.md` (to be added).

## Assets added by the visual upgrade

No external files were added. Every asset below is generated at runtime by code in this repository;
no third-party images, scans, HDRIs, models or sounds were downloaded or embedded.

| Asset Name | Asset Type | Source | Creator | License | Usage Rights | Attribution | Modifications | File Path |
|---|---|---|---|---|---|---|---|---|
| Sand, farm soil, path, wet mud, palm bark, water-ripple texture sets (albedo / normal / roughness) | Procedural texture (generated on device) | Original code | Written with Claude (AI assistant) for this project, directed by Yasmin Almomen | Project licence (see `LICENSE`) | Unrestricted within the project | None required | n/a | `components/rendering/proceduralTextures.ts` |
| Oasis sky environment (image-based light) | Procedural environment map (PMREM, generated on device) | Original code | As above | Project licence | Unrestricted | None | n/a | `components/rendering/SceneRendering.tsx` |
| Date palm "HeritagePalm3D" (trunk, fronds, fruit stalks, date bunches) | Procedural 3D geometry | Original code | As above | Project licence | Unrestricted | None | Replaces `Palm3D` in the oasis pilot only | `components/oasis-3d/HeritagePalm3D.tsx` |
| Grass tufts, irrigation basins, palm contact shadow | Procedural 3D geometry / texture | Original code | As above | Project licence | Unrestricted | None | n/a | `components/oasis-3d/OasisSurfaces.tsx`, `HeritagePalm3D.tsx` |

## Downloaded CC0 assets (Poly Haven)

Fetched by `scripts/assets/polyhaven.mjs` in CI on 2026-11-29 (log: `review/logs/assets-polyhaven.log`
on branch `review/oasis-pilot`). Poly Haven releases every asset under CC0 1.0; credit is given here
and in-game credits voluntarily: "Assets: Poly Haven (polyhaven.com)".

| Asset Name | Asset Type | Source | Creator | License | Usage Rights | Attribution | Modifications | File Path |
|---|---|---|---|---|---|---|---|---|
| Kloofendal 48d Partly Cloudy (Pure Sky) (`kloofendal_48d_partly_cloudy_puresky`) | HDRI sky | Poly Haven — https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky | Greg Zaal, Jarod Guest | CC0 1.0 | Unrestricted, commercial use allowed | Not required (credited voluntarily) | Downloaded; unmodified | `assets/environment/hdri/sky_day.hdr` |
| Aerial Beach 01 (`aerial_beach_01`) | PBR texture set (albedo/normal/roughness) | Poly Haven — https://polyhaven.com/a/aerial_beach_01 | Rob Tuytel | CC0 1.0 | Unrestricted, commercial use allowed | Not required (credited voluntarily) | Downloaded; unmodified | `assets/environment/textures/ground_sand/albedo.jpg`, `assets/environment/textures/ground_sand/normal.jpg`, `assets/environment/textures/ground_sand/rough.jpg` |
| Brown Mud 02 (`brown_mud_02`) | PBR texture set (albedo/normal/roughness) | Poly Haven — https://polyhaven.com/a/brown_mud_02 | Rob Tuytel | CC0 1.0 | Unrestricted, commercial use allowed | Not required (credited voluntarily) | Downloaded; unmodified | `assets/environment/textures/ground_soil/albedo.jpg`, `assets/environment/textures/ground_soil/normal.jpg`, `assets/environment/textures/ground_soil/rough.jpg` |
| Gravelly Sand (`gravelly_sand`) | PBR texture set (albedo/normal/roughness) | Poly Haven — https://polyhaven.com/a/gravelly_sand | Dario Barresi | CC0 1.0 | Unrestricted, commercial use allowed | Not required (credited voluntarily) | Downloaded; unmodified | `assets/environment/textures/ground_path/albedo.jpg`, `assets/environment/textures/ground_path/normal.jpg`, `assets/environment/textures/ground_path/rough.jpg` |
| Beige Wall 001 (`beige_wall_001`) | PBR texture set (albedo/normal/roughness) | Poly Haven — https://polyhaven.com/a/beige_wall_001 | Dimitrios Savva, Rico Cilliers | CC0 1.0 | Unrestricted, commercial use allowed | Not required (credited voluntarily) | Downloaded; unmodified | `assets/environment/textures/wall_plaster/albedo.jpg`, `assets/environment/textures/wall_plaster/normal.jpg`, `assets/environment/textures/wall_plaster/rough.jpg` |
| Weathered Planks (`weathered_planks`) | PBR texture set (albedo/normal/roughness) | Poly Haven — https://polyhaven.com/a/weathered_planks | Dario Barresi, Dimitrios Savva | CC0 1.0 | Unrestricted, commercial use allowed | Not required (credited voluntarily) | Downloaded; unmodified | `assets/environment/textures/wood_weathered/albedo.jpg`, `assets/environment/textures/wood_weathered/normal.jpg`, `assets/environment/textures/wood_weathered/rough.jpg` |
| Namaqualand Boulder 05 (`namaqualand_boulder_05`) | 3D model (GLB, meshopt, WebP) | Poly Haven — https://polyhaven.com/a/namaqualand_boulder_05 | Jenelle van Heerden, Dario Barresi | CC0 1.0 | Unrestricted, commercial use allowed | Not required (credited voluntarily) | Downloaded; decimated, textures ≤1024 px WebP, meshopt | `assets/environment/models/rock_large.glb` |
| Namaqualand Rocks 01 (`namaqualand_rocks_01`) | 3D model (GLB, meshopt, WebP) | Poly Haven — https://polyhaven.com/a/namaqualand_rocks_01 | Greg Zaal, Jenelle van Heerden | CC0 1.0 | Unrestricted, commercial use allowed | Not required (credited voluntarily) | Downloaded; decimated, textures ≤1024 px WebP, meshopt | `assets/environment/models/rock_small.glb` |
| Searsia Lucida (`searsia_lucida`) | 3D model (GLB, meshopt, WebP) | Poly Haven — https://polyhaven.com/a/searsia_lucida | James Ray Cock, Jenelle van Heerden | CC0 1.0 | Unrestricted, commercial use allowed | Not required (credited voluntarily) | Downloaded; decimated, textures ≤1024 px WebP, meshopt | `assets/environment/models/shrub.glb` |
| Grass Medium 01 (`grass_medium_01`) | 3D model (GLB, meshopt, WebP) | Poly Haven — https://polyhaven.com/a/grass_medium_01 | Rob Tuytel, Rico Cilliers | CC0 1.0 | Unrestricted, commercial use allowed | Not required (credited voluntarily) | Downloaded; decimated, textures ≤1024 px WebP, meshopt | `assets/environment/models/grass.glb` |
| Wooden Crate 01 (`wooden_crate_01`) | 3D model (GLB, meshopt, WebP) | Poly Haven — https://polyhaven.com/a/wooden_crate_01 | James Ray Cock | CC0 1.0 | Unrestricted, commercial use allowed | Not required (credited voluntarily) | Downloaded; decimated, textures ≤1024 px WebP, meshopt | `assets/environment/models/crate.glb` |

## Characters (Saud, Nakhool)

| Asset Name | Asset Type | Source | Creator | License | Usage Rights | Attribution | Modifications | File Path |
|---|---|---|---|---|---|---|---|---|
| Saud, Nakhool (3D) | Code-built 3D characters | Original code following the owner's approved reference image | Written with Claude (AI assistant), directed by Yasmin Almomen; design by Yasmin Almomen | Project licence | Owner's | None | n/a | `components/characters/HeroCharacters.tsx` |
| Character reference image | 2D art (review reference only, not shown in the game) | Supplied by the owner | Owner (origin to be recorded by the owner, incl. any AI tool used) | Owner's | Review only | — | none | `assets/images/reference/hajar-characters-reference.png` |

## AI-generated assets

None generated yet: the Meshy step runs only when the `MESHY_API_KEY` secret exists
(`assets_meshy=0` with "skipping generation" in the CI log). Every generated asset will be listed
here from `assets/hero/meshy-tasks.json` with task id, prompt, date and Meshy plan.

## Assets that existed before the upgrade (not re-audited yet)

The images in `assets/images/` (character portraits, map and stage renders, signs, home screen art,
icons) predate this branch. Their origin (hand-made, AI-generated, or captured from the game) is not
recorded in the repository. **Action for the owner:** confirm the source of each file so the table
can be completed before release; anything with an unknown source should be replaced by a capture
from the upgraded 3D scenes.

| Path | Count | Origin | License status |
|---|---|---|---|
| `assets/images/characters/*.png` | 16 | Not recorded | To confirm |
| `assets/images/map-renders/*.jpg` | 10 | Described in code as "captures from the matching playable 3D scenes" (`constants/content.ts`) | Own work if confirmed |
| `assets/images/stage-renders/*.jpg` | 6 | Described in code as "premium illustrated environments" | To confirm |
| `assets/images/*sign*.png`, `home-game-*.jpg`, `icon.png`, `web-icons/*` | 8 | Not recorded | To confirm |

## Fonts and audio

| Asset | Source | License |
|---|---|---|
| IBM Plex Sans Arabic | `@expo-google-fonts/ibm-plex-sans-arabic` | SIL Open Font License 1.1 (attribution in `THIRD_PARTY_NOTICES.md`, to be added) |
| All sounds and music | Synthesized at runtime with Web Audio (`constants/sound.ts`) | Project licence; no audio files shipped |
