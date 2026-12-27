/**
 * How the works stand in a room that ./room-shell.ts builds, worked out offline (npm run met-place): pictures in rows on its walls, their middles at one height,
 * the largest in the middle of its wall or on the axis of the door across from it; furniture with its back to a wall; cases and pedestals in straight lines
 * along the room, clear of the ways in from its doors; a bench in the larger rooms. What finds no place here is left to the plain search of ./arrange.ts.
 */
import { Box3, Vector3 } from 'three';

import type { PlaceholderEntry } from '../collection/types.js';
import type { GalleryPlacement } from './display.js';
import type { WallSpan } from './room-openings.js';
import { CORNICE, type Room as Built } from './room-table.js';
import { BENCH, facesOf, type Axis } from './room-types.js';
import type { WallFace } from './site.js';

/** A work with the box of all its pieces, as it would stand at the origin and face +Z. */
export interface Work {
  readonly entry: PlaceholderEntry;
  readonly box: Box3;
  readonly size: Vector3;
}

/** What the search shares with these rules: whether a box is free (`hung` for one on a wall), and how a work is set down. */
export interface Desk {
  readonly floor: number;
  fits(box: Box3, hung: boolean): boolean;
  put(work: Work, at: Omit<GalleryPlacement, 'id' | 'floor'>, box: Box3): void;
  label(entry: PlaceholderEntry, axis: Axis, at: number, side: number, u: number): boolean;
}

/** A bench of the size of the finished picture galleries' (src/model/core/gallery-fittings.ts): its middle on a floor, and whether it lies along X. */
export type Bench = readonly [x: number, z: number, floor: number, alongX: 0 | 1];

/** The middle of a picture over the floor, the least from a dado's top to a frame, and from a frame to the ceiling's mouldings. */
const EYE_LINE = 1.55;
const OVER_DADO = 0.1;
const UNDER_CORNICE = 0.12;
/** A picture's least distance from a corner or a door's edge; two pictures' least and greatest from one another: its card hangs between them. */
const MARGIN = 0.45;
const GAP = { least: 0.52, most: 2.2 } as const;
/** A way in from a door stays free this far into the room and this much to each side of the doorway. */
const WAY = { deep: 2.3, side: 0.15 } as const;
/** The backs of furniture stand this far off the wall, clear of its skirting. */
const OFF_WALL = 0.16;

const across = (axis: Axis): Axis => (axis === 'x' ? 'z' : 'x');
/** The turn of a work that looks away from a wall. */
const turnFrom = (axis: Axis, side: 1 | -1): number => (axis === 'x' ? (side * Math.PI) / 2 : side > 0 ? 0 : Math.PI);
/** A box before a wall: along it from `a` to `b`, out from it from `near` to `far`, up from `y0` to `y1`. */
function before({ axis, at, side }: Pick<WallFace, 'axis' | 'at' | 'side'>, a: number, b: number, near: number, far: number, y0: number, y1: number): Box3 {
  const [p, q] = [at + side * near, at + side * far];
  return new Box3().setFromPoints(axis === 'x' ? [new Vector3(p, y0, a), new Vector3(q, y1, b)] : [new Vector3(a, y0, p), new Vector3(b, y1, q)]);
}

/** The floor that the ways in from a room's doors keep free. */
const waysIn = (doors: readonly WallSpan[], floor: number): Box3[] => doors.map((d) => before(d, d.from - WAY.side, d.to + WAY.side, 0, WAY.deep, floor, floor + 2.1));

