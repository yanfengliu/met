/** Count the permanent court pieces separately so other works visible through a doorway cannot hide a dropped armour in the live readings. */
import type { NearSet, NearTier } from './detail-near.js';

/** The layer for `window.__met.detail` (docs/design/spec.md, Query contract). */
export interface DetailFacts {
  /** Objects with a detailed form in the model. */
  readonly objects: number;
  /** Objects the near set wants drawn by the layer, those drawn, and of those the ones drawn in their mid form. */
  readonly wanted: number;
  readonly drawn: number;
  readonly mid: number;
  /** Triangles and draw calls of the forms drawn. */
  readonly triangles: number;
  readonly calls: number;
  /** Forms being built, kept and failed, and the bytes kept. */
  readonly building: number;
  readonly kept: number;
  readonly failed: number;
  readonly bytes: number;
}

interface Keys { readonly near: string; readonly mid: string | null }
interface Kept { readonly bytes: number; readonly form: { readonly triangles: number } }

export function featuredCounts(
  indices: readonly number[], keys: readonly Keys[], chosen: NearSet, drawn: ReadonlyMap<number, NearTier>,
  kept: ReadonlyMap<string, Kept>, failed: ReadonlyMap<string, string>, busy: readonly string[],
): DetailFacts {
  let wanted = 0, visible = 0, mid = 0, triangles = 0;
  const selected = new Set<string>();
  for (const i of indices) {
    const forms = keys[i];
    if (!forms) continue;
    selected.add(forms.near);
    if (forms.mid !== null) selected.add(forms.mid);
    if (chosen.wanted.includes(i)) wanted++;
    const tier = drawn.get(i);
    if (!tier) continue;
    const key = forms[tier];
    visible++;
    if (tier === 'mid') mid++;
    if (key !== null) triangles += kept.get(key)?.form.triangles ?? 0;
  }
  let bytes = 0, stored = 0, lost = 0;
  for (const key of selected) {
    if (failed.has(key)) lost++;
    const form = kept.get(key);
    if (form) {
      bytes += form.bytes;
      stored++;
    }
  }
  return {
    objects: indices.length, wanted, drawn: visible, mid, triangles, calls: visible,
    building: busy.filter((key) => selected.has(key)).length, kept: stored, failed: lost, bytes,
  };
}
