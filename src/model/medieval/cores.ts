/** The plain boxes that carry the labels of the medieval works (./works.ts), as the galleries' step places and tags them (../galleries/display.ts). */
import { Matrix4 } from 'three';

import { canvas } from '../collection/kinds.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { WORKS } from './works.js';

interface Shown {
  readonly entry: PlaceholderEntry;
  readonly form: ReturnType<typeof canvas>;
  readonly parts: readonly Matrix4[];
}
/** How the galleries' step shows a medieval work: its record's size or the one it is shown at, and the boxes that carry its label. */
export function medievalWork(entry: PlaceholderEntry): Shown | null {
  const work = WORKS[entry.id];
  if (work === undefined) return null;
  const size = work.size ?? entry.size;
  const { w, h, d } = size;
  // By default a thin mount under it, or on the wall behind it. What hangs has its back on the hanging plane.
  const hung = (work.display ?? entry.display) === 'wall';
  const core = work.core ?? [hung ? [-0.3 * w, 0.15 * h, 0, 0.3 * w, 0.7 * h, 0.004 - d / 2] as const : [-0.32 * w, 0, -0.32 * d, 0.32 * w, 0.0025, 0.32 * d] as const];
  const parts = core.map(([x0, y0, front, x1, y1, z1]) => [x0, y0, hung ? -d / 2 : front, x1, y1, z1] as const).map(([x0, y0, z0, x1, y1, z1]) => new Matrix4().makeTranslation((x0 + x1) / 2 / w, y0 / h, (z0 + z1) / 2 / d).multiply(new Matrix4().makeScale((x1 - x0) / w, (y1 - y0) / h, (z1 - z0) / d)));
  return { entry: { ...entry, size: { ...size }, display: work.display ?? entry.display, kind: 'slab' }, form: canvas(), parts };
}
