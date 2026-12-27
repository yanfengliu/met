/**
 * Offline arrangement in a numbered gallery. The map and object records determine which room and storey.
 * The hang within a room is inferred. Keep the full piece, mount and approach clear of the building and
 * the other exhibits. Keep an explicit list of objects without a fit instead of moving them to another room.
 */
import { Box3, Vector3 } from 'three';

import { axisGap } from '../../simu/contact.js';
import { B_SOUTH_X, OUTER_WALL } from '../core/constants.js';
import { PAINTING_ROOMS, floorOf } from '../core/gallery-plan.js';
import { COURT_AXIS_Z } from '../roche-north/plan.js';
import { clearAt } from '../collection/clearances.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { displayOf, extent, ORGAN, PANEL_DEPTH, PANEL_MARGIN, panelHeight } from './display.js';
import type { GalleryPlacement } from './display.js';
import { furnitureOf } from './furniture.js';
import { FLOOR_MAPS, polygonHolds } from './index.js';
import { FINISH } from './levels.js';
import { HALLS } from './room-finishes.js';
import { alongWalls, benchesOf, fair, floorsOf, footprint, hangRows, hides, inLines, waysIn, type Bench, type Desk, type Hides, type Work } from './room-hang.js';
import { doorsOf } from './room-openings.js';
import { BUILT, type Room as Built } from './room-table.js';
import { facesOf } from './room-types.js';
import { CENTRE, SARDIS } from './sardis-plan.js';
import { bounds, contains, inside } from './site.js';
import type { Gallery } from './index.js';
import type { Room, Site, WallFace } from './site.js';
import { CARD, frameHalf, trimWidth } from './wall-cards.js';
import { unshown } from './wall-work.js';

/** A few exhibition halls and the lounge have names instead of gallery numbers.
 * Their benches still need a check against the outline, floor and routes. */
export function halls(): Gallery[] {
  return HALLS.map(({ name, floor, at }) => {
    const room = FLOOR_MAPS[floor].rooms.find((r) => r.category !== 'area' && r.type !== 'floor' && r.name !== null && r.parts.some((p) => polygonHolds(p, ...at)));
    if (!room) throw new Error('No floor map for ' + name);
    return { floor, number: name, title: room.title, parts: room.parts };
  });
}

interface Opening {
  readonly x: number;
  readonly z: number;
  readonly dx: number;
  readonly dz: number;
}

/** Only the room's nearby doors matter. Some lines run the full length of a gallery. */
export function openings(g: Gallery): Opening[] {
  const b = bounds(g).expandByScalar(2);
  const result: Opening[] = [];
  for (const { type, points } of FLOOR_MAPS[g.floor].lines) {
    if (type !== 'door') continue;
    for (let i = 0; i + 3 < points.length; i += 2) {
      const x = points[i] ?? 0;
      const z = points[i + 1] ?? 0;
      const x1 = points[i + 2] ?? x;
      const z1 = points[i + 3] ?? z;
      if (Math.max(x, x1) < b.min.x || Math.min(x, x1) > b.max.x || Math.max(z, z1) < b.min.z || Math.min(z, z1) > b.max.z) continue;
      result.push({ x, z, dx: x1 - x, dz: z1 - z });
    }
  }
  return result;
}

function doorDistance(doors: readonly Opening[], x: number, z: number): number {
  let nearest = Infinity;
  for (const d of doors) {
    const t = Math.max(0, Math.min(1, ((x - d.x) * d.dx + (z - d.z) * d.dz) / (d.dx ** 2 + d.dz ** 2 || 1)));
    nearest = Math.min(nearest, Math.hypot(d.x + t * d.dx - x, d.z + t * d.dz - z));
  }
  return nearest;
}

/** Cover the footprint by 25 cm squares. Test the enclosing discs so the gaps apply to the edges too. */
export function clear(b: Box3, y: number, doors: readonly Opening[], hung: boolean): boolean {
  const nx = Math.ceil((b.max.x - b.min.x) * 4);
  const nz = Math.ceil((b.max.z - b.min.z) * 4);
  const dx = (b.max.x - b.min.x) / nx;
  const dz = (b.max.z - b.min.z) / nz;
  const r = Math.hypot(dx, dz) / 2;
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const x = b.min.x + (i + 0.5) * dx;
      const z = b.min.z + (j + 0.5) * dz;
      if (doorDistance(doors, x, z) < (hung ? 0.32 : 0.85) + r || !clearAt(x, z, y, r)) return false;
    }
  }
  return true;
}