/** A visitor in a doorway looks over what is lower than `over`, past what is farther than `deep`, and takes in `half` to either side of the way to the room's middle; a figure may take up `figure` of that, and anything else `block` (choices: a quarter of the view is a cupboard 1.3 m wide 5 m off). */
const SIGHT = { over: 1.25, deep: 6, half: Math.PI / 6, figure: 0.35, block: 0.25 } as const;
/** How much of the view from a room's doorways a work would take up where it stands, 0 to 1, from the doorway where it takes up the most. */
export type Hides = (work: Work, box: Box3) => number;
export function hides(doors: readonly WallSpan[], built: Built): Hides {
  const [x0, z0, x1, z1] = floorsOf(built)[0] ?? built.parts[0] ?? [0, 0, 0, 0];
  return (work, box) => (work.entry.display === 'vitrine' || work.size.y < SIGHT.over ? 0 : Math.max(0, ...doors.map((door) => {
    const [x, z] = door.axis === 'x' ? [door.at, (door.from + door.to) / 2] : [(door.from + door.to) / 2, door.at];
    if (box.distanceToPoint(new Vector3(x, box.min.y, z)) > SIGHT.deep) return 0;
    const ahead = Math.atan2((z0 + z1) / 2 - z, (x0 + x1) / 2 - x);
    const turns = [box.min.x, box.max.x].flatMap((u) => [box.min.z, box.max.z].map((v) => {
      const turn = Math.atan2(v - z, u - x) - ahead;
      return turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI));
    }));
    const [lo, hi] = [Math.min(...turns), Math.max(...turns)];
    return hi - lo > Math.PI ? 0 : Math.max(0, Math.min(hi, SIGHT.half) - Math.max(lo, -SIGHT.half)) / (2 * SIGHT.half);
  })));
}
/** Whether a work may stand where it takes up so much of a view. */
export const fair = (work: Work, hidden: number): boolean => hidden <= (work.entry.kind === 'figure' ? SIGHT.figure : SIGHT.block);

/** The largest in the middle, then each next one to the emptier side. */
export function inOrder(works: readonly Work[]): Work[] {
  const row: Work[] = [];
  let [left, right] = [0, 0];
  [...works].sort((a, b) => b.size.x * b.size.y - a.size.x * a.size.y || a.entry.id - b.entry.id).forEach((work, i) => {
    if (i === 0) row.push(work);
    else if (left <= right) {
      row.unshift(work);
      left += work.size.x + GAP.least;
    } else {
      row.push(work);
      right += work.size.x + GAP.least;
    }
  });
  return row;
}

interface Run {
  readonly wall: WallFace;
  readonly lo: number;
  readonly hi: number;
  /** Where a door across the room looks at, if there is one. */
  readonly axis: number | undefined;
  readonly works: Work[];
}
const taken = (run: Run): number => run.works.reduce((sum, w) => sum + w.size.x, 0);

/** The height of a picture's middle over the floor: at eye level, over a dado, under the mouldings; null where it is too tall for the wall. */
export function middleOf(work: Work, base: number, limit: number): number | null {
  const tall = work.size.y;
  const centre = Math.min(Math.max(EYE_LINE, base + OVER_DADO + tall / 2), limit - tall / 2);
  return centre - tall / 2 < 0.2 ? null : Math.round(centre * 1000) / 1000;
}

