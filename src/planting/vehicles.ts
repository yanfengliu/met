/**
 * The avenue's vehicles, each one mesh in ./coat.ts's faces, about 700 to 1,300 triangles: a saloon, a tall estate, a yellow cab of each, a delivery van and a
 * city bus. Origin on the road under the middle; the front looks along +X. Sizes are those of the common makes (a Camry 4.9 × 1.84 × 1.45 m, a Suburban
 * 5.7 × 2.06 × 1.9 m, a 40 ft bus 12.2 × 2.6 × 3.2 m), shapes are plain and carry no badge.
 */
import { Matrix4 } from 'three';

import type { Arrays } from './arrays.js';
import { CoatBuilder, FINISH, coat } from './coat.js';
import type { Coat, P3 } from './coat.js';
import { write } from './letters.js';

const PAINT = coat(1, 1, 1, FINISH.paint);
const GLASS = coat(0.012, 0.015, 0.017, FINISH.glass);
const TYRE = coat(0.018, 0.018, 0.019);
const DARK = coat(0.022, 0.023, 0.025);
const RIM = coat(0.5, 0.51, 0.52, FINISH.metal);
const LAMP = coat(0.72, 0.75, 0.78, FINISH.glass);
/** A headlamp's cover, over its two bright lenses. */
const CLEAR = coat(0.2, 0.21, 0.22, FINISH.glass);
const TAIL = coat(0.34, 0.012, 0.012, FINISH.glass);
const PLATE = coat(0.6, 0.55, 0.32);

/** One slice across a car: its place along it, half its width at the door's bulge, the sill's level, the belt line's, and the roof's or bonnet's. */
type Slice = readonly [x: number, half: number, sill: number, belt: number, roof: number];

interface CarShape {
  readonly slices: readonly Slice[];
  /** The slices the side windows run between, the rear screen's and the windscreen's spans among them. */
  readonly cabin: readonly [rearFoot: number, rearTop: number, frontTop: number, frontFoot: number];
  /** Where pillars part the side glass, by slice. */
  readonly pillars: readonly number[];
  readonly wheels: readonly [rear: number, front: number];
  readonly radius: number;
}

const SALOON: CarShape = {
  slices: [
    [-2.44, 0.7, 0.36, 0.9, 0.93], [-2.36, 0.83, 0.27, 0.99, 1.03], [-1.98, 0.9, 0.22, 1.01, 1.08], [-1.66, 0.915, 0.2, 1.01, 1.1], [-0.92, 0.92, 0.19, 1.0, 1.41], [-0.42, 0.92, 0.19, 0.99, 1.455], [-0.36, 0.92, 0.19, 0.99, 1.456],
    [0.18, 0.92, 0.19, 0.97, 1.43], [0.42, 0.92, 0.19, 0.965, 1.39], [1.18, 0.915, 0.2, 0.94, 1.0], [1.8, 0.9, 0.21, 0.88, 0.93], [2.24, 0.84, 0.22, 0.77, 0.84], [2.42, 0.71, 0.26, 0.65, 0.71],
  ],
  cabin: [3, 4, 8, 9], pillars: [5], wheels: [-1.42, 1.42], radius: 0.335,
};

const ESTATE: CarShape = {
  slices: [
    [-2.6, 0.84, 0.44, 1.05, 1.12], [-2.54, 0.94, 0.36, 1.14, 1.5], [-2.36, 0.985, 0.3, 1.16, 1.8], [-1.7, 0.995, 0.27, 1.16, 1.86], [-1.62, 0.995, 0.27, 1.16, 1.862], [-0.66, 1.0, 0.26, 1.15, 1.875], [-0.58, 1.0, 0.26, 1.15, 1.875],
    [0.34, 1.0, 0.26, 1.14, 1.84], [0.5, 1.0, 0.26, 1.14, 1.8], [1.16, 0.995, 0.27, 1.12, 1.2], [1.95, 0.98, 0.29, 1.08, 1.15], [2.42, 0.93, 0.31, 1.0, 1.08], [2.58, 0.83, 0.35, 0.9, 0.98],
  ],
  cabin: [1, 2, 8, 9], pillars: [3, 5], wheels: [-1.52, 1.52], radius: 0.39,
};

