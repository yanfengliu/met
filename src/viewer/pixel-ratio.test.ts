/** How finely the canvas is drawn (./pixel-ratio.ts): the screen's own pixels where the room pass can hold them, and never more than it can. */
import { expect, it } from 'vitest';

import { MAX_PIXELS, pixelRatio } from './pixel-ratio.js';

it('keeps the pixels of screens up to 4K and draws at most two to a CSS pixel', () => {
  expect(pixelRatio(1, 1600 * 900)).toBe(1);
  expect(pixelRatio(1.5, 2560 * 1440)).toBe(1.5);
  expect(pixelRatio(2, 1920 * 1080)).toBe(2);
  expect(pixelRatio(3, 390 * 844)).toBe(2);
  for (const odd of [0, -1, NaN, Infinity]) expect(pixelRatio(odd, 1600 * 900)).toBe(1);
});

it('holds a larger view within what the room pass can draw, whole pixels included', () => {
  for (const [device, width, height] of [[2, 2560, 1440], [2, 3008, 1692], [1, 7680, 2160], [1.25, 5120, 2160], [2, 0, 0]] as const) {
    const ratio = pixelRatio(device, width * height);
    expect(Math.floor(width * ratio) * Math.floor(height * ratio)).toBeLessThanOrEqual(MAX_PIXELS);
    if (width > 0) expect(width * height * ratio ** 2 / MAX_PIXELS).toBeCloseTo(1, 9);
  }
});
