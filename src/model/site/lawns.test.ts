/**
 * The lawns in strips (./lawns.ts), on a small made-up grid: they cover each lawn's cells once and nothing else, stand on corners of the grid, keep every
 * corner a lawn ends at, and pass the ground by no more than 11 mm at any corner between: the 3 mm allowed on a line, along it and across it, and the 5 mm
 * in the middle of a piece.
 * Bound: made-up ground, two hills and a slope, steeper than the site's, whose own lawns pass it by 5 mm at the worst corner and 3 mm at 99 in 100.
 */
import { describe, expect, it } from 'vitest';

import type { Point } from './footprint.js';
import { lawnStrips } from './lawns.js';
import type { LawnGrid } from './lawns.js';

const [WIDE, DEEP] = [41, 33];
const xs = Array.from({ length: WIDE }, (_, i) => 1.5 * i);
const zs = Array.from({ length: DEEP }, (_, j) => 1.25 * j + (j > 20 ? 0.3 : 0));

/** Two lawns with a path between them and a bed cut out of the first. */
const lawn = Uint8Array.from({ length: (WIDE - 1) * (DEEP - 1) }, (_, k) => {
  const [i, j] = [k % (WIDE - 1), Math.floor(k / (WIDE - 1))];
  if (i >= 24 && i < 26) return 0;
  if (i >= 8 && i < 12 && j >= 6 && j < 11) return 0;
  return i < 24 ? 1 : 2;
});
const hills = (n: number, x: number, z: number): number => 0.1 * n + 0.02 * x + 0.9 * Math.exp(-((x - 20) ** 2 + (z - 18) ** 2) / 260) + 0.4 * Math.sin(z / 9);

function pieces(level: LawnGrid['level']): { readonly lawn: number; readonly outline: readonly Point[] }[] {
  const out: { lawn: number; outline: readonly Point[] }[] = [];
  lawnStrips({ xs, zs, lawn, level }, (n, outline) => { out.push({ lawn: n, outline }); });
  return out;
}

/** Twice a triangle's area in plan, positive if it is counter-clockwise with z up. */
const turn = ([ax, az]: Point, [bx, bz]: Point, [cx, cz]: Point): number => (bx - ax) * (cz - az) - (bz - az) * (cx - ax);

describe('lawnStrips', () => {
  const laid = pieces(hills);

  it('covers each lawn once, by convex pieces that turn the same way round', () => {
    for (const n of [1, 2]) {
      let whole = 0;
      lawn.forEach((of, k) => { if (of === n) whole += 1.5 * ((zs[Math.floor(k / (WIDE - 1)) + 1] ?? 0) - (zs[Math.floor(k / (WIDE - 1))] ?? 0)); });
      const area = laid.filter((piece) => piece.lawn === n).reduce((sum, { outline: [first = [0, 0], ...rest] }) => {
        return sum + rest.slice(1).reduce((part, p, k) => {
          const twice = turn(first, rest[k] ?? first, p);
          expect(twice).toBeGreaterThan(-1e-9);
          return part + twice / 2;
        }, 0);
      }, 0);
      expect(area).toBeCloseTo(whole, 6);
    }
  });

  it('stands on corners of the grid alone, and on all of them where a lawn ends', () => {
    const used = new Set(laid.flatMap(({ outline }) => outline.map(([x, z]) => `${String(xs.indexOf(x))} ${String(zs.indexOf(z))}`)));
    expect([...used].filter((name) => name.includes('-1'))).toEqual([]);
    const own = (i: number, j: number): number => (i < 0 || j < 0 || i >= WIDE - 1 || j >= DEEP - 1 ? 0 : (lawn[j * (WIDE - 1) + i] ?? 0));
    for (let j = 0; j < DEEP; j++) {
      for (let i = 0; i < WIDE; i++) {
        const around = new Set([own(i, j), own(i - 1, j), own(i, j - 1), own(i - 1, j - 1)]);
        if (around.size > 1) expect(used.has(`${String(i)} ${String(j)}`), `corner ${String(i)}, ${String(j)}`).toBe(true);
      }
    }
  });

  it('passes the ground by no more than its bounds allow at every corner of the grid', () => {
    let far = 0, met = 0;
    for (const { lawn: n, outline } of laid) {
      const [first = [0, 0], ...rest] = outline;
      for (let k = 0; k + 1 < rest.length; k++) {
        const [b, c] = [rest[k] ?? first, rest[k + 1] ?? first];
        const all = turn(first, b, c);
        if (all < 1e-9) continue;
        for (const x of xs) {
          for (const z of zs) {
            const [p, q, r] = [turn(b, c, [x, z]) / all, turn(c, first, [x, z]) / all, turn(first, b, [x, z]) / all];
            if (Math.min(p, q, r) < -1e-9) continue;
            met += 1;
            far = Math.max(far, Math.abs(p * hills(n, ...first) + q * hills(n, ...b) + r * hills(n, ...c) - hills(n, x, z)));
          }
        }
      }
    }
    expect(met).toBeGreaterThan(1200);
    expect(far).toBeLessThan(0.011);
  });

  it('takes fewer pieces than there are cells on hills, and far fewer on a plane', () => {
    const flat = pieces((_n, x, z) => 0.03 * x - 0.02 * z);
    const cells = lawn.filter((n) => n > 0).length;
    expect(laid.length).toBeLessThan(cells);
    expect(flat.length).toBeLessThan(cells / 5);
  });
});