/** Hang the pictures in rows, and give back those that no wall could take. */
export function hangRows(works: readonly Work[], faces: readonly WallFace[], doors: readonly WallSpan[], built: Built, desk: Desk): Work[] {
  const { finish, spring } = built;
  const base = Math.max(finish.dado?.height ?? 0, 0.25);
  const mouldings = finish.casing === 'moulded' ? CORNICE : 0;
  const runs = faces.flatMap((wall): Run[] => {
    if (wall.foot > desk.floor + 0.1) return [];
    // In the little Nishapur room the dado panels line the perimeter almost continuously.
    const margin = wall.hi - wall.lo < 1.9 || built.name === '452' ? 0.2 : MARGIN;
    const [lo, hi] = [wall.lo + margin, wall.hi - margin];
    if (hi - lo < 0.3) return [];
    const opposite = doors.filter((d) => d.axis === wall.axis && d.side !== wall.side && (d.at - wall.at) * wall.side > 2).map((d) => (d.from + d.to) / 2);
    const middle = (lo + hi) / 2;
    const axis = opposite.filter((u) => Math.abs(u - middle) < 0.2 * (hi - lo)).sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0];
    return [{ wall, lo, hi, axis, works: [] }];
  });
  const left: Work[] = [];
  // Under a vault the walls at its two ends go up with it, most in their middle.
  const curved = finish.overhead === 'vault' || finish.overhead === 'ribs';
  const long = floorsOf(built)[0] ?? [0, 0, 0, 0];
  const endways: Axis = long[2] - long[0] > long[3] - long[1] ? 'x' : 'z';
  const tallest = (run: Run, half: number): number => {
    const rise = curved && run.wall.axis === endways ? finish.rise * Math.max(0, 1 - ((2 * half) / (run.wall.hi - run.wall.lo)) ** 2) : 0;
    return Math.min(run.wall.top - desk.floor, spring + rise - mouldings) - UNDER_CORNICE;
  };
  for (const work of [...works].sort((a, b) => b.size.x - a.size.x || a.entry.id - b.entry.id)) {
    // Each goes where it leaves the most air, the first to a wall that a door looks at.
    const air = (run: Run): number => (run.hi - run.lo - taken(run) - work.size.x) / (run.works.length + 1.4) + (run.works.length === 0 && run.axis !== undefined ? 0.6 : 0);
    const run = runs.filter((r) => r.hi - r.lo - taken(r) - work.size.x >= GAP.least * r.works.length && middleOf(work, base, tallest(r, work.size.x / 2)) !== null).sort((a, b) => air(b) - air(a))[0];
    if (run) run.works.push(work);
    else left.push(work);
  }
  for (const run of runs) left.push(...hangRow(run, (work) => middleOf(work, base, tallest(run, run.works[0] === work ? work.size.x / 2 : (run.hi - run.lo) / 2)), desk));
  return left;
}

/** One wall's row, evenly spaced about its middle or the door's axis; one that meets something on the wall moves aside as far as its neighbours let it. */
function hangRow(run: Run, height: (work: Work) => number | null, desk: Desk): Work[] {
  const { wall, lo, hi } = run;
  const row = inOrder(run.works);
  const total = taken(run);
  const gap = Math.min(GAP.most, Math.max(GAP.least, (hi - lo - total) / (row.length + 1)));
  const length = total + gap * (row.length - 1);
  const slack = (hi - lo - length) / 2;
  // The largest stands on the door's axis if the row can move so far.
  const most = row.reduce((best, w, i) => (w.size.x * w.size.y > (row[best]?.size.x ?? 0) * (row[best]?.size.y ?? 0) ? i : best), 0);
  const itsMiddle = row.slice(0, most).reduce((sum, w) => sum + w.size.x + gap, 0) + (row[most]?.size.x ?? 0) / 2;
  const middle = (lo + hi) / 2;
  const shift = Math.min(slack, Math.max(-slack, run.axis === undefined ? 0 : run.axis - (middle - length / 2 + itsMiddle)));
  let u = middle - length / 2 + shift;
  const left: Work[] = [];
  let before0 = wall.lo;
  row.forEach((work, i) => {
    const half = work.size.x / 2;
    const at = u + half;
    const next = row[i + 1];
    const [least, most_] = [before0 + half + (i === 0 ? 0.15 : GAP.least * 0.6), (next ? u + work.size.x + gap - GAP.least * 0.6 : wall.hi - 0.15) - half];
    u += work.size.x + gap;
    const centre = height(work);
    const place = (v: number): boolean => {
      if (centre === null || v < least || v > most_) return false;
      if (!desk.label(work.entry, wall.axis, wall.at, wall.side, v)) return false;
      const box = before(wall, v - half, v + half, work.box.min.z, work.box.max.z, desk.floor + centre - work.size.y / 2, desk.floor + centre + work.size.y / 2);
      if (!desk.fits(box, true)) return false;
      const [x, z] = wall.axis === 'x' ? [wall.at, v] : [v, wall.at];
      desk.put(work, { x, z, facing: turnFrom(wall.axis, wall.side), centre }, box);
      before0 = v + half;
      return true;
    };
    for (let k = 0; k <= 24; k++) if (place(at + Math.ceil(k / 2) * 0.1 * (k % 2 === 0 ? 1 : -1))) return;
    // Try a finer offset if a short wall barely has room for both the frame and the label.
    for (let k = 1; k <= 96; k++) if (k % 8 !== 0 && k % 8 !== 7 && place(at + Math.ceil(k / 2) * 0.025 * (k % 2 === 0 ? 1 : -1))) return;
    left.push(work);
  });
  return left;
}

