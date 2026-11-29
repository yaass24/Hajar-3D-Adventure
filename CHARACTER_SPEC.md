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

## Unified cast (design system)

All human characters are built by `HajarPerson` (`components/characters/HajarCast.tsx`) from one shared
kit (`characterKit.tsx`): same head and face construction, eye design, bevels, materials, rig and
animation driver. Owner sheets in `assets/images/reference/*-sheet.png`.

| Character | Sheet | Identity kept | In-game NPC role (to confirm) |
|---|---|---|---|
| Saud | saud-sheet.png | white ghutra + double black agal, white thobe, black bisht with gold embroidery, black shoes | player |
| Nakhool | nakhool-sheet.png | palm trunk body, stepped face patch, drooping leaf crown, two gold bands, chunky limbs | companion |
| Grandfather (الجد) | grandfather-sheet.png | white beard and brows, white ghutra + agal, brown bisht with gold trim, cane | `grandfather` (palace) |
| Craftsman / tailor (الخياط) | craftsman-sheet.png | mustache + goatee, ghutra + agal, brown vest with gold trim, measuring tape, thread spools, back bow | `craftsman` |
| Merchant (التاجر) | merchant-sheet.png | full beard, red-check shemagh + agal, brown vest, leather pouch, sack | `host` (souq)? |
| Farmer (الفلاح) | farmer-sheet.png | red-check shemagh wrap, **red wizar** (per owner), mustache + goatee, sandals | `farmer` |
| Worker / sailor (البحّار) | worker-wizar-sheet.png | crochet kufi, full beard, short-sleeve shirt, blue plaid wizar, striped shoulder cloth, sandals | `nokhatha` crew / `friend`? |

Not yet designed (no sheet supplied): `girl`, `mother`, `elder` (distinct from the grandfather).

## Image-to-3D input pack (optional external path)

`assets/images/reference/image-to-3d/<character>/<view>.png` — every view cut out of the owner's
sheets, centred on white, 1024×1024: front, three-quarter, side, back (and back three-quarter where
the sheet has it). 31 images for 7 characters.

Meshy (web app, no API needed): **Multi-Image to 3D** with `front`, `side`, `back`, `threequarter`.
Settings: Meshy 7.1 (latest), PBR on, A-pose off (sheets are in a relaxed T/A stance), remesh on,
triangle topology, target faces — Saud 16k, Nakhool 14k, adults 18k, merchant 20k. Then **Auto-Rig**
(humanoid, Mixamo skeleton, height: Saud 1.25 m, adults 1.7 m; Nakhool may need manual weights) and
add animations: idle, walk, run, wave, talk, celebrate (+ harvest for the farmer, carry for the worker).
Tripo: same images with its multi-view mode.

Export GLB and put it in `assets/incoming/<character>.glb` (and `<character>_walk.glb` etc. for
clips). CI optimizes it (meshopt + WebP ≤ 1024 px) into `assets/hero/`. Saud and Nakhool switch to
the GLB automatically on the web build; NPCs will be wired the same way after lineup approval.
