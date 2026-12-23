/**
 * Coats of arms for the banners of the Arms and Armor Court and the Medieval Sculpture Hall, drawn from the ordinary charges of heraldry after what the
 * photographs show hanging there (docs/research/interior-images.md #77, #78, #104, #P8 and #72). Each is a list of flat patches laid one over the next in a
 * square 100 across: x runs from the wall out along the pole, y down the cloth. The drawing is this model's own.
 */
import type { P2 } from './armor-mesh.js';

export interface Patch {
  readonly colour: string;
  readonly ring: readonly P2[];
  /** A second colour laid over the patch in squares this wide, chequerwise. */
  readonly chequer?: { readonly colour: string; readonly cell: number };
}

const INK = '#17161c', WHITE = '#e9e6de', RED = '#b01c2a', YELLOW = '#f0cf2c', GOLD = '#dcaa32', NAVY = '#1f2350', BLUE = '#2a4a9c', PURPLE = '#5a3a8c', TEAL = '#1d7f72', SILVER = '#cfd3d6';

const poly = (colour: string, ...ring: P2[]): Patch => ({ colour, ring });
const field = (colour: string): Patch => poly(colour, [0, 0], [100, 0], [100, 100], [0, 100]);
const block = (colour: string, x0: number, y0: number, x1: number, y1: number): Patch => poly(colour, [x0, y0], [x1, y0], [x1, y1], [x0, y1]);
const round = (colour: string, x: number, y: number, rx: number, ry = rx, n = 20): Patch =>
  ({ colour, ring: Array.from({ length: n }, (_, k): P2 => [x + rx * Math.cos((2 * Math.PI * k) / n), y + ry * Math.sin((2 * Math.PI * k) / n)]) });

/** A star of `n` points. */
const star = (colour: string, x: number, y: number, r: number, inner: number, n: number, turn = 0): Patch => ({
  colour,
  ring: Array.from({ length: 2 * n }, (_, k): P2 => {
    const a = turn + (Math.PI * k) / n;
    const reach = k % 2 === 0 ? r : inner;
    return [x + reach * Math.sin(a), y - reach * Math.cos(a)];
  }),
});

type Joint = readonly [x: number, y: number, half: number];
const NOWHERE: Joint = [0, 0, 0];
/** A limb: a smooth band along its joints, round where it ends wide and pointed where it ends thin; `cuts` pieces between two joints. */
function band(cuts: number, colour: string, points: readonly Joint[]): Patch {
  const at = (i: number): Joint => points[Math.min(points.length - 1, Math.max(0, i))] ?? NOWHERE;
  const count = (points.length - 1) * cuts + 1;
  const spine = new Float64Array(3 * count);
  for (let i = 0; i < count; i += 1) {
    const k = Math.min(points.length - 2, Math.floor(i / cuts));
    const t = i / cuts - k;
    const p0 = at(k - 1), p1 = at(k), p2 = at(k + 1), p3 = at(k + 2);
    for (const c of [0, 1, 2] as const) {
      const [q0, q1, q2, q3] = [p0[c], p1[c], p2[c], p3[c]];
      spine[3 * i + c] = 0.5 * (2 * q1 + (q2 - q0) * t + (2 * q0 - 5 * q1 + 4 * q2 - q3) * t * t + (3 * q1 - q0 - 3 * q2 + q3) * t * t * t);
    }
  }
  const g = (i: number, c: number): number => spine[3 * Math.min(count - 1, Math.max(0, i)) + c] ?? 0;
  const left: P2[] = [], right: P2[] = [];
  let last = 0;
  for (let i = 0; i < count; i += 1) {
    const [x, y, r] = [g(i, 0), g(i, 1), Math.max(0.05, g(i, 2))];
    last = Math.atan2(g(i + 1, 1) - g(i - 1, 1), g(i + 1, 0) - g(i - 1, 0));
    const [dx, dy] = [r * Math.sin(last), r * Math.cos(last)];
    left.push([x + dx, y - dy]);
    right.push([x - dx, y + dy]);
  }
  const [ex, ey, er] = at(points.length - 1);
  if (er > 0.2) for (let i = 1; i < 5; i += 1) left.push([ex + er * Math.sin(last + (Math.PI * i) / 5), ey - er * Math.cos(last + (Math.PI * i) / 5)]);
  return { colour, ring: [...left, ...right.reverse()] };
}
const limb = (colour: string, ...points: Joint[]): Patch => band(4, colour, points);
/** The same in fewer pieces, for a small charge. */
const slip = (colour: string, ...points: Joint[]): Patch => band(2, colour, points);