/** A wheel at the origin, its outer face at +Z: a tyre, the rim's bright lip, and five pairs of spokes from the hub before a dark dish. */
function wheel(b: CoatBuilder, r: number, wide: number): void {
  const n = 15;
  const at = (k: number, q: number, z: number): P3 => [q * Math.cos((2 * Math.PI * k) / n), q * Math.sin((2 * Math.PI * k) / n), z];
  for (let k = 0; k < n; k += 1) {
    b.face([at(k, r, -wide), at(k + 1, r, -wide), at(k + 1, r, -0.02), at(k, r, -0.02)], TYRE);
    b.face([at(k, r, -0.02), at(k + 1, r, -0.02), at(k + 1, r * 0.67, 0), at(k, r * 0.67, 0)], TYRE);
    b.face([at(k, r * 0.61, -0.026), at(k, r * 0.67, 0), at(k + 1, r * 0.67, 0), at(k + 1, r * 0.61, -0.026)], RIM);
  }
  b.face(Array.from({ length: n }, (_, k) => at(k, r * 0.62, -0.027)), DARK);
  for (let k = 0; k < 10; k += 1) {
    // Two spokes leave the hub side by side and part toward the rim.
    const [turn, way] = [(2 * Math.PI * Math.floor(k / 2)) / 5 + Math.PI / 2, k % 2 === 0 ? 1 : -1];
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const point = (out: number, side: number, z: number): P3 => [r * (out * c - side * s), r * (out * s + side * c), z];
    const [inner, outer] = [way > 0 ? 0.015 : -0.085, way > 0 ? 0.1 : -0.155];
    b.face([point(0.08, inner, -0.006), point(0.62, outer, -0.02), point(0.62, outer + 0.055, -0.02), point(0.08, inner + 0.07, -0.006)], RIM);
  }
  b.face(Array.from({ length: 5 }, (_, k) => at(3 * k, r * 0.14, -0.004)), RIM);
  // The side toward the car's middle, seen under the car from the road's other side.
  b.face(Array.from({ length: 5 }, (_, k) => at(n - 3 * k, r, -wide)), DARK);
}

/** The wheels of a van or a bus, whose sides are flat: each stands a little out of a dark arch. `axles` are places along it, each with half the width there. */
function wheels(b: CoatBuilder, axles: readonly (readonly [x: number, half: number])[], r: number, foot: number): void {
  const reach = 1.26 * r;
  for (const s of [-1, 1]) {
    for (const [x, half] of axles) {
      const arch: P3[] = Array.from({ length: 13 }, (_, k): P3 => [x + reach * Math.cos((Math.PI * k) / 12), Math.max(foot, r + reach * Math.sin((Math.PI * k) / 12)), s * (half + 0.006)]);
      b.face(s > 0 ? arch : [...arch].reverse(), DARK);
      const keep = b.at;
      b.at = keep.clone().multiply(new Matrix4().makeTranslation(x, r, s * (half + 0.045))).multiply(s > 0 ? new Matrix4() : new Matrix4().makeRotationY(Math.PI));
      wheel(b, r, 0.3);
      b.at = keep;
    }
  }
}

/** The slice at x, straight between its neighbours. */
function sliceAt(slices: readonly Slice[], x: number): Slice {
  const k = Math.min(slices.length - 1, Math.max(1, slices.findIndex((s) => s[0] >= x)));
  const [a, b] = [slices[k - 1] ?? [x, 1, 0, 1, 1], slices[k] ?? [x, 1, 0, 1, 1]];
  const t = (x - a[0]) / (b[0] - a[0] || 1);
  const mix = (i: 1 | 2 | 3 | 4): number => a[i] + (b[i] - a[i]) * t;
  return [x, mix(1), mix(2), mix(3), mix(4)];
}
/** The side of the body from the sill to the belt line, `off` metres out of its skin. */
const flank = ([x, half, sill, belt]: Slice, off = 0): P3[] => [[x, sill, half * 0.93 + off], [x, sill + 0.14, half * 0.985 + off], [x, (sill + belt) / 2 + 0.08, half + off], [x, belt - 0.05, half * 0.985 + off], [x, belt, half * 0.95 + off]];

