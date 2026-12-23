/**
 * The sellers along the museum's curb, in ./coat.ts's faces: frankfurter carts under their sunshades, and artists' stands with prints of the city. Origins on
 * the ground, the side that buyers come to along +Z; where they stand: ./street-plan.ts. The shapes are the common New York kind, by eye. No picture shown is
 * a real artist's: each is a few flat shapes.
 */
import { Matrix4 } from 'three';

import { FINISH, coat } from './coat.js';
import type { Coat, CoatBuilder, P3 } from './coat.js';
import type { Piece } from './street-pieces.js';

const STEEL = coat(0.55, 0.56, 0.57, FINISH.metal);
/** Brushed sheet, a shade darker than the frame it hangs in. */
const SHEET = coat(0.4, 0.41, 0.42, FINISH.metal);
const BLACK = coat(0.018, 0.018, 0.02);
const WHITE = coat(0.68, 0.68, 0.66);
const RUBBER = coat(0.02, 0.02, 0.021);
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

/** A sunshade 2.3 m across on a pole, eight panels in turns of two colours, open below, on eight thin ribs. */
function umbrella(b: CoatBuilder, one: Coat, two: Coat, tall: number): void {
  b.bar([0, 0.9, 0], [0, tall + 0.45, 0], 0.022, 6, STEEL);
  b.turned([[0, tall + 0.4], [1.14, tall - 0.16], [1.15, tall - 0.34], [1.165, tall - 0.34], [1.16, tall - 0.14], [0, tall + 0.44]], 16, (side) => cloth(Math.floor(side / 2) % 2 === 0 ? one : two));
}

/** A frankfurter seller's cart: a steel box on two wheels with a boxed counter, a lid, drinks and mustard, and its shade. The seller stands at −Z. */
const cart = (one: Coat, two: Coat, panel: Coat): Piece => (b) => {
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
    b.bar([x + 0.11, 1.22, -0.01], [x + 0.22, 1.22, -0.01], 0.012, 5, BLACK);
  }
  b.box(-0.92, 1.06, -0.36, -0.42, 1.5, 0.1, SHEET);
  b.box(-0.88, 1.1, 0.1, -0.46, 1.46, 0.102, coat(0.1, 0.05, 0.02));
  for (let k = 0; k < 6; k += 1) placed(b, -0.8 + 0.13 * (k % 3), k < 3 ? 1.17 : 1.33, 0.102, 0, () => {
    const keep = b.at;
    b.at = keep.clone().multiply(new Matrix4().makeRotationX(Math.PI / 2));
    b.turned([[0.055, 0], [0.05, 0.012], [0.022, 0.014], [0.02, 0.004], [0, 0.004]], 9, coat(0.24, 0.1, 0.03));
    b.at = keep;
  });
  // The seller's side: two doors and their pulls; the gas that heats it all stands at the end.
  for (const x of [-0.84, 0.03]) {
    b.box(x, 0.42, -0.428, x + 0.81, 0.96, -0.42, SHEET);
    b.box(x + 0.32, 0.86, -0.45, x + 0.5, 0.885, -0.428, BLACK);
  }
  placed(b, 1.13, 0.1, -0.12, 0, () => { b.turned([[0.12, 0], [0.145, 0.04], [0.145, 0.34], [0.09, 0.42], [0.04, 0.44], [0.04, 0.5], [0, 0.5]], 10, WHITE); });
  b.box(0.95, 0.06, -0.3, 1.3, 0.1, 0.06, STEEL);
  // Bags of crisps along a rail over the counter.
  for (const x of [-0.96, 0.96]) b.bar([x, 1.06, 0.4], [x, 1.86, 0.4], 0.011, 5, STEEL);
  b.bar([-0.97, 1.85, 0.4], [0.97, 1.85, 0.4], 0.011, 5, STEEL);
  for (let k = 0; k < 9; k += 1) b.box(-0.83 + 0.19 * k, 1.63 + 0.01 * (k % 2), 0.385, -0.69 + 0.19 * k, 1.83, 0.415, [RED, YELLOW, BLUE, coat(0.04, 0.2, 0.07), YELLOW][(k * 3) % 5] ?? RED);
  for (let k = 0; k < 5; k += 1) placed(b, -0.86 + 0.09 * k, 0, 0.26, 0, () => { b.turned([[0.033, 1.06], [0.033, 1.18], [0, 1.2]], 6, k % 2 === 0 ? RED : BLUE); });
  for (let k = 0; k < 4; k += 1) placed(b, 0.6 + 0.09 * k, 0, 0.25, 0, () => { b.turned([[0.032, 1.06], [0.032, 1.24], [0.012, 1.28], [0, 1.28]], 6, k % 2 === 0 ? YELLOW : RED); });
  for (const z of [-0.5, 0.44]) placed(b, -0.35, 0.3, z, 0, () => {
    const keep = b.at;
    b.at = keep.clone().multiply(new Matrix4().makeRotationX(Math.PI / 2));
    b.turned([[0.285, 0], [0.3, 0.012], [0.3, 0.048], [0.285, 0.06]], 24, RUBBER);
    b.turned([[0.19, -0.004], [0.19, 0.064]], 18, SHEET);
    b.turned([[0.045, -0.012], [0.045, 0.072]], 8, BLACK);
    b.at = keep;
  });
  b.box(0.72, 0, -0.05, 0.8, 0.34, 0.05, STEEL);
  b.box(-1.5, 0.5, -0.03, -0.95, 0.56, 0.03, STEEL);
  placed(b, 0.5, 0, -0.1, 0, () => { umbrella(b, one, two, 2.45); });
};
export const CART_RED: Piece = cart(RED, WHITE, RED);
export const CART_BLUE: Piece = cart(BLUE, coat(0.62, 0.4, 0.03), BLUE);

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

/** A cloth over a table `x` × `z` metres and `y` high, down to the ground in soft folds. */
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
  b.face(ring(0.005, 0.034).slice(0, -1).reverse(), c);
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
