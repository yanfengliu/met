/**
 * Walk from the end of every residential canopy to the ground-floor opening behind it. A darkened window used to pass for the door. At 1010 it was
 * 1.535 m off the canopy's axis and its sill 81 cm above the walk. Without the surrounds in ./city-front.ts no canopy ends in an opening at grade.
 */
import { expect, it } from 'vitest';

import { EAST_LINE_Z } from '../model/site/ground.js';
import { seeded } from '../model/site/random.js';
import { CANOPY_OVER, FRONTS, frontRow } from './city-front.js';
import { GROUND, Kit, SIDE, STYLE } from './city-kit.js';
import type { House } from './city-kit.js';
import { avenueWalkEastY } from './land.js';

/** Where the ground lights of a wall in ./city-walls.ts reach, including the trim. A surround may replace a whole light, never part of one. */
function cutsLight(wall: House, jamb: number): boolean {
  if ((wall.open & GROUND) === 0 || (wall.open & 3) !== SIDE.front || wall.look.style === STYLE.plain) return false;
  const w = wall.x1 - wall.x0;
  const pier = wall.look.style < STYLE.slab ? wall.look.cut % 1 : 0;
  const bays = Math.max(1, Math.floor(w / wall.look.bay - 2 * pier + 0.35));
  const bay = w / (bays + 2 * pier);
  for (let k = 0; k < bays; k += 1) {
    const at = wall.x0 + (k + 0.5 + pier) * bay;
    if (Math.abs(at - jamb) < 0.28 * bay + 0.19) return true;
  }
  return false;
}

it('meets each canopy with one clear doorway at pavement level without slicing adjacent windows', () => {
  const kit = new Kit(seeded(1811));
  frontRow(kit);
  for (const [address, x0, x1, , roof] of FRONTS) {
    const centre = (x0 + x1) / 2;
    const level = avenueWalkEastY(centre, EAST_LINE_Z);
    if (roof - level <= CANOPY_OVER) continue;
    const boxes = kit.houses.filter((h) => h.host[0] === centre);
    const canopy = boxes.find((h) => h.z0 < EAST_LINE_Z && h.z1 > EAST_LINE_Z && h.y > level + 2.5 && h.y < level + 3);
    const entries = boxes.filter((h) => h.look.style === STYLE.plain && h.look.wide > 0 && (h.open & 3) === SIDE.front);
    const [door] = entries;
    if (canopy === undefined || door === undefined || entries.length !== 1) throw new Error(`Check the canopy and entrance of ${String(address)} Fifth`);
    const axis = (canopy.x0 + canopy.x1) / 2;
    const half = ((door.x1 - door.x0) * door.look.wide) / 2;
    expect(door.x0 + door.look.bay).toBeCloseTo(axis, 4);
    expect(half).toBeGreaterThan(0.8);
    expect(door.y).toBeCloseTo(avenueWalkEastY(axis, EAST_LINE_Z), 4);
    expect(door.look.storey).toBeGreaterThan(2);
    expect(door.look.tall * door.h + door.y).toBeLessThan(canopy.y);
    expect(door.z0).toBeLessThan(canopy.z1);
    expect(boxes.some((h) => h.x0 < axis && h.x1 > axis && h.z0 > door.z0 && h.z0 < door.z1 && h.h > 3 && h.y < level + 0.2)).toBe(true);
    const blocked = boxes.some((h) => h.z0 < door.z0 && h.z1 > canopy.z0 && h.y < door.y + door.look.storey && h.x0 < axis + half && h.x1 > axis - half);
    expect(blocked, `the passage to ${String(address)} Fifth`).toBe(false);
    const sliced = boxes.some((h) => h.z0 < door.z1 + 0.5 && (cutsLight(h, door.x0) || cutsLight(h, door.x1)));
    expect(sliced, `the windows of ${String(address)} Fifth`).toBe(false);
  }
});
