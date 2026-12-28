/**
 * The sellers along the museum's curb, in ./coat.ts's faces: frankfurter carts under their sunshades, and artists' stands with prints of the city. Origins on
 * the ground, the side that buyers come to along +Z; where they stand: ./street-plan.ts. The shapes are the common New York kind, by eye. No picture shown is
 * a real artist's: each is a few flat shapes.
 */
import { Matrix4 } from 'three';

import { CROSS_FALL } from '../model/site/ground.js';
import { FINISH, coat } from './coat.js';
import type { Coat, CoatBuilder, P3 } from './coat.js';
import type { Piece } from './street-pieces.js';

const STEEL = coat(0.55, 0.56, 0.57, FINISH.metal);
/** Brushed sheet, a shade darker than the frame it hangs in. */
const SHEET = coat(0.31, 0.34, 0.37, FINISH.metal);
const DARK_STEEL = coat(0.09, 0.105, 0.12, FINISH.metal);
const BLACK = coat(0.018, 0.018, 0.02);
const WHITE = coat(0.68, 0.68, 0.66);
const RUBBER = coat(0.012, 0.012, 0.014);
const RED = coat(0.46, 0.018, 0.016);
const BLUE = coat(0.016, 0.075, 0.36);
const YELLOW = coat(0.62, 0.33, 0.015);
const cloth = (c: Coat): Coat => ({ rgb: c.rgb, finish: FINISH.cloth });

/** Runs `make` with +Z turned `turn` radians about Y and moved to (x, y, z). */
function placed(b: CoatBuilder, x: number, y: number, z: number, turn: number, make: () => void): void {
  const keep = b.at;
  b.at = keep.clone().multiply(new Matrix4().makeRotationY(turn).setPosition(x, y, z));
  make();
  b.at = keep;
}

/** Eight fabric panels dip between ribs. The hem hangs clear of the frame. */
function umbrella(b: CoatBuilder, one: Coat, two: Coat, tall: number): void {
  b.bar([0, 0.9, 0], [0, tall + 0.49, 0], 0.022, 6, STEEL);
  const edge = (k: number) => {
    const angle = (k * Math.PI) / 8, mid = k % 2;
    const point = (r: number, h: number): P3 => [r * Math.cos(angle), tall + h, -r * Math.sin(angle)];
    const radius = 1.16 - 0.04 * mid, drop = -0.32 - 0.045 * mid;
    return {
      shoulder: point(0.52 * radius, 0.2 - 0.02 * mid), eave: point(radius, -0.14 - 0.018 * mid),
      hem: point(radius + 0.012, drop), inside: point(radius - 0.002, drop), rib: point(radius - 0.016, -0.155 - 0.018 * mid),
    };
  };
  for (let k = 0; k < 16; k += 1) {
    const a = edge(k), d = edge(k + 1), canvas = cloth(k % 4 < 2 ? one : two);
    b.face([a.shoulder, d.shoulder, [0, tall + 0.44, 0]], canvas);
    b.face([a.eave, d.eave, d.shoulder, a.shoulder], canvas);
    b.face([a.hem, d.hem, d.eave, a.eave], canvas);
    b.face([a.inside, d.inside, d.hem, a.hem], canvas);
    b.face([a.rib, d.rib, d.inside, a.inside], canvas);
    b.face([[0, tall + 0.4, 0], d.rib, a.rib], canvas);
    if (k % 2 === 0) b.bar([0, tall + 0.4, 0], a.rib, 0.009, 4, STEEL);
  }
}

/** A folded steel door or drawer and its pull, seen from the seller's side. */
function door(b: CoatBuilder, x: number, low: number, high: number): void {
  const panel = (inset: number) => {
    const l = x - 0.427 + inset, r = x + 0.427 - inset, y = low + inset, top = high - inset, z = -0.425 - inset;
    return { bl: [l, y, z], tl: [l, top, z], tr: [r, top, z], br: [r, y, z] } as const;
  };
  const rim = panel(0), face = panel(0.018);
  for (const [p, q] of [['bl', 'tl'], ['tl', 'tr'], ['tr', 'br'], ['br', 'bl']] as const) b.face([rim[p], rim[q], face[q], face[p]], STEEL);
  b.face([face.bl, face.tl, face.tr, face.br], SHEET);
  b.box(x - 0.12, high - 0.115, -0.456, x + 0.12, high - 0.045, -0.443, BLACK);
  b.box(x - 0.125, high - 0.07, -0.487, x + 0.125, high - 0.044, -0.456, STEEL);
}