/** `patches` turned by `angle`, scaled and moved. */
const moved = (patches: readonly Patch[], dx: number, dy: number, scale = 1, angle = 0): Patch[] => {
  const [c, s] = [scale * Math.cos(angle), scale * Math.sin(angle)];
  return patches.map((p) => ({ ...p, ring: p.ring.map(([x, y]): P2 => [dx + c * x - s * y, dy + s * x + c * y]) }));
};
/** `patches` cut to the square they are drawn in. */
const cut = (patches: readonly Patch[]): Patch[] => patches.map((p) => {
  if (p.ring.every(([x, y]) => x >= 0 && x <= 100 && y >= 0 && y <= 100)) return p;
  let ring: readonly P2[] = p.ring;
  for (const [axis, limit, side] of [[0, 0, 1], [0, 100, -1], [1, 0, 1], [1, 100, -1]] as const) {
    const inside = (q: P2): number => side * ((axis === 0 ? q[0] : q[1]) - limit);
    const from = ring;
    ring = from.flatMap((b, k): P2[] => {
      const a = from[(k + from.length - 1) % from.length] ?? b;
      const [ia, ib] = [inside(a), inside(b)];
      const t = ia / (ia - ib);
      const crossing: P2[] = ia >= 0 === ib >= 0 ? [] : [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]];
      return ib >= 0 ? [...crossing, b] : crossing;
    });
  }
  return { ...p, ring };
}).filter((p) => p.ring.length > 2);
const mirrored = (patches: readonly Patch[], x: number): Patch[] => patches.map((p) => ({ ...p, ring: p.ring.map(([a, b]): P2 => [2 * x - a, b]) }));

/** A paw with its toes spread toward the given points, each ending in a claw. */
function paw(body: string, claws: string, x: number, y: number, r: number, toes: readonly P2[]): Patch[] {
  return [
    ...toes.flatMap(([a, b]) => {
      const l = Math.hypot(a - x, b - y) || 1;
      const [ux, uy] = [(a - x) / l, (b - y) / l];
      return [slip(claws, [a - ux, b - uy, 1.3], [a + 2.2 * ux + 0.8 * uy, b + 2.2 * uy - 0.8 * ux, 0.7], [a + 3.8 * ux + 2.2 * uy, b + 3.8 * uy - 2.2 * ux, 0.05]), slip(body, [x, y, r * 0.6], [a, b, 1.7])];
    }),
    round(body, x, y, r),
  ];
}

