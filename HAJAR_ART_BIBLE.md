# HAJAR | هجر — Art Bible

The single visual standard for every character, environment and prop in the game. Anyone making an asset for Hajar (an artist in Blender, or someone using Meshy / Tripo / Rodin) should be able to match the rest of the game from this page plus the reference images.

**Authority order:** (1) `assets/references/hajar-characters-reference.png` (master sheet: Saud, Nakhool and the oasis); (2) the per-character sheets in `assets/references/*-sheet.png`; (3) this document; (4) real photographs of Al-Ahsa sites for historical buildings. If two sources disagree, the higher one wins. The owner approves any change to a character's identity.

---

## 1. Style in one paragraph

**Premium stylized 3D, warm and friendly, for families.** Rounded, slightly chunky forms with soft bevels; clear silhouettes readable from a phone screen; clean matte materials with gentle texture (no photo-scans, no grime); bright, natural colours under clear daylight. Think a high-end mobile adventure game, not a realistic simulator and not flat low-poly. Everything should look like it belongs in the master sheet.

**Never:** realistic human proportions, horror or grime, neon, washed-out pastel, global orange/sepia/brown filters, generic fantasy architecture, invented "Arabian" ornaments that do not exist in Al-Ahsa, text baked into textures (all signs are in-game Arabic text).

## 2. Characters

### 2.1 Proportions (all humans)
| | Child (Saud) | Adult | Stout adult (merchant) | Elder |
|---|---|---|---|---|
| Height in game | 1.25 m | 1.7 m | 1.7 m | 1.65 m |
| Head : body | 1 : 2 | 1 : 2.5 | 1 : 2.4 | 1 : 2.4 |
| Head shape | large, round, full cheeks | round, defined jaw | round, wider | round, softer |
| Hands | 4 rounded fingers + thumb, mitten-like, oversized ×1.3 | same | same | same |
| Feet | short rounded shoes / sandals | same | same | same |

### 2.2 Face (shared by every human)
- **Eyes:** large glossy black ovals, one big white highlight top-outer and one small lower highlight; no visible iris colour. Eye spacing about one eye-width.
- **Brows:** thick, soft, rounded; dark brown/black (white for the grandfather). Neutral brows are relaxed, never worried.
- **Nose:** small rounded button.
- **Mouth:** open friendly smile by default, dark red interior with a pink tongue; closed smile for calm/thinking.
- **Skin:** warm natural tan `#D9A274`–`#C98B5E` with rosy cheeks `#E89A84` (soft, low opacity). Never orange, never grey.
- **Facial hair:** sculpted as soft solid shapes (no strands): mustache + goatee (farmer, craftsman), full beard (merchant, sailor), white full beard (grandfather).
- **Expressions (blend shapes or swappable eye/mouth meshes):** neutral, happy, surprised, thinking, talking, excited/wink.

### 2.3 Clothing
- Thobes are bright clean white `#F7F5F0` with soft cloth folds, never grey.
- Ghutra/shemagh: white `#FFFFFF` or red-white check (pattern texture, not geometry); black agal `#1A1A1A`, Saud's agal is a thick double ring.
- Bisht: black `#1C1C1E` (Saud), brown `#7A4A2A` (grandfather), with wide gold borders `#F5C344` and simple embroidered patterns.
- Wizar: red-white check (farmer, owner-approved), blue-yellow plaid (sailor).
- Cloth is a solid sculpted shell with real thickness; no see-through back faces, no flat planes.

### 2.4 The cast
| id | Role | Must keep |
|---|---|---|
| `char.saud` | Player | white thobe, white ghutra + thick double agal, black bisht with gold borders |
| `char.nakhool` | Mascot | stepped palm-trunk body, lighter face patch, two gold bands, crown of bright drooping fronds |
| `char.grandfather` | Palace guide | white beard, brown bisht, wooden cane |
| `char.farmer` | Harah / farms / oasis | red check shemagh, white shirt, **red check wizar** |
| `char.merchant` | Souq | full beard, red shemagh, brown vest with gold trim, pouch |
| `char.craftsman` | Bisht tailor | measuring tape, brown vest, scissors |
| `char.sailor` | Port crew | white kufi, blue plaid wizar, striped towel |
| `char.nokhatha`, `char.guide`, `char.factory-worker`, visitors, `char.girl`, `char.mother` | — | No reference sheet yet: make a sheet in the master style first; women and girls wear modest dress (abaya / headscarf) |