/** A square axle housing, pneumatic tyres and pressed rims. +Z faces up the crossfall, towards the museum. */
function wheels(b: CoatBuilder): void {
  b.box(-0.405, 0.26, -0.448, -0.295, 0.34, 0.448, DARK_STEEL);
  for (const side of [-1, 1]) {
    const z = 0.438 * side;
    placed(b, -0.35, 0.3 + z * CROSS_FALL, z, 0, () => {
      b.at.multiply(new Matrix4().makeRotationX((side * Math.PI) / 2 - Math.atan(CROSS_FALL)));
      b.turned([[0.274, 0], [0.3, 0.015], [0.3, 0.05], [0.274, 0.069], [0.205, 0.069], [0.18, 0.079], [0.148, 0.047]], 20,
        (_, ring) => ring < 4 ? RUBBER : ring === 4 ? STEEL : DARK_STEEL);
      for (let k = 0; k < 5; k += 1) {
        const a = ((2 * k + 0.5) * Math.PI) / 5;
        b.bar([0, 0.066, 0], [0.175 * Math.cos(a), 0.059, 0.175 * Math.sin(a)], 0.019, 4, SHEET);
      }
      b.turned([[0.055, 0.045], [0.045, 0.094]], 8, STEEL);
    });
  }
}

/** A rail clip grips the top seal. The two sides of the wrapper meet along all four edges. */
function crisps(b: CoatBuilder, x: number, k: number, colour: Coat): void {
  const foil = { rgb: colour.rgb, finish: FINISH.paint };
  const length = 0.24 - 0.017 * (k % 3);
  placed(b, x, 1.85, 0.4, 0.16 * Math.sin(2.3 * k + 1), () => {
    b.box(-0.01, -0.032, -0.013, 0.01, 0.013, 0.013, DARK_STEEL);
    b.at.multiply(new Matrix4().makeRotationZ(0.06 * Math.cos(1.7 * k)));
    for (const side of [-1, 1]) {
      // Work upwards, left to right as seen from either side. A short stripe follows the bulge.
      const row = (drop: number, half: number, depth: number, tilt = 0): P3[] => [
        [-side * half, -drop, 0], [-side * 0.034, -drop - tilt, side * depth],
        [side * 0.034, -drop + tilt, side * depth], [side * half, -drop, 0],
      ];
      b.skin([
        row(length, 0.073, 0), row(length - 0.015, 0.07, 0.002),
        row(0.74 * length, 0.061, 0.03), row(0.54 * length, 0.058, 0.036, 0.006), row(0.39 * length, 0.061, 0.029, 0.006),
        row(0.035, 0.07, 0.002), row(0.02, 0.073, 0),
      ], (i, j) => j === 0 || j === 5 ? colour : i === 1 && j === 3 ? WHITE : foil);
    }
  });
}

