/**
 * A tree's limbs (./wood.ts): as many facets low down, where a visitor stands beside them, as the shape asks for, and fewer further up, where the outline of
 * the smallest tree moves by no more than a pixel for one who stands right under it.
 * Bound: a straight stem; the limbs of the grown trees are read in ./trees.test.ts and src/model/closure.test.ts.
 */
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { attributeProblems, openAlong } from '../model/lib/check.js';
import { PIXEL } from '../model/lib/thin.js';
import type { Branches } from './branches.js';
import { woodOf } from './wood.js';

/** A stem of joints 1.5 m apart, from 35 cm of radius at the foot to 4 cm. */
const radii = [0.35, 0.33, 0.3, 0.27, 0.24, 0.2, 0.16, 0.12, 0.08, 0.04];
const stem: Branches = {
  at: Float32Array.from(radii.flatMap((_, k) => [0, 1.5 * k, 0])),
  from: Int32Array.from(radii, (_, k) => k - 1),
  radius: Float32Array.from(radii),
  forks: Uint8Array.from(radii, (_, k) => (k + 1 < radii.length ? 1 : 0)),
  count: radii.length,
  clumps: [],
};

describe('a limb', () => {
  const shape = woodOf(stem, 0.02);
  const p = shape.getAttribute('position');
  /** The corners of the ring at each joint, in the order they stand round it. */
  const rings = radii.map((_, k) => {
    const at = Array.from({ length: p.count }, (_x, i) => [p.getX(i), p.getY(i), p.getZ(i)] as const).filter(([, y]) => Math.abs(y - 1.5 * k) < 1e-4);
    const turns = at.map(([x, , z]) => Math.atan2(z, x)).sort((a, b) => a - b);
    return turns.filter((a, i) => i === 0 || a - (turns[i - 1] ?? 0) > 1e-3);
  });

  it('is nine-sided beside a visitor and never gains a side on the way up', () => {
    expect(rings[0]).toHaveLength(9);
    expect(rings[1]).toHaveLength(9);
    rings.forEach((ring, k) => { if (k > 0) expect(ring.length).toBeLessThanOrEqual(rings[k - 1]?.length ?? 0); });
    expect(rings.at(-1)?.length).toBeLessThan(6);
  });

  it('is nowhere further from the nine-sided one than a pixel, seen from right under it on the smallest tree', () => {
    rings.forEach((ring, k) => {
      const [r, y] = [0.7 * (radii[k] ?? 0), 0.7 * 1.5 * k];
      const lost = r * (Math.cos(Math.PI / 9) - Math.cos(Math.PI / ring.length));
      expect(lost, `the ring ${String(1.5 * k)} m up`).toBeLessThanOrEqual(PIXEL * Math.max(0.7, y - 1.6));
    });
  });

  it('is closed, with a normal at every corner', () => {
    expect(attributeProblems(shape)).toEqual([]);
    expect(openAlong(shape, new Vector3(0, 1, 0))).toBeNull();
    expect(openAlong(shape, new Vector3(1, 0, 0))).toBeNull();
  });
});