/** Stand furniture along the walls, each piece in the middle of what is free or under a picture that leaves it room, and give back what finds none. */
export function alongWalls(works: readonly Work[], faces: readonly WallFace[], ways: readonly Box3[], desk: Desk, hung: readonly Box3[], hide: Hides): Work[] {
  const left: Work[] = [];
  const stood: Box3[] = [];
  for (const work of [...works].sort((a, b) => b.size.x - a.size.x || a.entry.id - b.entry.id)) {
    const [half, deep, tall] = [work.size.x / 2, work.size.z, work.size.y];
    let best: { readonly value: number; readonly box: Box3; readonly x: number; readonly z: number; readonly facing: number } | undefined;
    for (const wall of faces) {
      if (wall.foot > desk.floor + 0.1 || wall.hi - wall.lo < work.size.x + 0.3) continue;
      const [lo, hi] = [wall.lo + half + 0.15, wall.hi - half - 0.15];
      for (let u = lo; u <= hi + 1e-6; u += Math.max(0.1, (hi - lo) / 60)) {
        const box = before(wall, u - half, u + half, OFF_WALL, OFF_WALL + deep, desk.floor, desk.floor + tall);
        const wide = box.clone().expandByVector(new Vector3(0.12, 0.1, 0.12));
        if (ways.some((w) => w.intersectsBox(box)) || hung.some((h) => h.intersectsBox(wide))) continue;
        const hidden = hide(work, box);
        if (!fair(work, hidden)) continue;
        const near = Math.min(4, ...stood.map((s) => Math.hypot(...gaps(s, box))));
        const under = hung.some((h) => Math.abs((h.min[across(wall.axis)] + h.max[across(wall.axis)]) / 2 - u) < 0.06 && h.min.y > box.max.y && Math.abs(h.max[wall.axis] - wall.at) < 0.4);
        const value = near + (under ? 1.2 : 0) - 0.12 * Math.abs(u - (wall.lo + wall.hi) / 2) + 0.05 * Math.min(8, wall.hi - wall.lo) - 3 * hidden;
        if (near < 0.35 || (best !== undefined && value <= best.value) || !desk.fits(box, false)) continue;
        const out = wall.at + wall.side * (OFF_WALL + deep / 2);
        best = { value, box, x: wall.axis === 'x' ? out : u, z: wall.axis === 'x' ? u : out, facing: turnFrom(wall.axis, wall.side) };
      }
    }
    if (best === undefined) {
      left.push(work);
      continue;
    }
    desk.put(work, { x: best.x, z: best.z, facing: best.facing }, best.box);
    stood.push(best.box);
  }
  return left;
}
const gaps = (a: Box3, b: Box3): [number, number] => [Math.max(0, a.min.x - b.max.x, b.min.x - a.max.x), Math.max(0, a.min.z - b.max.z, b.min.z - a.max.z)];

/** A place in a line: where, and the quarter turns that make its work look toward the room's middle, or along it from the middle line. */
interface Cell {
  readonly x: number;
  readonly z: number;
  readonly turn: 0 | 1 | 2 | 3;
  /** How far from the middle, 0 to 1 at the farthest. */
  readonly out: number;
}
export const footprint = (work: Work, turn: number, x: number, z: number, floor: number): Box3 => {
  const [sx, sz] = turn % 2 === 0 ? [work.size.x, work.size.z] : [work.size.z, work.size.x];
  return new Box3(new Vector3(x - sx / 2, floor, z - sz / 2), new Vector3(x + sx / 2, floor + work.size.y, z + sz / 2));
};