/** A lion rampant facing out from the wall. */
function lion(body: string, claws: string, eye: string): Patch[] {
  const tuft = (...ring: P2[]): Patch => poly(body, ...ring);
  return [
    limb(body, [40, 64, 2.4], [29, 66, 2.2], [21, 60, 2.2], [20, 51, 2.8], [25, 42, 4.6], [28, 33, 4.4], [24, 25, 3], [17, 18, 2.2], [17, 9, 2.6], [24, 4.5, 3.4], [31, 8, 3.8], [31, 15, 3], [27, 18, 0.1]),
    tuft([23, 47], [12, 40], [22, 41]), tuft([23, 42], [10, 33], [24, 35]), tuft([25, 36], [13, 26], [27, 29]), tuft([28, 13], [24, 19], [33, 12]),
    // Hind legs, the far one striding out along the pole.
    limb(body, [48, 58, 9], [59, 64, 9.4], [69, 69, 7.4], [74, 75, 5.2], [71, 82, 4.3], [75, 88, 4], [84, 90, 3.8]),
    tuft([63, 74], [60, 81], [69, 77]), tuft([66, 78], [63, 86], [71, 82]), tuft([60, 58], [68, 57], [68, 63]),
    ...paw(body, claws, 84, 89.5, 3.9, [[91, 86], [92.5, 90], [90, 93.5]]),
    limb(body, [45, 60, 10], [38, 70, 9], [30, 76, 7.2], [26, 83, 5.4], [25, 89, 4.4], [31, 93.5, 3.6], [36, 93.5, 3.4]),
    tuft([26, 70], [16, 72], [23, 77]), tuft([22, 77], [13, 82], [21, 84]), tuft([21, 83], [14, 90], [22, 90]),
    ...paw(body, claws, 35.5, 93.2, 3.6, [[42, 90.5], [43, 94], [40.5, 97]]),
    // The body, the forelegs, and the maned head over them.
    limb(body, [57, 28, 10], [56, 38, 11], [52, 48, 8], [47, 57, 8.6], [45, 63, 10]),
    limb(body, [59, 39, 7.4], [70, 44, 5.4], [80, 43, 4.1], [87, 41, 3.8]),
    tuft([69, 47], [72, 54], [76, 46]), tuft([76, 46], [79, 52], [82, 45]),
    ...paw(body, claws, 88.5, 40.5, 4, [[89, 34], [94.8, 37], [95, 42.5]]),
    limb(body, [59, 34, 7.4], [70, 33, 5.8], [79, 27, 4.7], [84.5, 18, 4], [86, 11, 3.8]),
    tuft([76, 32], [84, 33], [81, 26]), tuft([82, 26], [89.5, 25], [85.5, 19]),
    ...paw(body, claws, 86.5, 9.5, 4, [[80.5, 5.5], [86.5, 2.8], [92.2, 5.5]]),
    tuft([53, 11], [50, 5], [47, 11], [41, 9], [43, 15], [36, 15.5], [40, 20.5], [33, 23], [39, 27], [32, 31], [39, 33.5], [33, 39], [41, 40], [38, 47], [47, 45], [56, 44], [62, 37], [62, 30], [58.5, 26], [65, 27.5], [68.5, 25], [62, 22.5], [69.5, 20.5], [71.5, 16.5], [67, 14], [62, 11], [57, 9]),
    limb(claws, [63.5, 23.4, 0.9], [69, 23.8, 1.3], [74.5, 21.6, 1.5], [76.5, 17, 1.2], [74, 15, 0.1]),
    round(eye, 60.8, 15.8, 1.7), round(INK, 61.2, 15.9, 0.8),
  ];
}

/** An eagle displayed. */
function eagle(body: string, limbs: string): Patch[] {
  const half = [
    limb(body, [54, 33, 5], [63, 27, 4.4], [73, 18, 4], [82, 8, 3.6], [89, 8, 3.4], [90, 14, 2], [87, 16, 0.1]),
    ...([[60, 30, 59, 56], [66.5, 25, 67, 62], [73, 19, 75, 63], [79, 13, 83, 59], [85, 10, 90, 50]] as const).map(([x0, y0, x1, y1]) => limb(body, [x0, y0, 2.6], [(x0 + x1) / 2 + 1, (y0 + y1) / 2, 2.9], [x1, y1, 2.5])),
    limb(limbs, [55, 60, 3], [64, 67, 2.4], [70, 73, 2]),
    limb(limbs, [70, 73, 1.7], [77, 70, 1.2], [80, 72, 0.1]), limb(limbs, [70, 73, 1.7], [77, 77, 1.2], [80, 81, 0.1]), limb(limbs, [70, 73, 1.7], [69, 80, 1.2], [71, 84, 0.1]),
  ];
  return [
    ...half, ...mirrored(half, 50),
    limb(body, [50, 28, 5], [50, 42, 9], [50, 56, 8], [50, 66, 4.6]),
    ...[-14, -7, 0, 7, 14].map((a) => limb(body, [50 + a * 0.2, 64, 2.6], [50 + a * 0.7, 78, 3], [50 + a, 91 - Math.abs(a) * 0.35, 1.6])),
    limb(body, [50, 32, 5.4], [47.5, 23, 4.2], [51, 14, 4.6]),
    limb(limbs, [54, 12.5, 2.6], [60, 13.5, 1.8], [61.5, 18, 0.1]), round(INK, 52, 12.5, 1),
  ];
}