/** The flank's skin at x and height y, `off` metres out of it. */
function onFlank(slices: readonly Slice[], x: number, y: number, off: number): P3 {
  const row = flank(sliceAt(slices, x), off);
  const k = Math.max(1, row.findIndex((p, n) => p[1] >= y || n === row.length - 1));
  const [[, y0, z0], [, y1, z1]] = [row[k - 1] ?? [x, 0, 1], row[k] ?? [x, 1, 1]];
  return [x, y, z0 + (z1 - z0) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0 || 1)))];
}

/** A flat face turned to look along X the way `way` says. */
function endFace(b: CoatBuilder, points: readonly P3[], way: number, c: Coat): void {
  const [[, y0, z0], [, y1, z1], [, y2, z2]] = [points[0] ?? [0, 0, 0], points[1] ?? [0, 0, 0], points[2] ?? [0, 0, 0]];
  b.face(((y1 - y0) * (z2 - z0) - (z1 - z0) * (y2 - y0)) * way > 0 ? points : [...points].reverse(), c);
}

/**
 * A pair of lamps wrapped round the corners at one end of a body: across its face from `inner` metres off the middle, round the edge, and back along the
 * flank to a narrow tip at x = `tip`. `lenses` are bright squares in the part that faces out.
 */
function lamps(b: CoatBuilder, slices: readonly Slice[], way: 1 | -1, inner: number, tip: number, cover: Coat, lenses: Coat | null): void {
  const [end, bend] = way > 0 ? [slices[slices.length - 1], slices[slices.length - 2]] : [slices[0], slices[1]];
  if (end === undefined || bend === undefined) return;
  const face = end[0] + way * 0.007;
  const [low, high] = [end[3] - 0.165, end[3] - 0.052];
  const [tipLow, tipHigh] = [sliceAt(slices, tip)[3] - 0.12, sliceAt(slices, tip)[3] - 0.075];
  const part = (bend[0] - end[0]) / (tip - end[0]);
  const line = (from: number, to: number, y0: number): P3[] => [[face, y0, inner], [face, from, onFlank(slices, end[0], from, 0.007)[2]], onFlank(slices, bend[0], from + (to - from) * part, 0.007), onFlank(slices, tip, to, 0.007)];
  const [under, over] = [line(low, tipLow, low + 0.02), line(high, tipHigh, high)];
  const wide = (under[1]?.[2] ?? inner) - inner;
  for (const s of [-1, 1]) {
    const pair = (way * s > 0 ? [over, under] : [under, over]).map((row) => row.map(([x, y, z]): P3 => [x, y, s * z]));
    b.skin(pair, () => cover);
    if (lenses === null) continue;
    for (const [from, to] of [[0.14, 0.46], [0.56, 0.9]] as const) {
      endFace(b, ([[from, 0.24], [to, 0.2], [to, 0.82], [from, 0.82]] as const).map(([u, v]): P3 => [face + way * 0.004, low + (high - low) * v, s * (inner + wide * u)]), way, lenses);
    }
  }
}