interface Rail {
  readonly acrossX: boolean;
  readonly sign: number;
  readonly face: number;
  readonly panel: boolean;
  readonly height: number;
  lo: number;
  hi: number;
}

const along = (r: Rail, u: number, depth: number, y: number): Vector3 =>
  r.acrossX ? new Vector3(u, y, r.face + depth * r.sign) : new Vector3(r.face + depth * r.sign, y, u);
const angle = (r: Rail): number => r.acrossX ? (r.sign > 0 ? 0 : Math.PI) : r.sign * Math.PI / 2;

/** Prefer solid wall faces. Short independent picture walls can complete missing stretches along mapped edges.
 * The sign on a map edge points to the interior, as its outer ring has positive area in X,Z. */
function rails(room: Room, y: number): Rail[] {
  const list: Rail[] = [];
  const roomBox = bounds(room.gallery);
  const add = (r: Rail): void => {
    const axis = r.acrossX ? 'x' : 'z';
    const side = r.acrossX ? 'z' : 'x';
    if (r.face < roomBox.min[side] || r.face > roomBox.max[side]) return;
    r.lo = Math.max(r.lo, roomBox.min[axis]) + 0.08;
    r.hi = Math.min(r.hi, roomBox.max[axis]) - 0.08;
    if (r.hi - r.lo >= 0.25) list.push(r);
  };
  for (const { axis, at, side, lo, hi, foot, top } of room.faces) {
    if (foot < y + 0.3 && top > y + 2.25) add({ acrossX: axis === 'z', sign: side, face: at, lo, hi, height: top - y, panel: false });
  }
  for (const wall of room.walls) {
    if (wall.min.y > y + 0.3 || wall.max.y < y + 2.25) continue;
    for (const acrossX of [true, false]) {
      const axis = acrossX ? 'x' : 'z';
      const side = acrossX ? 'z' : 'x';
      const lo = wall.min[axis];
      const hi = wall.max[axis];
      // A face without thickness is one of a room's own, above.
      const thick = wall.max[side] - wall.min[side];
      if (hi - lo < 0.6 || thick > 2 || thick < 1e-3) continue;
      for (const sign of [-1, 1]) {
        const face = (sign > 0 ? wall.max : wall.min)[side];
        add({ acrossX, sign, face, lo, hi, height: wall.max.y - y, panel: false });
      }
    }
  }
  for (const { outer } of room.gallery.parts) {
    for (let i = 0; i < outer.length; i += 2) {
      const x = outer[i] ?? 0;
      const z = outer[i + 1] ?? 0;
      const x1 = outer[(i + 2) % outer.length] ?? 0;
      const z1 = outer[(i + 3) % outer.length] ?? 0;
      const acrossX = Math.abs(x1 - x) > Math.abs(z1 - z);
      const sign = Math.sign(acrossX ? x1 - x : z - z1);
      const [a, b, c, d] = acrossX ? [x, x1, z, z1] : [z, z1, x, x1];
      if (Math.abs(c - d) > 0.2 || Math.abs(b - a) < 1.1) continue;
      const face = (sign > 0 ? Math.max(c, d) : Math.min(c, d)) + sign * 0.43;
      add({ acrossX, sign, face, lo: Math.min(a, b), hi: Math.max(a, b), height: 5.5, panel: true });
    }
  }
  return list;
}

/** The map draws these rooms 1.6 m past the wall they lie behind, Weston's front of 1888, out into the Petrie Court. Their objects stay inside it. */
const BEHIND_THE_FRONT: ReadonlySet<string> = new Set(['526', '527', '528', '529', '531', '532', '533']);
const FRONT_INNER_X = B_SOUTH_X + OUTER_WALL;

function gap(a: Box3, b: Box3): number {
  return Math.hypot(axisGap(a.min.x, a.max.x, b.min.x, b.max.x), axisGap(a.min.z, a.max.z, b.min.z, b.max.z));
}

/** The passages beside galleries 600 and 619, which the map counts to those rooms: two metres wide and less, they hold no works. */
const passagesOf = (number: string): Box3[] =>
  PAINTING_ROOMS.filter((r) => String(r.number) === number && r.id !== number).map((r) => {
    const [x0, z0, x1, z1] = floorOf(r);
    return new Box3(new Vector3(x0, -Infinity, z0), new Vector3(x1, Infinity, z1));
  });

