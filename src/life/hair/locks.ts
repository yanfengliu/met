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
  /** How closely the cut follows the skin at its edge, from 0 (free) to 1 (flush). */
  readonly edge?: number;
  /** Hair laid close to the skin, showing fine roots along the forehead. */
  readonly fitted?: 'crop' | 'tied';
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

/** Spacing the knots of noise wider than a texel means many samples use
 * the same four numbers. Draw each knot once. Repeat column zero at the
 * right, so a pair of neighbours is adjacent even across the seam. */
function cachedField(seed: number, n: number, rows: number): (u: number, v: number) => number {
  const width = n + 1, values = new Float64Array(width * (Math.ceil(rows) + 2));
  for (let j = 0; j * width < values.length; j++) {
    for (let i = 0; i <= n; i++) values[j * width + i] = chance(seed, i % n, j);
  }
  return (u, v) => {
    if (v < 0 || v > rows) return field(seed, u, v, n);
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b);
    const here = j * width + (i >= 0 && i < n ? i : ((i % n) + n) % n);
    const below = here + width;
    return ((values[here] ?? 0) * (1 - p) + (values[here + 1] ?? 0) * p) * (1 - q) + ((values[below] ?? 0) * (1 - p) + (values[below + 1] ?? 0) * p) * q;
  };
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