/** The body as a skin from sill to sill over the roof, arches cut by dark discs, with lamps, plates and a floor. */
function car(b: CoatBuilder, shape: CarShape, trim: Coat): void {
  const { slices, cabin, pillars, wheels, radius } = shape;
  const [rearFoot, rearTop, frontTop, frontFoot] = cabin;
  const inCabin = (j: number): boolean => j >= rearFoot && j < frontFoot;
  const rows = slices.map(([x, half, sill, belt, roof], j): P3[] => {
    const glassy = j > rearFoot && j < frontFoot;
    const lean = glassy ? half * 0.8 : half * 0.86;
    const side: P3[] = [...flank([x, half, sill, belt, roof]), [x, belt + (roof - belt) * 0.12, half * 0.93], [x, roof - (roof - belt) * 0.16, glassy ? lean * 0.985 : lean], [x, roof - 0.012, lean * 0.86], [x, roof, lean * 0.4]];
    return [...side, ...[...side].reverse().map(([a, y, z]): P3 => [a, y, -z])];
  });
  const last = (rows[0]?.length ?? 0) - 2;
  b.skin([...rows].reverse(), (i, back) => {
    const j = rows.length - 2 - back;
    const k = Math.min(i, last - i);
    if (k === 0) return trim;
    if (k === 5 && inCabin(j) && !pillars.includes(j)) return GLASS;
    // The screens fill the roof line's slope between their foot and their top, inside the pillars.
    if (k >= 7 && ((j >= rearFoot && j < rearTop) || (j >= frontTop && j < frontFoot))) return GLASS;
    return PAINT;
  });
  const cap = (row: readonly P3[], front: boolean): void => {
    const loop = front ? [...row].reverse() : [...row];
    b.face(loop, PAINT);
  };
  cap(rows[0] ?? [], false);
  cap(rows[rows.length - 1] ?? [], true);
  const [tailX, tailW, tailSill] = slices[1] ?? [0, 1, 0];
  const [noseX, noseW, noseSill] = slices[slices.length - 2] ?? [0, 1, 0];
  const endBack = slices[0]?.[0] ?? tailX;
  const endFront = slices[slices.length - 1]?.[0] ?? noseX;
  b.face([[endBack + 0.1, tailSill + 0.02, -tailW * 0.9], [endFront - 0.1, noseSill + 0.02, -noseW * 0.9], [endFront - 0.1, noseSill + 0.02, noseW * 0.9], [endBack + 0.1, tailSill + 0.02, tailW * 0.9]], DARK);
  for (const s of [-1, 1]) {
    const put = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: Coat): void => {
      b.box(Math.min(x0, x1), y0, Math.min(s * z0, s * z1), Math.max(x0, x1), y1, Math.max(s * z0, s * z1), c);
    };
    // Mirrors.
    const [mx = 0, mw = 1, , mb = 1] = slices[frontTop] ?? [];
    put(mx + 0.28, mx + 0.42, mb + 0.0, mb + 0.16, mw * 0.95, mw * 0.95 + 0.2, PAINT);
    // The gaps round the doors, and their handles.
    const [first = 0, last_ = 0] = [slices[frontFoot]?.[0], slices[rearFoot]?.[0]];
    const middles = pillars.map((k) => ((slices[k]?.[0] ?? 0) + (slices[k + 1]?.[0] ?? 0)) / 2);
    for (const x of [first - 0.16, ...middles, Math.max(last_ + 0.34, wheels[0] + radius * 1.34)]) {
      const pair = [flank(sliceAt(slices, x), 0.003), flank(sliceAt(slices, x + 0.014), 0.003)].map((row) => (s > 0 ? row : row.map(([a, y, z]): P3 => [a, y, -z])));
      b.skin(s > 0 ? [...pair].reverse() : pair, () => DARK);
    }
    for (const x of [...middles, wheels[0] + radius * 1.34].filter((m) => m > -1.4)) {
      const [, half, , belt] = sliceAt(slices, x + 0.16);
      put(x + 0.07, x + 0.27, belt - 0.14, belt - 0.11, half * 0.96, half * 0.985 + 0.028, trim === DARK ? PAINT : trim);
    }
    for (const w of wheels) {
      const half = shape.slices.reduce((best, slice) => (Math.abs(slice[0] - w) < Math.abs(best[0] - w) ? slice : best))[1];
      const arch: P3[] = Array.from({ length: 17 }, (_, k): P3 => [w + 1.15 * radius * Math.cos((Math.PI * (k - 1.5)) / 13), radius + 1.15 * radius * Math.sin((Math.PI * (k - 1.5)) / 13), s * (half * 0.985 + 0.012)]).filter((q) => q[1] > 0.19);
      b.face(s > 0 ? arch : [...arch].reverse(), DARK);
      const keep = b.at;
      b.at = keep.clone().multiply(new Matrix4().makeTranslation(w, radius, s * (half * 0.985 + 0.05))).multiply(s > 0 ? new Matrix4() : new Matrix4().makeRotationY(Math.PI));
      wheel(b, radius, 0.22);
      b.at = keep;
    }
  }
  const [, frontW, frontSill, frontBelt] = slices[slices.length - 1] ?? [0, 1, 0, 1];
  const [, backW, backSill, backBelt] = slices[0] ?? [0, 1, 0, 1];
  lamps(b, slices, 1, frontW * 0.56, noseX - 0.16, CLEAR, LAMP);
  lamps(b, slices, -1, backW * 0.62, tailX + 0.22, TAIL, null);
  // Between the lamps the grille, under it the bumper with the plate, and the dark intake; behind, the lid's gap, the plate and the bumper's foot.
  const panel = (way: 1 | -1, y0: number, y1: number, low: number, high: number, c: Coat, off = 0.005): void => {
    endFace(b, [[(way > 0 ? endFront : endBack) + way * off, y0, -low], [(way > 0 ? endFront : endBack) + way * off, y0, low], [(way > 0 ? endFront : endBack) + way * off, y1, high], [(way > 0 ? endFront : endBack) + way * off, y1, -high]], way, c);
  };
  panel(1, frontBelt - 0.13, frontBelt - 0.02, frontW * 0.47, frontW * 0.53, DARK);
  panel(1, frontSill + 0.02, frontSill + 0.1, frontW * 0.8, frontW * 0.72, DARK);
  panel(1, frontSill + 0.12, frontSill + 0.23, 0.16, 0.16, PLATE, 0.012);
  panel(-1, backSill + 0.01, backSill + 0.13, backW * 0.84, backW * 0.88, DARK);
  panel(-1, backBelt - 0.2, backBelt - 0.19, backW * 0.86, backW * 0.86, DARK);
  panel(-1, backBelt - 0.165, backBelt - 0.05, 0.16, 0.16, PLATE, 0.012);
}

