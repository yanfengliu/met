/**
 * The two columns of the Temple of Dendur's porch, their composite capitals, and what is left of the screens and door jambs that stood between them
 * (DT563; interior-images.md #14, #39 and #41). Each capital opens four broad umbels under the abacus with stems between them, four more below on the
 * diagonals, then a ring of eight and one of sixteen. The north bay's screen is a modern fill round one old fragment; the south bay stands open. Frame: ./dendur-frame.ts.
 */
import { FRONT, FRONT_BATTER, NORTH } from './dendur-frame.js';
import { stone, type Edge, type Point } from './dendur-outline.js';
import { FACE, type Plane, type Stones } from './dendur-stones.js';
import { TINT, tint } from './dendur-tints.js';

/** The columns' axes, their radius at the foot and under the capital. */
export const COLUMN = { south: 2.256, north: 4.15, v: -0.5, foot: 0.3035, head: 0.295, neck: 2.96, top: 3.6 } as const;
/** Where the drums meet, as DT563 shows them. */
const DRUMS = [0, 0.47, 0.935, 1.385, 1.79, 2.13, 2.51, COLUMN.neck] as const;

/** The shaft's radius at a height. */
const radius = (y: number): number => COLUMN.foot + ((COLUMN.head - COLUMN.foot) * y) / COLUMN.neck;

type Ring = readonly [y: number, away: number, radius: number];

/** Rings round a point `away` from the column's axis toward `angle`, from the top down: a drum, or a stem of a capital. */
function turned(b: Stones, u: number, angle: number, rings: readonly Ring[], sides: number, look: { readonly tint: string; readonly seed: number; readonly joints?: boolean }): void {
  const [dx, dz] = [Math.cos(angle), -Math.sin(angle)];
  const spots = rings.map(([y, away, radius]) => Array.from({ length: sides }, (_, i) => {
    const t = angle + (2 * Math.PI * i) / sides;
    return [u + away * dx + radius * Math.cos(t), y, COLUMN.v + away * dz - radius * Math.sin(t)] as const;
  }));
  const last = rings.length - 1;
  const depths = rings.map((_, j) => (look.joints === true && (j === 0 || j === last) ? 0.96 : 0));
  b.loft(spots, depths, { tint: tint(look.tint, look.seed), grain: (look.seed * 0.37) % 1 });
}

/** A tier of umbels: how many, where the first stands, and from the lip down each level's distance from the axis and radius. The upper two tiers' lips stand 0.594 and 0.45 out (DT563). */
interface Tier {
  readonly count: number;
  readonly turn: number;
  readonly levels: readonly Ring[];
}
const TIERS: readonly Tier[] = [
  { count: 4, turn: 0, levels: [[3.612, 0.262, 0.274], [3.606, 0.28, 0.3], [3.585, 0.287, 0.307], [3.56, 0.272, 0.3], [3.5, 0.222, 0.28], [3.43, 0.17, 0.262], [3.34, 0.112, 0.238], [3.2, 0.08, 0.22]] },
  { count: 4, turn: Math.PI / 4, levels: [[3.34, 0.248, 0.178], [3.333, 0.257, 0.192], [3.31, 0.258, 0.193], [3.26, 0.234, 0.183], [3.2, 0.203, 0.172], [3.12, 0.172, 0.165]] },
  { count: 8, turn: 0, levels: [[3.2, 0.264, 0.086], [3.194, 0.28, 0.104], [3.172, 0.284, 0.105], [3.14, 0.278, 0.088], [3.09, 0.27, 0.07]] },
  { count: 16, turn: Math.PI / 16, levels: [[3.112, 0.288, 0.046], [3.106, 0.297, 0.056], [3.088, 0.299, 0.055], [3.05, 0.293, 0.043], [3.0, 0.285, 0.03]] },
];
/** The rings of a capital from its top down: a pair a hair apart lays a lip's upper side out from the tier over it. */
const LEVELS = [3.612, 3.606, 3.585, 3.56, 3.5, 3.43, 3.3405, 3.34, 3.333, 3.31, 3.26, 3.2005, 3.2, 3.194, 3.172, 3.14, 3.1125, 3.112, 3.106, 3.088, 3.05, 3.005] as const;

/** Points round a capital. */
const SIDES = 96;

