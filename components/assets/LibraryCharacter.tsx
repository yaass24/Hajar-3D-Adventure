import React, { useRef } from 'react';
import { SkinnedCharacter } from './AssetComponents';
import { modelsSupported, useGLB } from './loaders';
import { assetHeight, libraryClip, libraryModel } from './library';
import type { AssetId } from './assetIds';

/**
 * A character from the central library (rigged GLB with AnimationMixer), or `fallback` while the
 * model is not delivered / not approved / still loading / unsupported on this platform.
 * `review` shows delivered models before approval (review pages only).
 */
export function LibraryCharacter({ id, walking, fallback, review = false }: { id: AssetId; walking: boolean; fallback: React.ReactNode; review?: boolean }) {
  const module = modelsSupported() ? libraryModel(id, { review }) : undefined;
  const gltf = useGLB(module);
  const walkingRef = useRef(walking);
  walkingRef.current = walking;
  // Read by automated checks: which path rendered for each library id.
  const g = globalThis as { __hajarLibrary?: Record<string, string> };
  (g.__hajarLibrary ??= {})[id] = module && gltf ? 'model' : module ? 'loading' : 'fallback';
  if (!module || !gltf) return <>{fallback}</>;
  return <SkinnedCharacter module={module} walkModule={libraryClip(id, 'walk', { review })} walking={walkingRef} height={assetHeight(id)} />;
}