/** A vehicle's mesh, grown when it is asked for. */
const vehicle = (make: (b: CoatBuilder) => void) => (): Arrays => {
  const b = new CoatBuilder();
  make(b);
  return b.arrays();
};

/** The lit sign on a cab's roof. */
function sign(b: CoatBuilder, x: number, roof: number): void {
  b.box(x - 0.11, roof - 0.02, -0.36, x + 0.11, roof + 0.16, 0.36, coat(0.62, 0.6, 0.52));
  b.box(x - 0.115, roof + 0.03, -0.17, x + 0.115, roof + 0.12, 0.17, coat(0.03, 0.03, 0.03));
}

/** A cab in front of a tall box, as parcel vans have: the box with pale rails at its edges, a stripe along it and a door that rolls up behind. */
function van(b: CoatBuilder): void {
  const half = 1.08;
  const RAIL = coat(0.42, 0.43, 0.44, FINISH.metal);
  const STRIPE = coat(0.05, 0.17, 0.33, FINISH.paint);
  b.box(-3.3, 0.5, -half, 1.5, 3.05, half, PAINT);
  b.box(-3.3, 0.38, -half + 0.05, 2.7, 0.5, half - 0.05, DARK);
  const cab: P3[][] = [-1, 1].map((s) => [[1.5, 0.5, s * 1.02], [2.9, 0.5, s * 0.98], [2.95, 1.05, s * 0.96], [2.62, 1.3, s * 0.95], [2.12, 2.2, s * 0.86], [1.5, 2.3, s * 0.88]]);
  const [left = [], right = []] = cab;
  b.face(right, PAINT);
  b.face([...left].reverse(), PAINT);
  // The nose, the bonnet, the windscreen inside its frame, and the cab's roof.
  for (let k = 1; k < 5; k += 1) b.face([right[k] ?? [0, 0, 0], left[k] ?? [0, 0, 0], left[k + 1] ?? [0, 0, 0], right[k + 1] ?? [0, 0, 0]], PAINT);
  b.face([[2.6, 1.36, 0.86], [2.6, 1.36, -0.86], [2.17, 2.13, -0.78], [2.17, 2.13, 0.78]], GLASS);
  b.face([[2.93, 0.72, 0.52], [2.93, 0.72, -0.52], [2.956, 0.97, -0.52], [2.956, 0.97, 0.52]], DARK);
  b.box(2.8, 0.42, -1.0, 2.99, 0.62, 1.0, DARK);
  b.box(2.985, 0.46, -0.16, 2.998, 0.58, 0.16, PLATE);
  for (const s of [-1, 1]) {
    const window_: P3[] = [[1.62, 1.35, s * 0.965], [2.5, 1.35, s * 0.955], [2.1, 2.1, s * 0.885], [1.62, 2.12, s * 0.895]];
    b.face(s > 0 ? window_ : [...window_].reverse(), GLASS);
    b.box(2.84, 0.72, s > 0 ? 0.62 : -0.94, 2.97, 0.95, s > 0 ? 0.94 : -0.62, LAMP);
    b.box(-3.33, 0.8, s > 0 ? 0.86 : -1.04, -3.28, 1.15, s > 0 ? 1.04 : -0.86, TAIL);
    b.box(2.18, 1.42, s > 0 ? 0.96 : -1.2, 2.3, 1.78, s > 0 ? 1.2 : -0.96, DARK);
    const [low, high] = s > 0 ? [half - 0.02, half + 0.012] : [-half - 0.012, -half + 0.02];
    b.box(-3.31, 0.5, low, 1.51, 0.6, high, RAIL);
    b.box(-3.31, 2.96, low, 1.51, 3.06, high, RAIL);
    b.box(-3.0, 1.62, low, 1.2, 1.95, high - 0.006, STRIPE);
  }
  for (let y = 0.72; y < 2.8; y += 0.36) b.box(-3.312, y, -0.95, -3.29, y + 0.33, 0.95, RAIL);
  wheels(b, [[-2.1, half], [2.1, 1.01]], 0.42, 0.5);
}

