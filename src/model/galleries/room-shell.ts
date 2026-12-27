/**
 * The rooms of the galleries that are not finished by hand (docs/design/spec.md, Galleries: Rooms): on the lines of the museum's floor map the walls that the
 * building lacks, linings on the masonry it has, floors, and ceilings with their coves, vaults and laylights, each as ./room-finishes.ts finishes its gallery.
 * What stands where was worked out offline (./room-plan.ts, npm run met-rooms); here it only becomes pieces, of a few shapes and one material.
 */
import type { BufferGeometry } from 'three';
import { Vector3 } from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { core } from '../core/materials.js';
import { UNIT_PANE, paneMatrix } from '../core/skylights.js';
import { roomFinish } from './room-material.js';
import { LININGS, PARTITIONS } from './room-plan.js';
import { CEILING, COVE, FACE, FLOOR, RIB, VAULT, turned } from './room-shapes.js';
import { BUILT, KIND, LEAST, MARK, PLAIN, code, insets, pair, type Room } from './room-table.js';
import { ROOMS_STEP, THICK, facesOf, type Axis, type Hole, type Lining, type Part } from './room-types.js';

/** A floor lies this far over the slab, a lining this far before the masonry: thinner than the building's tolerance for a finish (levels.ts), and clear of it. */
const FLOOR_LIFT = 0.008; // Keep the walking surface within 1 cm of the adjacent court and passage floors.
const LINING = 0.012;
/** Walls end this far over their rooms' ceilings, so that no light comes over them. */
const OVER = 0.05;
/** A laylight hangs this far under the plaster round it, and this far in from the cove's edge. */
const PANE_DROP = 0.018;
const PANE_RIM = 0.16;
/** The lower ceiling under a slope or an upper floor goes this far past the edge the plan has for it, which was found by rays some way apart. */
const PAST = 0.12;
/**
 * The undersides of the upper floors' slabs in the wings of 1924 and after, from edge to edge, as each wing's own file builds them: X and Z from and to, and the height. White plaster
 * goes under them, for the ceilings of the passages between the rooms and for what is seen past the end of a vault.
 */
const SOFFITS: readonly (readonly [x0: number, z0: number, x1: number, z1: number, y: number])[] = [
  ...[8.66, 13.56].map((y) => [94.33, -128.53, 117.86, -101.26, y] as const),
  ...[9.66, 13.76].flatMap((y) => [[88.8, -159.8, 139.3, -129.13, y], [118.46, -129.13, 139.3, -96.3, y], [92.95, -100.66, 118.46, -96, y]] as const),
  [-144.9, -96, -88.1, -38.5, 11.74],
  [-88.1, -137, -62.25, -64.94, 11.74],
  [-139.94, -158.9, -89.35, -148.05, 7.91], [-139.94, -148.05, -128.89, -134.41, 7.91], [-97.25, -148.05, -89.35, -132.77, 7.91],
  [-141, -148.03, -89.35, -97.2, 11.74],
  [-121.2, 0.1, -117.4, 6.6, 8.85], // over the cubiculum in gallery 166
];
/** The ribs of a ribbed vault: from one to the next, and how thick (#217). */
const RIB_PITCH = 1.7;
const RIB_THICK = 0.14;

/** An upright face on the plane `at` of an axis, looking toward more of it (`side` 1) or less. `marks` name its low and its high end. */
function face(kit: Kit, row: number, axis: Axis, at: number, side: 1 | -1, from: number, to: number, y0: number, y1: number, marks = 0, heads: readonly [number, number] = [0, 0]): void {
  if (to - from < 0.004 || y1 - y0 < 0.004) return;
  const middle = (from + to) / 2;
  const quarter = axis === 'x' ? (side > 0 ? 1 : 3) : side > 0 ? 0 : 2;
  // Its own x runs against the wall's coordinate when it looks toward +X or −Z.
  const against = quarter === 1 || quarter === 2;
  const own = against ? (marks & ~(MARK.start | MARK.end)) | (marks & MARK.start ? MARK.end : 0) | (marks & MARK.end ? MARK.start : 0) : marks;
  const [a, b] = against ? [heads[1], heads[0]] : heads;
  const place = axis === 'x' ? turned(at, y0, middle, quarter, to - from, y1 - y0, 1) : turned(middle, y0, at, quarter, to - from, y1 - y0, 1);
  kit.add(FACE, roomFinish, place, code(row, KIND.face | own, pair(cm(a), cm(b)), 0));
}
/** A ceiling with no wall along any side. */
const OPEN = insets([-1, -1, -1, -1]);
const cm = (metres: number): number => Math.min(511, Math.max(0, Math.round(metres * 100)));