/** A frankfurter seller's cart. The seller stands at −Z. */
const cart = (colour: 'red' | 'blue'): Piece => (b) => {
  const blue = colour === 'blue', panel = blue ? BLUE : RED, stripe = blue ? coat(0.62, 0.4, 0.03) : WHITE;
  b.box(-0.95, 0.34, -0.42, 0.95, 1.02, 0.42, STEEL);
  b.box(-0.86, 0.46, 0.42, 0.86, 0.94, 0.432, panel);
  b.box(-0.8, 0.62, 0.432, 0.8, 0.78, 0.44, WHITE);
  // Pictures of what is sold, along the panel.
  for (let k = 0; k < 4; k += 1) {
    b.box(-0.72 + 0.38 * k, 0.64, 0.44, -0.44 + 0.38 * k, 0.76, 0.444, coat(0.4, 0.2, 0.08));
    b.box(-0.7 + 0.38 * k, 0.69, 0.444, -0.46 + 0.38 * k, 0.72, 0.448, k % 2 === 0 ? RED : YELLOW);
  }
  b.box(-1.0, 1.02, -0.46, 1.0, 1.06, 0.46, STEEL);
  // The steam table under two lids, and the warm cabinet with its pretzels.
  b.box(-0.3, 1.06, -0.3, 0.45, 1.17, 0.3, STEEL);
  for (const x of [-0.28, 0.09]) {
    b.box(x, 1.17, -0.26, x + 0.33, 1.195, 0.24, SHEET);
    b.box(x + 0.11, 1.195, -0.023, x + 0.22, 1.225, 0.003, BLACK);
  }
  b.box(-0.92, 1.06, -0.36, -0.42, 1.5, 0.1, SHEET);
  b.box(-0.93, 1.5, -0.375, -0.41, 1.525, 0.11, STEEL);
  for (const h of [1.17, 1.23, 1.29]) b.box(-0.84, h, -0.37, -0.5, h + 0.018, -0.36, DARK_STEEL);
  b.box(-0.88, 1.1, 0.1, -0.46, 1.46, 0.102, coat(0.1, 0.05, 0.02));
  for (let k = 0; k < 6; k += 1) placed(b, -0.8 + 0.13 * (k % 3), k < 3 ? 1.17 : 1.33, 0.102, 0, () => {
    const keep = b.at;
    b.at = keep.clone().multiply(new Matrix4().makeRotationX(Math.PI / 2));
    b.turned([[0.055, 0], [0.05, 0.012], [0.022, 0.014], [0.02, 0.004], [0, 0.004]], 9, coat(0.24, 0.1, 0.03));
    b.at = keep;
  });
  // The short door clears the wheel. The other bay takes a cupboard or two drawers.
  b.box(-0.9, 0.39, -0.425, 0.9, 0.995, -0.42, DARK_STEEL);
  door(b, -0.444, 0.64, 0.978);
  if (blue) {
    door(b, 0.444, 0.41, 0.681);
    door(b, 0.444, 0.705, 0.978);
  } else door(b, 0.444, 0.41, 0.978);
  // The gas bottle sits on a bracket bolted to the end wall, strapped to its upright.
  b.box(0.91, 0.134, -0.3, 1.31, 0.18, 0.06, DARK_STEEL);
  b.box(0.913, 0.18, -0.196, 0.997, 0.454, -0.044, DARK_STEEL);
  placed(b, 1.13, 0.18, -0.12, 0, () => {
    const enamel = coat(0.48, 0.49, 0.46);
    b.turned([[0.12, 0], [0.145, 0.04], [0.145, 0.185], [0.145, 0.22], [0.145, 0.34], [0.09, 0.42], [0.04, 0.44], [0.04, 0.5], [0, 0.5]], 10,
      (_, ring) => ring === 2 || ring >= 6 ? DARK_STEEL : enamel);
  });
  // Bags of crisps along a rail over the counter.
  for (const x of [-0.96, 0.96]) b.bar([x, 1.06, 0.4], [x, 1.86, 0.4], 0.011, 5, STEEL);
  b.bar([-0.97, 1.85, 0.4], [0.97, 1.85, 0.4], 0.011, 5, STEEL);
  for (let k = 0; k < 9; k += 1) {
    if (blue && k === 5) continue;
    const packet = [RED, YELLOW, BLUE, coat(0.04, 0.2, 0.07), YELLOW][(k * 3 + (blue ? 1 : 0)) % 5] ?? RED;
    crisps(b, -0.76 + 0.19 * k, k, packet);
  }
  for (let k = 0; k < 5; k += 1) placed(b, -0.86 + 0.09 * k, 0, 0.26, 0, () => { b.turned([[0.033, 1.06], [0.033, 1.18], [0, 1.2]], 6, k % 2 === 0 ? RED : BLUE); });
  for (let k = 0; k < 4; k += 1) placed(b, 0.6 + 0.09 * k, 0, 0.25, 0, () => { b.turned([[0.032, 1.06], [0.032, 1.24], [0.012, 1.28], [0, 1.28]], 6, k % 2 === 0 ? YELLOW : RED); });
  wheels(b);
  // The downhill foot reaches 20 mm below the origin to meet the steepest stand (2.225%).
  b.box(0.725, 0.035, -0.045, 0.795, 0.34, 0.045, STEEL);
  b.box(0.697, -0.02, -0.08, 0.823, 0.035, 0.08, RUBBER);
  for (const z of [-0.26, 0.26]) b.box(-1.4, 0.83, z - 0.02, -0.95, 0.87, z + 0.02, STEEL);
  b.bar([-1.39, 0.85, -0.29], [-1.39, 0.85, 0.29], 0.032, 6, BLACK);
  placed(b, blue ? 0.59 : 0.5, 0, -0.1, blue ? Math.PI / 8 : 0, () => { umbrella(b, panel, stripe, blue ? 2.55 : 2.43); });
};
export const CART_RED: Piece = cart('red');
export const CART_BLUE: Piece = cart('blue');

