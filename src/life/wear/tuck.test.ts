/** The folded tee sits over the waistband on the steps. Its lower edge stays tucked in. */
import { expect, it } from 'vitest';
import { figureOf } from './figures.js';
import { makeTop, TOPS } from './wardrobe.js';

it('brings both sides of the tucked tee in from the ribs before they meet the waistband', () => {
  const { x, trunk } = makeTop('tuckedW').hung, { body } = figureOf(TOPS.tuckedW.body);
  const hit = { d: 0, nx: 0, ny: 0, nz: 0 };
  const left: number[] = [], right: number[] = [];
  for (const id of trunk.ids) {
    const a = x[3 * id] ?? NaN, b = x[3 * id + 1] ?? NaN, c = x[3 * id + 2] ?? NaN;
    if (b >= body.waist && b <= body.waist + 0.06) (a < 0 ? right : left).push(body.trunk.hit(a, b, c, hit).d);
  }
  // Leave room for 19 mm ease plus a 15 mm crest and a 9 mm finer fold.
  // Carrying the full hip width up here left 68 mm between the tee and the body.
  for (const side of [left, right]) {
    expect(side.length).toBeGreaterThan(0);
    expect(Math.min(...side)).toBeGreaterThan(0);
    expect(Math.max(...side)).toBeLessThan(0.045);
  }
});
