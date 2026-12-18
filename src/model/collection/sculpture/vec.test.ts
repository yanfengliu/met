/**
 * The sculpture kit's colours (./vec.ts `linearOfHex`) against three.js's own, on every grey level and seeded random colours: the kit imports no
 * three.js, so that a form's builder runs it in the page's workers, and its colours must be the linear values three.js's Color reads.
 */
import { Color } from 'three';
import { describe, expect, it } from 'vitest';

import { linearOfHex } from './vec.js';

describe('the sculpture kit’s colours', () => {
  it('read a colour as three.js’s Color does, bit for bit', () => {
    let seed = 35;
    const next = (): number => {
      seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
      return seed >>> 8;
    };
    const hexes = [...Array.from({ length: 256 }, (_, k) => k * 0x010101), ...Array.from({ length: 300 }, () => next() & 0xffffff)].map((v) => `#${v.toString(16).padStart(6, '0')}`);
    for (const hex of hexes) {
      const colour = new Color(hex);
      expect(linearOfHex(hex), hex).toEqual([colour.r, colour.g, colour.b]);
    }
  });
});