### 2.5 Animation
- 30 fps clips, in place (root motion off), same skeleton per character, Mixamo-compatible naming accepted.
- Required for every character: `idle` (breathing + blink), `walk`, `talk`, `wave`. Saud and Nakhool also `run`, `surprise`, `celebrate`, `harvest`, `craft`, `pickup`, `look`.
- Motion is bouncy and readable: slight squash on landing, cloth and fronds follow through (secondary bones). Nothing stiff or robotic.

### 2.6 Technical
- Triangles: Saud 16k, Nakhool 14k, NPCs 16–20k (LOD0). On Low the game shows them with simplified materials.
- One PBR material set per character where possible: base colour + normal + ORM, 2048 px (1024 px is accepted).
- Rig: humanoid, ≤ 60 bones, 4 weights per vertex.

## 3. Environment

### 3.1 Palette (reference values under neutral white light; materials are tuned per material, never with a global filter)
| Element | Colour |
|---|---|
| Palm fronds | `#659D32` (shade) → `#A8CD45` (sunlit tips) |
| Palm trunk | `#98602F` with lighter frond-base blocks |
| Sand | cream `#E8D3AE` |
| Plaster / mud walls | `#F0DCC0` |
| Sandstone (Al-Qarah) | `#D6A474` |
| Sky | `#59B5F5` → pale horizon `#CFE8F8` |
| Water | turquoise `#24B5BD` |
| Gold accents | `#F5C344` |
| Wood | `#8A5A33` |

### 3.2 Vegetation
- **Date palm:** straight or gently leaning trunk made of stacked, slightly offset frond-base blocks (not a smooth cylinder); crown of 14–18 broad faceted fronds that arch up then droop; mature palms carry 2–4 amber date bunches on orange stalks. Silhouette must read as a date palm, not a coconut palm.
- Shrubs, grass and reeds: chunky faceted clumps, bright greens, used sparingly on sand edges and water margins.
- All vegetation sways with the shared wind shader; no bones.

### 3.3 Architecture (historically informed, simplified)
- Al-Ahsa mud-plaster: thick walls, rounded edges, cream plaster, pointed arches, crenellated parapets, protruding wooden roof beams (*danjal*), carved wooden doors.
- **Qasr Ibrahim, Jawatha Mosque, Al-Qaisariya souq and Al-Uqair port** follow real photographs; simplify, never invent. The owner approves the reference photos before generation.
- Modular kits (arch bay 3 m, wall 4 m) so stages can be assembled without new models.

### 3.4 Terrain
- Al-Qarah: tall eroded sandstone pillars with vertical fissures and layered strata; warm sandstone, cool shaded crevices.
- Oasis: cream sand, turquoise canals with cream stone edges, green clusters around water.
- Rocks: chunky faceted shapes with soft bevels.

### 3.5 Factory
Clean, modern, friendly: stainless steel with cream and gold-accented paint, rounded machine housings, readable gauges. Five gameplay stations (wash, extract, filter, concentrate, fill) each fit 2.5 × 2.5 m.

## 4. Lighting and colour
- Neutral white sun `#FFFAF2`, sky-blue hemisphere fill, soft shadows; **Neutral tone mapping**, exposure ≈ 1.0.
- Colour comes from materials, not from light colour or post-processing. No global warm grade.
- Shadows are soft and blue-grey, never black. Interiors (caves, souq) use warm local light sources (lanterns) with a cool fill.

## 5. Quality bar (asset acceptance)
An asset is accepted only if all are true:
1. Matches its reference sheet / photo at a glance (silhouette, colours, key details).
2. Within its triangle budget (`ASSET_INVENTORY.md`) and texture size.
3. No holes, inverted normals, see-through cloth or floating parts; origin at the base centre; Y-up; metres.
4. Correct height in game (the importer normalises to the inventory height).
5. Licence recorded in `ASSET_LICENSES.md` (source, author, licence, date, AI tool and its terms if generated).
6. Reviewed in `/character-review` or `/art-review` screenshots and approved by the owner (id added to `assets/inventory/approved.json`).

## 6. Graphics levels
| | Low | Standard | High |
|---|---|---|---|
| Resolution scale (DPR) | 0.75–1× | 1–1.5× | 1–1.75× |
| Sun shadows | 512, hard | 1024, soft | 2048, soft |
| Ground cover | none | 45 % | 80 % |
| Wind, animated water, MSAA | off | on | on |
| Sky lighting (HDR, web) | off | on | on |
| Procedural texture size | 128 px | 256 px | 512 px |
Values come from `constants/graphicsQuality.ts`. Auto picks the level from the device and steps down if frame rate drops.
