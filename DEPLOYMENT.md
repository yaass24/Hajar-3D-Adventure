# Deployment, preview and rollback

Production (`hajar-3d-adventure.yaassmin38.workers.dev`, branch `main`) is **not touched** by this work. Nothing in the feature branch deploys to production.

## Preview (isolated)
- Every push to `feature/hajar-visual-upgrade` runs `.github/workflows/oasis-pilot-review.yml`: install → asset import → typecheck → unit tests → web build → screenshots → results on branch `review/oasis-pilot`.
- If the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` exist, the same run deploys the web build to a **separate** Worker, `hajar-3d-adventure-preview` (`https://hajar-3d-adventure-preview.<account>.workers.dev`). It never uses the production Worker name.
- Without those secrets the preview step is skipped and only screenshots are produced. Add them under GitHub → Settings → Secrets and variables → Actions. Never put tokens in code.

## Releasing to production (only after owner approval)
1. Owner approves the screenshots / preview.
2. Merge the pull request into `main` (squash or merge commit).
3. Production deploys the way it does today (unchanged).
4. Tag the release: `git tag visual-upgrade-v1 && git push --tags`.

## Rollback
- **Before merge:** nothing to roll back; production is unchanged. The pre-work state is saved as tag `backup/pre-visual-upgrade-2026-11-29` (main @ `aaf9c2b`).
- **After merge, quick:** in Cloudflare → Workers → `hajar-3d-adventure` → Deployments, choose the previous deployment → *Rollback*. Takes effect in seconds.
- **After merge, in git:** `git revert -m 1 <merge-commit>` on `main` and push; production redeploys the previous code.
- **Single asset:** remove its id from `assets/inventory/approved.json`; the game goes back to the code-built fallback for that asset without any other change.
- **Graphics:** players can lower quality in Settings (Low / Standard / High / Auto); Auto steps down by itself on slow devices.

## iOS / App Store
- Models load through GLTFLoader on web. On native (Hermes, no WebAssembly) meshopt-compressed GLBs are not decoded, so native builds keep the code-built characters and environment until a native loading path (uncompressed GLB or `expo-gl` + KTX2) is added and tested on a device. This has **not** been tested on an iPhone in this work.
