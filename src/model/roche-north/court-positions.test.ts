/** Recover the relative positions, not just clear walking space. Compare
 * directly to points read from the balcony photograph (2,002 by 931).
 * See docs/research/court-sculpture.md for the crop and reference. */
import { expect, it } from 'vitest';

import { engelhardSpace } from '../collection/spaces-a.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { BANK_DOOR_Z, BANK_FRONT_X } from './plan.js';
import { CENTRES } from './standards.js';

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
