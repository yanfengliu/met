/**
 * How the museum's floor map becomes the walls of rooms (./met-rooms.ts). The map draws each room as an outline drawn by hand, a few centimetres out of square, and
 * its walls and doors as single lines on those outlines. These rules join the parts the map's tiles cut a room into, bring the outlines' sides onto common straight
 * lines, and say for every stretch of such a line which room lies on either side of it, where the map has a door in it and where it draws no wall at all.
 * At the end stand the few rooms whose outline is not the map's.
 */
import type { FloorMap, MapPolygon } from '../src/model/galleries/types.js';

/** The world axis a line keeps constant: a line of 'x' stands at one X and runs along Z. */
export type Axis = 'x' | 'z';
type Point = readonly [number, number];

/** A straight side of a room: `side` is 1 where the room lies toward greater X (or Z), −1 where it lies toward less. */
export interface Side {
  readonly room: string;
  readonly axis: Axis;
  at: number;
  from: number;
  to: number;
  readonly side: 1 | -1;
}

/** A stretch of a line with one room, or none, on either side. `kind`: what the map draws there. */
export interface Stretch {
  readonly axis: Axis;
  readonly at: number;
  readonly from: number;
  readonly to: number;
  readonly low: string | null;
  readonly high: string | null;
  readonly kind: 'wall' | 'door' | 'open';
}

/** An outline after the rules: its corners, all its sides along X or Z but those the map draws aslant. */
export type Outline = readonly Point[];

/** Two lines nearer than this are one; and how far past its end a side still speaks for its line (metres). */
const SAME = 0.3;
const REACH = 0.5;
/** The tangent of the widest angle at which a side still counts as square, and the shortest side that is not a slip of the hand. */
const SQUARE = 0.15;
const SLIP = 0.35;

const near = (a: Point, b: Point, d: number): boolean => Math.hypot(a[0] - b[0], a[1] - b[1]) < d;

/** The outlines of a room's parts with the cuts between them left out, each as its corners in turn. */
export function joined(parts: readonly MapPolygon[]): Outline[] {
  const edges: (readonly [Point, Point])[] = [];
  for (const { outer, holes } of parts) {
    for (const ring of [outer, ...holes]) {
      const points = Array.from({ length: ring.length / 2 }, (_, i): Point => [ring[2 * i] ?? 0, ring[2 * i + 1] ?? 0]);
      points.forEach((p, i) => {
        const q = points[(i + 1) % points.length] ?? p;
        if (!near(p, q, 1e-6)) edges.push([p, q]);
      });
    }
  }
  // A cut runs along two parts, once each way.
  const cut = new Set<number>();
  if (parts.length > 1) {
    edges.forEach(([p, q], i) => {
      const j = edges.findIndex(([a, b], k) => k > i && !cut.has(k) && near(a, q, 0.12) && near(b, p, 0.12));
      if (j !== -1 && !cut.has(i)) cut.add(i).add(j);
    });
  }
  const left = edges.filter((_, i) => !cut.has(i));
  const rings: Outline[] = [];
  while (left.length > 0) {
    const ring: Point[] = [];
    let edge = left.shift();
    while (edge !== undefined) {
      ring.push(edge[0]);
      const end: Point = edge[1];
      const next = left.map(([a]) => Math.hypot(a[0] - end[0], a[1] - end[1])).reduce((best, d, i, all) => (d < (all[best] ?? Infinity) ? i : best), 0);
      const found = left[next];
      edge = found !== undefined && near(found[0], end, 0.4) && !near(ring[0] ?? end, end, 0.02) ? left.splice(next, 1)[0] : undefined;
    }
    if (ring.length > 2) rings.push(ring);
  }
  return rings;
}

/** An outline without the rounds in it: where many short sides leave a straight line and come back to it, as at a niche or a winding stair, the line goes on. */
export function straightened(ring: Outline): Outline {
  const n = ring.length;
  const short = ring.map((p, i) => Math.hypot((ring[(i + 1) % n]?.[0] ?? 0) - p[0], (ring[(i + 1) % n]?.[1] ?? 0) - p[1]) < 1.3);
  const out = new Set<number>();
  for (let i = 0; i < n; i += 1) {
    if (short[i] !== true || short[(i + n - 1) % n] === true) continue;
    let k = 0;
    while (k < n && short[(i + k) % n] === true) k += 1;
    const [a, b] = [ring[i], ring[(i + k) % n]];
    if (k < 5 || !a || !b || Math.min(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) > 0.25) continue;
    for (let m = 1; m < k; m += 1) out.add((i + m) % n);
  }
  return ring.filter((_, i) => !out.has(i));
}

