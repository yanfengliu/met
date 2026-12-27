/**
 * Compare paint to the front mesh of each full-size tin-glazed dish before its stand or its final affine fit.
 * Sample vertices, midpoints and centroids. Tests the height of the marks, not the accuracy of the design.
 */
import { expect, it } from 'vitest';

import { rot, rotX } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { LINES } from './lines.js';
import './makers.js';
import { assemble } from './work.js';

it('keeps the painted figures above the glaze, including the slope from the well to the rim', () => {
  const dishes = LINES.split(/[;\n]/).filter((line) => / plate (maiolica|manises)\b/.test(line));
  expect(dishes.length).toBeGreaterThan(0);
  for (const line of dishes) {
    const [id, hex, , , , ...words] = line.split(' ');
    const told = { seed: Number(id) % 9973, size: { w: 1, h: 1, d: 0.1 }, sample: '#' + (hex ?? 'ffffff') };
    const cast = assemble(words.join(' ') + ' wall', told), body = assemble('plate plain wall', told);
    const untilt = rotX(9);
    const point = (i: number): V3 => rot(untilt, [cast.p[3 * i] ?? NaN, (cast.p[3 * i + 1] ?? NaN) - 0.5, cast.p[3 * i + 2] ?? NaN]);
    // The front has thirteen regular rings of 44 points. Measure the height of each ring, then
    // interpolate between chords in the facet that covers the sample, including on the sloping rim.
    const n = 44, rings = Array.from({ length: 13 }, (_, i) => point(i * n));
    expect(rings[12]?.[1]).toBeCloseTo(0.5, 6);
    expect(cast.idx.length).toBeGreaterThan(body.idx.length);
    let least = Infinity;
    const check = (x: number, y: number, z: number): void => {
      const sector = Math.atan2(x, y) * n / (2 * Math.PI);
      const offset = (sector - Math.floor(sector) - 0.5) * 2 * Math.PI / n;
      const row = 24 * Math.hypot(x, y) * Math.cos(offset) / Math.cos(Math.PI / n);
      if (row > 12.0001) return;
      const j = Math.min(11, Math.floor(row)), u = row - j;
      least = Math.min(least, z - (1 - u) * (rings[j]?.[2] ?? NaN) - u * (rings[j + 1]?.[2] ?? NaN));
    };
    for (let i = body.idx.length; i < cast.idx.length; i += 3) {
      const a = point(cast.idx[i] ?? -1), b = point(cast.idx[i + 1] ?? -1), c = point(cast.idx[i + 2] ?? -1);
      check((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3);
      for (const [p, q] of [[a, b], [b, c], [c, a]] as const) {
        check(...p);
        check((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
      }
    }
    expect(least, id).toBeGreaterThan(0);
    expect(least, id).toBeLessThan(0.01);
  }
});