/** A work on the floor of a room has this many square metres of it at least (a choice): where a gallery's records are more, the first in their order stand there. */
const ELBOW = 4;

export interface Arranged {
  readonly placements: GalleryPlacement[];
  readonly left: number[];
  readonly benches: readonly Bench[];
}

/** Whether one of two boxes hangs clear over the other. */
const stacked = (a: Box3, b: Box3): boolean => a.min.y > b.max.y + 0.08 || b.min.y > a.max.y + 0.08;

/** Keep the entire card on the same face as its picture and off the casing. A wall may carry on behind a return.
 * Only numbered, fitted rooms have these cards. Test the finite wall faces before either search accepts the work. */
function cardSpace(room: Room, built: Built | undefined, floor: number): Desk['label'] {
  if (!built) return () => true;
  const trim = trimWidth(built.name);
  const doors = doorsOf(built.name);
  const y = floor + CARD.middle;
  const faces = room.faces.filter((f) => f.foot <= y - CARD.height / 2 && f.top >= y + CARD.height / 2);
  return (entry, axis, at, side, u) => {
    const right = axis === 'x' ? -side : side;
    const front = at + side * CARD.off;
    const end = u + right * (frameHalf(entry) + CARD.close + CARD.width + CARD.clear);
    const lo = Math.min(u, end), hi = Math.max(u, end);
    let backed = false;
    for (const f of faces) {
      if (axis !== f.axis) {
        if (f.lo < front && f.hi > front && lo < f.at && hi > f.at) return false;
      } else if (side === f.side && Math.abs(f.at - at) < 1e-5 && f.lo <= lo && f.hi >= hi) backed = true;
    }
    // A picture may also hang directly on masonry, as in the western stair hall.
    if (!backed && !room.walls.some((w) => {
      const along = axis === 'x' ? 'z' : 'x';
      return Math.abs((side > 0 ? w.max : w.min)[axis] - at) < 1e-5 && w.min[along] <= lo && w.max[along] >= hi
        && w.min.y <= y - CARD.height / 2 && w.max.y >= y + CARD.height / 2;
    })) return false;
    return !doors.some((d) => d.axis === axis && d.side === side && Math.abs(d.finish - at) < 0.02 && d.from - trim < hi && d.to + trim > lo);
  };
}