/** How far a tier stands out from the axis at `y` toward each of the points round it: the outline of its circles, or nothing over its lip and between circles that part. */
function reach({ count, turn, levels }: Tier, y: number): Float64Array {
  const out = new Float64Array(SIDES);
  const k = levels.findIndex(([at]) => at <= y);
  const [top, foot] = [levels[Math.max(0, k - 1)], levels[k < 0 ? levels.length - 1 : k]];
  if (!top || !foot || y > (levels[0]?.[0] ?? 0)) return out;
  const s = top[0] === foot[0] ? 0 : (top[0] - y) / (top[0] - foot[0]);
  const [d, r] = [top[1] + (foot[1] - top[1]) * s, top[2] + (foot[2] - top[2]) * s];
  const step = (2 * Math.PI) / count;
  for (let i = 0; i < SIDES; i++) {
    const t = (2 * Math.PI * i) / SIDES;
    const off = t - turn - step * Math.round((t - turn) / step);
    const inside = r * r - (d * Math.sin(off)) ** 2;
    out[i] = inside > 0 ? d * Math.cos(off) + Math.sqrt(inside) : 0;
  }
  return out;
}

/** One closed solid, its lips broken here and there. `outlines` are its four tiers', level by level. */
function capital(b: Stones, u: number, seed: number, outlines: readonly (readonly Float64Array[])[]): void {
  const spots = LEVELS.map((y, j) => Array.from({ length: SIDES }, (_, i) => {
    const t = (2 * Math.PI * i) / SIDES;
    const broken = Math.max(0, Math.sin(3 * t + seed * 5) * Math.sin(7 * t + seed * 11 + y * 9) - 0.25);
    let r = 0.262 + 0.05 * Math.min(1, (3.35 - y) / 0.3);
    for (const [k, tier] of TIERS.entries()) {
      const lip = (tier.levels[0]?.[0] ?? 0) - y;
      r = Math.max(r, (outlines[j]?.[k]?.[i] ?? 0) * (1 - (lip >= 0 && lip < 0.05 ? 0.16 * broken * (1 - lip / 0.05) : 0)));
    }
    return [u + r * Math.cos(t), y, COLUMN.v - r * Math.sin(t)] as const;
  }));
  const plain = (y: number, r: number): (readonly [number, number, number])[] => Array.from({ length: SIDES }, (_, i) => [u + r * Math.cos((2 * Math.PI * i) / SIDES), y, COLUMN.v - r * Math.sin((2 * Math.PI * i) / SIDES)] as const);
  const rings = [plain(3.6005, 0.262), ...spots, plain(2.998, 0.316), plain(2.972, 0.316), plain(2.96, 0.3), plain(2.952, 0.286)];
  b.loft(rings, [], { tint: tint('g', seed), grain: seed * 0.23 });
  const stem = { tint: 'g', seed } as const;
  for (let k = 0; k < 4; k++) {
    const axis = (k * Math.PI) / 2;
    // A stem rises between each two broad umbels, and one before the middle of each.
    turned(b, u, axis + Math.PI / 4, [[3.545, 0.421, 0.008], [3.5, 0.411, 0.017], [3.43, 0.377, 0.025], [3.36, 0.338, 0.031], [3.3, 0.32, 0.034]], 7, stem);
    turned(b, u, axis, [[3.52, 0.517, 0.006], [3.47, 0.472, 0.018], [3.41, 0.418, 0.022], [3.385, 0.387, 0.012]], 7, stem);
    // Under it two stems lean together and end in curls.
    for (const side of [1, -1] as const) curl(b, u, axis, side, stem);
  }
}