const sword = (x: number): Patch[] => [
  poly(SILVER, [x - 2.7, 63], [x - 2.1, 18], [x, 8], [x + 2.1, 18], [x + 2.7, 63]), poly('#8f979d', [x - 0.35, 62], [x - 0.2, 16], [x + 0.2, 16], [x + 0.35, 62]),
  limb(GOLD, [x - 8.5, 61.5, 1.9], [x, 64, 1.7], [x + 8.5, 61.5, 1.9]), block('#27356f', x - 1.7, 65.4, x + 1.7, 78), round(GOLD, x, 81, 3.9),
];
const crown = (x: number, y: number): Patch[] => [
  poly(GOLD, [x - 13, y + 8], [x - 14.5, y - 5], [x - 8, y + 1], [x, y - 7], [x + 8, y + 1], [x + 14.5, y - 5], [x + 13, y + 8]),
  ...[-14.5, 0, 14.5].flatMap((d) => [round(GOLD, x + d, y - (d === 0 ? 9 : 7), 2.6), round(GOLD, x + d - 2.6, y - (d === 0 ? 6.4 : 4.6), 1.8), round(GOLD, x + d + 2.6, y - (d === 0 ? 6.4 : 4.6), 1.8)]),
  ...[-7.5, 7.5].map((d) => round(WHITE, x + d, y - 1.6, 1.7)),
  block('#a87a1e', x - 13, y + 2.6, x + 13, y + 3.4), ...[-9, 0, 9].map((d, k) => round(k === 1 ? '#2c8a5a' : RED, x + d, y + 5.7, 1.9, 1.5)),
];
const key = (x: number): Patch[] => [
  block(SILVER, x - 1.5, 14, x + 1.5, 70), block(SILVER, x + 1, 12, x + 15, 30), block(NAVY, x + 7, 12, x + 9, 18), block(NAVY, x + 7, 24, x + 9, 30), block(NAVY, x + 10, 20, x + 15, 22), block(NAVY, x + 3.5, 18.5, x + 6, 23.5),
  star(SILVER, x, 80, 13, 6.4, 4), star(NAVY, x, 80, 8.4, 3.8, 4), round(SILVER, x, 66.5, 2.6),
];
const CROSSLET = [
  block(YELLOW, -0.75, -4.6, 0.75, 4.6), block(YELLOW, -4.6, -0.75, 4.6, 0.75), block(YELLOW, -1.9, -3.5, 1.9, -2.3), block(YELLOW, -1.9, 2.3, 1.9, 3.5), block(YELLOW, -3.5, -1.9, -2.3, 1.9), block(YELLOW, 2.3, -1.9, 3.5, 1.9),
];
const LILY = [
  slip(GOLD, [0, -8, 0.05], [0, -4, 2.2], [0, 1.4, 1.1]), slip(GOLD, [1, 1.5, 0.8], [3.2, -2.4, 1.5], [6, -3.2, 1.5], [6.6, -0.4, 0.8], [5.4, 0.6, 0.05]),
  slip(GOLD, [-1, 1.5, 0.8], [-3.2, -2.4, 1.5], [-6, -3.2, 1.5], [-6.6, -0.4, 0.8], [-5.4, 0.6, 0.05]), block(GOLD, -3.2, 1, 3.2, 2.5), slip(GOLD, [0, 2, 1.2], [0, 5, 1.1], [0, 7.6, 0.05]),
  slip(GOLD, [0.6, 2.4, 0.8], [2.4, 5.4, 0.05]), slip(GOLD, [-0.6, 2.4, 0.8], [-2.4, 5.4, 0.05]),
];
const ermine = (x: number, y: number): Patch[] => [
  poly(INK, [x, y - 3], [x + 1.1, y + 1], [x + 3, y + 5], [x + 0.9, y + 3.6], [x, y + 6.4], [x - 0.9, y + 3.6], [x - 3, y + 5], [x - 1.1, y + 1]),
  round(INK, x, y - 5.6, 0.95, 0.95, 8), round(INK, x - 2, y - 3.6, 0.95, 0.95, 8), round(INK, x + 2, y - 3.6, 0.95, 0.95, 8),
];
/** Bends rising outward, `w` wide, one every `pitch`. */
const bends = (colour: string, w: number, first: number, pitch: number, count: number): Patch[] =>
  Array.from({ length: count }, (_, k) => first + pitch * k).map((y) => poly(colour, [0, y], [100, y - 100], [100, y - 100 + w], [0, y + w]));