export function arrange(site: Site, gallery: Gallery, all: readonly PlaceholderEntry[]): Arranged {
  const entries = all.filter((e) => !unshown(e));
  const room = site.room(gallery);
  const cells = site.cells(room);
  const y = cells[0]?.y;
  if (y === undefined) return { placements: [], left: all.map((e) => e.id), benches: [] };
  const passages = passagesOf(gallery.number);
  // A built room's own doorways: the building has some that the map draws elsewhere.
  const own = doorsOf(gallery.number).map(({ axis, at, from, to }): Opening => (axis === 'x' ? { x: at, z: from, dx: 0, dz: to - from } : { x: from, z: at, dx: to - from, dz: 0 }));
  const doors = [...openings(gallery), ...own];
  const placements: GalleryPlacement[] = [];
  const used: { box: Box3; wall: boolean }[] = [];
  const works = entries.map((entry): Work => {
    const d = displayOf(entry);
    const box = extent(d);
    return { entry: d.entry, box, size: box.getSize(new Vector3()) };
  });
  const built = BUILT.get(gallery.number);
  const desk: Desk = {
    label: cardSpace(room, built, y),
    floor: y,
    fits: (b, wall) => {
      // Keep the full span of the three Linden Hall lights clear from the
      // arcade. A free floor cell can otherwise conceal the entire window.
      if (gallery.number === '701' && b.min.z < COURT_AXIS_Z + 3.72 && b.max.z > COURT_AXIS_Z - 3.72) return false;
      if (passages.some((p) => p.intersectsBox(b))) return false;
      if (BEHIND_THE_FRONT.has(gallery.number) && b.min.x < FRONT_INNER_X) return false;
      if (used.some((u) => gap(u.box, b) < (u.wall && wall ? 0.12 : 0.82) && !(u.wall !== wall && stacked(u.box, b)))) return false;
      if (wall && built && used.some(({ box, wall: hung }) => hung && gap(box, b) < CARD.close + CARD.width + CARD.clear
        && (Math.abs(box.min.x - b.min.x) < 0.03 || Math.abs(box.min.z - b.min.z) < 0.03))) return false;
      if (!contains(gallery, b) || !clear(b, y, doors, wall)) return false;
      const body = b.clone();
      body.min.y += 0.001;
      return !room.intersects(body) && room.supported(b, y);
    },
    put: ({ entry }, at, box) => {
      placements.push({ id: entry.id, ...at, floor: y });
      used.push({ box, wall: entry.display === 'wall' });
    },
  };
  // Whole historic rooms are architectural fit-out, not portable objects on plinths.
  const hung = works.filter((d) => d.entry.display === 'wall').sort((a, b) => b.size.x - a.size.x);
  const standing = works.filter((d) => d.entry.display !== 'wall' && !/^period room/i.test(d.entry.objectName)).sort((a, b) => b.size.x * b.size.z - a.size.x * a.size.z);
  const candidates = cells.filter((c) => doorDistance(doors, c.x, c.z) >= 1.02 && clearAt(c.x, c.z, y, 0.18));
  let benches: Bench[] = [];
  if (built !== undefined && Math.abs(built.floor - y) < FINISH) {
    const lanes = waysIn(doorsOf(gallery.number), y);
    const sight = hides(doorsOf(gallery.number), built);
    // The organ is what a visitor comes to 683 for, and it stands where ../mmw/armor-organ.ts draws it.
    const hide: Hides = (work, box) => (work.entry.id === ORGAN ? 0 : sight(work, box));
    const most = built.parts.map(facesOf).reduce((sum, [x0, z0, x1, z1]) => sum + Math.max(0, x1 - x0) * Math.max(0, z1 - z0), 0) / ELBOW;
    const ranked = entries.flatMap((e) => standing.find((w) => w.entry.id === e.id) ?? []);
    const first = new Set(ranked.slice(0, most));
    const rest = layOut(built, room, hung, standing.filter((w) => first.has(w)), desk, used, lanes, hide, (work) => searchFloor(gallery, room, candidates, [work], desk, used, lanes, hide, true).length === 0);
    // A room with walls of its own needs no boards.
    searchWalls(gallery, room, rails(room, y).filter((r) => !r.panel), rest.hung, desk);
    searchFloor(gallery, room, candidates, rest.standing, desk, used, lanes, hide);
    const stood = (): number => ranked.filter((w) => placements.some((p) => p.id === w.entry.id)).length;
    for (const work of ranked) if (!first.has(work) && stood() + 1 <= most) searchFloor(gallery, room, candidates, [work], desk, used, lanes, hide);
    // An empty room is one whose works are away.
    if (placements.length > 0 || all.length === 0) benches = benchesOf(built, doorsOf(gallery.number), y, stood(), (b) => !used.some((u) => u.box.intersectsBox(b)) && contains(gallery, b) && clear(b, y, doors, true) && !room.intersects(b));
  } else {
    searchWalls(gallery, room, rails(room, y), hung, desk);
    const loose = balconyCases(gallery.number, standing, desk);
    searchFloor(gallery, room, candidates, loose, desk, used);
  }
  const done = new Set(placements.map((p) => p.id));
  return { placements, left: all.filter((e) => !done.has(e.id)).map((e) => e.id), benches };
}

/** The walls that look into a room, each only as far as the room goes. */
function wallsOf(built: Built, room: Room): WallFace[] {
  return room.faces.flatMap((face): WallFace[] => {
    const out = face.at + face.side * 0.5;
    const spans = built.parts.flatMap(([x0, z0, x1, z1]) => {
      const [a, b, lo, hi] = face.axis === 'x' ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
      return out > a && out < b && hi > face.lo && lo < face.hi ? [[Math.max(lo, face.lo), Math.min(hi, face.hi)] as const] : [];
    });
    if (spans.length === 0) return [];
    return [{ ...face, lo: Math.min(...spans.map(([lo]) => lo)), hi: Math.max(...spans.map(([, hi]) => hi)) }];
  });
}

/** What stands with its back to a wall: furniture but for tables, long friezes and the tall flat things of a house, doors and panels, mirrors, clocks, beds and stoves, which would hide a room from its middle. */
const backed = ({ entry, size }: Work): boolean => {
  if (furnitureOf(entry) !== undefined) return !/table/i.test(entry.objectName);
  if (entry.display !== 'vitrine' && size.y > 1.25 && size.x > 1.5 && size.z < 0.6) return true;
  const block = entry.kind === 'plinth' || entry.kind === 'slab';
  return block && entry.display !== 'vitrine' && size.y > 1.4 && size.z < 2.4 && !/column|stair|gong|chariot|pedestal|fountain|sarcophag|coffin/i.test(entry.objectName);
};

