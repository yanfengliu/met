/** For ./met-rooms-run.ts: a room's rectangles, out to the faces of its walls, with the height that is free over each; and the masonry that stands inside its outline. */
import { ringHolds } from '../src/model/galleries/index.js';
import { THICK, type Hole, type Part, type Partition } from '../src/model/galleries/room-types.js';
import type { Probe } from './met-rooms-probe.js';
import { rectangles, type Axis, type Outline } from './met-rooms-rules.js';

const HALF = THICK / 2;
/** Two rooms of one map floor whose floors differ by more lie on different storeys. */
export const STOREY = 1.5;
export const cm = (v: number): number => Math.round(v * 100) / 100;
export const holds = (rings: readonly Outline[], x: number, z: number): boolean => rings.filter((r) => ringHolds(r.flat(), x, z)).length % 2 === 1;

export interface Known {
  readonly name: string;
  readonly rings: readonly Outline[];
  readonly floor: number;
  /** The height that is free over the floor at a place. */
  readonly over: (x: number, z: number) => number;
  /** The height its finish wants, and whether it stands open to a slope of glass. */
  readonly height: number;
  readonly sky: boolean;
  /** A passage between rooms: it takes the walls that stand, and builds none for itself. */
  readonly passage: boolean;
}

export interface Wall {
  readonly axis: Axis;
  readonly at: number;
  from: number;
  to: number;
  readonly low: string;
  readonly high: string;
  start: string;
  end: string;
  readonly floor: number;
  readonly doors: [number, number][];
  /** Nothing lies on its far side: only its face is built. */
  readonly blind: boolean;
}

export interface Lined {
  readonly name: string;
  readonly floor: number;
  readonly axis: Axis;
  at: number;
  readonly side: 1 | -1;
  from: number;
  to: number;
  holes: Hole[];
}

export interface Built {
  readonly walls: readonly Wall[];
  readonly linings: readonly Lined[];
  readonly partitions: readonly Partition[];
}

/** Wells that go up through a room's ceiling: over the two iron stairs of gallery 521. */
const WELLS: Readonly<Record<string, readonly (readonly [x0: number, z0: number, x1: number, z1: number])[]>> = { '521': [[-13.6, -133.45, -9.2, -130], [9.2, -133.45, 13.6, -130]] };

/** A rectangle cut into those with a ceiling and those under a well, whose clear height is 0. */
function pierced([x0, z0, x1, z1, clear, sides]: Part, wells: readonly (readonly [number, number, number, number])[]): Part[] {
  const xs = [...new Set([x0, ...wells.flatMap((w) => [w[0], w[2]]), x1])].sort((a, b) => a - b);
  return xs.slice(1).flatMap((b, i): Part[] => {
    const a = xs[i] ?? b;
    const [west, east] = [a === x0 ? sides[0] : -1, b === x1 ? sides[2] : -1];
    const well = wells.find((w) => w[0] < b && w[2] > a);
    if (well === undefined) return [[a, z0, b, z1, clear, [west, sides[1], east, sides[3]]]];
    return [[a, z0, b, well[1], clear, [west, sides[1], east, -1]], [a, well[1], b, well[3], 0, [west, -1, east, -1]], [a, well[3], b, z1, clear, [west, -1, east, sides[3]]]];
  });
}

