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
    for (const u of [-0.99, -0.75, -0.5, 0, 0.5, 0.75, 0.99]) {
      const x = EYE_X + u * EYE_HALF, axis = 0.3 + 1.2 * u, k = 1 - u * u;
      const top = axis + over * (1 - 0.137 * u) * k ** 0.6;
      const bottom = axis - under * (1 + 0.14 * u) * k ** 0.72;
      for (const y of [top, bottom]) {
        const mesh = y < 0 ? y * below : y;
        const sheet = mesh < 0 ? mesh / (1 - SHORT * face.young) : mesh;
        expect(tint(x, sheet, 65, face, 0, paint).eye, name).toBeCloseTo(0.5, 5);
      }
    }
  }
});