/** The works in rows and lines (./room-hang.ts), and those that found no place there. */
function layOut(built: Built, room: Room, hung: readonly Work[], standing: readonly Work[], desk: Desk, used: readonly { readonly box: Box3 }[], lanes: readonly Box3[], hide: Hides, seek: (work: Work) => boolean): { readonly hung: Work[]; readonly standing: Work[] } {
  const ways = doorsOf(built.name);
  const faces = wallsOf(built, room);
  // In 772 the lining at Z -129.29 runs across a mapped doorway (X 95.26 to 97.08). Start the row beyond it.
  // Hang on opposite piers at the ends, clear of the approach from 769 and the plinth of Music Lovers.
  const rows = built.name === '772' ? faces.flatMap((f): WallFace[] => {
    if (f.axis === 'z') return [f.side < 0 ? { ...f, lo: Math.max(f.lo, 97.08) } : f];
    const door = ways.find((d) => d.axis === 'x' && d.side === f.side);
    return door && (f.side > 0 ? f.lo > door.from : f.hi < door.to) ? [f] : [];
  }) : faces;
  const unhung = hangRows(hung, rows, ways, built, desk);
  const pictures = used.map((u) => u.box);
  // Gallery 160 has a centre of its own: the search sets it first and the rest round it.
  if (standing.some((w) => w.entry.id === SARDIS)) return { hung: unhung, standing: [...standing] };
  const floors = floorsOf(built);
  const areas = floors.map(([x0, z0, x1, z1]) => (x1 - x0) * (z1 - z0));
  let open = [...alongWalls(standing.filter(backed), faces, lanes, desk, pictures, hide), ...standing.filter((w) => !backed(w))];
  const over: Work[] = [];
  // Each stretch of floor takes its share of the works, the largest first.
  floors.forEach((floor, i) => {
    const share = Math.round((open.length * (areas[i] ?? 0)) / areas.slice(i).reduce((sum, a) => sum + a, 0));
    over.push(...inLines(open.slice(0, share), floor, lanes, desk, pictures.length > 0, hide, seek));
    open = open.slice(share);
  });
  return { hung: unhung, standing: [...over, ...open] };
}

/** Hang each work in the longest free stretch that takes it. */
function searchWalls(gallery: Gallery, room: Room, runs: Rail[], hung: readonly Work[], desk: Desk): void {
  const y = desk.floor;
  // Work outwards from the middle of each free stretch, splitting the chosen stretch around the frame.
  for (const work of hung) {
    const { size, box } = work;
    runs.sort((a, b) => Number(a.panel) - Number(b.panel) || b.hi - b.lo - (a.hi - a.lo));
    search: for (const r of runs) {
      const half = size.x / 2 + (r.panel ? PANEL_MARGIN : 0);
      const height = r.panel ? panelHeight(box) : box.max.y;
      const spare = (r.hi - r.lo) / 2 - half;
      if (height > r.height - 0.02 || spare < 0) continue;
      for (let j = 0; j <= 2 * Math.ceil(spare / 0.15); j++) {
        const u = (r.lo + r.hi) / 2 + Math.min(spare, Math.ceil(j / 2) * 0.15) * (j % 2 === 0 ? 1 : -1);
        if (!r.panel && !desk.label(work.entry, r.acrossX ? 'z' : 'x', r.face, r.sign, u)) continue;
        const at = along(r, u, 0, y);
        const b = new Box3().setFromPoints([along(r, u - half, r.panel ? -PANEL_DEPTH : box.min.z, y + (r.panel ? 0 : box.min.y)), along(r, u + half, box.max.z, y + height)]);
        if (!desk.fits(b, !r.panel)) continue;
        const eye = along(r, u, box.max.z + 0.85, y);
        const view = new Box3().setFromPoints([along(r, u - 0.25, box.max.z, y + 0.01), along(r, u + 0.25, box.max.z + 1.18, y + 2)]);
        if (!inside(gallery, eye.x, eye.z) || !room.supported(view, y) || room.intersects(view)) continue;
        desk.put(work, { x: at.x, z: at.z, facing: angle(r), ...(r.panel ? { panel: true } : {}) }, b);
        const margin = half + 0.17;
        runs.push({ ...r, lo: u + margin });
        r.hi = u - margin;
        break search;
      }
    }
  }
}