/** One of the curled stems under a broad umbel: from the third tier up and in toward the umbel's middle, where it rolls up on itself (interior-images.md #41). */
function curl(b: Stones, u: number, axis: number, side: 1 | -1, look: { readonly tint: string; readonly seed: number }): void {
  // Its way over the bell: across from the umbel's middle, up, out from the axis, and its half width.
  const way = [[0.152, 3.19, 0.318, 0.02], [0.148, 3.25, 0.334, 0.019], [0.128, 3.297, 0.352, 0.016], [0.096, 3.32, 0.366, 0.013], [0.062, 3.316, 0.374, 0.012]] as const;
  const at = (across: number, y: number, out: number): readonly [number, number, number] => {
    const [c, s] = [Math.cos(axis), Math.sin(axis)];
    const over = side * across;
    return [u + out * c - over * s, y, COLUMN.v - out * s - over * c];
  };
  const rings = way.map(([across, y, out, half], k) => {
    const [before, after] = [way[Math.max(0, k - 1)] ?? way[0], way[Math.min(way.length - 1, k + 1)] ?? way[0]];
    const [dx, dy] = [after[0] - before[0], after[1] - before[1]];
    const length = Math.hypot(dx, dy);
    // Five points round the stem, from its inner side over its front.
    return [0, 1, 2, 3, 4].map((i) => {
      const t = (2 * Math.PI * i) / 5;
      const [w, h] = [half * Math.cos(t), half * Math.sin(t)];
      return at(across - (dy / length) * w, y + (dx / length) * w, out + h);
    });
  });
  b.loft(rings, [], { tint: tint(look.tint, look.seed), grain: 0.41 }, side === 1);
  const disk = ([[0.402, 0.019], [0.396, 0.027], [0.34, 0.027]] as const).map(([out, r]) => Array.from({ length: 9 }, (_, i) => at(0.058 + r * Math.cos((2 * Math.PI * i) / 9), 3.293 + r * Math.sin((2 * Math.PI * i) / 9), out)));
  b.loft(disk, [], { tint: tint(look.tint, look.seed), grain: 0.41 }, side === -1);
}

/** A half-round roll standing up a jamb at `a`, with its middle `depth` behind the wall's plane. */
function roll(b: Stones, plane: Plane, a: number, [y0, y1]: readonly [number, number], radius: number, depth: number, key: string): void {
  const rings = ([[y1 - 0.001, 0.75], [y1 - 0.01, 1], [y0 + 0.01, 1], [y0 + 0.001, 0.75]] as const).map(([y, s]) => Array.from({ length: 10 }, (_, i) => {
    const t = (2 * Math.PI * i) / 10;
    return plane.place(a + radius * s * Math.cos(t), y, depth + radius * s * Math.sin(t));
  }));
  b.loft(rings, [0.96, 0, 0, 0.96], { tint: tint(key, a + y0), grain: 0.61 }, plane.mirror ?? false);
}

/** The jamb of the lost central doorway that stood against each shaft: a strip with a serpent and a bound roll, a sunk row of lotus cups, and a broken outer edge. */
function jamb(b: Stones, front: Plane): void {
  const y = [0, 0.47, 0.935, 1.385, 1.79, 2.13];
  const open: readonly Edge[] = ['joint', 'free', 'joint', 'free'];
  y.slice(0, -1).forEach((from, k) => {
    const to = y[k + 1] ?? from;
    // Two of the five end at the front of the shaft, so that no line up it lies in jamb and shaft for as long as a visitor is tall (src/model/closure.test.ts).
    const ends = k === 1 || k === 2;
    const look = { tint: tint('p', k + front.place(1, 0, 0)[0]) } as const;
    const depth = ends ? -COLUMN.v - radius(from) - FRONT_BATTER * to - 0.0005 : 0.3;
    b.block(front, stone(2.19, k === 4 ? 2.44 : 2.41, from, to), { ...look, depth, out: -0.075, edges: open, wear: 0.014 });
    if (!ends) return;
    // Behind their outer edge a wedge closes the corner to the shaft.
    const [inner, outer] = [2.334, 2.41];
    const shaft = (a: number, h: number): number => -COLUMN.v - Math.sqrt(radius(h) ** 2 - (a - COLUMN.south) ** 2) - FRONT_BATTER * h;
    const face = [[inner, from], [outer, from], [outer, to], [inner, to]] as const;
    const corners = front.mirror === true ? [face[1], face[0], face[3], face[2]] : face;
    b.solid([...corners.map(([a, h]) => front.place(a, h, depth - 0.014)), ...corners.map(([a, h]) => front.place(a, h, shaft(a, h)))], look);
  });
  // Their neighbours stop a hair short of them, for the same reason.
  const beside = 2.1888;
  b.block(front, stone(1.95, beside, 0, 0.22), { depth: 0.36, out: -0.07, tint: tint('p', 7), face: FACE.picked, edges: ['joint', 'joint', 'free', 'free'], wear: 0.02 });
  b.block(front, stone(2.035, beside, 0.22, 1.5), { depth: 0.34, out: -0.165, tint: tint('t', 8), edges: ['joint', 'seam', 'free', 'seam'] });
  [0.22, 0.6, 0.935, 1.5].slice(0, -1).forEach((from, k) => {
    b.block(front, stone(1.95, 2.035, from, [0.6, 0.935, 1.5][k] ?? from), { depth: 0.3, out: -0.08, tint: tint('p', k + 2), edges: open, wear: 0.016 });
    roll(b, front, 1.978, [from, [0.6, 0.935, 1.5][k] ?? from], 0.024, 0.084, 'p');
  });
  // The roll that framed the doorway, whole up to the fourth joint (interior-images.md #41).
  y.slice(0, 4).forEach((from, k) => { roll(b, front, 2.291, [from, y[k + 1] ?? from], 0.034, 0.083, 'p'); });
}

