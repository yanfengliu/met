/** A child's painted opening is shorter below the eye. The moving lashes used to close past it. */
import { expect, it } from 'vitest';
import { SHORT } from '../body/face.js';
import { EYE_HALF, EYE_X, tint } from '../body/features.js';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import type { FaceName } from '../cast/faces.js';
import { LOOK, writeLook } from '../cast/guise.js';
import { SLOTS } from './slots.js';

it('brings both blinking lids to the painted edges of each shortened face', () => {
  const visitor = company().members[0]?.guise;
  if (!visitor) throw Error('Missing visitor');
  const row = new Float32Array(LOOK * 4);
  const paint = { hair: 0, blood: 0, eye: 0, shine: 0, shade: 1 };
  for (const name of Object.keys(FACES) as FaceName[]) {
    const { face } = FACES[name];
    writeLook({ ...visitor, face: name }, row, 0);
    const i = SLOTS * 8 + 4, over = row[i] ?? NaN, under = row[i + 1] ?? NaN, below = row[i + 2] ?? NaN;
    // Reconstruct the two limits of a blink from the actual Float32 row.
    // Paint is in the longer frame before head.ts draws the lower face up.
    const rise = row[i + 16] ?? NaN, balance = row[i + 17] ?? NaN;
    for (const side of [-1, 1]) for (const u of [-0.99, -0.75, -0.5, 0, 0.5, 0.75, 0.99]) {
      const x = side * (EYE_X + u * EYE_HALF), k = 1 - u * u;
      const turn = (0.5 * rise - 1.2 + 0.21 * balance * x / 42) * u * Math.abs(u) * (2 - Math.abs(u));
      const axis = 0.3 + 1.2 * u - 0.63 * u * u + turn;
      const top = axis + over * (1 - 0.328 * u) * k ** 0.79;
      const bottom = axis - under * (1 + 0.365 * u) * k ** 0.88;
      for (const y of [top, bottom]) {
        const mesh = y < 0 ? y * below : y;
        const sheet = mesh < 0 ? mesh / (1 - SHORT * face.young) : mesh;
        expect(tint(x, sheet, 65, face, 0, paint).eye, name).toBeCloseTo(0.5, 5);
      }
    }
  }
});

it('varies the slant of the opening and keeps the outer corner on the same side as the high brow', () => {
  const paint = { hair: 0, blood: 0, eye: 0, shine: 0, shade: 1 };
  const rises: number[] = [];
  for (const { face } of Object.values(FACES)) {
    const tip = (x: number): number => {
      // Just inside the corner, find the centre of the thin remaining slit.
      let peak = -1, where = NaN;
      for (let j = -800; j <= 800; j++) {
        const shade = tint(x, j / 200, 65, face, 0, paint).eye;
        if (shade > peak) { peak = shade; where = j / 200; }
      }
      expect(peak).toBeGreaterThan(0.5);
      return where;
    };
    const outer = EYE_X + EYE_HALF * 0.999, inner = EYE_X - EYE_HALF * 0.999;
    const left = tip(outer), right = tip(-outer);
    expect(Math.sign(left - right)).toBe(Math.sign(face.balance));
    rises.push(left - tip(inner), right - tip(-inner));
  }
  // Across an opening 28.6 mm long, cover gently inclined eyes
  // and others over eight degrees, with no reversal.
  expect(Math.min(...rises)).toBeGreaterThan(0);
  expect(Math.min(...rises)).toBeLessThan(1.4);
  expect(Math.max(...rises)).toBeGreaterThan(4.1);
  expect(Math.max(...rises)).toBeLessThan(5.5);
});
