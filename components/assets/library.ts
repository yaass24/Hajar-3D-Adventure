import approvedIds from '@/assets/inventory/approved.json';
import { MODELS } from '@/assets/models';
import type { AssetModule } from './assetTypes';
import { ASSET_HEIGHTS, AssetId } from './assetIds';
import { gateModel } from './libraryGate';

/**
 * Central model library lookup. A delivered model replaces its code-built fallback in the game only
 * once its id is listed in assets/inventory/approved.json; review pages pass `review` to see every
 * delivered model before approval.
 */
const APPROVED = new Set<string>(approvedIds as string[]);

export function libraryModel(id: AssetId, opts: { review?: boolean } = {}): AssetModule | undefined {
  return gateModel(MODELS, APPROVED, id, opts.review);
}

/** Animation clip delivered as `<id>@<clip>.glb` (same skeleton); gated like its model. */
export function libraryClip(id: AssetId, clip: string, opts: { review?: boolean } = {}): AssetModule | undefined {
  return opts.review || APPROVED.has(id) ? MODELS[`${id}@${clip}`] : undefined;
}

export function assetHeight(id: AssetId) {
  return ASSET_HEIGHTS[id];
}

/** Medium / low detail versions (`<id>@lod1`, `<id>@lod2`) made by the importer for static models; gated like the model. */
export function libraryLods(id: AssetId, opts: { review?: boolean } = {}): (AssetModule | undefined)[] {
  if (!libraryModel(id, opts)) return [];
  return [MODELS[`${id}@lod1`], MODELS[`${id}@lod2`]];
}