const axisOf = (p: Point, q: Point): Axis | null => {
  const [dx, dz] = [Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])];
  return dx <= dz * SQUARE ? 'x' : dz <= dx * SQUARE ? 'z' : null;
};

interface Drawn { readonly p: Point; readonly q: Point; readonly axis: Axis | null; line: number }

/** The rooms' sides on common lines. */
export class Plan {
  readonly outlines = new Map<string, Outline[]>();
  readonly sides: Side[] = [];
  private readonly at: number[] = [];

  /** `rooms`: every room of a floor, by a name of its own, with its joined outlines. */
  constructor(rooms: ReadonlyMap<string, readonly Outline[]>) {
    const drawn = [...rooms].flatMap(([room, rings]) => rings.map((ring) => ({ room, edges: ring.map((p, i): Drawn => { const q = ring[(i + 1) % ring.length] ?? p; return { p, q, axis: axisOf(p, q), line: -1 }; }) })));
    this.lines(drawn.flatMap((r) => r.edges));
    for (const { room, edges } of drawn) {
      const outline = this.squared(edges);
      if (outline.length < 3) continue;
      this.outlines.set(room, [...(this.outlines.get(room) ?? []), outline]);
      outline.forEach((p, i) => {
        const q = outline[(i + 1) % outline.length] ?? p;
        const axis = Math.abs(p[0] - q[0]) < 1e-9 ? 'x' : Math.abs(p[1] - q[1]) < 1e-9 ? 'z' : null;
        if (axis === null) return;
        const [a, b] = axis === 'x' ? [p[1], q[1]] : [p[0], q[0]];
        if (Math.abs(a - b) < 1e-6) return;
        this.sides.push({ room, axis, at: axis === 'x' ? p[0] : p[1], from: Math.min(a, b), to: Math.max(a, b), side: (axis === 'x' ? a > b : b > a) ? 1 : -1 });
      });
    }
  }

  /** Gives sides that lie on one line, as near as the hand drew them, the line's number: the mean of their places, each as heavy as it is long. */
  private lines(edges: readonly Drawn[]): void {
    const straight = edges.filter((e) => e.axis !== null).map((e) => {
      const k = e.axis === 'x' ? 0 : 1;
      const [a, b] = [e.p[1 - k] ?? 0, e.q[1 - k] ?? 0];
      return { e, c: (e.p[k] + e.q[k]) / 2, a: Math.min(a, b), b: Math.max(a, b) };
    });
    const parent = straight.map((_, i) => i);
    const root = (i: number): number => {
      let r = i;
      while (parent[r] !== r) r = parent[r] ?? r;
      return r;
    };
    straight.forEach((s, i) => {
      for (let j = 0; j < i; j += 1) {
        const t = straight[j];
        if (t !== undefined && s.e.axis === t.e.axis && Math.abs(s.c - t.c) < SAME && s.a < t.b + REACH && t.a < s.b + REACH) parent[root(i)] = root(j);
      }
    });
    const sums = new Map<number, [number, number]>();
    straight.forEach(({ c, a, b }, i) => {
      const sum = sums.get(root(i)) ?? [0, 0];
      sums.set(root(i), [sum[0] + c * (b - a), sum[1] + (b - a)]);
    });
    const numbers = new Map<number, number>();
    for (const [r, [sum, weight]] of sums) {
      numbers.set(r, this.at.length);
      this.at.push(Math.round((sum / weight) * 100) / 100);
    }
    straight.forEach(({ e }, i) => { e.line = numbers.get(root(i)) ?? -1; });
  }