/** The places of `rows` lines of `columns` along a rectangle's longer side, as far from its walls as from one another where that leaves a way past them. */
function lattice([x0, z0, x1, z1]: readonly [number, number, number, number], rows: number, columns: number, off: number): Cell[] {
  const alongX = x1 - x0 >= z1 - z0;
  const [long, short] = alongX ? [x1 - x0, z1 - z0] : [z1 - z0, x1 - x0];
  const spread = (n: number, length: number): number[] => {
    if (n === 1) return [0];
    const margin = Math.max(off, (length / (2 * n)) * 0.92);
    return Array.from({ length: n }, (_, i) => margin + (i * (length - 2 * margin)) / (n - 1) - length / 2);
  };
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  return spread(rows, short).flatMap((v) => spread(columns, long).map((u): Cell => {
    // Lines beside the middle look at it; the middle line looks along the room, toward the nearer end.
    const turn = Math.abs(v) > 0.3 ? (alongX ? (v < 0 ? 0 : 2) : v < 0 ? 1 : 3) : alongX ? (u < 0 ? 3 : 1) : u < 0 ? 2 : 0;
    return { x: cx + (alongX ? u : v), z: cz + (alongX ? v : u), turn, out: Math.hypot((2 * u) / long, (2 * v) / short) / Math.SQRT2 };
  }));
}

/** Stand works in lines on one rectangle of floor, and give back those that find no place in them. A large one is sought a place beside the lines (`seek`) before the smaller take the floor. */
export function inLines(works: readonly Work[], floor: readonly [number, number, number, number], ways: readonly Box3[], desk: Desk, hungBeside: boolean, hide: Hides, seek: (work: Work) => boolean): Work[] {
  if (works.length === 0) return [];
  const [w, d] = [floor[2] - floor[0], floor[3] - floor[1]];
  const [long, short] = [Math.max(w, d), Math.min(w, d)];
  const free = (work: Work, cell: Cell, turn: number = cell.turn): Box3 | null => {
    const box = footprint(work, turn, cell.x, cell.z, desk.floor);
    return ways.some((way) => way.intersectsBox(box)) || !desk.fits(box, false) ? null : box;
  };
  const middling = [...works].sort((a, b) => a.size.x * a.size.z - b.size.x * b.size.z)[Math.floor(works.length / 2)] ?? works[0];
  if (middling === undefined) return [];
  const off = hungBeside ? 1.6 : 1.3;
  let best: { readonly score: number; readonly cells: Cell[] } | undefined;
  for (let rows = 1; rows <= 5; rows++) {
    for (let columns = 1; columns <= 9; columns++) {
      if (rows * columns < works.length || rows * columns > works.length + 6) continue;
      if ((rows > 1 && short - 2 * off < 1.5 * (rows - 1)) || (columns > 1 && long - 2 * off < 1.5 * (columns - 1))) continue;
      const cells = lattice(floor, rows, columns, off).filter((cell) => free(middling, cell) !== null);
      const [pu, pv] = [long / columns, short / rows];
      // Lines as open as the room lets them be; an even number of them leaves its axis free.
      const score = Math.min(3.4, pu, pv) - 0.12 * Math.abs(pu - pv) + (rows % 2 === 0 ? 0.35 : 0) - 0.9 * Math.max(0, works.length - cells.length) - 0.04 * Math.max(0, cells.length - works.length);
      if (best === undefined || score > best.score) best = { score, cells };
    }
  }
  if (best === undefined) return [...works];
  const cells = [...best.cells];
  const left: Work[] = [];
  const bulk = (work: Work): number => work.size.x * work.size.z * (work.entry.display === 'vitrine' ? 0.6 : 1) + (work.size.y > 1.9 && work.entry.display !== 'vitrine' ? 0.5 : 0);
  for (const work of [...works].sort((a, b) => bulk(b) - bulk(a) || a.entry.id - b.entry.id)) {
    // The largest stand nearest the middle, the rest take the outer places first, so that a row stays whole.
    const large = bulk(work) > 0.75;
    cells.sort((a, b) => (large ? a.out - b.out : b.out - a.out) || a.x - b.x || a.z - b.z);
    const places = cells.flatMap((cell, i) => {
      const box = free(work, cell);
      return box === null ? [] : [{ cell, i, box, hidden: hide(work, box) }];
    });
    // The first that leaves the room in sight, or the one that hides the least of it.
    const some = work.entry.kind === 'figure' ? SIGHT.block : 0.05;
    const place = places.find((p) => p.hidden <= some) ?? places.sort((a, b) => a.hidden - b.hidden)[0];
    if (place === undefined || !fair(work, place.hidden)) {
      if (!large || !seek(work)) left.push(work);
      continue;
    }
    desk.put(work, { x: place.cell.x, z: place.cell.z, facing: (place.cell.turn * Math.PI) / 2 }, place.box);
    cells.splice(place.i, 1);
  }
  return left;
}

