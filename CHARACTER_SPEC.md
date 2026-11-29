# Saud & Nakhool — Character Specification

**Authoritative reference:** `assets/images/reference/hajar-characters-reference.png` (supplied by the owner).
Style: premium stylized low-poly 3D — soft bevelled edges, rounded forms, chibi proportions,
expressive cartoon faces, warm saturated colours, clean matte materials. Not realistic humans.

The game currently renders both characters from code (`components/characters/HeroCharacters.tsx`).
This document is also the brief for an external Image-to-3D model (Meshy / Tripo), in case the owner
prefers generated GLBs. A paid API integration is **not** required: generate in the web app and drop
the files into `assets/incoming/` (see "Delivery").

## Saud (player)

| Part | Must match the reference |
|---|---|
| Proportions | Head ≈ 40 % of total height; head about as wide as the shoulders; short, broad body |
| Head | Large rounded-square head, warm orange-peach skin (`#F6A65D`), no visible ears or hair |
| Eyes | Large glossy black ovals, one big and one small white highlight each, set wide |
| Brows | Short, softly arched, brown, sitting just above the eyes |
| Nose | Small round button, slightly darker than the skin |
| Mouth | Big open D-shaped smile, dark red inside, red tongue, **no teeth showing** |
| Ghutra | White; thick white band across the forehead; soft white panels hugging both cheeks and falling behind to the upper back |
| Agal | Two thick black rings stacked tightly over the band, top ring slightly smaller |
| Thobe | White, visible down the front between the bisht edges, centre placket line |
| Bisht | Black, open front, covering the shoulders and upper arms, falling wide to below the knees |
| Embroidery | Wide gold bands along both front edges from the neck down; gold field with dark diamond motifs and small white / black stitches |
| Hands | Big rounded open hands, separate fingers and thumb |
| Height in game | 1.8 m (head top) |

## Nakhool (mascot)

| Part | Must match the reference |
|---|---|
| Body | Short rounded palm-trunk column, slightly wider at the bottom, warm brown (`#B4733A`) with stepped bark blocks |
| Face | Large lighter warm patch (`#F6BF82`) with stepped "pixel" edges on the upper front of the trunk |
| Eyes / mouth | Large black glossy eyes with white highlights; big open smile, dark red inside, red tongue |
| Leaves | Big faceted bright-green leaves (two greens) radiating from the top and drooping outwards like a crown; face stays clear |
| Bands | Two gold bands around the lower half of the trunk, spaced apart |
| Limbs | Chunky rounded tan arms (`#EF9C53`) with mitten hands; short chunky legs and feet |
| Height in game | ≈ 1.15 m including leaves |

## Animations (both)

Idle breathing, blinking, walk (≈1 m/s), run, wave, talk (mouth open/close), smile, surprise (O mouth,
eyes wide), celebrate (jump, arms up), contextual: harvest (reach up), craft. Secondary motion: bisht
and ghutra panels lag and sway; Nakhool's leaves bounce.

## External Image-to-3D brief (optional path)

- **Input images:** for each character, a single full-body, front-facing, neutral A-pose image on a
  plain light background. The group reference is cropped and shows Saud waving, so it is a poor single
  input. Recommended: give Meshy *multi-image* the reference crop (for face and style) plus front /
  side / back renders from `/character-review?char=saud&view=front|side|back&anim=idle&capture=1`
  (for silhouette and proportions).
- **Prompt (texture):** "Premium stylized low-poly 3D game character, soft bevelled edges, rounded
  shapes, clean matte materials, warm saturated colours, exactly as the reference image."
- **Settings:** topology triangle, target 12–16k faces (Saud), 10–14k (Nakhool); PBR on; A-pose.
- **Rigging:** humanoid auto-rig (Mixamo-compatible) for both; Nakhool may need manual weights in Blender.
- **Licence:** paid plan (owner owns the output) — record plan and date in `ASSET_LICENSES.md`.

## Delivery

Put files in `assets/incoming/` named `saud.glb`, `saud_walk.glb`, `nakhool.glb`, `nakhool_walk.glb`
(FBX / BLEND also accepted). The CI pipeline optimizes them and the game switches to them automatically
on the web build (`OasisSaud` / `OasisNakhool`); the code-built characters remain the fallback.
