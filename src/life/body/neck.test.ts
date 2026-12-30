/** The light on both sides of a bare throat used to stop below the jaw. In the real head and in the normal sheet these two slopes run down to the collar. */
import { expect, it } from 'vitest';

import { FACES } from '../cast/faces.js';
import { facePoint } from './face.js';
import { FACE_COLS } from './head.js';

it('carries both neck muscles down and in towards the collarbone', () => {
  const guide = new Float64Array(3), skin = new Float64Array(3);
  for (const [name, { face }] of Object.entries(FACES)) for (const side of [-1, 1]) {
    const rise = (row: number, col: number): number => {
      const u = side * col / FACE_COLS;
      facePoint(row, u, face, guide);
      facePoint(row, u, face, skin, 'skin');
      return (skin[2] ?? 0) - (guide[2] ?? 0);
    };
    const peaks: number[] = [];
    for (const row of [58, 59, 60]) {
      // Sample the actual mesh columns. A few millimetres over the skull guide,
      // ending well inside the original neck and much shallower on a child.
      const relief = Array.from({ length: 16 }, (_, i) => rise(row, i));
      const max = Math.max(...relief);
      if (name === 'child') {
        expect(max).toBeLessThan(1);
        continue;
      }
      expect(max).toBeGreaterThan(1.5);
      expect(max).toBeLessThan(3.6);
      const col = relief.indexOf(max);
      facePoint(row, side * col / FACE_COLS, face, skin, 'skin');
      peaks.push(Math.abs(skin[0] ?? 0));
    }
    if (name === 'child') continue;
    const [high = 0, middle = 0, low = 0] = peaks;
    expect(low).toBeGreaterThan(9);
    expect(middle).toBeGreaterThan(low + 2);
    expect(high).toBeGreaterThan(middle + 2);
    expect(rise(60, 0)).toBeLessThan(-1);
    // Leave the fit of the shirt alone.
    for (let i = 0; i <= 16; i++) expect(rise(62, i)).toBe(0);
  }
});
