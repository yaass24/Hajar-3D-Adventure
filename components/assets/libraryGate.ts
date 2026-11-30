/**
 * Approval gate (pure, unit-tested in scripts/libraryGate.test.ts).
 * A delivered model is used in the game only if its id is approved; review pages (`review: true`)
 * see every delivered model. Nothing in code ever adds to the approved list.
 */
export function gateModel<T>(models: Record<string, T>, approved: ReadonlySet<string>, id: string, review = false): T | undefined {
  const m = models[id];
  if (m === undefined) return undefined;
  return review || approved.has(id) ? m : undefined;
}