/** The faces of a doorway through a wall: its jambs, but for those that are `open` (./room-types.ts), and the soffit under its head. `near` and `far` are the planes of the wall's two faces. */
function doorway(kit: Kit, row: number, axis: Axis, near: number, far: number, from: number, to: number, y0: number, y1: number, open = 0): void {
  const across = axis === 'x' ? 'z' : 'x';
  if ((open & 1) === 0) face(kit, row, across, from, 1, near, far, y0, y1, MARK.reveal);
  if ((open & 2) === 0) face(kit, row, across, to, -1, near, far, y0, y1, MARK.reveal);
  lid(kit, CEILING, row, axis, near, far, from, to, y1, KIND.face | MARK.reveal);
}
/** A level piece in a doorway. */
function lid(kit: Kit, geometry: BufferGeometry, row: number, axis: Axis, near: number, far: number, from: number, to: number, y: number, is: number): void {
  const [x, z, sx, sz] = axis === 'x' ? [(near + far) / 2, (from + to) / 2, far - near, to - from] : [(from + to) / 2, (near + far) / 2, to - from, far - near];
  kit.add(geometry, roomFinish, turned(x, y, z, 0, sx, 1, sz), code(row, is, 0, insets([-1, -1, -1, -1])));
}

/** The walls the building lacks, each side in its own room's finish: two faces as far apart as the wall is thick, and the faces of its doorways and free ends. */
function partitions(kit: Kit): void {
  for (const [axis, at, from, to, low, high, start, end, clear, doors] of PARTITIONS) {
    const rooms = [BUILT.get(low), BUILT.get(high)].filter((room) => room !== undefined);
    if (rooms.length === 0) continue;
    const floor = Math.min(...rooms.map((room) => room.floor));
    // A side that looks into no finished room has a face of plain plaster, unless masonry covers it.
    const sides = ([[low, -1, clear[0]], [high, 1, clear[1]]] as const).flatMap(([name, side, free]) => {
      const room = BUILT.get(name);
      return room === undefined && free < 2 ? [] : [{ row: room?.row ?? PLAIN, side, top: floor + Math.min(free - 0.012, room === undefined ? 99 : room.height + OVER) }];
    });
    const least = Math.min(...sides.map((s) => s.top));
    const [door, height] = [Math.min(...rooms.map((room) => room.door)), Math.min(...rooms.map((room) => room.height))];
    const headAt = (d0: number, d1: number): number => Math.min(wideHead(door, height, d1 - d0), least - floor - 0.2);
    const [near, far] = [at - THICK / 2, at + THICK / 2];
    const cased = Math.max(...rooms.map((room) => room.row));
    const openings = [...doors].sort((p, q) => p[0] - q[0]);
    for (const { row, side, top } of sides) {
      let u = from;
      let [jamb, before] = [0, 0];
      const plane = side < 0 ? near : far;
      for (const [d0, d1] of openings) {
        const head = headAt(d0, d1);
        face(kit, row, axis, plane, side, u, d0, floor, top, jamb | MARK.end, [before, head]);
        face(kit, row, axis, plane, side, d0, d1, floor + head, top, MARK.over);
        [u, jamb, before] = [d1, MARK.start, head];
      }
      face(kit, row, axis, plane, side, u, to, floor, top, jamb, [before, 0]);
    }
    for (const [d0, d1] of openings) doorway(kit, cased, axis, near, far, d0, d1, floor, floor + headAt(d0, d1));
    const across = axis === 'x' ? 'z' : 'x';
    const ends = [BUILT.get(start), BUILT.get(end)];
    if (ends[0]) face(kit, ends[0].row, across, from, -1, near, far, floor, least);
    if (ends[1]) face(kit, ends[1].row, across, to, 1, near, far, floor, least);
  }
}

/** An opening wider than a pair of doors goes up higher than a doorway, as far as its rooms let it. */
const wideHead = (door: number, height: number, wide: number): number => (wide > 3 ? Math.max(door, Math.min(height - 0.5, 3.6)) : door);

/** Whether a hole in masonry is one the room shows: an unglazed window of an old front that later walls stand behind is closed. */
export const shown = ([, , sill, , , glazed]: Hole): boolean => glazed === 1 || sill < 0.3;

