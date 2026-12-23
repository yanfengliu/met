/** Where a mesh's columns lie on its rectangle of the sheet: cloth that hangs in folds spreads them by its own width. */
import { describe, expect, it } from 'vitest';
import { SHEET_H, SHEET_W, chart, columnAt, placeOf } from './atlas.js';

const LIE = [0, 0.05, 0.3, 0.42, 0.8, 1], COLS = LIE.length - 1;

describe('a surface on its sheet', () => {
  it('finds the column at the place where it put that column', () => {
    for (const lie of [undefined, LIE])
      for (let col = 0; col <= COLS; col += 0.125) expect(columnAt(placeOf(col, COLS, lie), COLS, lie)).toBeCloseTo(col, 9);
    expect(LIE.map((_, j) => placeOf(j, COLS, LIE))).toEqual(LIE);
  });

  it('stays inside its own rectangle, whichever way that lies', () => {
    for (const turned of [false, true]) {
      const rect = { x: 32, y: 64, w: 128, h: 96, turned };
      for (const row of [0, 4, 9]) for (let col = 0; col <= COLS; col++) {
        const [u, v] = chart(rect, 9, COLS, row, col, LIE), x = u * SHEET_W, y = v * SHEET_H;
        expect(x > rect.x && x < rect.x + rect.w && y > rect.y && y < rect.y + rect.h, `${String(x)}, ${String(y)}`).toBe(true);
      }
    }
  });
});