/**
 * The city's bus: blue under a gold line, a dark band of windows, pale blue over it, its route in amber over the windscreen. Its corners are cut, so that the
 * windscreen turns round them. The doors stand on the curb's side, which is the right of the way it goes.
 */
function bus(b: CoatBuilder): void {
  const half = 1.28;
  const BLUE = coat(0.012, 0.075, 0.27, FINISH.paint);
  const SKY = coat(0.09, 0.32, 0.6, FINISH.paint);
  const WHITE = coat(0.66, 0.67, 0.68, FINISH.paint);
  const GOLD = coat(0.68, 0.42, 0.02, FINISH.paint);
  const AMBER = coat(0.9, 0.42, 0.04, FINISH.glow);
  const FRAME = coat(0.07, 0.074, 0.08);
  // The plan, anticlockwise from above, drawn in from the walls by `off`.
  const plan = (y: number, off: number): P3[] => ([[6.1, 0.94], [5.78, half], [-5.92, half], [-6.1, 1.1], [-6.1, -1.1], [-5.92, -half], [5.78, -half], [6.1, -0.94]] as const)
    .map(([x, z]): P3 => [x - Math.sign(x) * off, y, z - Math.sign(z) * off]).reverse();
  const band = (low: P3[], high: P3[], c: Coat): void => {
    low.forEach((p, k) => {
      const next = (k + 1) % low.length;
      b.face([p, low[next] ?? p, high[next] ?? p, high[k] ?? p], c);
    });
  };
  band(plan(0.34, 0.03), plan(0.5, 0), DARK);
  band(plan(0.5, 0), plan(1.08, 0), BLUE);
  band(plan(1.08, 0), plan(1.17, 0), GOLD);
  band(plan(1.17, 0.015), plan(2.44, 0.035), GLASS);
  band(plan(2.44, 0.02), plan(2.93, 0.04), SKY);
  band(plan(2.93, 0.04), plan(3.06, 0.2), WHITE);
  b.face(plan(3.06, 0.2), WHITE);
  b.face(plan(0.34, 0.03).reverse(), DARK);
  b.box(-4.6, 3.04, -0.95, -1.6, 3.26, 0.95, WHITE);
  // The sign over the windscreen.
  b.box(6.0, 2.5, -0.86, 6.1, 2.86, 0.86, DARK);
  const keep = b.at;
  b.at = keep.clone().multiply(new Matrix4().makeTranslation(6.106, 0, 0)).multiply(new Matrix4().makeRotationY(Math.PI / 2));
  write(b, 'M1 SOHO', 0, 2.58, 0, 0.2, AMBER, 1.25);
  b.at = keep;
  for (const s of [-1, 1]) {
    for (let x = -5.2; x < 5.4; x += 1.52) b.box(x - 0.05, 1.17, s > 0 ? half - 0.04 : -half - 0.002, x + 0.05, 2.44, s > 0 ? half + 0.002 : -half + 0.04, FRAME);
    // Two round lamps in a dark pod at each corner of the front, and tall red ones behind.
    b.box(6.06, 0.62, s > 0 ? 0.42 : -0.92, 6.115, 0.86, s > 0 ? 0.92 : -0.42, DARK);
    for (const z of [0.54, 0.79]) b.face(Array.from({ length: 10 }, (_, k): P3 => [6.12, 0.74 + 0.088 * Math.cos((Math.PI * k) / 5), s * z + 0.088 * Math.sin((Math.PI * k) / 5)]), LAMP);
    b.box(-6.13, 1.3, s > 0 ? 0.9 : -1.08, -6.08, 1.75, s > 0 ? 1.08 : -0.9, TAIL);
    b.box(6.0, 1.7, s > 0 ? half - 0.1 : -half - 0.28, 6.18, 2.2, s > 0 ? half + 0.28 : -half + 0.1, DARK);
  }
  // Louvres over the engine.
  for (let y = 0.6; y < 1.0; y += 0.11) b.box(-6.12, y, -0.8, -6.08, y + 0.05, 0.8, DARK);
  for (const x of [5.14, -0.6]) {
    // A door: a dark frame, two leaves of glass, and a yellow handle on each.
    b.box(x - 0.6, 0.42, half - 0.03, x + 0.6, 2.5, half + 0.014, FRAME);
    for (const s of [-1, 1]) {
      const [from, to] = [x + s * 0.04, x + s * 0.53];
      b.box(Math.min(from, to), 0.66, half, Math.max(from, to), 2.38, half + 0.02, GLASS);
      b.box(x + s * 0.1 - 0.014, 1.0, half + 0.02, x + s * 0.1 + 0.014, 1.7, half + 0.045, GOLD);
    }
  }
  wheels(b, [[-3.7, half], [3.72, half]], 0.48, 0.36);
}

