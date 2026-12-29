/**
 * Checks for the skyline visible above the tree line from The Met roof garden. Roof levels are world Y in metres (docs/research/surroundings.md [V12]).
 * The former generic caps make the twins unequal on sloping ground, leave only two Beresford peaks and put a square penthouse on Citicorp.
 */
import { describe, expect, it } from 'vitest';
import { seeded } from '../model/site/random.js';
import { PARK_WEST_ROW, WEST_SIDE, coarse } from './city-blocks.js';
import { kept, landmarks, level } from './city-far.js';
import { Kit } from './city-kit.js';
import type { House } from './city-kit.js';

const skyline = new Kit(seeded(1929));
landmarks(skyline);

/** Highest roof directly over a point, allowing for the slope of a cap. */
function summit(x: number, z: number): number {
  let high = -Infinity;
  for (const h of skyline.houses) {
    const [s, n, w, e] = h.lean;
    if (x < h.x0 || x > h.x1 || z < h.z0 || z > h.z1) continue;
    const share = Math.min(1, s > 0 ? (x - h.x0) / s : 1, n > 0 ? (h.x1 - x) / n : 1, w > 0 ? (z - h.z0) / w : 1, e > 0 ? (h.z1 - z) / e : 1);
    high = Math.max(high, h.y + share * h.h);
  }
  return high;
}

/** As city-plan.ts sets out a block on the west side of the park. */
function west(x0: number, x1: number): readonly House[] {
  const kit = new Kit(seeded(86));
  coarse(kit, {
    rect: [x0, x1, -1067, -845], park: WEST_SIDE, river: PARK_WEST_ROW, side: 0.2,
    walkUps: false, detail: 0, level, taken: kept, most: () => Infinity, towers: true,
  });
  return kit.houses;
}

describe('the skyline from the roof garden', () => {
  it('holds the park towers to their measured summits and leaves sky between the twins', () => {
    for (const [x0, x1, z, y] of [[-638, -596, -862, 121.4], [672, 714, -862, 113], [-888, -850, -860, 110], [-1606, -1568, -860, 102.4]] as const) {
      expect(summit(x0, z)).toBeCloseTo(y, 1);
      expect(summit(x1, z)).toBeCloseTo(y, 1);
      expect(summit((x0 + x1) / 2, z)).toBeLessThan(y - 25);
    }
    for (const [x, z] of [[-62, -853], [-19, -853], [-62, -879]] as const) expect(summit(x, z)).toBeCloseTo(93.1, 1);
    expect(summit(-778, -854)).toBeCloseTo(51.8, 1);
  });

  it('keeps the Natural History north lawn open and the 86th Street roof above the trees', () => {
    expect(west(-152, -89.1).some((h) => h.y + h.h > 23)).toBe(false);
    const row = west(343.9, 400).filter((h) => h.z1 === -845);
    expect(row.some((h) => Math.abs(h.host[2] - h.y - 63) < 0.1)).toBe(true);
  });

  it('keeps the 432 Park roof square and the Citicorp wedge high to the north', () => {
    for (const x of [-2096, -2070]) expect(summit(x, 274)).toBeCloseTo(414.5, 1);
    expect(summit(-2286.5, 581)).toBeCloseTo(263.6, 1);
    expect(summit(-2333, 581)).toBeLessThan(220);
  });
});
