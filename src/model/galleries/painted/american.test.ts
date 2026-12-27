/** Check broad patches of the four compositions so a default half-length sitter cannot silently replace one. */
import { expect, it } from 'vitest';

import { GALLERY_OBJECTS } from '../objects.js';
import type { Rgb } from './easel.js';
import { briefOf, paint } from './read.js';

function patches(id: number): (x: number, y: number) => Rgb {
  const work = GALLERY_OBJECTS.find((o) => o.id === id);
  if (!work) throw new Error(`Missing painting ${String(id)}`);
  const e = paint(briefOf(work));
  return (x, y) => {
    let red = 0, green = 0, blue = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const [r, g, b] = e.seen((x + 0.025 * i) * e.a, y + 0.025 * j);
      red += r;
      green += g;
      blue += b;
    }
    return [red / 25, green / 25, blue / 25];
  };
}

it('sets the blue of Lake Superior against the dark wooded shore', () => {
  const lake = patches(838178);
  expect(lake(0.69, 0.52)[2] - lake(0.09, 0.47)[2]).toBeGreaterThan(0.15);
});

it('keeps the bright fall between both cliffs at Snoqualmie', () => {
  const falls = patches(838176);
  expect(falls(0.55, 0.69)[1] - Math.max(falls(0.18, 0.69)[1], falls(0.85, 0.69)[1])).toBeGreaterThan(0.25);
});

it('puts pink peach blossom over an ochre orchard floor', () => {
  const orchard = patches(11036);
  const [red, green, blue] = orchard(0.6, 0.22);
  expect(red - green).toBeGreaterThan(0.13);
  expect(blue - orchard(0.29, 0.83)[2]).toBeGreaterThan(0.1);
});

it('sees the lit stage and red skirt of Spanish Music Hall past the dark audience', () => {
  const hall = patches(19339);
  const [red, green] = hall(0.16, 0.58);
  expect(red - green).toBeGreaterThan(0.18);
  expect(hall(0.15, 0.81)[1] - hall(0.82, 0.83)[1]).toBeGreaterThan(0.25);
});
