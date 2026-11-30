import approvedIds from '@/assets/inventory/approved.json';
import { MODELS } from '@/assets/models';
import type { AssetModule } from './assetTypes';
import { ASSET_HEIGHTS, AssetId } from './assetIds';

/**
 * Central model library lookup. A delivered model replaces its code-built fallback in the game only
 * once its id is listed in assets/inventory/approved.json; review pages pass `review` to see every
 * delivered model before approval.
 */
const APPROVED = new Set<string>(approvedIds as string[]);

export function libraryModel(id: AssetId, opts: { review?: boolean } = {}): AssetModule | undefined {
  const m = MODELS[id];
  if (!m) return undefined;
  return opts.review || APPROVED.has(id) ? m : undefined;
}

/** Animation clip delivered as `<id>@<clip>.glb` (same skeleton as the model). */
export function libraryClip(id: AssetId, clip: string): AssetModule | undefined {
  return MODELS[`${id}@${clip}`];
}

export function assetHeight(id: AssetId) {
  return ASSET_HEIGHTS[id];
}
