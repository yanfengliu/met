/**
 * The etched bands' ornament tile (./ornament.ts), drawn by code at load: its bytes stated by their SHA-256, so a change to the drawing is a change
 * made on purpose and seen here, and the same on every build, since it uses only correctly rounded arithmetic and keeps no state between builds.
 */
import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { ORNAMENT_ACROSS, ORNAMENT_ALONG, ORNAMENT_KINDS, ornamentTile } from './ornament.js';

/** The tile's SHA-256 as drawn when the armour of work unit 35 was judged beside its photographs. */
const TILE_SHA256 = '7578214758cbbe952b3b3245c55549b4d4d054847d6926bce46ba098e9edab00';

describe('the ornament tile', () => {
  it('has the bytes stated, the same on every build', () => {
    const tile = ornamentTile();
    expect(tile.length).toBe(ORNAMENT_ALONG * ORNAMENT_ACROSS * ORNAMENT_KINDS);
    expect([ORNAMENT_ALONG, ORNAMENT_ACROSS, ORNAMENT_KINDS]).toEqual([128, 64, 4]);
    expect(createHash('sha256').update(tile).digest('hex')).toBe(TILE_SHA256);
    expect(createHash('sha256').update(ornamentTile()).digest('hex'), 'a second build').toBe(TILE_SHA256);
  });

  it('draws each of its four ornaments, bright figure on a darker ground', () => {
    const tile = ornamentTile();
    const block = ORNAMENT_ALONG * ORNAMENT_ACROSS;
    for (let k = 0; k < ORNAMENT_KINDS; k += 1) {
      const values = tile.subarray(k * block, (k + 1) * block);
      expect([Math.min(...values) < 100, Math.max(...values) > 240], `ornament ${String(k)}`).toEqual([true, true]);
    }
  });
});
