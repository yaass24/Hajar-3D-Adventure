// Empty unless CI fetched the proof-of-concept assets (scripts/assets/fetch-test-assets.mjs).
import type { AssetModule } from '@/components/assets/assetTypes';

export const TEST_ASSETS: { character?: AssetModule; environment?: AssetModule; environmentLods?: AssetModule[] } = {};