  /** A ring's corners where its sides' lines meet; slips of the hand and sides that go on from one another left out. */
  private squared(edges: readonly Drawn[]): Point[] {
    let list = [...edges];
    for (let changed = true; changed;) {
      changed = false;
      const n = list.length;
      for (let i = 0; i < n && !changed; i += 1) {
        const [a, b, c] = [list[i], list[(i + 1) % n], list[(i + 2) % n]];
        if (a === undefined || b === undefined || c === undefined || n < 4) break;
        const short = Math.hypot(b.q[0] - b.p[0], b.q[1] - b.p[1]) < SLIP;
        if (a.line !== -1 && a.line === b.line) {
          list = list.filter((e) => e !== b);
          changed = true;
        } else if (short && a.line !== -1 && a.line === c.line) {
          list = list.filter((e) => e !== b && e !== c);
          changed = true;
        }
      }
    }
    return list.flatMap((e, i): Point[] => {
      const before = list[(i + list.length - 1) % list.length] ?? e;
      const place = (k: 0 | 1): number => {
        const own = [e, before].find((s) => s.axis === (k === 0 ? 'x' : 'z'));
        return own === undefined ? (e.p[k] + before.q[k]) / 2 : this.at[own.line] ?? 0;
      };
      return [[place(0), place(1)]];
    });
  }

  /** Every line cut wherever a room on either side of it changes, a door begins or ends, or the map stops drawing it. */
  stretches(map: FloorMap): Stretch[] {
    const drawn = map.lines.flatMap(({ type, points }) => Array.from({ length: points.length / 2 - 1 }, (_, i) => ({ type, p: [points[2 * i] ?? 0, points[2 * i + 1] ?? 0] as Point, q: [points[2 * i + 2] ?? 0, points[2 * i + 3] ?? 0] as Point })));
    const lines = new Map<string, Side[]>();
    for (const s of this.sides) lines.set(`${s.axis}${s.at.toFixed(2)}`, [...(lines.get(`${s.axis}${s.at.toFixed(2)}`) ?? []), s]);
    const out: Stretch[] = [];
    for (const sides of lines.values()) {
      const [first] = sides;
      if (first === undefined) continue;
      const { axis, at } = first;
      const k = axis === 'x' ? 0 : 1;
      const on = drawn.flatMap(({ type, p, q }) => {
        if (axisOf(p, q) !== axis || Math.abs((p[k] + q[k]) / 2 - at) > SAME) return [];
        const [a, b] = [p[1 - k] ?? 0, q[1 - k] ?? 0];
        return [{ type, from: Math.min(a, b), to: Math.max(a, b) }];
      });
      const doors = on.filter((l) => l.type === 'door' && l.to - l.from > 0.4);
      const cuts = [...new Set([...sides, ...doors].flatMap((s) => [s.from, s.to]))].sort((a, b) => a - b).filter((v, i, all) => i === 0 || v - (all[i - 1] ?? 0) > 0.02);
      for (let i = 0; i + 1 < cuts.length; i += 1) {
        const [from, to] = [cuts[i] ?? 0, cuts[i + 1] ?? 0];
        const mid = (from + to) / 2;
        const beside = (side: 1 | -1): string | null => sides.find((s) => s.side === side && s.from < mid && s.to > mid)?.room ?? null;
        const [low, high] = [beside(-1), beside(1)];
        if (low === null && high === null) continue;
        const has = (type: string, spare = 0): boolean => on.some((l) => l.type === type && l.from - spare < mid && l.to + spare > mid);
        const kind = has('door') ? 'door' : has('wall', 0.1) || has('partition', 0.1) || low === null || high === null ? 'wall' : 'open';
        const last = out.at(-1);
        if (last !== undefined && last.axis === axis && last.at === at && Math.abs(last.to - from) < 0.03 && last.kind === kind && last.low === low && last.high === high) out[out.length - 1] = { ...last, to };
        else out.push({ axis, at, from, to, low, high, kind });
      }
    }
    return out;
  }
}