/** Colours of the prints: skies, then what stands before them. */
const SKIES: readonly Coat[] = [coat(0.3, 0.42, 0.55), coat(0.62, 0.36, 0.2), coat(0.05, 0.07, 0.16), coat(0.55, 0.55, 0.53), coat(0.58, 0.47, 0.3), coat(0.42, 0.5, 0.52)];
const DARKS: readonly Coat[] = [coat(0.05, 0.06, 0.09), coat(0.12, 0.05, 0.045), coat(0.02, 0.02, 0.025), coat(0.1, 0.1, 0.105), coat(0.06, 0.09, 0.07), coat(0.035, 0.05, 0.08)];

/** A matted print `wide` × `high`, its foot at the origin and its face to +Z: a skyline, a yellow cab, a tower, trees in autumn or squares, by `k`. */
function picture(b: CoatBuilder, wide: number, high: number, k: number): void {
  b.box(-wide / 2, 0, -0.008, wide / 2, high, 0.008, coat(0.62, 0.61, 0.58));
  const [w, h, y0] = [wide * 0.74, high * 0.7, high * 0.16];
  /** A flat shape in the picture's own frame, 0 to 1 each way, `step` thin layers up from the mat. */
  const shape = (points: readonly (readonly [number, number])[], step: number, c: Coat): void => {
    b.face(points.map(([u, v]): P3 => [(u - 0.5) * w, y0 + v * h, 0.009 + 0.0016 * step]), c);
  };
  const block = (u0: number, v0: number, u1: number, v1: number, step: number, c: Coat): void => { shape([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], step, c); };
  const sky = SKIES[(k * 5) % SKIES.length] ?? WHITE;
  const dark = DARKS[(k * 7 + 2) % DARKS.length] ?? BLACK;
  block(0, 0, 1, 1, 0, sky);
  const kind = k % 5;
  if (kind === 0) {
    // Towers along a river.
    [0.34, 0.52, 0.46, 0.8, 0.58, 0.4, 0.62].forEach((v, n) => { block(n / 7, 0.16, (n + 0.86) / 7, v, 1, n % 2 === 0 ? dark : DARKS[(k + n) % DARKS.length] ?? dark); });
    shape([[0.44, 0.8], [0.54, 0.8], [0.49, 0.97]], 1, dark);
    block(0, 0, 1, 0.16, 1, coat(0.08, 0.12, 0.17));
  } else if (kind === 1) {
    // A cab on a wet street.
    block(0, 0, 1, 0.36, 1, coat(0.13, 0.13, 0.14));
    block(0, 0.36, 0.3, 0.95, 1, dark);
    block(0.72, 0.36, 1, 0.86, 1, dark);
    shape([[0.2, 0.2], [0.82, 0.2], [0.82, 0.36], [0.68, 0.38], [0.6, 0.52], [0.36, 0.52], [0.3, 0.38], [0.2, 0.36]], 2, YELLOW);
    block(0.38, 0.38, 0.58, 0.48, 3, BLACK);
  } else if (kind === 2) {
    // One tall tower.
    shape([[0.32, 0], [0.7, 0], [0.7, 0.42], [0.62, 0.46], [0.62, 0.7], [0.54, 0.76], [0.51, 0.97], [0.48, 0.76], [0.4, 0.7], [0.4, 0.46], [0.32, 0.42]], 1, dark);
    block(0.47, 0.05, 0.55, 0.7, 2, coat(0.42, 0.36, 0.2));
  } else if (kind === 3) {
    // The park in autumn, over its lake.
    block(0, 0, 1, 0.3, 1, coat(0.12, 0.19, 0.22));
    [[0.14, 0.2, 0.4, 0.13, 0.02], [0.42, 0.26, 0.5, 0.24, 0.03], [0.7, 0.24, 0.42, 0.1, 0.02], [0.92, 0.18, 0.25, 0.2, 0.04]].forEach(([u = 0, r = 0, red = 0, green = 0, blue = 0]) => {
      shape(Array.from({ length: 7 }, (_, n): readonly [number, number] => [Math.min(1, Math.max(0, u + r * Math.cos((n * Math.PI) / 6))), 0.3 + 1.7 * r * Math.sin((n * Math.PI) / 6)]), 2 + (u > 0.5 ? 1 : 0), coat(red, green, blue));
    });
  } else {
    // Squares.
    block(0.08, 0.1, 0.55, 0.62, 1, dark);
    block(0.4, 0.4, 0.92, 0.9, 2, SKIES[(k + 1) % SKIES.length] ?? WHITE);
    block(0.18, 0.7, 0.36, 0.88, 1, RED);
  }
}