/** The rectangles of a room's floor between its walls' faces, the largest first; strips too narrow for a line of works are left out. */
export function floorsOf(built: Built): (readonly [number, number, number, number])[] {
  const area = ([x0, z0, x1, z1]: readonly [number, number, number, number]): number => (x1 - x0) * (z1 - z0);
  return built.parts.map(facesOf).filter(([x0, z0, x1, z1]) => Math.min(x1 - x0, z1 - z0) > 2.4).sort((a, b) => area(b) - area(a));
}

/** With so many works on its floor a room has one bench at most, and with so many none: the museum's stand among pictures (interior-images.md #190, #192, #216). */
const SOME = 5;
const MANY = 12;
/** Benches along the middle of the larger rooms: two end to end in a long one, one in another, none among `MANY` works or where one stands. */
export function benchesOf(built: Built, doors: readonly WallSpan[], floor: number, standing: number, free: (box: Box3) => boolean): Bench[] {
  const rect = floorsOf(built)[0];
  if (rect === undefined || standing >= MANY) return [];
  const [x0, z0, x1, z1] = rect;
  const alongX = x1 - x0 >= z1 - z0;
  const [long, short] = alongX ? [x1 - x0, z1 - z0] : [z1 - z0, x1 - x0];
  if (short < 6 || long < 8) return [];
  const ways = doors.map((d) => before(d, d.from, d.to, 0, 1.9, floor, floor + 2.1));
  const at = (u: number, v = 0): Bench | null => {
    const [x, z] = [(x0 + x1) / 2 + (alongX ? u : v), (z0 + z1) / 2 + (alongX ? v : u)];
    const [hx, hz] = alongX ? [BENCH.length / 2, BENCH.depth / 2] : [BENCH.depth / 2, BENCH.length / 2];
    const box = new Box3(new Vector3(x - hx, floor + 0.05, z - hz), new Vector3(x + hx, floor + 0.46, z + hz));
    const round = box.clone().expandByVector(new Vector3(0.95, 0, 0.95));
    return !ways.some((way) => way.intersectsBox(box)) && free(round) ? [Math.round(x * 1000) / 1000, Math.round(z * 1000) / 1000, floor, alongX ? 1 : 0] : null;
  };
  if (long > 15 && standing < SOME) {
    for (const u of [1.9, 2.6, 3.4, long / 4]) {
      const [a, b] = [at(-u), at(u)];
      if (a && b) return [a, b];
    }
  }
  for (const v of [0, 0.8, -0.8]) for (const u of [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1]) {
    const bench = at(u, v);
    if (bench) return [bench];
  }
  return [];
}

export { waysIn };
