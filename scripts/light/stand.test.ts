/** What a light probe is asked about (./stand.ts), in a room built of closed blocks. */
import { describe, expect, it } from 'vitest';

import { LIFT } from '../../src/viewer/light/field.js';
import type { Grid } from '../../src/viewer/light/field.js';
import { evenly } from './random.js';
import { Views } from './sight.js';
import { Stands } from './stand.js';
import { KIND, Tracer } from './tracer.js';
import { treeOf } from './tree.js';

type Triple = readonly [number, number, number];

/** A room 8 m by 4 m by 6 m between six slabs, and what else stands in it. */
function room(...more: readonly (readonly [Triple, Triple])[]): Stands {
  const slabs: readonly (readonly [Triple, Triple])[] = [
    [[-0.5, -0.5, -0.5], [8.5, 0, 6.5]], [[-0.5, 4, -0.5], [8.5, 4.5, 6.5]],
    [[-0.5, 0, -0.5], [0, 4, 6.5]], [[8, 0, -0.5], [8.5, 4, 6.5]], [[0, 0, -0.5], [8, 4, 0]], [[0, 0, 6], [8, 4, 6.5]],
  ];
  const corners: number[] = [];
  for (const [min, max] of [...slabs, ...more]) {
    for (let axis = 0; axis < 3; axis += 1) for (const side of [0, 1]) {
      const at = (a: number, b: number): number[] => [0, 1, 2].map((i) => ((i === axis ? side : i === (axis + 1) % 3 ? a : b) === 1 ? max : min)[i] ?? 0);
      const [a, b, c, d] = side === 1 ? [at(0, 0), at(1, 0), at(1, 1), at(0, 1)] : [at(0, 0), at(0, 1), at(1, 1), at(1, 0)];
      corners.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  }
  const set = treeOf(Float32Array.from(corners), new Uint32Array(corners.length / 9).fill(KIND.solid << 24));
  return new Stands(new Tracer(set), set, LIFT, evenly(120, 3), evenly(24, 4));
}

/** How many faces about the probe at `at` it is told are hidden from it. The loose places in the open, which weigh 0.15 each, are not faces. */
function hidden(stands: Stands, at: Triple): number {
  const grid: Grid = { origin: [-1.5, -1.5, -1.5], spacing: [1, 1, 1], size: [12, 8, 10], below: 0 };
  const views = stands.viewsFrom([...at], [...at], grid, new Views(4096));
  return Array.from({ length: views.count }, (_, i) => i).filter((i) => views.seen[i] === 0 && Math.abs((views.weights[i] ?? 0) - 0.15) > 1e-6).length;
}

describe('the places a light probe is asked about', () => {
  it('a wall behind a pilaster let into it is no hidden place, since no room sees it', () => {
    expect(hidden(room([[2.2, -0.1, -0.1], [5.8, 4.1, 0.45]]), [3.5, 1.5, 0.5])).toBe(0);
  });

  it('a wall behind a screen that stands free of it is one', () => {
    expect(hidden(room([[2.2, -0.1, 0.35], [5.8, 4.1, 0.45]]), [3.5, 1.5, 0.5])).toBeGreaterThan(5);
  });
});