/** `charge` at staggered places over the cloth. */
const scattered = (columns: number, rows: number, charge: readonly Patch[], scale: number): Patch[] =>
  Array.from({ length: rows }, (_, j) => Array.from({ length: columns }, (_n, i) => moved(charge, ((i + (j % 2 === 0 ? 0.25 : 0.75)) * 100) / columns, ((j + 0.5) * 100) / rows, scale))).flat(2);
const wavySun = (x: number, y: number): Patch[] => [
  ...Array.from({ length: 16 }, (_, k) => moved([limb(NAVY, [0, -10, 3.4], [k % 2 === 0 ? 2.4 : 0, -19, 2.4], [k % 2 === 0 ? -2 : 0, -27, 1.6], [k % 2 === 0 ? 1.6 : 0, k % 2 === 0 ? -36 : -33, 0.05])], x, y, 1, (Math.PI * k) / 8)).flat(),
  round(NAVY, x, y, 13), round('#33408a', x, y, 9.5),
];
const chequered = (a: string, b: string, cell: number): Patch => ({ ...field(a), chequer: { colour: b, cell } });

// The hall's two are flags turned a quarter: what is up on a flag points out from the wall (#72). Their dyes are brighter than the court's.
const [AZURE, OR, GULES] = ['#2a5fa8', '#e9d95a', '#c42a32'];
const upright = (patches: readonly Patch[], x: number, y: number, size: number): Patch[] => moved(patches, x + size, y, size / 100, Math.PI / 2);
/** `patches`, drawn in a square, set into one `size` wide with its corner at (x, y). */
const set = (patches: readonly Patch[], x: number, y: number, size: number): Patch[] => moved(cut(patches), x, y, size / 100);
/** France and Burgundy: lilies on blue in a border of red and white by turns. */
const france = (): Patch[] => {
  const n = 7;
  const step = 100 / n;
  const rim = Array.from({ length: n * n }, (_, k) => [k % n, Math.floor(k / n)] as const).filter(([i, j]) => (i % (n - 1) === 0 || j % (n - 1) === 0) && (i + j) % 2 === 0);
  const lily = moved(LILY.map((p) => ({ ...p, colour: OR })), 0, 0, 1, Math.PI / 2);
  return [field(GULES), ...rim.map(([i, j]) => block(WHITE, i * step, j * step, (i + 1) * step, (j + 1) * step)), ...set([field(AZURE), ...scattered(3, 4, lily, 1.5)], step, step, 100 - 2 * step)];
};
/** Old Burgundy: bends of gold and blue in a red border. */
const burgundy = (): Patch[] => [field(GULES), ...set([field(OR), ...bends(AZURE, 33, 5, 66, 4)], 12, 12, 76)];
const flanders = (colour: string): Patch[] => [field(OR), ...upright(lion(colour, colour, OR), 5, 5, 90)];
/** Bavaria's lozenges: every other one of a slanted net, whose cells run (26, 14) along and (5, 31) down. */
const bavaria = (): Patch[] => {
  const at = (u: number, v: number): P2 => [26 * u + 5 * v, 14 * u + 31 * v];
  const cells = Array.from({ length: 36 }, (_, k) => [(k % 6) - 1, Math.floor(k / 6) - 2] as const).filter(([u, v]) => (u + v) % 2 === 0);
  return [field(WHITE), ...cells.map(([u, v]) => poly(AZURE, at(u, v), at(u + 1, v), at(u + 1, v + 1), at(u, v + 1)))];
};
/** A shield laid over the middle: Flanders. */
const shield = (): Patch[] => [poly(OR, [35, 34], [65, 34], [65, 60], [60, 67], [50, 70], [40, 67], [35, 60]), ...upright(lion(INK, INK, OR), 37, 37, 26)];