/** The north bay's screen: plain modern stone up to a small cornice, round the one old piece that is left of its carving. */
function screen(b: Stones): void {
  const fill = { tint: TINT.f, face: FACE.fill, wear: 0.007 } as const;
  b.block(FRONT, stone(4.462, 5.2, 0, 0.22), { ...fill, depth: 0.4, out: -0.07, edges: ['joint', 'free', 'free', 'joint'] });
  b.block(FRONT, stone(4.462, 5.06, 0.22, 0.952), { ...fill, depth: 0.3, out: -0.16 });
  b.block(FRONT, stone(4.462, 5.06, 0.952, 1.5), { ...fill, depth: 0.3, out: -0.16 });
  b.block(FRONT, stone(5.06, 5.128, 0.22, 1.5), { ...fill, depth: 0.3, out: -0.1, edges: ['joint', 'free', 'joint', 'free'] });
  b.block(FRONT, stone(5.128, 5.2, 0.22, 1.5), { ...fill, depth: 0.3, out: -0.2 });
  b.block(FRONT, [[4.65, 0.98], [4.8, 0.957], [5.0, 0.962], [5.07, 1.03], [5.075, 1.3], [4.9, 1.325], [4.7, 1.31], [4.635, 1.2]], { depth: 0.2, out: -0.135, tint: tint('p', 3), edges: new Array<Edge>(8).fill('torn') });
  const rolls: Point[] = [[-0.4, 1.5], [-0.125, 1.5], [-0.09, 1.512], [-0.08, 1.535], [-0.092, 1.56], [-0.115, 1.572], [-0.105, 1.6], [-0.058, 1.655], [-0.045, 1.685], [-0.075, 1.706], [-0.04, 1.715], [-0.022, 1.748], [-0.04, 1.78], [-0.4, 1.78]];
  b.run(FRONT, [{ a: 4.5, shape: rolls }, { a: 5.197, shape: rolls }], { ...fill, ends: ['torn', 'free'] });
}

export function addColumns(b: Stones): void {
  const outlines = LEVELS.map((y) => TIERS.map((tier) => reach(tier, y)));
  for (const [u, seed] of [[COLUMN.south, 1], [COLUMN.north, 2]] as const) {
    DRUMS.slice(0, -1).forEach((y0, k) => {
      const y1 = DRUMS[k + 1] ?? y0;
      const w = 0.011;
      const key = k > 3 && k < 6 ? 'b' : k === 3 ? 't' : 'p';
      turned(b, u, 0, [[y1 - 0.0006, 0, radius(y1) - w], [y1 - w * 0.35, 0, radius(y1) - w * 0.3], [y1 - w, 0, radius(y1)], [y0 + w, 0, radius(y0)], [y0 + w * 0.35, 0, radius(y0) - w * 0.3], [y0 + 0.0006, 0, radius(y0) - w]], 24, { tint: key, seed: seed * 3 + k, joints: true });
    });
    capital(b, u, seed, outlines);
    b.block(FRONT, stone(u - 0.2825, u + 0.2825, COLUMN.top + 0.002, 3.86), { depth: 0.56, out: -0.035, tint: tint('r', seed * 4), edges: ['free', 'free', 'joint', 'free'], wear: 0.014 });
  }
  jamb(b, FRONT);
  jamb(b, NORTH.front);
  screen(b);
  // The stub of a cornice against the south jamb, torn off (DT563), and the old end of the north screen's, each no wider than the strip under it.
  const torn: Edge[] = ['joint', 'torn', 'torn', 'torn'];
  b.block(FRONT, stone(1.925, 2.034, 1.5, 1.78), { depth: 0.36, out: -0.03, tint: tint('p', 6), edges: torn, wear: 0.02, boss: 0.02, rough: 0.02 });
  b.block(FRONT, stone(4.373, 4.5, 1.5, 1.785), { depth: 0.36, out: -0.04, tint: tint('p', 5), edges: torn, wear: 0.02, boss: 0.015, rough: 0.02 });
}