/** The rectangles an outline with square corners divides into, the fewest that whole strips along one axis give: [x0, z0, x1, z1]. */
export function rectangles(rings: readonly Outline[]): [number, number, number, number][] {
  const strips = (along: 0 | 1): [number, number, number, number][] => {
    const cuts = [...new Set(rings.flat().map((p) => p[along]))].sort((a, b) => a - b);
    const rows: { from: number; to: number; lo: number; hi: number }[] = [];
    for (let i = 0; i + 1 < cuts.length; i += 1) {
      const [a, b] = [cuts[i] ?? 0, cuts[i + 1] ?? 0];
      if (b - a < 0.02) continue;
      const mid = (a + b) / 2;
      const crossings = rings.flatMap((ring) => ring.flatMap((p, k) => {
        const q = ring[(k + 1) % ring.length] ?? p;
        if (p[along] > mid === q[along] > mid) return [];
        const t = (mid - p[along]) / (q[along] - p[along]);
        return [(p[along === 0 ? 1 : 0]) + t * (q[along === 0 ? 1 : 0] - p[along === 0 ? 1 : 0])];
      })).sort((u, v) => u - v);
      for (let c = 0; c + 1 < crossings.length; c += 2) {
        const [lo, hi] = [crossings[c] ?? 0, crossings[c + 1] ?? 0];
        const before = rows.find((r) => Math.abs(r.to - a) < 0.02 && Math.abs(r.lo - lo) < 0.02 && Math.abs(r.hi - hi) < 0.02);
        if (before) before.to = b;
        else rows.push({ from: a, to: b, lo, hi });
      }
    }
    return rows.map((r) => (along === 0 ? [r.from, r.lo, r.to, r.hi] : [r.lo, r.from, r.hi, r.to]));
  };
  const [a, b] = [strips(0), strips(1)];
  return a.length <= b.length ? a : b;
}

/** Where a wall of the model stands across a room as the map draws it, the room ends there: past `at` on the side `out` lies another room of the model, or nothing. */
const CLIPS: readonly { readonly rooms: readonly string[]; readonly axis: Axis; readonly at: number; readonly out: 1 | -1 }[] = [
  { rooms: ['341'], axis: 'x', at: -89.3, out: 1 }, // the south wing's old outer wall
  { rooms: ['344', '354', '803', '804'], axis: 'z', at: -38.5, out: 1 }, // the Rockefeller Wing's own
  { rooms: ['403', '406'], axis: 'x', at: -49.7, out: 1 }, // the wall between McKim's wing and Hunt's
  // The inner faces of the fronts of 1880, 1888 and 1894, which the map draws a metre and more past them.
  { rooms: ['526', '527', '528', '529', '531', '532', '533'], axis: 'x', at: -48.7, out: -1 },
  { rooms: ['503', '505', '506', '508', '512', '515', '516'], axis: 'x', at: 48.4, out: 1 },
  { rooms: ['500', '501', '502', '504', '533', '537', '538'], axis: 'z', at: -67.79, out: 1 },
  { rooms: ['hall-099'], axis: 'z', at: -33.3, out: 1 }, // the map gives it the aisle of the Great Hall as well
];
/** Steps of the map's first floor between floors that lie level in the model: a point in each, and the gallery that has their place. */
export const LEVEL_STEPS: readonly (readonly [x: number, z: number, gallery: string])[] = [[113.5, -115.7, '731'], [119.2, -106.5, '731'], [122.3, -106.5, '731'], [96.1, -128.4, '723']];
/** Gallery 521 lies between the west fronts of 1880 and 1888: the map leaves out the two iron stairs that stand open in it. */
const GALLERY_521: Outline = [[13.6, -136.8], [13.6, -127.2], [-13.6, -127.2], [-13.6, -136.8]];

/** A room's outline where the model has another than the map. */
export function clipped(name: string, rings: readonly Outline[]): Outline[] {
  if (name === '521') return [GALLERY_521];
  // The map cuts out of gallery 206 the feet of two flights of steps up to 207. The model has no way up there: a wall of the old wing stands between.
  if (name === '206') return rings.map((ring): Outline => {
    const [xs, zs] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
    const [x0, z0, x1, z1] = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
    return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  });
  return rings.map((ring) => CLIPS.filter((c) => c.rooms.includes(name)).reduce((points: Outline, { axis, at, out }) => points.map(([x, z]) => {
    const end = (v: number): number => (out > 0 ? Math.min(v, at) : Math.max(v, at));
    return axis === 'x' ? [end(x), z] as const : [x, end(z)] as const;
  }), ring));
}
