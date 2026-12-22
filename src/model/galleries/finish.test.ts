/** Check the per-instance representation on the actual catalogue, including every edge of the byte range. */
import { expect, it } from 'vitest';

import { finishOf } from '../collection/material.js';
import { displayOf } from './display.js';
import { finishColour } from './material.js';
import { GALLERY_OBJECTS } from './objects.js';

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
