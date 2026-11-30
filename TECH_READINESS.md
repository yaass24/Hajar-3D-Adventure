# Technical readiness: evidence-based matrix

Evidence comes from CI on `feature/hajar-visual-upgrade` (branches `review/oasis-pilot` and `review/native-poc`). The proof of concept (`/tech-poc`) uses temporary test assets only:
- **Fox** (Khronos sample): rigged, textured, with the clips Survey, Walk and Run. Model CC0; rig CC-BY 4.0.
- **Poly Haven rock** (CC0).

Neither is in the game, the library or the inventory.

Status key: **PASS** = tested and passed · **FAIL** = tested and failed · **NOT TESTED** = no evidence yet.

| Item | Installed | Web (desktop / iOS Safari / Android browsers) | Native iOS | Native Android | Evidence / limitation |
|---|---|---|---|---|---|
| React Native | 0.88.1 | n/a | Hermes bundle: PASS | Release APK build: PASS | `expo export --platform ios` ok (8.1 MB .hbc). Gradle release build ok (21 min). |
| Expo SDK | 58.0.26 | PASS (build) | NOT TESTED on device | PASS (build) | `expo install --check` wants `expo ~58.1.0` (patch-level; not upgraded). |
| React | 19.3.0 | PASS | n/a | n/a | typecheck and build |
| three / GLTFLoader | 0.163.0 | PASS | parse path PASS (Node) | parse path PASS (Node) | Native variant parsed with NativeTexturePlugin: 3 PNG textures, quantized mesh decoded. |
| Meshopt | three's built-in decoder | PASS | Not used: no WebAssembly in Hermes | Not used | Native variant uses KHR_mesh_quantization instead. |
| Texture loading | TextureLoader (web), Expo GL `{localUri}` (native) | PASS (WebP) | NOT TESTED | PASS (emulator) | Native: textures are written as PNG cache files and uploaded by Expo GL. |
| AnimationMixer / skinning | three 0.163 | PASS (3 clips, idle↔walk cross-fade) | NOT TESTED | PASS (emulator) | |
| React Three Fiber | 9.8.2 (`/native` on device) | PASS | NOT TESTED | PASS (emulator) | Warning in logcat: "Multiple instances of Three.js" (existing, harmless so far) |
| Expo GL | 58.0.4 | n/a | NOT TESTED | PASS after fix | **Fixed:** the Android release build crashed on any 3D scene because R8 stripped GLView's constructor. Keep rule added in `plugins/withGlProguard.js`. |
| Metro | Expo 58 | PASS (`glb`, `hdr`, `ktx2` asset extensions) | PASS (bundle) | PASS (bundle) | Platform registries: `assets/models/index.ts` and `index.native.ts`. |
| Hermes | RN 0.88 | n/a | PASS (compile) | PASS (runtime) | **Fixed:** GLTFLoader crashed on native because `navigator.userAgent` is undefined; shim added. TextDecoder fallback added. |
| Cloudflare Workers | wrangler 4.169 | PASS: dry run, 0 files over 25 MiB, production GLB served as `model/gltf-binary` | n/a | n/a | Production (platformy.workers.dev) sends `max-age=0, must-revalidate` for content-hashed files and no content type for `.hdr`. `public/_headers` (in PR #2) makes hashed files immutable for 1 year. Preview: BLOCKED (no Cloudflare secrets). |

## Proof of concept (web, CI SwiftShader software GPU)
| Check | Result |
|---|---|
| Model loading (character 76 ms, environment 159 ms; first character frame at 393 ms) | PASS |
| PBR textures | PASS |
| Skeletal clips (Survey, Walk, Run) | PASS |
| Lighting and shadows | PASS (screenshot `review/shots/poc-walk.png`) |
| Collision with the game's `moveWithCollision`, circle taken from the model footprint (gap 0.025 m, no penetration) | PASS |
| Character movement | PASS |
| Shared cache (5 cache hits) | PASS |
| Disposal after unmount (geometries 3→1, textures 6→2, 2 models freed) | PASS |
| JS heap | 18.4 MB |
| FPS | NOT TESTED: the software GPU gives 3 fps, which is not representative. Real devices are needed for the 60 / 30 fps targets. |

## Proof of concept on native Android (release APK, Hermes, emulator API 34 with software GL)
All six checks PASS:
- model loading: character 483 ms, environment 1371 ms
- skeletal clips: Survey, Walk, Run
- PBR textures
- collision: gap 0.0003 m, no penetration
- disposal: geometries 2→1, textures 6→2
- cache sharing: 5 hits

Launch to finish: 72 s. JS heap: 7.8 MB. FPS: NOT TESTED (3.6 fps on the software emulator, not representative).

**Native iOS: BLOCKED.** Your Actions quota cannot be checked from this session (the billing API is refused), so I did not trigger the paid macOS run, as you instructed. It runs the same JS path (Hermes + Expo GL), but it needs the manual macOS simulator job in `native-poc.yml` (billed at 10x), or a device.

## Final POC run (commit b7c2703): all 10 checks PASS on web and on the native Android release build
Checks: model loading, skeletal clips, PBR textures, collision, disposal, cache sharing, no growth over 5 load/unload cycles, LOD triangle reduction, texture memory measured, no duplicate textures.
- Android load times: character 290 ms, environment 543 ms, LODs 3.9 s / 4.4 s.
- Android texture memory: 21.3 MB decoded + 4 MB shadow map.
- Android JS heap: 8–10 MB.

## Scalability
| Item | Status |
|---|---|
| Stage-based lazy loading | PASS by design: a model loads only when its component mounts, and each stage mounts its own scene |
| Shared caching, reference counting, disposal after a 4 s grace period | PASS (POC) |
| Background preloading (`preloadModels`) | Implemented, NOT TESTED |
| Instanced meshes (`ScatteredModel`) | PASS (in use) |
| LOD (3 levels, dithered cross-fade, distances × graphics level) | PASS on web and native Android: 900-instance field. Web: triangles 3.66M → 1.26M (−65 %), frame time 3540 → 662 ms. Android emulator: 4.83M → 1.00M (−79 %), 60.8 s → 85 ms. Both are software rendering, so only the ratios count. Unit test for hand-over weights. Visual smoothness of the hand-over: NOT TESTED by eye |
| Decoded texture memory | PASS (measured): oasis High 17.4 MB (6 MB of it is the HDR environment) and Low 1.4 MB, both 0 duplicates; POC scene 21.3 MB + 4 MB shadow map; 1024² PBR texture = 5.3 MB decoded |
| Memory over repeated load/unload | PASS after fix: a GPU leak (cloned skeleton bone texture, +1 texture per character mount) was found and fixed; 5 cycles now steady at 1 geometry / 1 texture |
| Stage transitions (all 10 stages + map, 2 rounds, client-side navigation, web) | PASS: every stage renders, one canvas at a time; JS heap after GC 47.4 MB → 50.8 MB (+7 %, under the 15 % limit). Per-stage GPU counts NOT TESTED (stage scenes have no stats probe) |
| Approval gate end to end (temporary model delivered as `char.saud`, not approved) | PASS: review page shows the model, the default review shows the code-built Saud, the game keeps the fallback |
| Adaptive quality (Auto / Low / Standard / High plus FPS governor) | PASS (unit tests) |
| Triangle budget check | PASS: the importer flags over-budget models (the test rock: 184k vs 1.5k) |