/** How high a doorway in masonry is: as the building has it, or under a lintel where the masonry leaves it open to the ceiling; the same from both its rooms. */
export function headOf([axis, at, , , , name]: Lining, [from, to, , head]: Hole): number {
  const room = BUILT.get(name);
  if (room === undefined) return head;
  if (head < room.height - 0.1) return head;
  const twin = LININGS.find(([a, p, , , , other, holes]) => a === axis && other !== name && Math.abs(p - at) < 1.6 && Math.abs((BUILT.get(other)?.floor ?? 99) - room.floor) < 0.5 && holes.some(([f, t]) => Math.abs(f - from) + Math.abs(t - to) < 0.5));
  const beyond = twin === undefined ? undefined : BUILT.get(twin[5]);
  return wideHead(Math.min(room.door, beyond?.door ?? 9), Math.min(room.height, beyond?.height ?? 9), to - from);
}

/** Linings before the masonry, open where it has a window or a door, whose jambs and heads they line as well. */
function linings(kit: Kit): void {
  for (const lining of LININGS) {
    const [axis, at, side, from, to, name, holes] = lining;
    const room = BUILT.get(name);
    if (room === undefined) continue;
    const { row, floor } = room;
    const top = room.height + OVER;
    const front = at + side * LINING;
    // A face inside a room meets others round a corner.
    let u = holes.length === 0 ? from - LINING : from;
    const last = holes.length === 0 ? to + LINING : to;
    let [jamb, before] = [0, 0];
    for (const hole of holes.filter(shown).sort((p, q) => p[0] - q[0])) {
      const [h0, h1, sill, head, deep, glazed, open] = hole;
      const door = sill < 0.05;
      // A window goes up to its head or the ceiling; only a doorway gets a lintel.
      const upper = glazed === 1 ? Math.min(head, room.height) : Math.min(headOf(lining, hole), top);
      face(kit, row, axis, front, side, u, h0, floor, floor + top, jamb | (door ? MARK.end : 0), [before, upper]);
      if (!door) face(kit, row, axis, front, side, h0, h1, floor, floor + sill);
      face(kit, row, axis, front, side, h0, h1, floor + upper, floor + top, door ? MARK.over : 0);
      [u, jamb, before] = [h1, door ? MARK.start : 0, upper];
      if (deep < 0.03) continue;
      const back = front - side * (deep + LINING);
      const [near, far] = [Math.min(front, back), Math.max(front, back)];
      doorway(kit, row, axis, near, far, h0 + 0.01, h1 - 0.01, floor + sill, floor + upper - 0.01, open);
      // A doorway's floor is the room's, or the stone of its border.
      lid(kit, FLOOR, row, axis, near, far, h0, h1, floor + sill + FLOOR_LIFT, door ? KIND.floor | (room.finish.floor.border === undefined ? 0 : MARK.over) : KIND.face | MARK.reveal);
    }
    face(kit, row, axis, front, side, u, last, floor, floor + top, jamb, [before, 0]);
  }
}

/** Coves along the four sides, `rise` high and `out` wide, their tops at `y`. */
function coves(kit: Kit, row: number, [x0, z0, x1, z1]: readonly [number, number, number, number], y: number, rise: number, out: number): void {
  const own = code(row, KIND.ceiling, 0, OPEN);
  const [cx, cz, w, d, foot] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y - rise];
  kit.add(COVE, roomFinish, turned(x0, foot, cz, 1, d, rise, out), own);
  kit.add(COVE, roomFinish, turned(cx, foot, z0, 0, w, rise, out), own);
  kit.add(COVE, roomFinish, turned(x1, foot, cz, 3, d, rise, out), own);
  kit.add(COVE, roomFinish, turned(cx, foot, z1, 2, w, rise, out), own);
}

/** A strip under a slope of the roof has a lower ceiling of its own, and a face up from its edge to the room's; one under open glass has the face alone. */
function strip(kit: Kit, { row, floor, height }: Room, [a0, b0, a1, b1, clear, sides]: Part): void {
  const top = floor + height;
  const past = sides.map((side) => (clear > 0 && side < 0 ? PAST : 0));
  const [x0, z0, x1, z1] = [a0 - (past[0] ?? 0), b0 - (past[1] ?? 0), a1 + (past[2] ?? 0), b1 + (past[3] ?? 0)];
  const [y, up] = clear > 0 ? [floor + clear - 0.12, top] : [top, top + 0.6];
  if (clear > 0) kit.add(CEILING, roomFinish, turned((x0 + x1) / 2, y, (z0 + z1) / 2, 0, x1 - x0, 1, z1 - z0), code(row, KIND.ceiling, 0, OPEN));
  const out = clear > 0 ? -1 : 1;
  if (sides[0] < 0) face(kit, row, 'x', x0, out, z0, z1, y, up);
  if (sides[1] < 0) face(kit, row, 'z', z0, out, x0, x1, y, up);
  if (sides[2] < 0) face(kit, row, 'x', x1, -out as 1 | -1, z0, z1, y, up);
  if (sides[3] < 0) face(kit, row, 'z', z1, -out as 1 | -1, x0, x1, y, up);
}