/** The room's rectangles, out to the faces of its walls. */
export function partsOf({ name, rings, floor, over, height, sky }: Known, { walls, linings, partitions }: Built): Part[] {
  const side = (axis: Axis, at: number, lo: number, hi: number, out: 1 | -1, deep: number): { at: number; inset: number } => {
    const faces: { face: number; shared: number; edge: number }[] = [];
    for (const w of walls) {
      if (w.axis !== axis || Math.abs(w.at - at) > 0.06 || Math.abs(w.floor - floor) > STOREY || (out > 0 ? w.low : w.high) !== name) continue;
      faces.push({ face: w.at - out * HALF, shared: Math.min(hi, w.to) - Math.max(lo, w.from), edge: w.at });
    }
    for (const l of linings) {
      if (l.name !== name || l.axis !== axis || l.side !== -out || Math.abs(l.at - at) > Math.min(2.8, 0.45 * deep)) continue;
      faces.push({ face: l.at, shared: Math.min(hi, l.to) - Math.max(lo, l.from), edge: l.at });
    }
    const met = faces.filter((f) => f.shared > 0.3).sort((a, b) => b.shared - a.shared);
    const [main] = met;
    if (main === undefined || met.reduce((sum, f) => sum + f.shared, 0) < 0.3 * (hi - lo)) return { at, inset: -1 };
    // The floor goes out to the farthest face that a fair part of the side has, and under a wall to its middle; its border keeps to the longest.
    const fair = met.filter((f) => f === main || f.shared > 0.2 * (hi - lo) || f.shared > 1.5).map((f) => f.edge);
    const edge = out > 0 ? Math.max(...fair) : Math.min(...fair);
    return { at: edge, inset: Math.min(62, Math.round(100 * Math.abs(edge - main.face))) };
  };
  return rectangles(rings).flatMap(([x0, z0, x1, z1]): Part[] => {
    const west = side('x', x0, z0, z1, -1, x1 - x0), east = side('x', x1, z0, z1, 1, x1 - x0), north = side('z', z0, x0, x1, -1, z1 - z0), south = side('z', z1, x0, x1, 1, z1 - z0);
    const free = (a: number, b: number, c: number, d: number): number => {
      const heights: number[] = [];
      const places = (lo: number, hi: number): number[] => (hi - lo < 0.45 ? [(lo + hi) / 2] : Array.from({ length: Math.ceil((hi - lo - 0.42) / 0.6) }, (_, i) => lo + 0.22 + 0.6 * i));
      for (const x of places(a, c)) for (const z of places(b, d)) heights.push(over(x, z));
      heights.sort((p, q) => p - q);
      return heights[Math.floor(heights.length * 0.02)] ?? 0;
    };
    const whole = (a: number, b: number, c: number, d: number, sides: Part[5]): Part => [cm(a), cm(b), cm(c), cm(d), cm(free(a, b, c, d)), sides];
    const sides = [west.inset, north.inset, east.inset, south.inset] as const;
    const [a, b, c, d] = [west.at, north.at, east.at, south.at];
    if (c - a < 0.1 || d - b < 0.1) return [];
    // Under a slope of glass a strip along the wall is far lower than the rest: a rectangle of its own.
    const low = (u: number, alongX: boolean): number => (alongX ? free(u, b, u + 0.7, d) : free(a, u, c, u + 0.7));
    for (const alongX of [true, false]) {
      const [lo, hi] = alongX ? [a, c] : [b, d];
      if (hi - lo < 4) continue;
      // Under the open glass the ceiling begins where the glass has risen to it.
      const wanted = sky ? height + 0.1 : 0.8 * low((lo + hi) / 2, alongX);
      for (const from of [1, -1] as const) {
        const edge = from > 0 ? lo : hi - 0.7;
        if (low(edge, alongX) > wanted) continue;
        let depth = 0;
        while (depth < (hi - lo) / 2 && low(edge + from * depth, alongX) < wanted) depth += 0.1;
        const cut = cm(from > 0 ? lo + depth + (sky ? 0 : 0.35) : hi - depth - (sky ? 0 : 0.35));
        const [first, second] = alongX
          ? [whole(a, b, cut, d, [sides[0], sides[1], -1, sides[3]]), whole(cut, b, c, d, [-1, sides[1], sides[2], sides[3]])]
          : [whole(a, b, c, cut, [sides[0], sides[1], sides[2], -1]), whole(a, cut, c, d, [sides[0], -1, sides[2], sides[3]])];
        const strip = (part: Part): Part => {
          if (sky) return [part[0], part[1], part[2], part[3], 0, part[5]];
          // A strip's ceiling lies under the heads of the walls along it.
          const along = partitions.filter((p) => (p[4] === name || p[5] === name) && p[0] === (alongX ? 'x' : 'z') && Math.abs(p[1] - (from > 0 ? part[alongX ? 0 : 1] : part[alongX ? 2 : 3])) < 0.3 && p[2] < part[alongX ? 3 : 2] && p[3] > part[alongX ? 1 : 0]);
          return [part[0], part[1], part[2], part[3], cm(Math.min(part[4], ...along.map((p) => p[8][p[4] === name ? 0 : 1]))), part[5]];
        };
        return from > 0 ? [strip(first), second] : [first, strip(second)];
      }
    }
    const wells = WELLS[name];
    return wells === undefined ? [whole(a, b, c, d, sides)] : pierced(whole(a, b, c, d, sides), wells);
  });
}