interface VehicleKind {
  readonly name: 'saloon' | 'estate' | 'cab' | 'tall-cab' | 'van' | 'bus';
  readonly length: number;
  readonly width: number;
  readonly height: number;
  /** Whether it is a box to its roof, so that it cannot be drawn as a plain car far off. */
  readonly boxy: boolean;
  /** What its shade is worked out from: the levels of the belt line and the roof, and along the car where the glass starts and ends at the belt, then at the roof. */
  readonly form: readonly [belt: number, roof: number, rearFoot: number, frontFoot: number, rearTop: number, frontTop: number];
  readonly mesh: () => Arrays;
}

const SALOON_FORM = [1.0, 1.455, -1.66, 1.18, -0.92, 0.42] as const;
const ESTATE_FORM = [1.15, 1.875, -2.54, 1.16, -2.36, 0.5] as const;

export const VEHICLES: readonly VehicleKind[] = [
  { name: 'saloon', length: 4.9, width: 1.84, height: 1.46, boxy: false, form: SALOON_FORM, mesh: vehicle((b) => { car(b, SALOON, DARK); }) },
  { name: 'estate', length: 5.2, width: 2.0, height: 1.88, boxy: false, form: ESTATE_FORM, mesh: vehicle((b) => { car(b, ESTATE, DARK); }) },
  { name: 'cab', length: 4.9, width: 1.84, height: 1.62, boxy: false, form: SALOON_FORM, mesh: vehicle((b) => { car(b, SALOON, DARK); sign(b, -0.4, 1.455); }) },
  { name: 'tall-cab', length: 5.2, width: 2.0, height: 2.04, boxy: false, form: ESTATE_FORM, mesh: vehicle((b) => { car(b, ESTATE, DARK); sign(b, -0.6, 1.875); }) },
  { name: 'van', length: 6.3, width: 2.2, height: 3.05, boxy: true, form: [1.3, 3.05, -3.3, 2.62, -3.3, 1.5], mesh: vehicle(van) },
  { name: 'bus', length: 12.2, width: 2.6, height: 3.26, boxy: true, form: [1.5, 3.04, -6.05, 6, -6.05, 6], mesh: vehicle(bus) },
];

/**
 * Far down a street the two silhouettes stay distinct. Each fits a unit box, with the glass and the wheels taken from the full car above.
 * Their faces correspond corner for corner, so they can share one instanced draw. The wheel treads still show from directly behind or ahead.
 */
