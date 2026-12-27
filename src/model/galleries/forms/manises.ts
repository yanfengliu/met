/** Copper and cobalt on the Spanish dish 56.171.120. See sf56-171-120s1 in docs/research/galleries.md.
 * The strokes use the photograph's approximate proportions. They turn with the dish from its well to its rim. */
import { Brush } from './brush.js';
import type { Paint, V2 } from './cast.js';
import { painted } from './palette.js';

const ink = painted('#243f56', '#152637', 0.24), blue = painted('#455f70', '#193141', 0.22);
const copper = painted('#a66430', '#744326', 0.27), honey = painted('#c58b4f', '#815124', 0.3);
const cream = painted('#f5ddb3', '#c89056', 0.24);

export function manises(dish: Brush): void {
  dish.ring(copper, 0.006, 0.018, 44).ring(copper, 0.029, 0.035, 44);
  // The polar brush runs from the rim to the centre. Draw the branches upright across that bend.
  const layer = (lift: number): Brush => new Brush(dish.cast, {
    at: (x, y, l) => dish.wall.at(-Math.atan2(x, y) / (2 * Math.PI), 1 - Math.hypot(x, y) / 270, l), round: () => 1,
  }, lift);
  const field = layer(0.0016), line = layer(0.003), fill = layer(0.0045), vein = layer(0.006);
  const xy = ([x, y]: V2): V2 => [x - 299, 288 - y];
  const stroke = (b: Brush, p: Paint, path: readonly V2[], widths: readonly number[] | number): void => {
    b.stroke(p, path.map(xy), widths);
  };
  const striped = (path: readonly V2[], widths: readonly number[], colour = copper): void => {
    if (Math.max(...widths) <= 22) {
      stroke(line, ink, path, widths);
      stroke(fill, colour, path, widths.map((w) => w * 0.52));
      return;
    }
    // Span a broad stroke in four strips. A single chord would bridge the well and bury the centre stripe.
    const rows = path.map(([x, y], i) => {
      const a = path[Math.max(0, i - 1)] ?? [x, y], b = path[Math.min(path.length - 1, i + 1)] ?? [x, y];
      const dx = b[0] - a[0], dy = b[1] - a[1], k = (widths[i] ?? 0) / (2 * Math.hypot(dx, dy));
      return (s: number): V2 => xy([x - s * dy * k, y + s * dx * k]);
    });
    dish.cast.grid(path.length, 5, (i, j) => {
      const q = Math.floor(i), s = j / 2 - 1, a = rows[q]?.(s) ?? [0, 0], b = rows[q + 1]?.(s) ?? a;
      return line.wall.at(a[0] + (b[0] - a[0]) * (i - q), a[1] + (b[1] - a[1]) * (i - q), 0.003);
    }, { paint: (_, j) => j === 0 || j === 4 ? ink : colour });
  };
  const dot = (b: Brush, p: Paint, x: number, y: number, r: number, sides = 10): void => {
    b.blot(p, ...xy([x, y]), () => r, sides);
  };

  // Scrolls of copper leaves turn through the ivory ground.
  for (const s of [-1, 1]) {
    for (const [x, y, a, length, width] of [
      [43, 95, -0.3, 143, 33], [54, 133, 1.16, 92, 27], [75, 116, 1.8, 115, 30],
      [105, 42, 0.92, 64, 30], [43, 18, 0.36, 88, 24], [84, 22, 1.94, 102, 27],
      [36, -17, 2.56, 74, 20], [25, -118, 3.05, 80, 28], [57, -127, 2.51, 117, 35],
      [12, -175, 2.54, 82, 32], [162, -144, 2.95, 48, 21],
      [72, 158, 0.62, 91, 31], [125, 156, 1.19, 66, 22], [36, 63, 1.1, 84, 33],
      [35, -91, 1.26, 65, 29], [70, -152, 1.66, 85, 26], [104, -176, 1.88, 54, 19],
    ] as const) {
      field.bare().leaf(copper, s * x, y, s * a, length, width, 0.59 * s);
      field.over().leaf(cream, s * x, y, s * a, 0.93 * length, 2.8, 0.5 * s);
    }
  }
  stroke(field, copper, [[274, 362], [229, 371], [178, 350]], [3, 22, 2]);
  stroke(field, copper, [[380, 265], [434, 275], [472, 266], [515, 237]], [6, 20, 19, 2]);
  field.bare().curve(copper, [[101, 221], [133, 158], [183, 131], [201, 153], [173, 176]], 3, 3);
  field.curve(copper, [[-90, 217], [-185, 135], [-219, 94], [-208, 72], [-181, 89]], 3, 3);

  // The trunk divides at the foot. The three broad leaves are edged in blue and split by ribs.
  striped([[292, 392], [298, 352], [299, 277], [298, 206], [297, 137], [299, 88]], [18, 21, 19, 18, 12, 8], blue);
  striped([[298, 289], [284, 249], [264, 224], [216, 210]], [11, 12, 10, 6]);
  striped([[302, 280], [320, 232], [345, 210], [375, 197], [409, 191]], [9, 13, 12, 11, 7]);
  for (const s of [-1, 1]) {
    striped([[298, 363], [298 + s * 17, 427], [298 + s * 39, 475], [298 + s * 75, 514], [298 + s * 98, 531]], [17, 15, 16, 14, 8]);
    striped([[298 + s * 103, 531], [298 + s * 105, 486], [298 + s * 131, 501]], [5, 20, 2]);
    for (const offset of [0, 42, 96]) {
      line.leaf(ink, 0, -40 + offset, s * 0.4, 43, 15, s * 0.65);
      fill.leaf(copper, 0, -40 + offset, s * 0.4, 39, 6, s * 0.65);
    }
  }
  const leaf = (tail: V2, tip: V2): void => {
    const dx = tip[0] - tail[0], dy = tip[1] - tail[1], d = Math.hypot(dx, dy);
    const point = (t: number, edge = 0): V2 => [tail[0] + dx * t - dy * edge / d, tail[1] + dy * t + dx * edge / d];
    const profile = [38, 74, 62, 98, 83, 90, 66, 62, 44, 15, 5];
    striped(profile.map((_, j) => point(j / 10)), profile, blue);
    for (const s of [-1, 1]) {
      for (const t of [0.12, 0.32, 0.52]) {
        stroke(vein, honey, [point(t, 3 * s), point(t + 0.13, 18 * s), point(t + 0.16, (t > 0.5 ? 27 : 36) * s)], [3, 17, 4]);
      }
    }
    stroke(vein, ink, [point(0), point(0.4), point(0.71), point(0.97)], [14, 8, 6, 2]);
  };
  leaf([297, 138], [301, 24]);
  leaf([217, 213], [102, 194]);
  leaf([397, 192], [497, 213]);

  // Two animals face the rim. At left a long neck bends back down to the wing.
  striped([[69, 240], [67, 256], [83, 274], [116, 290], [140, 308], [145, 343], [138, 378]], [30, 19, 16, 17, 26, 34, 24]);
  striped([[68, 229], [109, 223], [130, 224]], [16, 7, 1], honey);
  dot(fill, ink, 75, 238, 17, 15);
  dot(vein, cream, 78, 237, 8);
  dot(vein.over(), ink, 78, 237, 5);
  striped([[111, 314], [116, 334], [120, 362], [116, 387], [111, 410], [96, 425]], [18, 54, 65, 48, 43, 15]);
  stroke(vein, blue, [[102, 324], [101, 345], [101, 367], [81, 398]], [10, 30, 24, 2]);
  stroke(vein, honey, [[114, 322], [126, 342], [119, 363], [88, 386]], [2, 8, 9, 1]);
  vein.curve(ink, [[-172, -92], [-180, -130], [-206, -137], [-211, -119], [-205, -115]], [8, 13, 3], 3);
  striped([[136, 375], [151, 409], [217, 461], [238, 473]], [11, 8, 7, 5], honey);
  striped([[137, 357], [163, 384], [202, 402], [260, 420]], [8, 7, 6, 5], honey);
  striped([[459, 354], [488, 360], [522, 359], [554, 358]], [10, 25, 19, 9], blue);
  striped([[462, 359], [499, 384], [535, 397]], [9, 22, 12], blue);
  striped([[396, 302], [430, 329], [443, 357], [429, 390], [416, 430], [434, 452]], [11, 54, 65, 58, 45, 5]);
  stroke(vein, blue, [[398, 302], [410, 336], [427, 329], [443, 334], [464, 355]], [4, 11, 6, 5, 1]);
  stroke(vein, ink, [[405, 446], [417, 413], [435, 402], [446, 382]], [3, 8, 5, 1]);
  striped([[438, 453], [410, 465], [399, 444], [393, 409], [366, 397]], [6, 11, 12, 8, 6]);
  striped([[416, 428], [399, 423], [380, 413], [365, 414]], [10, 8, 6, 3]);
  dot(line, ink, 482, 335, 24);
  dot(fill, copper, 482, 335, 18);
  dot(vein, blue, 482, 334, 11);
  dot(vein.over(), honey, 486, 331, 4);
}
