/** Cropping a brush's work to the bristles must not clip the soft edge, even on a narrow canvas. */
import { expect, it } from 'vitest';

import { Easel, held, rgb } from './easel.js';

it('leaves exactly the same paint as sweeping every cell, even across the frame', () => {
  const colour = rgb('#5b997f');
  for (const aspect of [0.22, 1, 4.3]) {
    const cropped = new Easel(aspect, 160), full = new Easel(aspect, 160);
    for (const [x, y, angle, length, width] of [
      [aspect / 2, 0.5, 0.74, 0.9, 0.01],
      [0.001, 0.75, 0.13, 0.04, 0.12],
      [aspect * 0.7, -0.01, Math.PI / 2, 0.5, 0.001],
      [aspect + 0.02, 0.99, -2.47, 0.77, 0.046],
    ] as const) {
      cropped.dab(x, y, angle, length, width, colour, 0.76);
      const radius = Math.max(width / 2, full.soft * 0.6), c = Math.cos(angle), s = Math.sin(angle);
      full.lay(0, 0, aspect, 1, (u, v) => {
        const along = Math.abs((u - x) * c + (v - y) * s);
        const across = (v - y) * c - (u - x) * s;
        const distance = Math.hypot(Math.max(0, along - length / 2 + radius), across) - radius;
        return held(0.5 - distance / (1.4 * full.soft));
      }, colour, 0.76);
      expect(cropped.px.findIndex((v, i) => v !== full.px[i])).toBe(-1);
    }
  }
});
