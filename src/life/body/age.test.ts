/** The old faces had flat, painted forehead lines and three concentric rolls below the eyes. A fold turned sharply back at each corner. Distances in millimetres. */
import { expect, it } from 'vitest';

import { FACES } from '../cast/faces.js';
import { EYE_HALF, EYE_X, relief, tint } from './features.js';

const portraits = [FACES.elder, FACES.senior, FACES.dame];

it('cuts the darkest forehead folds into the surface, with a shallow furrow between the brows', () => {
  const paint = { hair: 0, blood: 0, eye: 0, shine: 0, shade: 1 };
  for (const { face } of portraits) for (const side of [-1, 1]) {
    const at = (x: number, y: number): number => relief(side * x, y, face);
    for (const x of [10, 20, 31]) {
      const shade = (y: number): number => tint(side * x, y, 60, face, 0, paint).shade;
      let line = 34;
      for (let y = 34.25; y <= 60; y += 0.25) if (shade(y) < shade(line)) line = y;
      // A fraction of a millimetre below the skin on either side. It should still catch light from the opposite direction.
      const depth = (at(x, line - 2) + at(x, line + 2)) / 2 - at(x, line);
      expect(depth).toBeGreaterThan(0.045);
      expect(depth).toBeLessThan(0.3);
    }
    let furrow = 0;
    for (let x = 3; x <= 10; x += 0.25) furrow = Math.max(furrow, (at(x - 2.3, 23) + at(x + 2.3, 23)) / 2 - at(x, 23));
    expect(furrow).toBeGreaterThan(0.07);
    expect(furrow).toBeLessThan(0.4);
  }
});

it('lets the skin round the corners of the eye without copying the point at the end of the opening', () => {
  for (const { face } of portraits) {
    let turn = 0;
    for (const side of [-1, 1]) for (const corner of [EYE_X - EYE_HALF, EYE_X + EYE_HALF]) {
      for (let d = -2; d <= 2; d += 0.5) for (let y = -17; y <= 15; y += 0.5) {
        if (Math.abs(y) <= 4) continue;
        const x = side * (corner + d), z = relief(x, y, face);
        const a = Math.atan(z - relief(x - 1, y, face)), b = Math.atan(relief(x + 1, y, face) - z);
        turn = Math.max(turn, Math.abs(b - a));
      }
    }
    // Adjacent millimetres of the skin turned by over 35 degrees.
    expect(turn).toBeLessThan((20 * Math.PI) / 180);
  }
});

it('carries a shallow fold out towards each temple a little higher on the side of the higher brow', () => {
  for (const { face } of portraits) {
    const height = (x: number): number => {
      const at = (y: number): number => relief(x, y, face);
      let depth = 0, line = 0;
      for (let y = -4.5; y <= 1; y += 0.125) {
        const d = (at(y - 2) + at(y + 2)) / 2 - at(y);
        if (d > depth) {
          depth = d;
          line = y;
        }
      }
      expect(depth).toBeGreaterThan(0.09);
      expect(depth).toBeLessThan(0.3);
      return line;
    };
    const rise = height(56) - height(-56);
    expect(Math.sign(rise)).toBe(Math.sign(face.balance));
    expect(Math.abs(rise)).toBeGreaterThan(0.4);
    expect(Math.abs(rise)).toBeLessThan(2);
  }
});

it('supports the lower lid above a slanting tear trough and leaves the cheekbone proud of the temple and cheek', () => {
  for (const { face } of portraits) for (const side of [-1, 1]) {
    const younger = { ...face, age: 0 };
    const change = (x: number, y: number): number => relief(side * x, y, face) - relief(side * x, y, younger);
    const bag = change(31, -11) - change(24, -13);
    expect(bag).toBeGreaterThan(0.6);
    expect(bag).toBeLessThan(3);
    const arch = change(51, -21);
    for (const hollow of [change(60, 21), change(47, -42)]) {
      expect(arch - hollow).toBeGreaterThan(1.25);
      expect(arch - hollow).toBeLessThan(4.5);
    }
  }
});