/** Two rooms' floors at one height never share a place: the room whose outline does not hold it draws back, to the middle of a wall that stands there. */
export function apart(rooms: readonly { readonly known: Known; readonly parts: Part[] }[], walls: readonly Wall[]): { readonly known: Known; readonly parts: Part[] }[] {
  const list = rooms.map(({ known, parts }) => ({ known, parts: [...parts] }));
  for (const [i, a] of list.entries()) for (const b of list.slice(i + 1)) {
    if (Math.abs(a.known.floor - b.known.floor) > 0.1) continue;
    for (let m = 0; m < a.parts.length; m += 1) for (let n = 0; n < b.parts.length; n += 1) {
      const [p, q] = [a.parts[m], b.parts[n]];
      if (!p || !q) continue;
      const both = [Math.max(p[0], q[0]), Math.max(p[1], q[1]), Math.min(p[2], q[2]), Math.min(p[3], q[3])] as const;
      if (both[2] - both[0] < 0.03 || both[3] - both[1] < 0.03) continue;
      const own = holds(a.known.rings, (both[0] + both[2]) / 2, (both[1] + both[3]) / 2);
      if (own) b.parts[n] = without(q, both, walls);
      else a.parts[m] = without(p, both, walls);
    }
  }
  return list;
}

/** A rectangle drawn back out of another that lies along one of its sides, from the side that costs it least. */
function without(part: Part, [x0, z0, x1, z1]: readonly [number, number, number, number], walls: readonly Wall[]): Part {
  const cuts = ([[0, x1], [1, z1], [2, x0], [3, z0]] as const).map(([side, to]) => ({ side, to, loss: Math.abs(to - part[side]) }));
  const cut = cuts.sort((a, b) => a.loss - b.loss)[0];
  if (cut === undefined) return part;
  const axis: Axis = cut.side % 2 === 0 ? 'x' : 'z';
  const wall = walls.find((w) => w.axis === axis && Math.abs(w.at - cut.to) < HALF + 0.02);
  const [at, inset] = wall === undefined ? [cut.to, part[5][cut.side]] : [wall.at, Math.round(HALF * 100)];
  const sides = part[5].map((s, i) => (i === cut.side ? inset : s)) as unknown as Part[5];
  const edge = (i: 0 | 1 | 2 | 3): number => (i === cut.side ? cm(at) : part[i]);
  return [edge(0), edge(1), edge(2), edge(3), part[4], sides];
}

/** What bare walls are built of: a column, a case or a stair that stands in a room keeps its own surface. */
export const BARE: ReadonlySet<string> = new Set(['plaster', 'egypt-fabric', 'brick', 'westonBrick', 'core.vauxBrick', 'core.westonStone', 'core.galleryWall', 'limestone', 'limestoneDark', 'petrieStone', 'medieval.rooms']);
/** Rows of rays this far apart, and how near to a side of the outline masonry is that side's own. */
const ROW = 0.2;
const EDGE = 0.4;

