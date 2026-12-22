/** Check the actual nine-tile reconstruction against independent catalogue colours. A small
 * border is removed on three oils, so compare the interior where the two images overlap. */
import { LinearMipmapLinearFilter, SRGBColorSpace } from 'three';
import { expect, it } from 'vitest';

import { slotColour } from './material.js';
import { GALLERY_OBJECTS } from './objects.js';
import { STUDIES } from './studies.js';
import { STUDY_SIDE, studyAtlas, studySlot } from './study-atlas.js';

it('binds six distinct studies to their works with correct reading order, crop and minification', () => {
  expect(STUDIES.map((s) => s[0])).toEqual([436535, 437394, 437397, 437881, 439405, 456949]);
  const texture = studyAtlas();
  expect(texture.colorSpace).toBe(SRGBColorSpace);
  expect(texture.minFilter).toBe(LinearMipmapLinearFilter);
  expect(texture.generateMipmaps).toBe(true);
  const { data, depth, width, height } = texture.image;
  expect([depth, width, height]).toEqual([6, 384, 384]);
  if (!(data instanceof Uint8Array)) throw new Error('Missing study data');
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
