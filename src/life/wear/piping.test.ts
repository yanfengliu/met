/** Binding and waist piping use the spare print dye on selected plain tops. */
import { expect, it } from 'vitest';
import { COLOURS, dress } from '../cast/dress.js';
import type { Wearing } from '../cast/dress.js';
import { SHEET_W } from '../draw/atlas.js';
import type { Paint } from '../draw/atlas.js';
import { Dice } from '../sim/dice.js';
import { figureOf } from './figures.js';
import { topPaint } from './paint-tops.js';
import { makeTop, TOPS } from './wardrobe.js';

it('edges some plain tees without reassigning clothes, changing the dice or taking a print colour', () => {
  const look: Wearing = { head: ['round', 'fair', 'long', 'brown'], tall: 1.64, top: ['tuckedW', 'black'], low: ['skirtW', 'rust'], shoes: ['sneaker', 'black'] };
  const a = new Dice(83), b = new Dice(83);
  const edged = dress(look, a), solid = dress({ ...look, top: ['tuckedW', 'black', 'black'] }, b);
  expect(edged.parts).toEqual(solid.parts);
  expect(a.state).toBe(b.state);
  expect(edged.dyes.top).toEqual([COLOURS.black, 0.9, COLOURS.stone, 'cloth']);
  expect(solid.dyes.top?.[2]).toBe(COLOURS.black);
  expect(dress({ ...look, low: ['jeansW', 'mid'] }, new Dice(83)).dyes.top?.[2]).toBe(COLOURS.black);
  expect(dress({ ...look, top: ['tuckedW.stripes', 'black', 'cream'] }, new Dice(83)).dyes.top?.[2]).toBe(COLOURS.cream);
  expect(dress({ ...look, top: ['teeW', 'pink'] }, new Dice(83)).dyes.top?.[2]).toBe(COLOURS.burgundy);
  expect(dress({ ...look, top: ['dressW', 'green'] }, new Dice(83)).dyes.top?.[2]).toBe(COLOURS.mint);
});

it('binds the plain neck and sleeve edges, leaving the middle of each sleeve and the striped neck alone', () => {
  const tee = makeTop('tuckedW'), plain = tee.part(0), striped = tee.part(1, 'stripes');
  for (const level of [0, 1]) {
    const bound = (part: typeof plain): boolean => part.meshes[level]?.kind.some((v, i) => i % 4 === 3 && v === 3) === true;
    expect(bound(plain)).toBe(true);
    expect(bound(striped)).toBe(false);
  }
  // Centres of the two sleeve rectangles, just inside the cuff and halfway up.
  for (const x of [380, 468]) {
    expect(plain.sheet.tint[(250 * SHEET_W + x) * 4]).toBe(255);
    expect(plain.sheet.tint[(164 * SHEET_W + x) * 4]).toBe(0);
  }
});

it('keeps the lighter thread close to the dress waist, leaving the floral print untouched', () => {
  const { hung } = makeTop('dressW'), { body } = figureOf('woman'), style = TOPS.dressW.look.style;
  const waist = (height: number, printed: boolean): number => {
    const into: Paint = { raise: 0, shade: 1, tint: [0, 0, 0, 0] };
    const paint = topPaint(hung, { ...style, armpit: body.armpit, ...(printed ? { print: () => 0.17 } : {}) });
    paint.trunk(2, 5, [0, height, 0.11], into);
    return into.tint[0];
  };
  const y = style.yokeSeam;
  expect(waist(y, false)).toBeGreaterThan(0);
  expect(waist(y, false)).toBeLessThan(0.5);
  expect(waist(y - 0.01, false)).toBe(0);
  expect(waist(y + 0.01, false)).toBe(0);
  expect(waist(y, true)).toBe(0.17);
});