/** The hair of one surface, `girth` millimetres round and `length` from root to end; `turn` runs from −0.5 to 0.5. */
export function strands(locks: Locks, seed: number, girth: number, length: number): (v: number, turn: number, into: Strand) => Strand {
  const n = (wide: number): number => Math.max(3, Math.round(girth / wide));
  const broad = n(locks.wide * 1.4), mid = n(locks.wide * 0.52), fine = n(2.4), warp = n(locks.wide * 3.1), curls = n(locks.curl ?? 9);
  const fringeCut = locks.edge !== undefined && locks.edge < 1;
  const wisps = locks.long >= 80 && locks.curl === undefined ? n(1.3) : 0;
  const runs = length / locks.long;
  // Tiny groups change direction over a few millimetres. Carry their
  // colour and their raised ridges together as they cross a broader lock.
  const crop = locks.long < 20, width = n(crop ? 7 : 10.5);
  const pitch = crop ? 3.6 : 5.5, reach = (crop ? 4.4 : fringeCut ? 6.8 : 5.6) / girth;
  const cross = locks.curl === undefined ? cachedField(seed + 14, width, length / pitch + 1) : undefined;
  const sway = cachedField(seed + 1, warp, runs * 0.7), groups = cachedField(seed + 2, broad, runs * 0.78);
  const splits = cachedField(seed + 3, mid, runs + 0.31), tips = cachedField(seed + 4, fine, runs * 1.45);
  // Each atlas column has one end. A moving crease used to cut a second
  // hole in the same lock and leave an isolated tip on the forehead.
  const ends = new Map<number, number>();
  const endOf = (turn: number): number => {
    const known = ends.get(turn);
    if (known !== undefined) return known;
    const round = turn + 0.5, group = field(seed + 5, round * broad, 0.4, broad);
    const tuft = field(seed + 6, round * mid + group, 0.2, mid);
    const tip = field(seed + 7, round * fine + tuft, 0, fine);
    // Keep the broad fall of a fringe, with a few finer tips extending
    // below it even on the longest locks. Count each tip only once.
    const brow = (1 - (locks.edge ?? 1)) * (1 - step(0.125, 0.2, Math.abs(turn)));
    const fringe = locks.fray * (locks.fringe?.(turn) ?? 1);
    // Long, uneven groups carry the outline over the forehead. The
    // individual strands that hang below them are separate in tufts.ts.
    const tooth = fringeCut ? 1 - step(0.115, 0.2, Math.abs(turn)) : 0;
    const trim = fringe * (0.13 + 0.39 * group + 0.22 * tuft + 0.18 * tip
      + 0.14 * tooth * (0.5 - tip) + 0.11 * brow * (0.5 - tuft));
    // Along the shoulder, trim by groups to avoid a row of fine teeth.
    const layer = step(25, 45, fringe) * step(100, 270, length);
    const end = length * (locks.end?.(turn) ?? 1) - trim - 0.19 * layer * fringe * (group - tip);
    ends.set(turn, end);
    return end;
  };
  return (v, turn, into) => {
    // The large bends carry the smaller locks with them. Neighbours part and
    // reunite, and the fine strands run a little across the edge of a lock.
    const s = v * length, run = s / locks.long, round = turn + 0.5;
    const bend = sway(round * warp, run * 0.7) - 0.5;
    const at = round + ((locks.lean?.(v, turn) ?? 0) + bend * locks.wide * 0.92) / girth;
    const a = groups(at * broad, run * 0.78);
    const left = locks.fray > 0 ? endOf(turn) - s : length, side = Math.abs(turn);
    // Carry the bends back into the original fibre at the cut and along
    // an open part. Its gaps still meet the same strands on the scalp.
    let drift = cross === undefined ? 0 : reach * (cross(at * width, s / pitch + a) - 0.5);
    if (left < 11) drift *= step(3, 11, left);
    if (locks.edge === undefined && side > 0.4) drift *= 1 - step(0.4, 0.46, side);
    const b = splits((at + 0.68 * drift) * mid + 0.65 * a, run + 0.31);
    const c = tips((at + drift) * fine + 0.72 * b + 0.42 * a, run * 1.45);
    // Wisps cross a long lock by a few millimetres then disappear into it.
    // Keep the original fine strands (c) for the outline and exposed scalp.
    let fibre = c, groove = 1 - step(0.01, 0.25, Math.abs(b - 0.44));
    if (wisps > 0) {
      const wave = 6 * (field(seed + 8, at * warp, s / 16 + 1.25 * a, warp) - 0.5);
      const wisp = field(seed + 9, (at - 0.72 * drift) * wisps + wave, s / 19 + bend, wisps);
      fibre = Math.max(0, Math.min(1, 0.5 + 0.6 * (c - 0.5) + 0.8 * (wisp - 0.5)));
      // Soften the channels between locks around their mean depth.
      groove += 0.36 * (0.37 - groove);
    }
    if (locks.curl === undefined) into.high = 0.31 + 0.34 * a + 0.19 * b + 0.16 * fibre - 0.27 * groove;
    else into.high = 1 - 0.75 * beads(seed + 2, at * curls, s / locks.curl, curls) - 0.25 * beads(seed + 3, at * curls * 2, (s * 2) / locks.curl, curls * 2);
    // Fine hairs run obliquely across each short lock. As light reaches
    // both sides of its tip, the deep grooves between locks die away.
    if (fringeCut && side < 0.21 && v > 0.44) {
      const loose = (1 - step(0.145, 0.21, side)) * step(0.44, 0.75, v);
      const stroke = field(seed + 12, (at - 0.72 * drift) * 378 + 2.1 * a + 1.5 * b, s / 23 + bend, 378);
      const end = loose * (1 - step(0, 14, left));
      fibre += loose * (0.63 * (stroke - 0.5) + 0.24 * (0.5 - fibre));
      into.high = Math.min(1, into.high + 0.13 * loose * (stroke - 0.5) + end * (0.53 - into.high) * 0.44);
      groove *= 1 - 0.45 * end;
    }
    // Count from the actual end of each lock, so a clipped line of roots
    // stays attached to it. Even neighbouring strands expose different amounts of skin.
    // The temple of a loose fringe lies against the scalp, but its centre
    // hangs over bare skin. Keep the latter opaque all the way to the cut.
    const temple = left < 8 && locks.edge !== undefined ? step(0.145, 0.208, side) * (1 - step(0.28, 0.323, side)) : 0;
    const root = Math.max(temple, locks.edge ?? 0) * (1 - step(0, 8, left));
    into.tone = Math.min(1, Math.max(0, 0.17 * v + 0.57 * fibre + 0.22 * b - 0.08 * groove - 0.27 * root));
    into.shade = 0.64 + 0.34 * into.high + 0.08 * (fibre - 0.5);
    if (fringeCut && left < 15 && side < 0.21) {
      const end = (1 - step(0.14, 0.21, side)) * (1 - step(0, 15, left));
      into.shade += (0.94 - into.shade) * 0.55 * end;
    }
    into.own = c;
    // Fitted hair ends over visible skin. A second skin-coloured layer
    // here would draw a pale band above the actual roots, most visibly
    // on darker hair. Keep a few fine gaps between the locks.
    const bare = locks.fitted === undefined ? 0.32 + 0.49 * (1 - c) : 0.20 + 0.14 * (1 - c);
    const part = Math.max(locks.parting?.(v, turn) ?? 0, root * bare);
    into.high *= 1 - part;
    into.shade *= 1 - 0.15 * part;
    into.scalp = part;
    // At a tied hairline a few strands sit directly against the scalp.
    // Widen the transition there without moving the contour or opening
    // holes between the locks.
    const fade = locks.edge === 1 && locks.long >= 80 ? 4.2 : 1.9;
    into.cover = locks.fray > 0 ? step(-fade, fade, left) : 1;
    // The last few hairs over the forehead let skin show between them.
    // An odd cubic softens their transition at half coverage without
    // moving the cut or breaking a fine lock into separate pieces.
    if ((fringeCut || locks.fitted !== undefined) && side < 0.28 && Math.abs(left) < 7.6) {
      const x = left / 7.6, cover = 0.5 + x * (0.105 + 0.395 * x * x);
      const corner = fringeCut ? step(0.14, 0.21, side) : step(0.225, 0.28, side);
      into.cover += (cover - into.cover) * (1 - corner);
    }
    return into;
  };
}
