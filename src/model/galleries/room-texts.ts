/**
 * The text at the way into a numbered gallery: a heading and a selected work in letters on the wall itself, beside a doorway inside the room, where the
 * visitor who has just come in reads it. Which doorway, and which side of it, is a choice: the first where the wall is free of pictures and of what stands
 * before it. Rooms from old houses have none, nor have rooms without works.
 */
import type { Kit } from '../../build/types.js';
import { displayOf } from './display.js';
import { GALLERY_OBJECTS } from './objects.js';
import { PLACED } from './placed.js';
import { doorsOf, sidesOf } from './room-openings.js';
import { roomFinish } from './room-material.js';
import { FACE, turned } from './room-shapes.js';
import { BUILT, KIND, TEXT, code } from './room-table.js';

/** From a doorway's edge to the text, past its casing; the height of its middle; the air round it; how far off the wall its letters lie. */
const PLACE = { door: 0.5, middle: 1.5, air: 0.16, off: 0.004 } as const;

/** What hangs or stands in each room: a circle round it in plan is enough to keep a text off it. */
const taken = () => {
  const records = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));
  const rooms = new Map<string, { readonly x: number; readonly z: number; readonly r: number }[]>();
  for (const at of PLACED) {
    const record = records.get(at.id);
    if (record === undefined || !BUILT.has(record.gallery)) continue;
    const { entry } = displayOf(record);
    // A picture's card hangs to the right of it.
    const r = entry.display === 'wall' ? entry.size.w / 2 + 0.45 : Math.max(entry.size.w, entry.size.d) / 2 + 0.2;
    rooms.set(record.gallery, [...(rooms.get(record.gallery) ?? []), { x: at.x, z: at.z, r }]);
  }
  return rooms;
};

export function roomTexts(kit: Kit): void {
  const works = taken();
  for (const [name, room] of BUILT) {
    const own = works.get(name);
    if (own === undefined || room.finish.old === true) continue;
    const sides = sidesOf(name);
    const half = TEXT.width / 2 + PLACE.air;
    // A partition often runs past its return. Move closer to the casing if necessary, staying clear of its 24 cm trim.
    const places = doorsOf(name).flatMap((door) => [1, -1].flatMap((sign) => {
      const edge = sign > 0 ? door.to : door.from;
      const u = [PLACE.door, PLACE.door - PLACE.air].map((gap) => edge + sign * gap + sign * TEXT.width / 2).find((centre) => {
        const front = door.finish + door.side * PLACE.off;
        return !sides.some((s) => s.axis !== door.axis && s.from < front && s.to > front && Math.abs(s.finish - centre) < TEXT.width / 2 + PLACE.off);
      });
      return u === undefined ? [] : [{ ...door, u }];
    }));
    const place = places.find(({ axis, at, side, u }) => sides.some((s) => s.axis === axis && s.side === side && Math.abs(s.at - at) < 0.02 && u - half > s.from && u + half < s.to
      && !s.holes.some(([a, b]) => a < u + half && b > u - half))
      && !own.some(({ x, z, r }) => {
        const [out, along] = axis === 'x' ? [(x - at) * side, z] : [(z - at) * side, x];
        return out > -0.3 && out < r + 0.35 && Math.abs(along - u) < r + half - PLACE.air;
      }));
    if (place === undefined) continue;
    const { axis, side, u } = place;
    const face = place.finish + side * PLACE.off;
    const quarter = axis === 'x' ? (side > 0 ? 1 : 3) : side > 0 ? 0 : 2;
    const [x, z] = axis === 'x' ? [face, u] : [u, face];
    kit.add(FACE, roomFinish, turned(x, room.floor + PLACE.middle - TEXT.height / 2, z, quarter, TEXT.width, TEXT.height, 1), code(room.row, KIND.card, Number.parseInt(name, 10) % 511, 1));
  }
}
