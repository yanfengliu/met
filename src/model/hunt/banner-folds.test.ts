/**
 * In the front views of Schneider 2019 (exterior-images.md #1) and PerpetualTraveler 2022 (#4), the two main folds cross the printed words.
 * Check the centre lines of those ridges, before the shader adds the weave, and their rise over the final 12 cm of each letter.
 * This checks the cloth, not the ink raster, its lighting or the view-dependent shift. The old upper ridge cleared the word at 1.60 m.
 */
import { expect, it } from 'vitest';

import { FOLDS, foldUniform } from './banner-folds.js';
import { CENTRE_CLOTH } from './banner-works.js';

it('carries a fold through the top of each row of capitals on the red banner', () => {
  const swags = [];
  for (let i = 0; i < 2 * FOLDS; i += 2) {
    const axis = foldUniform[i], profile = foldUniform[i + 1];
    if (axis === undefined || profile === undefined) throw new Error('A fold is missing.');
    if (profile.z <= 0) swags.push({ axis, profile });
  }
  expect(swags).toHaveLength(2);
  // In banner-type.ts each word is about 1.3 m wide. Its capitals finish at 0.84 m and 1.575 m.
  for (const offset of [-0.55, 0, 0.55]) {
    const heights = swags.map(({ axis, profile }) => {
      const reach = Math.hypot(axis.z, axis.w);
      const along = axis.z / reach, up = axis.w / reach;
      // Follow the centre of the bent fold from its middle to either side of the print.
      const run = offset + CENTRE_CLOTH.w / 2 - axis.x;
      const bend = profile.x * run * run;
      expect(Math.abs(run)).toBeLessThan(0.42 * reach);
      expect(profile.w).toBeGreaterThan(0.02);
      return axis.y + up * run + along * bend;
    }).sort((a, b) => a - b);
    [0.84, 1.575].forEach((top, i) => {
      expect(heights[i]).toBeGreaterThan(top - 0.12);
      expect(heights[i]).toBeLessThan(top);
    });
  }
});
