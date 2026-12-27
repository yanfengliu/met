/** Check the per-instance representation on the actual catalogue, including every edge of the byte range. */
import { expect, it } from 'vitest';

import { finishOf } from '../collection/material.js';
import { METAL_SPREAD, reflectsOf } from '../reflects.js';
import { displayOf } from './display.js';
import { workColour } from './forms/far-material.js';
import { finishColour, finishMaterial } from './material.js';
import { GALLERY_OBJECTS } from './objects.js';

it('bounces the linear base colour with a smaller diffuse share for metal', () => {
  const bounce = reflectsOf(finishMaterial);
  if (typeof bounce !== 'function') throw new Error('The bake needs per-work reflectance');
  // #ff8000 decodes to 1, 0.21586, 0. The accent can fill all eight low bits of blue.
  for (const metal of [0, 50, 51, 100]) {
    const share = metal > 50 ? METAL_SPREAD : 1;
    const [r, g, b] = bounce(workColour('#ff8000', 63, metal, 255), 0, 0);
    expect(r).toBe(share);
    expect(g).toBeCloseTo(0.21586 * share, 5);
    expect(b).toBe(0);
  }
});

it('preserves all three sRGB bytes and both surface properties through the instance buffer', () => {
  function check(colour: string, medium: string, kind: string): void {
    const [red, green, blue] = finishColour(colour, medium, kind).map(Math.fround);
    const r = Math.round((red ?? -1) * 65536);
    const g = Math.round((green ?? -1) * 65536);
    const b = Math.round((blue ?? -1) * 256);
    const rgb = (Math.floor(r / 256) * 256 + Math.floor(g / 256)) * 256 + b;
    const { roughness, metalness } = finishOf(medium, kind);
    if (rgb !== Number.parseInt(colour.slice(1), 16) || (r % 256) / 100 !== roughness || (g % 256) / 100 !== metalness) {
      throw new Error(`Instance loses the finish of ${colour} ${medium} ${kind}`);
    }
  }
  expect(GALLERY_OBJECTS.length).toBeGreaterThan(4000);
  for (const entry of GALLERY_OBJECTS) check(entry.colour, entry.medium, displayOf(entry).entry.kind);
  for (let i = 0; i < 256; i++) check('#' + i.toString(16).padStart(2, '0').repeat(3), 'Gold', 'figure');
});
