/**
 * The doorways between the southern wings, which the museum's floor map draws through the walls they share: each wing's outer wall was closed by the next one
 * and opened where its galleries go on. With them a visitor walks from the Greek and Roman galleries through the Rockefeller Wing into the Kravis and the Wallace
 * Wing. Places: the map's doors (src/model/galleries/floormap-1.ts and floormap-2.ts). Heights: E, the map gives none.
 */
import type { Material } from 'three';

import type { Kit } from '../../build/types.js';
import { LEVEL_1 } from '../mmw/dims.js';
import { ROCHE_SECOND_FLOOR_Y } from './blocks.js';
import type { P2 } from './poly.js';
import { UNIT_BOX, wallAlong } from './shapes.js';

/** From `from` to `to` along the wall, world X or Z, and between two heights. */
export interface Doorway {
  readonly from: number;
  readonly to: number;
  readonly low: number;
  readonly high: number;
}

const HEIGHT = 3.3;
const main = (from: number, to: number): Doorway => ({ from, to, low: LEVEL_1, high: LEVEL_1 + HEIGHT });
const second = (from: number, to: number): Doorway => ({ from, to, low: ROCHE_SECOND_FLOOR_Y, high: ROCHE_SECOND_FLOOR_Y + HEIGHT });

/** Through the Rockefeller Wing's west wall: galleries 360, 363 and 350 into the Wallace Wing, and over them 830 into 917 and 800 into the passage beside it. */
export const TO_WALLACE: readonly Doorway[] = [main(-139.15, -134.76), main(-119.7, -116.57), main(-99.95, -95.7), second(-136.68, -134.35), second(-97.87, -95.6)];
/** Through its north wall: gallery 341 into 550. */
export const TO_KRAVIS: readonly Doorway[] = [main(-73.14, -67.82)];
/** Through the Wallace Wing's north wall: gallery 399 into 555. */
export const WALLACE_TO_KRAVIS: readonly Doorway[] = [main(-102.66, -99.16)];

/** A straight wall along a plan segment, as `wallAlong` lays one, open at its doorways: closed boxes beside, under and over them. */
export function wallWithDoorways(kit: Kit, material: Material, a: P2, b: P2, y0: number, y1: number, thickness: number, doorways: readonly Doorway[]): void {
  const k = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? 0 : 1;
  const share = (v: number): number => (v - a[k]) / (b[k] - a[k]);
  const at = (t: number): P2 => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
  const holes = doorways.map(({ from, to, low, high }) => ({ from: Math.min(share(from), share(to)), to: Math.max(share(from), share(to)), low, high }));
  // Cut horizontal courses at each sill and head. Adjacent storeys can have nearly aligned
  // openings (10 cm between the ends by 350 and 800). Cutting vertically made a thin,
  // tall sliver in an otherwise uninterrupted length of limestone.
  const levels = [...new Set([y0, ...holes.flatMap((h) => [h.low, h.high]).filter((y) => y > y0 && y < y1), y1])].sort((p, q) => p - q);
  levels.slice(1).forEach((top, i) => {
    const bottom = levels[i] ?? y0;
    let start = 0;
    for (const hole of holes.filter((h) => h.low < top && h.high > bottom).sort((p, q) => p.from - q.from)) {
      const end = Math.min(hole.from, 1);
      if (end > start) kit.add(UNIT_BOX, material, wallAlong(at(start), at(end), bottom, top, thickness));
      start = Math.max(start, hole.to);
    }
    if (start < 1) kit.add(UNIT_BOX, material, wallAlong(at(start), b, bottom, top, thickness));
  });
}