/** The west wall's seven from the south, the east wall's seven, and the hall's two. */
const DRAWN: readonly (() => readonly Patch[])[] = [
  () => [field(BLUE), ...scattered(4, 5, LILY, 1.2)],
  () => [field(RED), ...sword(24), ...sword(50), ...sword(76)],
  () => [field(INK), block(YELLOW, 50, 0, 100, 100), ...lion(TEAL, '#a3262c', YELLOW)],
  () => [field(WHITE), ...bends(RED, 23, 6, 47, 4), ...([[60, 22], [42, 41], [24, 60], [88, 40], [70, 58], [52, 76], [80, 90], [10, 24]] as const).flatMap(([x, y]) => ermine(x, y))],
  () => [field(PURPLE), ...eagle(YELLOW, '#2f62b4')],
  () => [field(WHITE), ...bends(RED, 21, 12, 44, 4)],
  () => [chequered(WHITE, '#1a1c30', 12.5), limb(RED, [22, 62, 3], [44, 74, 5.4], [70, 70, 5.4], [90, 52, 3.4]), limb(YELLOW, [22, 62, 3], [15, 56, 2.4], [10, 58, 0.1]), limb(YELLOW, [90, 52, 3.4], [94, 44, 2.6], [90, 40, 0.1]),
    limb(RED, [60, 26, 3], [74, 22, 4.6], [92, 28, 3.2]), limb(YELLOW, [60, 26, 3], [52, 25, 2.2], [48, 20, 0.1])],
  () => [field(NAVY), ...crown(28, 28), ...crown(72, 28), ...crown(50, 70)],
  () => [field(NAVY), ...key(24), ...key(64)],
  () => [field(INK), block(WHITE, 50, 0, 100, 50), star(INK, 75, 25, 18, 6, 8), star(WHITE, 25, 25, 18, 6, 8), star(WHITE, 50, 74, 18, 6, 8)],
  () => [field(WHITE), ...lion(INK, INK, WHITE).map((p, k, all): Patch => (p.colour === INK && k < all.length - 1 && p.ring.length > 2 && k !== all.length - 3 ? { ...p, chequer: { colour: RED, cell: 9 } } : k === all.length - 3 ? { ...p, colour: '#2c8f6d' } : p))],
  () => [field(WHITE), ...bends(RED, 21, 26, 44, 4), ...wavySun(50, 50)],
  () => [field(PURPLE), ...scattered(5, 7, CROSSLET, 1.25)],
  () => [field(YELLOW), ...[25, 50, 75].map((x) => round('#3a3a38', x, 19, 4)), ...[25, 50, 75].map((x) => round(YELLOW, x, 19, 2.4)),
    poly(RED, [14, 24], [86, 24], [86, 44], [14, 44]), ...[26, 50, 74].map((x) => limb(RED, [x, 40, 11], [x, 60, 8], [x, 74, 9.5]))],
  () => [...set(burgundy(), 0, 0, 50), ...set(france(), 50, 0, 50), ...set(france(), 0, 50, 50), ...set(burgundy(), 50, 50, 50), ...shield()],
  () => [...set(burgundy(), 0, 0, 50), ...set(france(), 50, 0, 50), ...set(bavaria(), 50, 50, 50), ...set(flanders(GULES), 0, 50, 25), ...set(flanders(INK), 25, 50, 25), ...set(flanders(INK), 0, 75, 25), ...set(flanders(GULES), 25, 75, 25), ...shield()],
];
export const COATS: readonly (() => readonly Patch[])[] = DRAWN.map((draw) => () => cut(draw()));