// The upper walk turns from 706 across the loggia (705) and on to 703
// through 704. Keep the centre clear with cases by the glass in 705,
// away from the two stair bays on the map, and against the east wall in 704.
function balconyCases(number: string, rows: readonly Work[], desk: Desk): readonly Work[] {
  if (number !== '704' && number !== '705') return rows;
  const east = number === '704';
  const cases = rows.filter((work) => work.entry.id !== 7874);
  const width = cases.reduce((sum, work) => sum + work.size.x, 0);
  const gap = ((east ? 33.2 : 22) - width) / Math.max(cases.length - 1, 1);
  let edge = east ? 57.5 : -126.58;
  return rows.filter((work) => {
    // On the court side of the aisle the glass roof is high enough for the Boltons' window.
    const glass = work.entry.id === 7874;
    const centre = edge + work.size.x / 2;
    if (!glass) edge += work.size.x + gap;
    const [x, z, turn] = glass ? [74.25, -101.96, 0] as const
      : east ? [centre, -97.13, 2] as const : [58.05, centre, -1] as const;
    const box = footprint(work, turn, x, z, desk.floor);
    if (!desk.fits(box, false)) return true;
    desk.put(work, { x, z, facing: turn * Math.PI / 2 }, box);
    return false;
  });
}

/** Stand each work where most is free round it, in the ways in from the doors (`lanes`) last, or with `strict` not at all, and give back those without a place or that hide the room wherever they stand. */
function searchFloor(gallery: Gallery, room: Room, candidates: readonly Vector3[], standing: readonly Work[], desk: Desk, used: readonly { readonly box: Box3 }[], lanes: readonly Box3[] = [], hide: Hides = () => 0, strict = false): Work[] {
  const y = desk.floor;
  const centre = bounds(gallery).getCenter(new Vector3());
  const left: Work[] = [];
  for (const work of standing) {
    const { entry, size } = work;
    // The two views along the Greek galleries put the Sardis column at
    // the crossing. Test its measured position before filling the sides.
    if (entry.id === SARDIS) {
      const { x, z } = CENTRE;
      const box = new Box3(new Vector3(x - size.z / 2, y, z - size.x / 2), new Vector3(x + size.z / 2, y + size.y, z + size.x / 2));
      if (!desk.fits(box, false)) throw new Error('The Artemis column has lost its central position in Gallery 160');
      desk.put(work, { x, z, facing: Math.PI / 2 }, box);
      continue;
    }
    let best: { b: Box3; c: Vector3; facing: number } | undefined;
    let score = -Infinity;
    for (const c of candidates) {
      const dx = centre.x - c.x;
      const dz = centre.z - c.z;
      const toward = Math.round(Math.atan2(dx, dz) / (Math.PI / 2));
      const other = toward % 2 === 0 ? Math.sign(dx || 1) : dz < 0 ? 2 : 0;
      for (const turn of [toward, other]) {
        const sx = turn % 2 === 0 ? size.x : size.z;
        const sz = turn % 2 === 0 ? size.z : size.x;
        const b = new Box3(new Vector3(c.x - sx / 2, y, c.z - sz / 2), new Vector3(c.x + sx / 2, y + size.y, c.z + sz / 2));
        let space = 3.5;
        for (const u of used) space = Math.min(space, gap(u.box, b));
        if (space < 0.82) continue;
        const distance = Math.hypot(dx, dz);
        // Keep the room's principal aisle open. Small cases follow the side runs before occupying the middle.
        const edge = Math.max(Math.abs(dx), Math.abs(dz));
        const inWay = lanes.some((lane) => lane.intersectsBox(b));
        if (inWay && strict) continue;
        const hidden = hide(work, b);
        if (!fair(work, hidden)) continue;
        const value = space - 4 * hidden - 0.035 * distance + (entry.display === 'vitrine' ? 0.12 * Math.min(edge, 5) : 0) - (turn === toward ? 0 : 0.18) - (inWay ? 9 : 0);
        if (value <= score || !desk.fits(b, false)) continue;
        const walk = b.clone().expandByVector(new Vector3(0.38, 0, 0.38));
        walk.min.y = y + 0.015;
        walk.max.y = Math.max(walk.max.y, y + 2);
        if (room.intersects(walk)) continue;
        score = value;
        best = { b, c, facing: turn * Math.PI / 2 };
      }
    }
    if (best) desk.put(work, { x: best.c.x, z: best.c.z, facing: best.facing }, best.b);
    else left.push(work);
  }
  return left;
}