/** A cloth over a table `x` × `z` metres and `y` high, down to the ground in soft folds and open there. */
function draped(b: CoatBuilder, x: number, y: number, z: number, seed: number, c: Coat): void {
  const corner = 0.05;
  const [hx, hz] = [x / 2 - corner, z / 2 - corner];
  const around: { readonly x: number; readonly z: number; readonly nx: number; readonly nz: number; readonly at: number }[] = [];
  let at = 0;
  const side = (x0: number, z0: number, x1: number, z1: number, turn: number, parts: number): void => {
    const length = Math.hypot(x1 - x0, z1 - z0);
    for (let k = 0; k < parts; k += 1) around.push({ x: x0 + ((x1 - x0) * k) / parts, z: z0 + ((z1 - z0) * k) / parts, nx: Math.sin(turn), nz: Math.cos(turn), at: at + (length * k) / parts });
    at += length;
    for (let k = 0; k < 2; k += 1) around.push({ x: x1, z: z1, nx: Math.sin(turn + (k * Math.PI) / 4), nz: Math.cos(turn + (k * Math.PI) / 4), at: at + 0.04 * k });
    at += 0.08;
  };
  side(-hx, hz, hx, hz, 0, 26);
  side(hx, hz, hx, -hz, Math.PI / 2, 9);
  side(hx, -hz, -hx, -hz, Math.PI, 12);
  side(-hx, -hz, -hx, hz, -Math.PI / 2, 9);
  const ring = (height: number, fold: number): P3[] => {
    const points = around.map((p): P3 => {
      const out = corner + fold * (0.6 * Math.sin(p.at * 21 + seed) + 0.4 * Math.sin(p.at * 33.7 + 2 * seed) + 0.7);
      return [p.x + p.nx * out, height, p.z + p.nz * out];
    });
    return [...points, points[0] ?? [0, 0, 0]];
  };
  const top = ring(y, 0);
  b.skin([ring(0.005, 0.034), ring(y * 0.55, 0.02), ring(y - 0.03, 0.004), top], () => c);
  b.face(top.slice(0, -1), c);
}

/** An artist's stand: a folding table under a cloth with prints leaning in two rows, and a wire screen behind hung with larger ones. */
const artStand = (seed: number): Piece => (b) => {
  draped(b, 2.4, 0.76, 0.8, seed, seed % 2 === 0 ? coat(0.028, 0.028, 0.034) : coat(0.035, 0.045, 0.075));
  let k = seed * 11;
  const lean = (x: number, y: number, z: number, back: number, wide: number, high: number): void => {
    const keep = b.at;
    b.at = keep.clone().multiply(new Matrix4().makeRotationX(-back).setPosition(x, y, z));
    picture(b, wide, high, k);
    b.at = keep;
    k += 1;
  };
  for (const [z, high] of [[0.24, 0.3], [-0.06, 0.42]] as const) for (let n = 0; n < 6; n += 1) lean(-0.98 + 0.39 * n + 0.02 * ((n * 7 + seed) % 3), 0.765, z, 0.26, high > 0.35 && n % 2 === 0 ? 0.36 : 0.3, high - 0.05 * ((n + seed) % 2));
  // The back of each leaning row rests on a stack of the same prints.
  b.box(-1.1, 0.76, -0.27, 1.1, 0.9, -0.21, coat(0.5, 0.49, 0.46));
  for (const x of [-1.2, 0, 1.2]) b.box(x - 0.014, 0, -0.534, x + 0.014, 2.02, -0.506, BLACK);
  for (let n = 0; n < 7; n += 1) b.box(-1.2, 1.08 + 0.15 * n, -0.51, 1.2, 1.088 + 0.15 * n, -0.502, BLACK);
  for (const x of [-1.2, 1.2]) b.box(x - 0.02, 0, -0.78, x + 0.02, 0.03, -0.3, BLACK);
  for (const [y, high] of [[1.56, 0.4], [1.06, 0.44]] as const) for (let n = 0; n < 4; n += 1) lean(-0.87 + 0.58 * n, y, -0.488, 0, 0.46 - 0.12 * ((n + seed) % 2), high);
};
export const ART_A: Piece = artStand(1);
export const ART_B: Piece = artStand(2);
export const ART_C: Piece = artStand(3);
