/** The coverage a wall card keeps at a distance comes from its type, with a blank margin and no ink from another line. */
import { expect, it } from 'vitest';
import { ALPHABET, COLS, INK_BINS, INK_STEP, LINES, SIZE, TITLE, WIDTH, setInk } from './case-type.js';

it('filters from the right glyph on each line and leaves the letter addresses intact', () => {
  const set = new Uint8Array(ALPHABET + 2 * WIDTH * LINES);
  const run = set.subarray(ALPHABET);
  // Glyph 257 has a 32-pixel-tall solid stroke, glyph 1 is blank. The letter address splits the ID between two bytes.
  const start = 16 * SIZE * COLS * SIZE + SIZE;
  for (let y = 10; y < 42; y++) set.fill(255, start + y * COLS * SIZE, start + y * COLS * SIZE + SIZE);
  const first = INK_BINS + 1;
  for (let i = 0; i < INK_STEP; i++) {
    run[2 * (first + i)] = 1;
    run[2 * (first + i) + 1] = 128 + i;
    run[2 * (first + i + INK_STEP)] = 1;
  }
  const before = run.slice(2 * INK_BINS);
  setInk(set, 257);
  const full = Math.round(255 * 32 * TITLE / 22);
  expect([...run.slice(0, 6)]).toEqual([0, full, full, 0, 0, 0]);
  expect(run.slice(2 * INK_BINS)).toEqual(before);
  expect(first + INK_STEP * INK_BINS).toBeLessThanOrEqual(WIDTH);
});
