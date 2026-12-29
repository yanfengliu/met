/** Check the actual nine-tile reconstruction against independent catalogue colours. A small
 * border is removed on three oils, so compare the interior where the two images overlap. */
import { LinearMipmapLinearFilter, SRGBColorSpace } from 'three';
import { expect, it } from 'vitest';

import { linenStudy } from './painted/linen.js';
import { OVERLAP, procession } from './painted/procession.js';
import { slotColour } from './material.js';
import { GALLERY_OBJECTS } from './objects.js';
import { STUDIES } from './studies.js';
import { PROCESSION, STUDY_SIDE, studyAtlas, studySlot } from './study-atlas.js';

it('binds six sampled works and two drawings to separate layers with correct reading order, crop and minification', () => {
  expect(STUDIES.map((s) => s[0])).toEqual([436535, 437394, 437397, 437881, 439405, 456949]);
  const texture = studyAtlas();
  expect(texture.colorSpace).toBe(SRGBColorSpace);
  expect(texture.minFilter).toBe(LinearMipmapLinearFilter);
  expect(texture.generateMipmaps).toBe(true);
  const { data, depth, width, height } = texture.image;
  expect([depth, width, height]).toEqual([9, 384, 384]);
  if (!(data instanceof Uint8Array)) throw new Error('Missing study data');
  const shroud = GALLERY_OBJECTS.find((e) => e.id === 547287);
  if (!shroud) throw new Error('Missing shroud');
  expect(slotColour([1, 2], shroud)).toEqual([6 / depth, 0, 1]);
  expect(Buffer.compare(data.subarray(6 * width * height * 4, 7 * width * height * 4), linenStudy(STUDY_SIDE))).toBe(0);
  const halves = data.subarray(7 * width * height * 4);
  expect(PROCESSION).toEqual([7 / depth, .25, 1]);
  expect(Buffer.compare(halves, procession(STUDY_SIDE))).toBe(0);
  for (let y = 0; y < height; y++) {
    const first = 4 * ((y + 1) * width - OVERLAP), second = 4 * (height + y) * width;
    expect(Buffer.compare(halves.subarray(first, first + 4 * OVERLAP), halves.subarray(second, second + 4 * OVERLAP))).toBe(0);
  }
  // Surviving red drawing is on the left of the assembled wall.
  let strokes = 0, darkest = 255, brightest = 0;
  for (let i = 0; i < halves.length; i += 4) {
    const board = halves[i + 3] ?? NaN;
    darkest = Math.min(darkest, board);
    brightest = Math.max(brightest, board);
    if ((halves[i] ?? 0) - (halves[i + 1] ?? 0) < 40) continue;
    if (i < 4 * width * height && (i / 4) % width < 130) strokes++;
  }
  expect(strokes).toBeGreaterThan(200);
  // The mount carries a separate shadow, with no second image in colour.
  expect(darkest).toBeGreaterThan(75);
  expect(brightest - darkest).toBeGreaterThan(80);
  expect(brightest).toBeLessThan(240);
  // The highlight inside the pupil is smaller than a cell of the usual atlas. Read the real seventh layer.
  const red = (x: number, y: number): number => data[4 * ((6 * height + y) * width + x)] ?? NaN;
  const glint = Math.max(red(229, 85), red(229, 86), red(229, 87));
  expect(glint).toBeGreaterThan(160);
  expect(glint - red(227, 86)).toBeGreaterThan(115);
  expect(glint - red(231, 86)).toBeGreaterThan(95);
  STUDIES.forEach(([id], layer) => {
    const entry = GALLERY_OBJECTS.find((e) => e.id === id);
    if (!entry?.grid) throw new Error('Missing catalogue grid');
    expect(slotColour([1, 2], entry)).toEqual([layer / depth, id === 439405 ? 1 : 0, 1]);
    expect(() => studySlot({ ...entry, publicDomain: false })).toThrow(/ineligible/);
    let error = 0;
    const size = STUDY_SIDE / 8;
    for (let row = 1; row < 7; row++) {
      for (let col = 1; col < 7; col++) {
        const hex = entry.grid[row * 8 + col];
        if (!hex) throw new Error('Missing reference colour');
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          for (let y = row * size; y < (row + 1) * size; y++) {
            for (let x = col * size; x < (col + 1) * size; x++) {
              sum += data[4 * ((layer * height + y) * width + x) + c] ?? NaN;
            }
          }
          error += Math.abs(sum / (size * size) - parseInt(hex.slice(1 + 2 * c, 3 + 2 * c), 16));
        }
      }
    }
    expect(error / 108, entry.title).toBeLessThan(8);
  });
});