/** The upright faces of masonry inside a room's outline: chimney breasts, screens, an old wall that crosses it. Each becomes a lining. */
export function within(probe: Probe, known: Known, { walls, linings }: Built): Lined[] {
  const { name, rings, floor } = known;
  const points = rings.flat();
  const found: { axis: Axis; side: 1 | -1; at: number; u: number }[] = [];
  const upright = (axis: Axis, sign: 1 | -1, u: number, from: number, reach: number): number | null => {
    const at = (y: number): number | null => {
      const met = axis === 'x' ? probe.cast(from, floor + y, u, 'x', sign, reach) : probe.cast(u, floor + y, from, 'z', sign, reach);
      return met === null || !BARE.has(met.name) ? null : from + sign * met.far;
    };
    const middle = at(1.5);
    if (middle === null) return null;
    return [0.5, 2.3].every((y) => { const other = at(y); return other !== null && Math.abs(other - middle) < 0.2; }) ? middle : null;
  };
  for (const axis of ['x', 'z'] as const) {
    const k = axis === 'x' ? 1 : 0;
    const [lo, hi] = [Math.min(...points.map((p) => p[k])), Math.max(...points.map((p) => p[k]))];
    for (let u = lo + ROW / 2; u < hi; u += ROW) {
      const crossings = rings.flatMap((ring) => ring.flatMap((p, i) => {
        const q = ring[(i + 1) % ring.length] ?? p;
        const [p0, p1, q0, q1] = k === 0 ? [p[0], p[1], q[0], q[1]] : [p[1], p[0], q[1], q[0]];
        return p0 > u === q0 > u ? [] : [p1 + ((u - p0) / (q0 - p0)) * (q1 - p1)];
      })).sort((a, b) => a - b);
      for (let c = 0; c + 1 < crossings.length; c += 2) {
        const [a, b] = [(crossings[c] ?? 0) + EDGE, (crossings[c + 1] ?? 0) - EDGE];
        if (b - a < 0.3) continue;
        for (const sign of [1, -1] as const) {
          let start = sign > 0 ? a : b;
          for (let hits = 0; hits < 3; hits += 1) {
            const at = upright(axis, sign, u, start, sign > 0 ? b - start : start - a);
            if (at === null) break;
            found.push({ axis, side: -sign as 1 | -1, at, u });
            start = at + sign * 0.05;
          }
        }
      }
    }
  }
  const ownFace = ({ axis, side, at, u }: (typeof found)[number]): boolean => linings.some((l) => l.name === name && l.axis === axis && l.side === side && Math.abs(l.at - at) < 0.3 && u > l.from - 0.1 && u < l.to + 0.1)
    || walls.some((w) => w.axis === axis && Math.abs(w.floor - floor) < STOREY && Math.abs(w.at - at) < 0.3 && u > w.from && u < w.to);
  const out: Lined[] = [];
  for (const one of found.filter((f) => !ownFace(f)).sort((a, b) => a.axis.localeCompare(b.axis) || a.side - b.side || Math.round(a.at * 16) - Math.round(b.at * 16) || a.u - b.u)) {
    const last = out.at(-1);
    if (last?.axis === one.axis && last.side === one.side && Math.abs(last.at - one.at) < 0.07 && one.u - last.to < 0.35) last.to = one.u;
    else out.push({ name, floor, axis: one.axis, at: one.at, side: one.side, from: one.u, to: one.u, holes: [] });
  }
  // Each face goes on to where the masonry ends.
  for (const l of out) {
    const meets = (u: number): boolean => {
      const from = l.at + l.side * 0.25;
      const met = l.axis === 'x' ? probe.cast(from, floor + 1.5, u, 'x', -l.side as 1 | -1, 0.35) : probe.cast(u, floor + 1.5, from, 'z', -l.side as 1 | -1, 0.35);
      return met !== null && !met.glass;
    };
    const end = (inner: number, outer: number): number => {
      if (meets(outer)) return outer;
      let [p, q] = [inner, outer];
      for (let i = 0; i < 7; i += 1) {
        const m = (p + q) / 2;
        if (meets(m)) p = m;
        else q = m;
      }
      return p;
    };
    const [from, to] = [end(l.from, l.from - ROW), end(l.to, l.to + ROW)];
    [l.from, l.to] = [from, to];
  }
  return out.filter((l) => l.to - l.from > 0.12);
}
