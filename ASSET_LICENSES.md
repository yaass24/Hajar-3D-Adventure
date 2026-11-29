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
