/** Recover the relative positions, not just clear walking space. Compare
 * directly to points read from the balcony photograph (2,002 by 931).
 * See docs/research/court-sculpture.md for the crop and reference. */
import { expect, it } from 'vitest';

import { Probe } from '../../../scripts/met-rooms-probe.js';
import { Timeline } from '../../build/timeline.js';
import { engelhardSpace } from '../collection/spaces-a.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { americanWing1924Steps, rocheNorthSteps } from './index.js';
import { BANK_DOOR_Z, BANK_FRONT_X } from './plan.js';
import { CENTRES } from './standards.js';

// The door and the two returns of the floor-2 gallery come from the map.
it('opens from 703 onto the upper gallery and guards the lower landing', () => {
  const probe = new Probe(new Timeline([...americanWing1924Steps, ...rocheNorthSteps]));
  // Below 703 the opening to the east passage reaches the corner of 730.
  // The ends of the two slabs must stop behind the stone face, not in the opening.
  for (const z of [-101.13, -99.2]) {
    expect(probe.cast(92.8, 9.89, z, 'x', 1, 1.45)?.name, String(z)).toBe('rn-buffWall');
  }
  for (const [x, y, z] of [[56.81, 14.3, -119], [66, 14.3, -99], [84, 14.3, -132], [61, 10.2, -132]] as const) {
    expect(probe.cast(x, y, z, 'y', -1, 0.21)?.name, String(x)).toBe('stoneFloor');
  }
  for (const z of [-102.4, -101.45, -101.01, -99.85, -98.45]) {
    expect(probe.cast(93.48, 6.42, z, 'x', 1, 1.45), String(z)).toBeNull();
    expect(probe.cast(93.48, 8.63, z, 'x', 1, 1.45)?.name, String(z)).toBe('rn-buffWall');
  }
  expect(probe.cast(93.48, 6.42, -97.2, 'x', 1, 1.45)?.name).toBe('rn-buffWall');
  for (const z of [-101.18, -100.43, -99.1, -98.92]) {
    expect(probe.cast(93.4, 15.71, z, 'x', 1, 1.6), String(z)).toBeNull();
    expect(probe.cast(93.4, 16.9, z, 'x', 1, 1.6)?.name, String(z)).toBe('rn-buffWall');
  }
  for (const z of [-101.31, -98.74]) expect(probe.cast(93.4, 15.71, z, 'x', 1, 1.6)?.name).toBe('rn-buffWall');
  for (const x of [62, 77, 92]) {
    expect(probe.cast(x, 14.71, -103.94, 'z', 1, 1)?.name).toBe('rn-clearGlass');
    expect(probe.cast(x, 15.71, -103.94, 'z', 1, 1)).toBeNull();
  }
  expect(probe.cast(56.28, 10.61, -104.1, 'z', 1, 0.7)?.name).toBe('rn-clearGlass');
  expect(probe.cast(58.2, 14.71, -117, 'x', 1, 1)?.name).toBe('rn-clearGlass');
});

// P5 shows the two rakes joined and a clear view over the glass at both balcony edges.
it('carries the marble across the ridge and guards both west galleries', () => {
  const probe = new Probe(new Timeline([...americanWing1924Steps, ...rocheNorthSteps]));
  // From the 706 landing the wall of 772 must close the stairwell above the flat head.
  for (const z of [-134.3, -133.65, -132.9, -132.55, -131.16]) {
    expect(probe.cast(93.7, 17, z, 'x', 1, 0.7)?.name, String(z)).toBe('rn-buffWall');
  }
  expect(probe.cast(93.7, 16.5, -131.86, 'x', 1, 1)).toBeNull();
  expect(probe.cast(93.7, 12.35, -133.61, 'x', 1, 1)).toBeNull();
  for (const z of [-115.65, -115.58, -115.535, -115.49, -115.42]) {
    expect(probe.cast(92, 20.83, z, 'x', 1, 1)?.name, String(z)).toBe('rn-bankMarble');
  }
  // The narrow drop alongside the curtain wall returns at the end of 707.
  for (const z of [-136.89, -137.55, -138.24]) {
    expect(probe.cast(89.42, 10.61, z, 'x', -1, 0.8)?.name).toBe('rn-clearGlass');
    expect(probe.cast(89.42, 11.09, z, 'x', -1, 0.8)?.name).toBe('rn-whiteSteel');
    expect(probe.cast(89.42, 11.61, z, 'x', -1, 0.8)).toBeNull();
  }
  for (const y of [10.01, 14.11]) {
    for (const x of [61.4, 78.9, 86.46, 91.67]) {
      for (const [z, sign] of [[-128.3, 1], [-136.15, -1]] as const) {
        if (sign === -1 && x > 88.8) continue;
        expect(probe.cast(x, y + 0.6, z, 'z', sign, 1)?.name).toBe('rn-clearGlass');
        expect(probe.cast(x, y + 1.08, z, 'z', sign, 1)?.name).toBe('rn-whiteSteel');
        expect(probe.cast(x, y + 1.6, z, 'z', sign, 1)).toBeNull();
      }
    }
  }
});

const rad = Math.PI / 180;
const yaw = -2.349 * rad, pitch = -12.483 * rad, roll = -.30 * rad;
function error(x: number, z: number, rise: number, u: number, v: number): number {
  const dx = x - 58.197, dz = z + 115.636, dy = rise - 9.066;
  const along = dx * Math.cos(yaw) + dz * Math.sin(yaw);
  const right = dz * Math.cos(yaw) - dx * Math.sin(yaw);
  const up = dy * Math.cos(pitch) - along * Math.sin(pitch);
  const f = 1743.44 / (along * Math.cos(pitch) + dy * Math.sin(pitch));
  return Math.hypot(812.56 + f * (Math.cos(roll) * right + Math.sin(roll) * up) - u,
    331.698 + f * (Math.sin(roll) * right - Math.cos(roll) * up) - v);
}

it('places the Rogers pedestals behind the standards on either side of the bank axis', () => {
  for (const [id, u, v, height, topU, topV] of [
    [11952, 730, 498, .765, 730, 457],
    [11951, 1039, 500, .641, 1039, 465],
    [12004, 507, 724, .73025, 508, 677],
  ] as const) {
    const p = engelhardSpace.placements.find(a => a.id === id);
    if (!p) throw new Error('Missing court marble');
    const base = p.floor - MAIN_FLOOR_Y;
    expect(error(p.x, p.z, base, u, v)).toBeLessThan(8);
    expect(error(p.x, p.z, base + height, topU, topV)).toBeLessThan(8);
    expect(p.facing).toBeCloseTo(-Math.PI / 2, 6);
  }
  const [west, east] = CENTRES;
  expect(error(...west, 0, 494, 606)).toBeLessThan(8);
  expect(error(...east, 0, 1279, 615)).toBeLessThan(8);
  expect(error(BANK_FRONT_X, BANK_DOOR_Z, .15, 888, 387)).toBeLessThan(5);
});
