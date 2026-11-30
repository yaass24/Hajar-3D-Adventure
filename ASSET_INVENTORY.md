# HAJAR — Complete Asset Inventory

Generated from `assets/inventory/assets.json` by `scripts/assets/inventory.mjs` — edit the JSON, not this file.

**61 assets.** Status: ✅ delivered and approved · 🟡 delivered, awaiting approval · ⬜ not delivered (game uses the code-built fallback).

**Delivery:** export GLB (glTF 2.0, Y-up, metres, origin at the base centre, one PBR metal-rough material set where possible) and drop it in `assets/incoming/<id>.glb`. Animation clips: `assets/incoming/<id>@<clip>.glb` (same skeleton). CI optimizes it into `assets/models/<category>/` and reports triangles vs budget. Approve an asset by adding its id to `assets/inventory/approved.json`; only approved assets replace their fallback in the game (the review pages always show delivered assets).

**Style suffix used in every environment prompt:** premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white

**Style suffix used in every character prompt:** premium stylized 3D chibi game character, large rounded head, big glossy black eyes with white highlights, button nose, open friendly smile, smooth sculpted clothing with soft folds, clean matte materials, warm natural skin, exactly as the reference sheet, A-pose, isolated on white

## Characters

### ⬜ `char.saud` — Saud (player) (سعود)

| | |
|---|---|
| Priority | 1 |
| Reference | assets/references/image-to-3d/saud/ + assets/references/hajar-characters-reference.png |
| Geometry | Single skinned mesh, face with separate eye meshes (blink/expressions), bisht and ghutra as cloth with secondary bones |
| Textures | 2k base colour + normal + ORM (1 material set), or 1k on Low |
| Triangle budget | 16,000 |
| Height in game | 1.25 m |
| Animations | idle (breathing, blink), walk, run, wave, talk, surprise, celebrate, harvest (reach up), craft, pick up, look around |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/char.saud.glb` |
| Library path | `assets/models/characters/char.saud.glb` |
| Replaces (fallback) | SaudHero3D (code-built) |
| Notes | Master character. Expressions: neutral, happy, surprised, thinking, talking, excited (wink). |

**Generation prompt:**

```
Saudi boy in white thobe, white ghutra with thick double black agal, black bisht with wide gold embroidered borders and gold hem, black shoes, premium stylized 3D chibi game character, large rounded head, big glossy black eyes with white highlights, button nose, open friendly smile, smooth sculpted clothing with soft folds, clean matte materials, warm natural skin, exactly as the reference sheet, A-pose, isolated on white
```

### ⬜ `char.nakhool` — Nakhool (mascot) (نخول)

| | |
|---|---|
| Priority | 1 |
| Reference | assets/references/image-to-3d/nakhool/ + assets/references/nakhool-sheet.png |
| Geometry | Single skinned mesh; leaf crown with 4–6 bones for bounce |
| Textures | 2k base colour + normal + ORM |
| Triangle budget | 14,000 |
| Height in game | 1.1 m |
| Animations | idle (breathing, blink), walk, run, wave, talk, surprise, celebrate, cheer, point |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/char.nakhool.glb` |
| Library path | `assets/models/characters/char.nakhool.glb` |
| Replaces (fallback) | NakhoolHero3D (code-built) |
| Notes | Expressions: happy, excited (closed eyes), wink. |

**Generation prompt:**

```
Cute palm-trunk mascot: tapered brown trunk with stepped bark blocks, large lighter stepped face patch, big glossy eyes, open smile, crown of broad drooping bright-green palm leaves, two gold bands, chunky tan arms and feet, premium stylized 3D chibi game character, large rounded head, big glossy black eyes with white highlights, button nose, open friendly smile, smooth sculpted clothing with soft folds, clean matte materials, warm natural skin, exactly as the reference sheet, A-pose, isolated on white
```

## Stage: oasis

### ⬜ `oasis.palm-mature` — Mature date palm (نخلة مثمرة)

| | |
|---|---|
| Priority | 1 |
| Reference | assets/references/environment/palm-stylized.png + assets/references/environment/palm-trunk.png |
| Geometry | Trunk + crown in one mesh; crown vertex colour/attribute for wind sway |
| Textures | 1k base colour + normal (trunk), fronds vertex coloured or 512 px |
| Triangle budget | 6,000 |
| Height in game | 5.5 m |
| Animations | wind sway (shader, no bones) |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/oasis.palm-mature.glb` |
| Library path | `assets/models/vegetation/oasis.palm-mature.glb` |
| Replaces (fallback) | HeritagePalm3D |
| Notes | Instanced ~100× in the oasis: keep LOD1 at 2k tris. |

**Generation prompt:**

```
Mature Arabian date palm, straight trunk of stacked stylized bark segments (cut frond bases), crown of 14–18 broad faceted curved green fronds, three hanging date bunches on orange stalks, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `oasis.palm-young` — Young date palm (نخلة صغيرة)

| | |
|---|---|
| Priority | 1 |
| Reference | assets/references/environment/palm-stylized.png |
| Geometry | As above |
| Textures | As above |
| Triangle budget | 4,000 |
| Height in game | 3.2 m |
| Animations | wind sway (shader) |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/oasis.palm-young.glb` |
| Library path | `assets/models/vegetation/oasis.palm-young.glb` |
| Replaces (fallback) | HeritagePalm3D |


**Generation prompt:**

```
Young date palm, short thick stylized trunk, full rounded crown of broad faceted green fronds, no fruit, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `oasis.date-cluster` — Date bunch (ripe / unripe / damaged) (عذق تمر)