function distant(shape: CarShape, { form, length, height }: VehicleKind): Arrays {
  const b = new CoatBuilder();
  const [belt, , rearFoot, frontFoot, rearTop, frontTop] = form;
  const rail = belt / height;
  const sill = shape.radius * 0.65 / height;
  // Four sections from the boot to the nose. Short angled ends turn the highlights round the corners and leave a dark sill below each door.
  const flank = (side: number, points: readonly P3[], c: Coat): void => {
    const face = points.map(([x, y, z]): P3 => [x, y, side * z]);
    b.face(side > 0 ? face : face.reverse(), c);
  };
  const sections = [[-0.5, 0.413, rail - 0.04], [-0.435, 0.495, rail], [0.29, 0.495, rail], [0.5, 0.394, rail - 0.153]] as const;
  for (let k = 1; k < sections.length; k += 1) {
    const [left, right] = [sections[k - 1], sections[k]];
    if (left === undefined || right === undefined) continue;
    const [[a, w, p], [d, v, q]] = [left, right];
    const strip = k === 2 ? 0.08 : 0;
    const [wa, wd] = [w - 0.026 * strip / (p - sill), v - 0.026 * strip / (q - sill)];
    for (const s of [-1, 1]) {
      flank(s, [[a, sill + strip, wa], [d, sill + strip, wd], [d, q, v - 0.026], [a, p, w - 0.026]], PAINT);
      if (strip > 0) flank(s, [[a, sill, w], [d, sill, v], [d, sill + strip, wd], [a, sill + strip, wa]], DARK);
    }
    b.face([[a, sill, -w], [d, sill, -v], [d, sill, v], [a, sill, w]], DARK);
    b.face([[a, p, w - 0.026], [d, q, v - 0.026], [d, q, 0.026 - v], [a, p, 0.026 - w]], PAINT);
  }
  // The side panes reflect the houses in shade. A bright sky reflected at a grazing angle would turn both rows down the street white.
  const sideGlass = coat(0.034, 0.048, 0.062);
  const cabin: readonly P3[] = [
    [rearFoot / length, rail - 0.04, 0.391], [frontFoot / length, rail - 0.015, 0.443],
    [frontTop / length, 1, 0.35], [rearTop / length, 1, 0.357],
  ];
  for (const s of [-1, 1]) flank(s, cabin, sideGlass);
  for (let k = 1; k <= 3; k += 1) {
    const [p, q] = [cabin[k], cabin[(k + 1) % 4]];
    if (p === undefined || q === undefined) continue;
    b.face([p, [p[0], p[1], -p[2]], [q[0], q[1], -q[2]], q], k === 2 ? PAINT : GLASS);
  }
  for (const way of [-1, 1] as const) {
    const [x, w, y] = way < 0 ? sections[0] : sections[3];
    endFace(b, [[x, sill, -w], [x, sill, w], [x, y, w - 0.026], [x, y, 0.026 - w]], way, PAINT);
    const panel = (z0: number, z1: number, low: number, high: number, c: Coat): void => {
      const at = x + way * 0.002;
      endFace(b, [[at, low, z0], [at, low, z1], [at, high, z1], [at, high, z0]], way, c);
    };
    for (const s of [-1, 1]) panel(s * 0.226, s * (w - 0.024), y - 0.116, y - 0.024, way < 0 ? TAIL : LAMP);
    const mid = way < 0 ? 0.09 : 0.205;
    panel(-mid, mid, y - 0.173, y - 0.072, way < 0 ? PLATE : DARK);
  }
  const [u, r] = [shape.radius / length, shape.radius / height];
  for (const axle of shape.wheels) {
    const x = axle / length;
    for (const s of [-1, 1]) {
      flank(s, [[x - 0.48 * u, 0, 0.5], [x + 0.48 * u, 0, 0.5], [x + u, r, 0.5], [x + 0.48 * u, 2 * r, 0.5], [x - 0.48 * u, 2 * r, 0.5], [x - u, r, 0.5]], TYRE);
      for (const way of [-1, 1]) {
        const [at, to] = [x + way * 0.48 * u, x + way * u];
        endFace(b, [[at, 0, s * 0.39], [at, 0, s * 0.5], [to, r, s * 0.5], [to, r, s * 0.39]], way, TYRE);
      }
    }
  }
  return b.arrays();
}

/** A single far mesh with a second set of points for the taller body. */
export function PLAIN(): Arrays {
  const [low, high] = VEHICLES;
  if (low === undefined || high === undefined) throw new Error('Missing saloon or estate');
  const saloon = distant(SALOON, low);
  const estate = distant(ESTATE, high);
  const estateNormal = estate.parts['normal'];
  if (estateNormal === undefined) throw new Error('Missing estate normals');
  return { ...saloon, parts: { ...saloon.parts, estate: estate.parts.position, estateNormal } };
}