/** Whether lamps on tracks light a room. */
const lit = ({ overhead, old }: Room['finish']): boolean => overhead === 'level' && old !== true;

function ceilings(kit: Kit, room: Room): void {
  const { row, floor, parts, finish } = room;
  const top = floor + room.height;
  const own = code(row, KIND.ceiling, 0, OPEN);
  const whole = parts.filter((p) => p[4] > room.height);
  for (const part of parts) {
    const [x0, z0, x1, z1, clear, sides] = part;
    if (clear <= room.height) {
      strip(kit, room, part);
      continue;
    }
    const faces = facesOf(part);
    const [w, d] = [faces[2] - faces[0], faces[3] - faces[1]];
    const [cx, cz] = [(faces[0] + faces[2]) / 2, (faces[1] + faces[3]) / 2];
    const vaulted = (finish.overhead === 'vault' || finish.overhead === 'ribs') && Math.min(w, d) > LEAST.vault;
    if (!vaulted) kit.add(CEILING, roomFinish, turned((x0 + x1) / 2, top, (z0 + z1) / 2, 0, x1 - x0, 1, z1 - z0), code(row, KIND.ceiling, lit(finish) ? 1 : 0, insets(sides)));
    else {
      const quarter = w > d ? 0 : 1;
      const [long, wide] = w > d ? [w, d] : [d, w];
      kit.add(VAULT, roomFinish, turned(cx, floor + room.spring, cz, quarter, long, finish.rise - 0.01, wide), own);
      // Where the room goes on past an end of its vault, a lintel closes the arch: the next part's vault may run across (351).
      const [low, high] = quarter === 0 ? ([0, 2] as const) : ([1, 3] as const);
      const [axis, from, to] = quarter === 0 ? (['x', faces[1], faces[3]] as const) : (['z', faces[0], faces[2]] as const);
      if (sides[low] < 0) face(kit, row, axis, faces[low], 1, from, to, floor + room.spring, top);
      if (sides[high] < 0) face(kit, row, axis, faces[high], -1, from, to, floor + room.spring, top);
      if (finish.overhead === 'vault') continue;
      const n = Math.max(2, Math.round(long / RIB_PITCH));
      for (let i = 0; i < n; i += 1) {
        const u = ((i + 0.5) / n - 0.5) * long;
        kit.add(RIB, roomFinish, turned(cx + (quarter === 0 ? u : 0), floor + room.spring, cz + (quarter === 0 ? 0 : u), quarter, RIB_THICK, finish.rise - 0.01, wide), own);
      }
      continue;
    }
    const glazed = finish.overhead === 'laylight' && Math.min(w, d) > LEAST.laylight;
    const single = whole.length === 1;
    if (!glazed) continue;
    // Its small cove is painted (./room-paint.ts), a deep one built.
    const out = Math.min(1.15, 0.17 * Math.min(w, d));
    if (single) coves(kit, row, faces, top, finish.rise, out);
    const rim = single ? out + PANE_RIM : 0.17 * Math.min(w, d);
    kit.add(UNIT_PANE, core.laylight, paneMatrix(new Vector3(cx, top - PANE_DROP, cz), new Vector3(w - 2 * rim, 0, 0), new Vector3(0, 0, -(d - 2 * rim))));
  }
}

function build(kit: Kit): void {
  for (const [x0, z0, x1, z1, y] of SOFFITS) kit.add(CEILING, roomFinish, turned((x0 + x1) / 2, y - LINING, (z0 + z1) / 2, 0, x1 - x0, 1, z1 - z0), code(PLAIN, KIND.ceiling, 0, OPEN));
  for (const room of BUILT.values()) {
    for (const [x0, z0, x1, z1, , sides] of room.parts) {
      kit.add(FLOOR, roomFinish, turned((x0 + x1) / 2, room.floor + FLOOR_LIFT, (z0 + z1) / 2, 0, x1 - x0, 1, z1 - z0), code(room.row, KIND.floor, 0, insets(sides)));
    }
    ceilings(kit, room);
  }
  partitions(kit);
  linings(kit);
}

export const galleryRoomsStep: StepDef = {
  id: ROOMS_STEP,
  chapter: 'koch-plaza-2014',
  requiresCompleteBuilding: true,
  year: '2023',
  title: 'The numbered galleries’ rooms',
  detail: 'Walls, floors and ceilings on the lines of the museum’s floor map, each department’s in its own colours and mouldings.',
  build,
};