| | |
|---|---|
| Priority | 1 |
| Reference | assets/references/environment/palm-stylized.png |
| Geometry | One mesh; three material variants: amber-brown (ripe), yellow-green (unripe), dark spotted (damaged) |
| Textures | 512 px |
| Triangle budget | 2,500 |
| Height in game | 0.6 m |
| Animations | sway (shader) |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/oasis.date-cluster.glb` |
| Library path | `assets/models/props/oasis.date-cluster.glb` |
| Replaces (fallback) | DateCluster |
| Notes | Gameplay object: pivot at stalk top. |

**Generation prompt:**

```
Hanging bunch of Khalas dates on a curved orange stalk, about 40 glossy oval dates, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `oasis.heritage-house` — Al-Ahsa heritage farmhouse (البيت التراثي)

| | |
|---|---|
| Priority | 1 |
| Reference | assets/references/environment/heritage-arcade-building.png |
| Geometry | Modular or single mesh; separate door meshes |
| Textures | 2k plaster trim sheet + 1k wood |
| Triangle budget | 25,000 |
| Height in game | 7 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/oasis.heritage-house.glb` |
| Library path | `assets/models/architecture/oasis.heritage-house.glb` |
| Replaces (fallback) | OasisHeritageHouse |


**Generation prompt:**

```
Two-storey Al-Ahsa mud-plaster farmhouse, cream plaster walls, row of pointed arches on the ground floor, wooden doors, crenellated parapet, protruding wooden roof beams, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `oasis.bridge` — Wooden canal bridge (جسر خشبي)

| | |
|---|---|
| Priority | 2 |
| Reference | assets/references/environment/oasis-scene-nakhool-sheet.png |
| Geometry | Single mesh |
| Textures | 1k wood |
| Triangle budget | 2,500 |
| Height in game | 0.5 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/oasis.bridge.glb` |
| Library path | `assets/models/architecture/oasis.bridge.glb` |
| Replaces (fallback) | bridge boxes |


**Generation prompt:**

```
Small rustic wooden footbridge over an irrigation canal, planks and low rails, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `oasis.canal-kit` — Irrigation canal kit (straight, corner, end) (قناة ري)

| | |
|---|---|
| Priority | 2 |
| Reference | assets/references/environment/oasis-pool-and-paving.png |
| Geometry | 3 meshes, water surface separate (game shader) |
| Textures | 1k stone |
| Triangle budget | 1,500 |
| Height in game | 0.3 m |
| Animations | none (water is a shader) |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/oasis.canal-kit.glb` |
| Library path | `assets/models/terrain/oasis.canal-kit.glb` |
| Replaces (fallback) | IrrigationChannel |


**Generation prompt:**

```
Traditional irrigation canal segment with cream stone/mud edges, 1.2 m wide, 4 m long; corner and end pieces, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `oasis.rock-set` — Stylized sandstone rocks (5 variants) (صخور)

| | |
|---|---|
| Priority | 2 |
| Reference | assets/references/environment/qarah-rock-formations.png |
| Geometry | 5 meshes in one GLB |
| Textures | 1k shared |
| Triangle budget | 1,500 |
| Height in game | 1.2 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/oasis.rock-set.glb` |
| Library path | `assets/models/terrain/oasis.rock-set.glb` |
| Replaces (fallback) | Poly Haven rocks |
| Notes | Per rock. |

**Generation prompt:**

```
Set of five chunky faceted sandstone rocks and boulders, warm beige-orange, soft bevels, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `oasis.shrub-set` — Stylized shrubs and grass clumps (4 variants) (شجيرات)

| | |
|---|---|
| Priority | 2 |
| Reference | assets/references/environment/desert-shrubs.png |
| Geometry | 4 meshes |
| Textures | vertex colour |
| Triangle budget | 800 |
| Height in game | 0.5 m |
| Animations | wind sway (shader) |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/oasis.shrub-set.glb` |
| Library path | `assets/models/vegetation/oasis.shrub-set.glb` |
| Replaces (fallback) | GroundCover / Poly Haven shrub |


**Generation prompt:**

```
Set of four stylized desert shrubs and grass clumps, bright green, chunky faceted leaves, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `oasis.sidr-tree` — Sidr (kanar) tree (شجرة الكنار)

