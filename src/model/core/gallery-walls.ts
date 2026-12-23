/**
 * The European Paintings galleries' walls (gallery-plan.ts): every side of every room is its own row of upright boxes from the floor to the ceiling, cut
 * round its openings, with its room's colour. A partition is two such rows back to back; where a room stands against masonry the row lines it. All are
 * unit boxes of one material with a colour an instance, so they draw in one mesh, and the numbered galleries' arrangement (galleries/site.ts) reads each as
 * a wall that can carry pictures.
 */
import { Color } from 'three';

import type { InstanceColour, Kit } from '../../build/types.js';
import { openWall, type Hole } from './arches.js';
import { B_SOUTH_X, GALLERY_CEILING_Y, L2, OUTER_WALL, WESTON_ARCH_BAY, WESTON_ARCH_SPAN, WESTON_PAVILION_HALF, WESTON_PAVILION_Z } from './constants.js';
import { LEAF, LINING, PAINTING_ROOMS, SIDES, laylightOf, openingsIn, runOf, type GalleryRoom, type Opening, type Side } from './gallery-plan.js';
import { core } from './materials.js';
import { FACING, UNIT_BOX, boxMatrix, placed, runsBetween } from './shapes.js';

/** A paint as an instance colour, linear. */
export function paintOf(hex: string): InstanceColour {
  const c = new Color(hex);
  return [c.r, c.g, c.b];
}

/** A round-headed opening stands in a panel of its own, this far past its jambs; the wall's boxes start beyond it. */
const PANEL = 0.6;
const gapOf = (o: Opening): readonly [number, number] => {
  const margin = o.round === true ? PANEL : LINING;
  return [o.from - margin, o.to + margin];
};

/** One side's boxes to `top`: along X on the west and east sides, along Z on the south and north, where they run on behind the others to fill the corners. */
function sideWall(kit: Kit, room: GalleryRoom, side: Side, top: number): void {
  const { sides, scheme } = room;
  const colour = paintOf(scheme.wall);
  const { face, back } = sides[side];
  const alongX = side === 'west' || side === 'east';
  const [lo, hi] = alongX ? runOf(room, side) : [sides.west.back, sides.east.back];
  const box = (a0: number, a1: number, y0: number, y1: number, front = face): void => {
    kit.add(UNIT_BOX, core.galleryWall, alongX ? boxMatrix(a0, y0, front, a1, y1, back) : boxMatrix(front, y0, a0, back, y1, a1), colour);
  };
  const openings = openingsIn(room, side);
  for (const [a0, a1] of runsBetween(lo, hi, openings.map(gapOf))) box(a0, a1, L2, top);
  for (const o of openings) {
    const [g0, g1] = gapOf(o);
    if (o.round === true) {
      const hole: Hole = { head: 'round', width: o.to - o.from + 2 * LINING, height: o.head + LINING };
      const panel = openWall({ width: g1 - g0, height: top - L2, thickness: Math.abs(back - face), holes: [hole] });
      kit.add(panel, core.galleryWall, placed((g0 + g1) / 2, L2, face, side === 'east' ? FACING.west : FACING.east), colour);
      continue;
    }
    box(Math.max(lo, g0), Math.min(hi, g1), L2 + o.head + LINING, top);
    // Behind shut leaves the wall goes on: the leaves are walked through, as every moulding is.
    const behind = face + Math.sign(back - face) * LEAF.back;
    if (o.shut === true && Math.abs(back - face) > LEAF.back + 0.02) box(g0, g1, L2, L2 + o.head + LINING, behind);
  }
}

/**
 * Boards and masonry behind the rooms' walls where a void lies close to one, out of every visitor's sight: X, Y and Z from and to. The light field tells the
 * two sides of a wall apart only when half a metre or so stands between them (src/viewer/light/field.ts); through less, the daylight in a window's recess or
 * the dark of a shaft shows in the corners of the room before it.
 */
const WINDOWS = WESTON_PAVILION_HALF + (WESTON_ARCH_BAY + WESTON_ARCH_SPAN) / 2;
const BACKING: readonly (readonly [number, number, number, number, number, number])[] = [
  // The recesses of Weston's three upper windows, from 4 cm behind their sashes into the south wall of 609, 610 and 612.
  [B_SOUTH_X + 0.46, L2 + 0.3, WESTON_PAVILION_Z - WINDOWS, B_SOUTH_X + OUTER_WALL + 0.05, L2 + 5.3, WESTON_PAVILION_Z + WINDOWS],
  // The strip beside the light well, behind the north wall of 609.
  [-36.55, L2, -95.9, -34.9, GALLERY_CEILING_Y, -83.3],
  // The map's lift between 619, 620 and 621, and the same corner on the south side.
  [10.7, L2, -129.9, 13.65, GALLERY_CEILING_Y, -127],
  [-13.65, L2, -129.9, -8.7, GALLERY_CEILING_Y, -127],
];

/** The walls of every room, gallery 600's to its own ceiling, and what stands behind them. */
export function galleryWallBoxes(kit: Kit): void {
  for (const room of PAINTING_ROOMS) {
    for (const side of SIDES) sideWall(kit, room, side, laylightOf(room)?.y ?? GALLERY_CEILING_Y);
  }
  for (const box of BACKING) kit.add(UNIT_BOX, core.galleryWall, boxMatrix(...box), [0.4, 0.4, 0.4]);
}
