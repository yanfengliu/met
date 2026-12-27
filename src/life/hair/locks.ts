/** What hair shows on its sheet: locks that lie over each other, the strands in them, and ends that do not stop on one line. */

export interface Locks {
  /** Width and length of a lock in millimetres, and how far it stands up. */
  readonly wide: number;
  readonly long: number;
  readonly lift: number;
  /** Millimetres before the edge over which strands come to their ends. */
  readonly fray: number;
  /** Share of the fray by the turn from the middle of the face; 1 when absent. */
  readonly fringe?: (turn: number) => number;
  /** Curls lie in beads instead of locks; the number is their width in millimetres. */
  readonly curl?: number;
  /** Millimetres the locks have moved sideways, by how far down and round they are. */
  readonly lean?: (v: number, turn: number) => number;
  /** Depth of a parting drawn in the hair, 0 to 1. */
  readonly parting?: (v: number, turn: number) => number;
  /** Share of the way to the shell's edge where the hair itself ends; 1 when absent. */
  readonly end?: (turn: number) => number;
}

/** What a place shows: relief from 0 to 1, tone from root to tip, sky left, whether hair is there at all, and how much of the scalp shows in a parting. */
export interface Strand {
  high: number;
  tone: number;
  shade: number;
  cover: number;
  scalp: number;
  /** The finest strand's own number, 0 to 1. */
  own: number;
}

export const step = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const bell = (t: number): number => Math.exp(-t * t);

const chance = (seed: number, a: number, b: number): number => {
  let h = Math.imul(seed + 11, 0x9e3779b1) ^ Math.imul(a + 7, 0x85ebca77) ^ Math.imul(b + 3, 0xc2b2ae3d);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

/** Smooth noise with `n` cells round the head, so that it meets itself behind. */
export function field(seed: number, u: number, v: number, n: number): number {
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), left = ((i % n) + n) % n, right = (left + 1) % n;
  return (chance(seed, left, j) * (1 - p) + chance(seed, right, j) * p) * (1 - q) + (chance(seed, left, j + 1) * (1 - p) + chance(seed, right, j + 1) * p) * q;
}

/** Distance to the nearest of a scatter of points, one in each cell: 0 on it, about 1 between them. */
function beads(seed: number, u: number, v: number, n: number): number {
  const i = Math.floor(u), j = Math.floor(v);
  let best = 9;
  for (let di = -1; di <= 1; di++)
    for (let dj = -1; dj <= 1; dj++) {
      const c = (((i + di) % n) + n) % n, x = i + di + 0.15 + 0.7 * chance(seed, c, j + dj) - u, y = j + dj + 0.15 + 0.7 * chance(seed + 50, c, j + dj) - v;
      best = Math.min(best, x * x + y * y);
    }
  return Math.min(1, Math.sqrt(best));
}

/** Folds noise so that locks are broad and what parts them is narrow. */
const crease = (t: number): number => Math.min(1, 1.7 * Math.abs(2 * t - 1)) ** 0.75;

/** The hair of one surface, `girth` millimetres round and `length` from root to end; `turn` runs from −0.5 to 0.5. */
export function strands(locks: Locks, seed: number, girth: number, length: number): (v: number, turn: number, into: Strand) => Strand {
  const n = (wide: number): number => Math.max(3, Math.round(girth / wide));
  const broad = n(locks.wide), mid = n(locks.wide * 0.4), fine = n(3.2), warp = n(locks.wide * 2.6), ends = n(locks.wide * 0.55), curls = n(locks.curl ?? 9);
  return (v, turn, into) => {
    const s = v * length, round = turn + 0.5, at = round + (locks.lean?.(v, turn) ?? 0) / girth + ((field(seed + 1, round * warp, s / (locks.long * 0.9), warp) - 0.5) * locks.wide * 1.1) / girth;
    const b = field(seed + 3, at * mid, s / (locks.long * 0.75), mid), c = field(seed + 4, at * fine, s / (locks.long * 0.9), fine);
    if (locks.curl === undefined) into.high = 0.44 * crease(field(seed + 2, at * broad, s / locks.long, broad)) + 0.34 * crease(b) + 0.22 * c;
    else into.high = 1 - 0.75 * beads(seed + 2, at * curls, s / locks.curl, curls) - 0.25 * beads(seed + 3, at * curls * 2, (s * 2) / locks.curl, curls * 2);
    into.tone = Math.min(1, Math.max(0, 0.02 + 0.55 * c + 0.12 * b + 0.2 * v));
    into.shade = 0.62 + 0.38 * into.high;
    into.own = c;
    const part = locks.parting?.(v, turn) ?? 0;
    into.high *= 1 - part;
    into.shade *= 1 - 0.15 * part;
    into.scalp = part;
    // Locks end in points: what parts them reaches farther up than their middles.
    const left = length * ((locks.end?.(turn) ?? 1) - v), end = locks.fray * (locks.fringe?.(turn) ?? 1) * (0.75 * field(seed + 5, at * ends, s / (locks.long * 2), ends) + 0.35 * (1 - crease(b)) + 0.12 * c);
    into.cover = step(end - 1.4, end + 1.4, left + (locks.fray <= 0 ? 9 : 0));
    return into;
  };
}
