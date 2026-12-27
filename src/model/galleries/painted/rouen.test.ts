/** A generic sitter gave Monet's Rouen Cathedral a white shirt front and a dark coat. Check broad patches of the scene. */
import { expect, it } from 'vitest';

import { GALLERY_OBJECTS } from '../objects.js';
import { briefOf, paint } from './read.js';

it('puts the recessed portal between two sunlit piers under a blue sky', () => {
  const entry = GALLERY_OBJECTS.find((work) => work.id === 437124);
  if (!entry) throw new Error('Missing Rouen Cathedral');
  const e = paint(briefOf(entry));
  const patch = (x: number, y: number) => {
    let red = 0, blue = 0;
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      const [r, , b] = e.seen((x + 0.01 * i) * e.a, y + 0.01 * j);
      red += r;
      blue += b;
    }
    return { red: red / 49, blue: blue / 49 };
  };
  const sky = patch(0.46, 0.04), door = patch(0.48, 0.8);
  expect(sky.blue - sky.red).toBeGreaterThan(0.17);
  for (const x of [0.24, 0.76]) {
    const pier = patch(x, 0.8);
    expect(pier.red - pier.blue).toBeGreaterThan(0.11);
    expect(pier.red - door.red).toBeGreaterThan(0.18);
  }
  // The opening narrows to a point above the doors.
  expect(patch(0.35, 0.56).red - patch(0.35, 0.73).red).toBeGreaterThan(0.13);
});