| | |
|---|---|
| Priority | 3 |
| Reference | assets/references/environment/palm-stylized.png |
| Geometry | Single mesh |
| Textures | 1k |
| Triangle budget | 5,000 |
| Height in game | 4 m |
| Animations | wind sway (shader) |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/oasis.sidr-tree.glb` |
| Library path | `assets/models/vegetation/oasis.sidr-tree.glb` |
| Replaces (fallback) | Citrus3D kanar |


**Generation prompt:**

```
Stylized sidr (Christ's thorn jujube) tree, rounded dense green crown, twisted trunk, small yellow fruit, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

## Stage: qarah

### ⬜ `qarah.rock-pillars` — Al-Qarah rock pillars (6 variants) (أعمدة جبل القارة)

| | |
|---|---|
| Priority | 1 |
| Reference | assets/references/environment/qarah-rock-formations.png |
| Geometry | 6 meshes; LOD1 each |
| Textures | 2k tiling sandstone + detail normal |
| Triangle budget | 8,000 |
| Height in game | 8 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/qarah.rock-pillars.glb` |
| Library path | `assets/models/terrain/qarah.rock-pillars.glb` |
| Replaces (fallback) | QarahWorld rocks |
| Notes | Recognizable mesa silhouettes; no generic cubes. |

**Generation prompt:**

```
Tall eroded sandstone pillars of Jabal Al-Qarah, vertical fissures, layered warm sandstone, rounded weathered tops, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `qarah.cliff-wall` — Sandstone cliff wall modules (جدار صخري)

| | |
|---|---|
| Priority | 1 |
| Reference | assets/references/environment/qarah-rock-formations.png |
| Geometry | 3 meshes (straight, corner, end) |
| Textures | 2k tiling |
| Triangle budget | 6,000 |
| Height in game | 6 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/qarah.cliff-wall.glb` |
| Library path | `assets/models/terrain/qarah.cliff-wall.glb` |
| Replaces (fallback) | QarahWorld walls |


**Generation prompt:**

```
Modular sandstone cliff wall with narrow vertical crevices, layered strata, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `qarah.cave-entrance` — Cave entrance and narrow passage (مدخل الكهف)

| | |
|---|---|
| Priority | 1 |
| Reference | assets/references/environment/qarah-rock-formations.png |
| Geometry | 2 meshes, inside faces closed |
| Textures | 2k |
| Triangle budget | 10,000 |
| Height in game | 4 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/qarah.cave-entrance.glb` |
| Library path | `assets/models/terrain/qarah.cave-entrance.glb` |
| Replaces (fallback) | QarahWorld caves |
| Notes | Echo cave, light fissure, shadow clock puzzles stay in code. |

**Generation prompt:**

```
Natural sandstone cave entrance with a narrow passage, smooth eroded walls, light falling from a fissure, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

## Stage: palace

### ⬜ `char.grandfather` — Grandfather (الجد)

| | |
|---|---|
| Priority | 1 |
| Reference | assets/references/image-to-3d/grandfather/ |
| Geometry | Skinned mesh + separate cane prop (parented to right hand bone) |
| Textures | 2k / 1k |
| Triangle budget | 18,000 |
| Height in game | 1.7 m |
| Animations | idle (breathing, blink), walk, run, wave, talk, lean on cane, walk with cane, point |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/char.grandfather.glb` |
| Library path | `assets/models/characters/char.grandfather.glb` |
| Replaces (fallback) | Npc3D grandfather |
| Notes | Leads the palace stage. |

**Generation prompt:**

```
Elderly Saudi grandfather with white beard and bushy white brows, rosy cheeks, white ghutra with black agal, white thobe, brown bisht with gold borders, wooden cane in right hand, premium stylized 3D chibi game character, large rounded head, big glossy black eyes with white highlights, button nose, open friendly smile, smooth sculpted clothing with soft folds, clean matte materials, warm natural skin, exactly as the reference sheet, A-pose, isolated on white
```

### ⬜ `palace.arch-module` — Palace arcade arch module (قوس الرواق)

| | |
|---|---|
| Priority | 1 |
| Reference | assets/references/grandfather-sheet.png (style) + real Ibrahim Palace photos |
| Geometry | Modular 3 m bay |
| Textures | 2k plaster trim sheet |
| Triangle budget | 3,000 |
| Height in game | 4 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/palace.arch-module.glb` |
| Library path | `assets/models/architecture/palace.arch-module.glb` |
| Replaces (fallback) | PalaceWorld arches |
| Notes | Follow real photos of Qasr Ibrahim (Heritage Commission). No invented ornament. |

**Generation prompt:**

```
Ibrahim Palace (Hofuf) pointed arch arcade module, thick cream plaster, square pillars, simple capitals, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `palace.wall-crenellated` — Fortified wall with crenellations (سور القصر)

| | |
|---|---|
| Priority | 1 |
| Reference | assets/references/environment/heritage-arcade-building.png |
| Geometry | Modular 4 m |
| Textures | 2k plaster |
| Triangle budget | 2,000 |
| Height in game | 5 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/palace.wall-crenellated.glb` |
| Library path | `assets/models/architecture/palace.wall-crenellated.glb` |
| Replaces (fallback) | PalaceWorld walls |


**Generation prompt:**

```
Thick mud-plaster fort wall with stepped crenellations and small drainage spouts, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `palace.dome-mosque` — Al-Qubba mosque dome (قبة المسجد)

| | |
|---|---|
| Priority | 1 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Single mesh |
| Textures | 1k |
| Triangle budget | 8,000 |
| Height in game | 10 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/palace.dome-mosque.glb` |
| Library path | `assets/models/architecture/palace.dome-mosque.glb` |
| Replaces (fallback) | PalaceWorld dome |
| Notes | Historically informed: match photos. |

**Generation prompt:**

```
Ottoman-era single large white dome on a square base, as at the Ibrahim Palace mosque, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `palace.wooden-door` — Traditional carved wooden door (باب خشبي)

| | |
|---|---|
| Priority | 2 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Door + frame, hinged pivot for opening |
| Textures | 1k wood |
| Triangle budget | 2,500 |
| Height in game | 2.4 m |
| Animations | open (pivot) |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/palace.wooden-door.glb` |
| Library path | `assets/models/architecture/palace.wooden-door.glb` |
| Replaces (fallback) | boxes |
| Notes | Shared across stages. |

**Generation prompt:**

```
Traditional Al-Ahsa double wooden door, carved panels, metal studs, painted geometric details, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `palace.courtyard-well` — Courtyard well (بئر الفناء)

| | |
|---|---|
| Priority | 2 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Single mesh |
| Textures | 1k |
| Triangle budget | 2,500 |
| Height in game | 2 m |
| Animations | bucket bob |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/palace.courtyard-well.glb` |
| Library path | `assets/models/props/palace.courtyard-well.glb` |
| Replaces (fallback) | PalaceWorld well |


**Generation prompt:**

```
Traditional stone well with wooden pulley frame and rope bucket, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

## Stage: market

### ⬜ `char.merchant` — Merchant (التاجر)

| | |
|---|---|
| Priority | 1 |
| Reference | assets/references/image-to-3d/merchant/ |
| Geometry | Skinned mesh + pouch/sack props |
| Textures | 2k / 1k |
| Triangle budget | 20,000 |
| Height in game | 1.7 m |
| Animations | idle (breathing, blink), walk, run, wave, talk, present goods (open arms), think, wink |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/char.merchant.glb` |
| Library path | `assets/models/characters/char.merchant.glb` |
| Replaces (fallback) | Npc3D host |
| Notes | Souq stall keepers (dates, paste, syrup, packaging). |

**Generation prompt:**

```
Friendly stout Saudi merchant with full black beard, red-and-white shemagh with black agal, white thobe, brown leather vest with gold trim and palm emblem, leather pouch on belt and small burlap sack, premium stylized 3D chibi game character, large rounded head, big glossy black eyes with white highlights, button nose, open friendly smile, smooth sculpted clothing with soft folds, clean matte materials, warm natural skin, exactly as the reference sheet, A-pose, isolated on white
```

### ⬜ `char.craftsman` — Craftsman / bisht tailor (الخياط)

| | |
|---|---|
| Priority | 1 |
| Reference | assets/references/image-to-3d/craftsman/ |
| Geometry | Skinned mesh + tape/scissors props |
| Textures | 2k / 1k |
| Triangle budget | 18,000 |
| Height in game | 1.7 m |
| Animations | idle (breathing, blink), walk, run, wave, talk, sew / measure, show bisht |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/char.craftsman.glb` |
| Library path | `assets/models/characters/char.craftsman.glb` |
| Replaces (fallback) | Npc3D craftsman |
| Notes | Bisht shop. |

**Generation prompt:**

```
Saudi bisht tailor with black mustache and goatee, white ghutra with black agal, white thobe, brown vest with gold trim, yellow measuring tape around the neck, scissors and thread spools in pockets, bow tied at the back, premium stylized 3D chibi game character, large rounded head, big glossy black eyes with white highlights, button nose, open friendly smile, smooth sculpted clothing with soft folds, clean matte materials, warm natural skin, exactly as the reference sheet, A-pose, isolated on white
```

### ⬜ `market.storefront` — Qaisariya shop front (2 variants) (دكان القيصرية)

| | |
|---|---|
| Priority | 1 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Modular 3 m |
| Textures | 2k |
| Triangle budget | 6,000 |
| Height in game | 3.5 m |
| Animations | shutter open |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/market.storefront.glb` |
| Library path | `assets/models/architecture/market.storefront.glb` |
| Replaces (fallback) | MarketWorld stalls |
| Notes | Signs stay as in-game Arabic text. |

**Generation prompt:**

```
Al-Qaisariya souq shop front under a pointed arch, wooden folding doors, shelves, small sign board (blank), premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `market.corridor-roof` — Covered souq corridor module (سقف السوق)

| | |
|---|---|
| Priority | 2 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Modular 3 m |
| Textures | 1k |
| Triangle budget | 3,000 |
| Height in game | 4.5 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/market.corridor-roof.glb` |
| Library path | `assets/models/architecture/market.corridor-roof.glb` |
| Replaces (fallback) | MarketWorld roof |


**Generation prompt:**

```
Covered souq corridor bay with wooden beams and palm-frond ceiling, light gaps, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `market.displays` — Merchant displays (dates, paste, syrup, packaging) (عروض الدكاكين)

| | |
|---|---|
| Priority | 2 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | One GLB, named sub-meshes |
| Textures | 1k atlas |
| Triangle budget | 6,000 |
| Height in game | 1 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/market.displays.glb` |
| Library path | `assets/models/props/market.displays.glb` |
| Replaces (fallback) | MarketWorld props |


**Generation prompt:**

```
Set: woven baskets of dates, ajwa paste trays, clay and glass syrup jars, stacked gift boxes, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `market.bisht-rack` — Bisht display rack (عرض البشوت)

| | |
|---|---|
| Priority | 2 |
| Reference | assets/references/saud-sheet.png (gold embroidery) |
| Geometry | One mesh; bishts with sway bone optional |
| Textures | 1k |
| Triangle budget | 6,000 |
| Height in game | 2 m |
| Animations | sway |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/market.bisht-rack.glb` |
| Library path | `assets/models/props/market.bisht-rack.glb` |
| Replaces (fallback) | MarketWorld bisht shop |


**Generation prompt:**

```
Wooden rack with three hanging bishts (black, brown, cream) with gold embroidered borders, fabric bolts on a shelf, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `market.lantern` — Brass lantern (فانوس)

| | |
|---|---|
| Priority | 3 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Single mesh + emissive |
| Textures | 512 |
| Triangle budget | 1,200 |
| Height in game | 0.5 m |
| Animations | flicker (light) |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/market.lantern.glb` |
| Library path | `assets/models/props/market.lantern.glb` |
| Replaces (fallback) | Lantern |


**Generation prompt:**

```
Traditional brass lantern with geometric cut-outs, warm glow, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

## Stage: jawatha

### ⬜ `char.guide` — Guide (المرشد)

| | |
|---|---|
| Priority | 2 |
| Reference | REFERENCE SHEET NEEDED (make it in the same style as the Saud sheet first) |
| Geometry | Skinned mesh |
| Textures | 2k / 1k |
| Triangle budget | 16,000 |
| Height in game | 1.7 m |
| Animations | idle (breathing, blink), walk, run, wave, talk |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/char.guide.glb` |
| Library path | `assets/models/characters/char.guide.glb` |
| Replaces (fallback) | Npc3D elder |
| Notes | No reference sheet yet: create a front/side/back sheet in the master style before Image-to-3D. |

**Generation prompt:**

```
Calm heritage guide, trimmed beard, white ghutra with agal, light thobe, holding a small book, premium stylized 3D chibi game character, large rounded head, big glossy black eyes with white highlights, button nose, open friendly smile, smooth sculpted clothing with soft folds, clean matte materials, warm natural skin, exactly as the reference sheet, A-pose, isolated on white
```

### ⬜ `jawatha.mosque` — Jawatha Mosque (historically informed) (مسجد جواثا)

| | |
|---|---|
| Priority | 1 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Single building + low boundary walls |
| Textures | 2k plaster |
| Triangle budget | 20,000 |
| Height in game | 4 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/jawatha.mosque.glb` |
| Library path | `assets/models/architecture/jawatha.mosque.glb` |
| Replaces (fallback) | NewStagesPreview Jawatha |
| Notes | Must follow the restored site photos (Heritage Commission). Owner to approve references. |

**Generation prompt:**

```
Historically informed Jawatha Mosque as restored: low cream mud-plaster walls, simple flat roof on arches and columns, small entrance; no invented domes or minaret details, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `jawatha.info-plaque` — Information plaque (لوحة تعريفية)

| | |
|---|---|
| Priority | 3 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Single mesh |
| Textures | 512 |
| Triangle budget | 600 |
| Height in game | 1.2 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/jawatha.info-plaque.glb` |
| Library path | `assets/models/props/jawatha.info-plaque.glb` |
| Replaces (fallback) | GoldPlaque |


**Generation prompt:**

```
Stone plinth with a blank bronze plaque for in-game Arabic text, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

## Stage: harah

### ⬜ `char.farmer` — Farmer (red wizar) (الفلاح)

| | |
|---|---|
| Priority | 1 |
| Reference | assets/references/image-to-3d/farmer/ |
| Geometry | Skinned mesh; wizar as skirt with 2 cloth bones |
| Textures | 2k / 1k |
| Triangle budget | 18,000 |
| Height in game | 1.7 m |
| Animations | idle (breathing, blink), walk, run, wave, talk, harvest, plant (kneel), pick from palm, carry hoe |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/char.farmer.glb` |
| Library path | `assets/models/characters/char.farmer.glb` |
| Replaces (fallback) | Npc3D farmer |
| Notes | Owner-approved: red wizar. The farmer sheet shows a thobe; generate with the wizar. |

**Generation prompt:**

```
Al-Ahsa farmer with mustache and goatee, red-and-white checked shemagh wrapped on the head, white short shirt over a traditional red checked wizar (wrap skirt) to the shins, brown leather sandals, premium stylized 3D chibi game character, large rounded head, big glossy black eyes with white highlights, button nose, open friendly smile, smooth sculpted clothing with soft folds, clean matte materials, warm natural skin, exactly as the reference sheet, A-pose, isolated on white
```

### ⬜ `harah.spring-pool` — Spring pool rim (حوض العين)

| | |
|---|---|
| Priority | 1 |
| Reference | assets/references/environment/oasis-pool-and-paving.png |
| Geometry | Single mesh; water separate |
| Textures | 2k stone |
| Triangle budget | 8,000 |
| Height in game | 1 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/harah.spring-pool.glb` |
| Library path | `assets/models/terrain/harah.spring-pool.glb` |
| Replaces (fallback) | NewStagesPreview spring |


**Generation prompt:**

```
Natural spring pool rim of stacked stone and rock, steps down to the water, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `harah.irrigation-gate` — Irrigation gate (sluice) (بوابة الري)

| | |
|---|---|
| Priority | 1 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Frame + board (separate node for lift) |
| Textures | 1k |
| Triangle budget | 2,500 |
| Height in game | 1.2 m |
| Animations | open / close (lift board) |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/harah.irrigation-gate.glb` |
| Library path | `assets/models/props/harah.irrigation-gate.glb` |
| Replaces (fallback) | water gates |
| Notes | Puzzle object: keep node names gate_frame, gate_board. |

**Generation prompt:**

```
Traditional wooden irrigation sluice gate in a stone frame, liftable wooden board, rope wheel, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `harah.reeds` — Reeds and water plants (نباتات مائية)

| | |
|---|---|
| Priority | 3 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Single mesh |
| Textures | vertex colour |
| Triangle budget | 800 |
| Height in game | 1.2 m |
| Animations | wind sway (shader) |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/harah.reeds.glb` |
| Library path | `assets/models/vegetation/harah.reeds.glb` |
| Replaces (fallback) | reeds |


**Generation prompt:**

```
Clump of tall stylized reeds and broad water-plant leaves, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

## Stage: farms

### ⬜ `farms.rose-bush` — Hasawi rose bush (الورد الحساوي)

| | |
|---|---|
| Priority | 1 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Single mesh |
| Textures | 1k |
| Triangle budget | 3,000 |
| Height in game | 0.9 m |
| Animations | sway; pick (bloom hidden) |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/farms.rose-bush.glb` |
| Library path | `assets/models/vegetation/farms.rose-bush.glb` |
| Replaces (fallback) | farms roses |
| Notes | Puzzle uses individual blooms: keep blooms as separate named nodes. |

**Generation prompt:**

```
Hasawi rose bush, dense green leaves, many pink Damask roses, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `farms.lime-tree` — Hasawi lime tree (شجرة اللومي)

| | |
|---|---|
| Priority | 1 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Single mesh |
| Textures | 1k |
| Triangle budget | 4,000 |
| Height in game | 2.5 m |
| Animations | sway |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/farms.lime-tree.glb` |
| Library path | `assets/models/vegetation/farms.lime-tree.glb` |
| Replaces (fallback) | Citrus3D |


**Generation prompt:**

```
Small Hasawi lime tree, rounded crown, green limes (some yellowing for drying), premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `farms.rice-paddy` — Hasawi red rice paddy patch (حقل الأرز الحساوي)

| | |
|---|---|
| Priority | 2 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Tileable patch |
| Textures | 1k |
| Triangle budget | 3,000 |
| Height in game | 0.6 m |
| Animations | wind sway |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/farms.rice-paddy.glb` |
| Library path | `assets/models/vegetation/farms.rice-paddy.glb` |
| Replaces (fallback) | farms rice |


**Generation prompt:**

```
Flooded rice paddy patch 2×2 m with stylized rice stalks and mud bunds, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `farms.jameed-corner` — Jameed corner (ركن الجميد)

| | |
|---|---|
| Priority | 2 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | One GLB |
| Textures | 1k |
| Triangle budget | 4,000 |
| Height in game | 1 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/farms.jameed-corner.glb` |
| Library path | `assets/models/props/farms.jameed-corner.glb` |
| Replaces (fallback) | farms jameed |


**Generation prompt:**

```
Traditional corner with dried jameed balls on a woven tray, clay pots, small wooden bench, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `farms.tools` — Farming tools and baskets (أدوات زراعية)

| | |
|---|---|
| Priority | 3 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | One GLB, named sub-meshes |
| Textures | 1k atlas |
| Triangle budget | 3,000 |
| Height in game | 1 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/farms.tools.glb` |
| Library path | `assets/models/props/farms.tools.glb` |
| Replaces (fallback) | Basket3D etc. |


**Generation prompt:**

```
Set: hoe, sickle, palm-leaf baskets (khoos), date-picking rope belt, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

## Stage: factory

### ⬜ `char.factory-worker` — Factory Worker (عامل المصنع)

| | |
|---|---|
| Priority | 2 |
| Reference | REFERENCE SHEET NEEDED (make it in the same style as the Saud sheet first) |
| Geometry | Skinned mesh |
| Textures | 2k / 1k |
| Triangle budget | 16,000 |
| Height in game | 1.7 m |
| Animations | idle (breathing, blink), walk, run, wave, talk |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/char.factory-worker.glb` |
| Library path | `assets/models/characters/char.factory-worker.glb` |
| Replaces (fallback) | (new) |
| Notes | No reference sheet yet: create a front/side/back sheet in the master style before Image-to-3D. |

**Generation prompt:**

```
Date-factory worker, white thobe or overalls, hairnet cap, apron, gloves (food-safety look, friendly face), premium stylized 3D chibi game character, large rounded head, big glossy black eyes with white highlights, button nose, open friendly smile, smooth sculpted clothing with soft folds, clean matte materials, warm natural skin, exactly as the reference sheet, A-pose, isolated on white
```

### ⬜ `factory.station-wash` — Station: wash (الفرز والغسيل)

| | |
|---|---|
| Priority | 1 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Single mesh; moving parts as separate named nodes (lid, nozzle, belt) |
| Textures | 1k metal + paint atlas |
| Triangle budget | 8,000 |
| Height in game | 2.2 m |
| Animations | machine idle loop (code-driven nodes) |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/factory.station-wash.glb` |
| Library path | `assets/models/machinery/factory.station-wash.glb` |
| Replaces (fallback) | FactoryWorld wash |
| Notes | One of the five gameplay stations: keep footprint about 2.5×2.5 m. |

**Generation prompt:**

```
Clean modern date-syrup (dibs) factory date sorting and washing station: stainless sorting table, water spray bar, crates of dates, friendly stylized look, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `factory.station-extract` — Station: extract (الاستخلاص)

| | |
|---|---|
| Priority | 1 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Single mesh; moving parts as separate named nodes (lid, nozzle, belt) |
| Textures | 1k metal + paint atlas |
| Triangle budget | 8,000 |
| Height in game | 2.2 m |
| Animations | machine idle loop (code-driven nodes) |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/factory.station-extract.glb` |
| Library path | `assets/models/machinery/factory.station-extract.glb` |
| Replaces (fallback) | FactoryWorld extract |
| Notes | One of the five gameplay stations: keep footprint about 2.5×2.5 m. |

**Generation prompt:**

```
Clean modern date-syrup (dibs) factory extraction station: stainless steam kettle with lid and control panel, friendly stylized look, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `factory.station-filter` — Station: filter (الترشيح والفصل)

| | |
|---|---|
| Priority | 1 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Single mesh; moving parts as separate named nodes (lid, nozzle, belt) |
| Textures | 1k metal + paint atlas |
| Triangle budget | 8,000 |
| Height in game | 2.2 m |
| Animations | machine idle loop (code-driven nodes) |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/factory.station-filter.glb` |
| Library path | `assets/models/machinery/factory.station-filter.glb` |
| Replaces (fallback) | FactoryWorld filter |
| Notes | One of the five gameplay stations: keep footprint about 2.5×2.5 m. |

**Generation prompt:**

```
Clean modern date-syrup (dibs) factory filtration station: filter press with plates and collection tray, friendly stylized look, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `factory.station-concentrate` — Station: concentrate (التركيز والتبخير)

| | |
|---|---|
| Priority | 1 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Single mesh; moving parts as separate named nodes (lid, nozzle, belt) |
| Textures | 1k metal + paint atlas |
| Triangle budget | 8,000 |
| Height in game | 2.2 m |
| Animations | machine idle loop (code-driven nodes) |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/factory.station-concentrate.glb` |
| Library path | `assets/models/machinery/factory.station-concentrate.glb` |
| Replaces (fallback) | FactoryWorld concentrate |
| Notes | One of the five gameplay stations: keep footprint about 2.5×2.5 m. |

**Generation prompt:**

```
Clean modern date-syrup (dibs) factory concentration station: evaporator tank with gauges and steam pipe, friendly stylized look, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `factory.station-fill` — Station: fill (الفحص والتعبئة)

| | |
|---|---|
| Priority | 1 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Single mesh; moving parts as separate named nodes (lid, nozzle, belt) |
| Textures | 1k metal + paint atlas |
| Triangle budget | 8,000 |
| Height in game | 2.2 m |
| Animations | machine idle loop (code-driven nodes) |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/factory.station-fill.glb` |
| Library path | `assets/models/machinery/factory.station-fill.glb` |
| Replaces (fallback) | FactoryWorld fill |
| Notes | One of the five gameplay stations: keep footprint about 2.5×2.5 m. |

**Generation prompt:**

```
Clean modern date-syrup (dibs) factory filling station: bottle filler nozzle over a short conveyor, inspection light, friendly stylized look, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `factory.conveyor` — Conveyor belt module (سير ناقل)

| | |
|---|---|
| Priority | 2 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Belt surface UV-scrollable |
| Textures | 1k |
| Triangle budget | 2,500 |
| Height in game | 1 m |
| Animations | belt scroll (UV) |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/factory.conveyor.glb` |
| Library path | `assets/models/machinery/factory.conveyor.glb` |
| Replaces (fallback) | BeltDates |


**Generation prompt:**

```
Stainless conveyor belt module 3 m with rollers and side rails, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `factory.tanks-pipes` — Tanks and pipe kit (خزانات وأنابيب)

| | |
|---|---|
| Priority | 2 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | One GLB |
| Textures | 1k |
| Triangle budget | 8,000 |
| Height in game | 3 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/factory.tanks-pipes.glb` |
| Library path | `assets/models/machinery/factory.tanks-pipes.glb` |
| Replaces (fallback) | FactoryWorld tanks |


**Generation prompt:**

```
Set of stainless storage tanks and modular pipe pieces with valves, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

## Stage: uqair

### ⬜ `char.sailor` — Sailor (blue wizar) (البحّار)

| | |
|---|---|
| Priority | 1 |
| Reference | assets/references/image-to-3d/worker/ |
| Geometry | Skinned mesh; wizar with 2 cloth bones |
| Textures | 2k / 1k |
| Triangle budget | 18,000 |
| Height in game | 1.7 m |
| Animations | idle (breathing, blink), walk, run, wave, talk, carry crate, pull rope, think, point |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/char.sailor.glb` |
| Library path | `assets/models/characters/char.sailor.glb` |
| Replaces (fallback) | Npc3D nokhatha crew |
| Notes | Port crew; also usable for factory loading. |

**Generation prompt:**

```
Gulf sailor with black beard, white crochet kufi cap, short-sleeved white shirt, blue-and-yellow plaid wizar, white towel with blue stripes over the shoulder, brown sandals, premium stylized 3D chibi game character, large rounded head, big glossy black eyes with white highlights, button nose, open friendly smile, smooth sculpted clothing with soft folds, clean matte materials, warm natural skin, exactly as the reference sheet, A-pose, isolated on white
```

### ⬜ `char.nokhatha` — Nokhatha (النوخذة)

| | |
|---|---|
| Priority | 2 |
| Reference | REFERENCE SHEET NEEDED (make it in the same style as the Saud sheet first) |
| Geometry | Skinned mesh |
| Textures | 2k / 1k |
| Triangle budget | 16,000 |
| Height in game | 1.7 m |
| Animations | idle (breathing, blink), walk, run, wave, talk |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/char.nokhatha.glb` |
| Library path | `assets/models/characters/char.nokhatha.glb` |
| Replaces (fallback) | Npc3D nokhatha |
| Notes | No reference sheet yet: create a front/side/back sheet in the master style before Image-to-3D. |

**Generation prompt:**

```
Experienced dhow captain (nokhatha), grey beard, white ghutra with agal, white thobe with a dark bisht or vest, spyglass, premium stylized 3D chibi game character, large rounded head, big glossy black eyes with white highlights, button nose, open friendly smile, smooth sculpted clothing with soft folds, clean matte materials, warm natural skin, exactly as the reference sheet, A-pose, isolated on white
```

### ⬜ `uqair.dhow-boom` — Dhow (boom) (سفينة البوم)

| | |
|---|---|
| Priority | 1 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Hull + sail as separate node (sail cloth with 3 bones) |
| Textures | 2k wood + 1k cloth |
| Triangle budget | 20,000 |
| Height in game | 8 m |
| Animations | sail billow (bones), gentle rocking (code) |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/uqair.dhow-boom.glb` |
| Library path | `assets/models/vehicles/uqair.dhow-boom.glb` |
| Replaces (fallback) | UqairEnvironment ship |
| Notes | Player boards it; keep deck flat and walkable. |

**Generation prompt:**

```
Traditional Gulf wooden dhow (boom), teak hull, curved stem, lateen sail rolled on the yard, ropes, small deck cabin, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `uqair.dock` — Wooden dock module (رصيف خشبي)

| | |
|---|---|
| Priority | 2 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Modular 4 m |
| Textures | 1k |
| Triangle budget | 2,000 |
| Height in game | 1.5 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/uqair.dock.glb` |
| Library path | `assets/models/architecture/uqair.dock.glb` |
| Replaces (fallback) | dock boxes |


**Generation prompt:**

```
Wooden pier module on posts with rope bollards, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `uqair.customs-house` — Al-Uqair customs house and khan (مبنى الجمارك والخان)

| | |
|---|---|
| Priority | 1 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Two meshes |
| Textures | 2k plaster |
| Triangle budget | 25,000 |
| Height in game | 7 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/uqair.customs-house.glb` |
| Library path | `assets/models/architecture/uqair.customs-house.glb` |
| Replaces (fallback) | UqairEnvironment buildings |
| Notes | Follow real photos of Al-Uqair port. |

**Generation prompt:**

```
Historic Al-Uqair port buildings: two-storey coastal mud-plaster customs house with arched gallery, and the caravanserai (khan) courtyard, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `uqair.cargo` — Cargo: date crates, barrels, rope coils, sacks (الحمولة)

| | |
|---|---|
| Priority | 2 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | One GLB, named sub-meshes |
| Textures | 1k atlas |
| Triangle budget | 4,000 |
| Height in game | 0.6 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/uqair.cargo.glb` |
| Library path | `assets/models/props/uqair.cargo.glb` |
| Replaces (fallback) | cargo boxes |
| Notes | Sort-the-shipment puzzle uses crates: keep them separate. |

**Generation prompt:**

```
Set: wooden date crates, barrels, coiled ropes, burlap sacks, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `uqair.island` — Destination island (India) (الجزيرة)

| | |
|---|---|
| Priority | 3 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | One GLB |
| Textures | 1k |
| Triangle budget | 15,000 |
| Height in game | 5 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/uqair.island.glb` |
| Library path | `assets/models/terrain/uqair.island.glb` |
| Replaces (fallback) | island |


**Generation prompt:**

```
Small tropical island with a little wooden jetty, coconut palms and a market hut, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

## Stage: exhibition

### ⬜ `char.visitor-man` — Visitor Man (زائر)

| | |
|---|---|
| Priority | 2 |
| Reference | REFERENCE SHEET NEEDED (make it in the same style as the Saud sheet first) |
| Geometry | Skinned mesh |
| Textures | 2k / 1k |
| Triangle budget | 16,000 |
| Height in game | 1.7 m |
| Animations | idle (breathing, blink), walk, run, wave, talk |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/char.visitor-man.glb` |
| Library path | `assets/models/characters/char.visitor-man.glb` |
| Replaces (fallback) | (new) |
| Notes | No reference sheet yet: create a front/side/back sheet in the master style before Image-to-3D. |

**Generation prompt:**

```
Exhibition visitor, white thobe and ghutra, holding a brochure, premium stylized 3D chibi game character, large rounded head, big glossy black eyes with white highlights, button nose, open friendly smile, smooth sculpted clothing with soft folds, clean matte materials, warm natural skin, exactly as the reference sheet, A-pose, isolated on white
```

### ⬜ `char.visitor-woman` — Visitor Woman (زائرة)

| | |
|---|---|
| Priority | 2 |
| Reference | REFERENCE SHEET NEEDED (make it in the same style as the Saud sheet first) |
| Geometry | Skinned mesh |
| Textures | 2k / 1k |
| Triangle budget | 16,000 |
| Height in game | 1.7 m |
| Animations | idle (breathing, blink), walk, run, wave, talk |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/char.visitor-woman.glb` |
| Library path | `assets/models/characters/char.visitor-woman.glb` |
| Replaces (fallback) | (new) |
| Notes | No reference sheet yet: create a front/side/back sheet in the master style before Image-to-3D. |

**Generation prompt:**

```
Exhibition visitor woman in black abaya and modest headscarf, kind smile, holding a small bag, premium stylized 3D chibi game character, large rounded head, big glossy black eyes with white highlights, button nose, open friendly smile, smooth sculpted clothing with soft folds, clean matte materials, warm natural skin, exactly as the reference sheet, A-pose, isolated on white
```

### ⬜ `exhibition.booth` — Exhibition booth module (جناح المعرض)

| | |
|---|---|
| Priority | 1 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | Single mesh |
| Textures | 1k |
| Triangle budget | 6,000 |
| Height in game | 3 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/exhibition.booth.glb` |
| Library path | `assets/models/architecture/exhibition.booth.glb` |
| Replaces (fallback) | ExhibitionWorld booths |
| Notes | Signs stay in-game text. |

**Generation prompt:**

```
Modern exhibition booth 4×3 m with wooden frame, cream panels, counter, shelves and blank sign panel, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `exhibition.hajar-booth` — Hajar booth (جناح هجر)

| | |
|---|---|
| Priority | 1 |
| Reference | assets/references/hajar-characters-reference.png |
| Geometry | Single mesh; podium node for the player bottle |
| Textures | 2k |
| Triangle budget | 12,000 |
| Height in game | 3.5 m |
| Animations | none |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/exhibition.hajar-booth.glb` |
| Library path | `assets/models/architecture/exhibition.hajar-booth.glb` |
| Replaces (fallback) | HajarBooth |
| Notes | The player's bottle and decoration stay generated by code. |

**Generation prompt:**

```
Hero exhibition booth for the Hajar brand: palm motif arch, gold accents, display podium for the player's date-syrup bottle, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```

### ⬜ `exhibition.decor` — Decor: banners, lanterns, palm planters, carpets (زينة المعرض)

| | |
|---|---|
| Priority | 3 |
| Reference | Real-world photos (to be supplied/approved) |
| Geometry | One GLB |
| Textures | 1k atlas |
| Triangle budget | 6,000 |
| Height in game | 1 m |
| Animations | banner sway |
| Export | GLB (glTF 2.0), Y-up, metres, origin at base centre |
| Drop file at | `assets/incoming/exhibition.decor.glb` |
| Library path | `assets/models/props/exhibition.decor.glb` |
| Replaces (fallback) | decor |


**Generation prompt:**

```
Set of exhibition decor: hanging banners (blank), brass lanterns, potted palms, traditional carpets, premium stylized 3D game asset, soft bevelled edges, smooth rounded forms, clean matte PBR materials, vibrant natural colours, same art style as the reference image, no text, no logos, isolated on white
```
