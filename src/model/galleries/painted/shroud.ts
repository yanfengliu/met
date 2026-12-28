/** A study of The Met's Fragmentary Shroud with a Bearded Young Man, 08.202.8a.
 * The painted linen fills the easel. The plain cloth shows through its losses. */
import { SHROUD } from '../../egypt/shroud.js';
import { rgb } from './easel.js';
import type { Easel, V2 } from './easel.js';

const soot = '#272325', red = '#913b25', gilt = '#e8af49', yellow = '#c68a39', blue = '#375361';
const cream = '#f3dfb7', flax = '#d5b58b', fold = '#937253', skin = '#ce8141', shade = '#833d24';
const backing = '#786953';

// A grid 69 across and 100 down, following the proportions of the surviving fragment.
function brushes(e: Easel) {
  const at = ([x, y]: V2): V2 => [x * e.a / 69, y / 100];
  const flat = (c: string, points: readonly V2[], opacity = 1): void => {
    e.shape(points.map(at), rgb(c), opacity);
  };
  const line = (c: string, w: number, points: readonly V2[], opacity = 1): void => {
    e.line(points.map(at), w / 100, rgb(c), opacity);
  };
  const oval = (c: string, x: number, y: number, rx: number, ry: number, tilt = 0, opacity = 1, soft = 0): void => {
    e.oval(...at([x, y]), rx / 100, ry / 100, rgb(c), opacity, tilt, soft);
  };
  return { flat, line, oval };
}
type Brushes = ReturnType<typeof brushes>;

function registers(e: Easel, { flat, line, oval }: Brushes): void {
  e.wash(rgb('#57504a'), rgb('#343030'), 0.13, 2.9);
  oval('#a69c83', 39, 23, 13, 15, 0, 0.93, 0.46);
  flat('#d5ad72', [[0, 0], [21, 0], [18, 30], [16, 63], [12, 100], [0, 100]]);
  flat('#bc8b54', [[0, 0], [69, 0], [69, 9], [40, 9], [18, 7], [0, 8]]);
  line(soot, 1, [[1, 7], [25, 7.6], [39, 9.1], [68, 9]]);
  line(gilt, 0.7, [[16, 6.2], [40, 8.3], [65, 8.4]]);
  for (let k = 0; k < 14; k++) {
    const x = 4 + 1.3 * k;
    line(e.of([soot, red, blue]), 0.95, [[x, 0], [x - 1, 4.7]]);
  }
  for (let x = 25; x < 57; x += 2.2) {
    const y = 5.1 + Math.min(1.1, (x - 25) * 0.09);
    line(soot, 0.5, [[x - 0.3, y], [x + 1, y + 0.3], [x + e.r(), y + 1.4]]);
  }
  // Bands at the left and the last figure with a blue crown.
  for (const x of [5, 18, 20]) {
    line(red, 1.8, [[x, 7], [x - 2, 33], [x - 4, 68], [x - 7, 100]]);
    line(soot, 0.6, [[x - 0.6, 7], [x - 2.6, 33], [x - 4.6, 68], [x - 7.6, 100]]);
  }
  for (const y of [12, 31, 37, 40, 44, 67, 70, 74, 81, 88]) {
    line(red, 1.5, [[0, y], [19 - y * 0.06, y + 0.7]]);
    line(soot, 0.56, [[0, y - 0.65], [19 - y * 0.06, y + 0.05]]);
  }
  for (const y of [16, 23, 77, 84]) {
    line(soot, 1, [[4, y + 5], [11, y], [14, y + 4]]);
    line(red, 1.5, [[3, y + 1], [12, y + 4]]);
  }
  flat(soot, [[6, 50], [11, 50], [11.6, 52], [10.5, 54], [9, 54], [10, 59], [3, 60], [7, 53]]);
  flat(blue, [[6, 52], [6, 48], [8, 46], [11.8, 47], [11.4, 51], [8, 50]]);
  line('#73929a', 0.9, [[7, 50], [7.7, 47], [10, 47.7]]);
  line(soot, 1.1, [[5, 57], [10, 59], [13, 51], [12, 65]]);
  line(red, 1.4, [[6, 54], [9, 56], [5, 62]]);
}

/** The falcons face one another. Their different crowns survive just above their eyes. */
function falcon({ flat, oval, line }: Brushes, x: number, y: number, side: number): void {
  const path = (points: readonly V2[]): V2[] => points.map(([u, v]) => [x + u * side, y + v]);
  if (side > 0) {
    flat('#c88740', path([[-2, -1], [-1.4, -5], [0, -6], [1, -3], [1, 0]]));
    line(flax, 0.85, path([[-1, -2], [-0.6, -5]]));
  } else {
    flat(red, path([[-1.8, -1], [-2.8, -5.8], [-1.6, -5], [-0.5, -2.8], [1.3, -3], [1, -1]]));
    line(yellow, 0.55, path([[0, -2], [0.5, -5], [1.6, -5], [1.5, -4]]));
  }
  flat(soot, path([[1, -1.4], [2.7, -0.2], [1.6, 1.1], [1.7, 5], [-1, 9], [-6.8, 11], [-4.9, 6], [-2, 0]]));
  oval(yellow, x - 0.5 * side, y + 4.5, 2.2, 4.4, side * 0.32);
  oval(blue, x - 2.6 * side, y + 4.9, 1.8, 4.7, side * 0.56);
  for (let i = 0; i < 3; i++) {
    line(i === 1 ? '#46707b' : '#271f1e', 0.8, path([[-1, 2 + i], [-3.4, 4.6 + i], [-6.7, 9 + i]]));
  }
  line(red, 0.85, path([[-2, 1], [0, 2], [1.3, 2]]));
  oval(gilt, x, y, 1.75, 1.45);
  line(soot, 0.85, path([[-1.5, -0.6], [1.7, -0.5], [2.4, 0.3]]));
  oval(soot, x, y, 0.63, 0.72);
  line(gilt, 0.68, path([[-1, 7.6], [0, 9.4], [1.6, 9.6]]));
  line(red, 1.1, path([[-7, 10], [0, 10.2], [2.1, 10.5]]));
}

function tunic(e: Easel, { flat, line, oval }: Brushes): void {
  flat(flax, [[17, 74], [19, 53], [23, 42], [29, 37], [38, 34], [46, 33], [61, 38], [68, 46], [69, 90], [28, 99]]);
  flat(fold, [[25, 40], [31, 37], [27, 51], [24, 58], [21, 64], [19, 59]]);
  line(cream, 2, [[23, 52], [27, 40], [31, 37]]);
  flat('#e2c79d', [[32, 36], [40, 39], [49, 35], [57, 53], [53, 70], [31, 57]]);
  flat('#3c3030', [[28, 42], [30, 38], [34, 36], [31.5, 44], [29.6, 57], [26, 63]]);
  line(soot, 1.6, [[40, 69], [48, 46], [49, 35]]);
  flat('#ad8963', [[49, 34], [61, 37], [67, 44], [62, 67], [53, 76], [46, 70], [53, 56]]);
  for (let n = 0; n < 5; n++) {
    const x = 51 + n * 2;
    line(n % 2 === 0 ? cream : fold, e.near(1.9, 0.65), [[x, 36 + n], [x + 1, 44], [x - 0.6, 57], [x - 5, 70]], 0.74);
  }
  for (let n = 0; n < 7; n++) {
    const y = n * 2.2;
    line(n % 2 === 0 ? fold : cream, e.near(1.6, 0.6), [[30, 57 + y], [41, 67 + y], [54, 74 + y], [62, 75 + y]], 0.8);
  }
  line(cream, 2, [[24, 60], [28, 67], [47, 87]]);
  line(fold, 2.1, [[22, 63], [27, 73], [34, 80], [43, 94]]);
  line(cream, 1.6, [[19, 69], [34, 87], [38, 95]]);

  // The spray of leaves continues below the hand. Long dark stems cross the pale folds.
  line('#363128', 1.6, [[40, 45], [38, 51], [34, 60], [33, 71], [32, 80]]);
  for (let i = 0; i < 34; i++) {
    const y = 45 + i, side = i % 2 === 0 ? 1 : -1, x = 39 - Math.min(6, (y - 45) * 0.35);
    oval(e.of(['#272723', '#454031', '#565536', '#3f3929']), x + side * e.near(1.5, 0.6), y, 0.95, e.near(2.3, 0.8), side * e.near(0.75, 0.36));
  }
  flat(shade, [[48, 73], [41, 70], [32, 62], [30, 58], [31, 54], [35, 51], [41, 52], [43, 54], [43, 60], [50, 65]]);
  flat(skin, [[48, 71], [39, 65], [35, 61], [32, 56], [37, 52], [41, 53], [42, 60], [49, 66]]);
  for (let i = 0; i < 4; i++) {
    const x = 31.7 + i * 0.5, y = 55 + i * 1.65;
    line(shade, 1.9, [[x, y], [x + 3, y - 2], [x + 6, y - 2.4]]);
    line('#eca95b', 1.05, [[x, y - 0.4], [x + 3, y - 2.5], [x + 6, y - 2.8]]);
  }
  line('#e8a255', 2.1, [[40, 53], [38, 55], [39, 59]]);
  line(cream, 2.3, [[46, 70], [50, 64], [54, 57]]);
}

function sitter(e: Easel, { flat, line, oval }: Brushes): void {
  flat(shade, [[33, 36], [34, 29], [44, 25], [47, 35], [42, 38], [36, 38]]);
  flat(skin, [[38, 37], [43, 31], [44, 28], [46, 35], [42, 37.5]]);
  line(cream, 1, [[32, 36], [37, 38.3], [42, 38.5], [47, 36]]);
  oval(soot, 39.5, 19.6, 9, 9.3, -0.2);
  for (let i = 0; i < 28; i++) {
    const a = e.near(0, 1.64);
    oval(e.of([soot, '#40302b', '#1c1b1c']), 39.4 + 8 * Math.sin(a), 19.9 - 8.1 * Math.cos(a), 1.25, 1.6, a);
  }
  line(yellow, 0.9, [[31.5, 15.6], [34, 12.7], [39, 12.4], [44, 12], [48, 16]]);
  for (const x of [34, 36, 37.6, 40.3, 43.6]) oval(gilt, x, 12.3, 0.7, 1.25, x < 38 ? 0.84 : -0.86);
  oval('#b65d31', 47.6, 23.1, 1.6, 2.8, 0.2);
  oval(shade, 47.5, 23.2, 0.68, 1.6, 0.25);
  flat('#4a2920', [[32, 20], [45.8, 17], [47, 23], [45.3, 29], [41, 33], [37, 33], [33.5, 29]]);
  flat('#b56334', [[32.7, 18], [35, 15.7], [40, 16.1], [42.5, 15.5], [45.7, 18], [45.5, 25.6], [43, 29], [39, 31.8], [35.4, 29.5], [33, 25]]);
  oval('#eca858', 38.9, 18.6, 5.5, 2.4, -0.07, 0.88, 0.82);
  oval('#eaa155', 42.1, 25, 2.8, 2.9, -0.28, 0.84, 0.98);
  oval('#dd8440', 35.5, 25.5, 1.7, 2, 0.2, 0.85, 0.8);
  for (let k = 0; k < 20; k++) {
    const a = e.near(0, 1.34), x = 39.6 + 6.1 * Math.sin(a), y = 25 + 6.8 * Math.cos(a);
    oval('#3a241d', x, y, 0.35, e.near(0.83, 0.26), a * 0.32, 0.74);
  }
  for (const [x, y] of [[35.8, 22.3], [41.8, 21.6]] as const) {
    oval('#793621', x, y, 2.8, 1.9, -0.13, 0.81);
    line(soot, 0.9, [[x - 2.2, y - 1.6], [x, y - 2.4], [x + 2.2, y - 2.1]]);
    oval(cream, x, y, 2.28, 1.05, -0.13);
    line(soot, 0.6, [[x - 2.1, y - 0.2], [x - 0.3, y - 1.16], [x + 1.9, y - 0.65]]);
    oval('#170f0c', x, y, 1.08, 1.1);
    oval('#fff2db', x + 0.36, y - 0.34, 0.36, 0.42, 0, 0.76);
  }
  line(shade, 1.2, [[38.5, 22], [37.6, 26], [39.5, 26.3]]);
  line('#f6ba6e', 0.92, [[38.8, 22], [38.7, 25.6]]);
  line('#563025', 0.79, [[35.8, 28.1], [38.4, 27.3], [41.8, 27.6]]);
  oval('#c95032', 38.9, 28.9, 2.26, 0.84, -0.09);
  line('#50201b', 0.52, [[36.4, 28.7], [38.7, 28.6], [41.2, 28.3]]);
  line('#f1a15d', 0.62, [[38, 29.4], [40, 29.2]]);
}

/** Discoloured passages and fine scuffs. The losses in the cloth itself come last. */
function wear(e: Easel, { oval, line }: Brushes): void {
  for (const [x, y, w, h] of [[5, 24, 5, 15], [13, 29, 5, 13], [11, 65, 5, 6], [24, 58, 4, 9],
    [30, 74, 7, 13], [49, 49, 5, 9], [42, 83, 8, 6], [57, 66, 7, 10]] as const) {
    oval('#6d482e', x, y, w, h, 0.15, 0.47, 0.63);
    e.dabs(95, e.in((x - w) / 100, (y - h) / 100, (x + w) / 100, (y + h) / 100),
      () => e.about(rgb(e.of([flax, '#805031', '#a46a33', '#3f2e22']))), 0.024, 0.012, 1.4, 0.47);
  }
  for (let i = 0; i < 98; i++) {
    const x = e.r() * 69, y = e.r() * 100;
    if (x > 31 && x < 48 && y > 12 && y < 33) continue;
    line(e.of([soot, red, flax, cream]), 0.44, [[x, y], [x - 0.3, y + 3], [x - e.r(), y + 7]], 0.22);
  }
  e.brush(2100, 0.018, 0.01, 0.082, 0.52);
  e.dabs(2700, e.in(0, 0, e.a, 1), (x, y) => e.about(e.seen(x, y), 0.14), 0.014, 0.008, 1.45, 0.68);
}

function losses(e: Easel, { flat, oval, line }: Brushes): void {
  // Stagger the broken threads between corners. Keep the large holes plain throughout.
  function tear(path: readonly V2[]): void {
    const edge: V2[] = [];
    path.forEach(([x, y], i) => {
      const [u, v] = path[(i + 1) % path.length] ?? [x, y];
      const steps = Math.ceil(Math.hypot(u - x, v - y) / 1.3);
      for (let j = 0; j < steps; j++) {
        const a = e.near(x + (u - x) * j / steps, 0.56), b = e.near(y + (v - y) * j / steps, 0.62);
        edge.push([a, b]);
        if (e.r() < 0.56) oval(e.of([fold, soot, flax]), a, b, 0.65, e.near(0.96, 0.42), 0.12, 0.67);
      }
    });
    flat(backing, edge);
    // Threads pull out along the weave at a tear. Keep the same outline at each resolution.
    edge.forEach(([x, y], i) => {
      const length = .31 + .52 * Math.abs(Math.sin(17 * x + 6 * y));
      const dx = i % 3 === 0 ? length : .04, dy = i % 3 === 0 ? .04 : length;
      line(i % 4 < 2 ? flax : fold, .16, [[x - dx, y - dy], [x + dx, y + dy]], .61);
    });
  }
  tear([[-2, -2], [71, -2], [71, 13], [67, 14], [66, 10], [63, 10], [62, 13], [60, 12], [58, 6],
    [55, 7], [54, 5], [51, 6], [48, 3], [43, 2], [38, 5], [36, 3], [34, 5], [30, 4], [26, 5], [26, 7],
    [21, 9], [18, 6], [14, 6], [13, 3], [10, 1], [4, 1], [3, 7], [-2, 9]]);
  tear([[-2, 5], [4, 6], [4, 14], [2, 17], [5, 21], [3, 26], [0, 28], [1, 33], [7, 31], [7, 33],
    [4, 35], [3, 43], [0, 44], [2, 48], [2, 53], [5, 54], [2, 60], [6, 61], [5, 67], [2, 69],
    [1, 74], [5, 77], [1, 79], [2, 84], [0, 88], [1, 96], [-2, 100]]);
  tear([[71, 12], [68, 12], [69, 20], [65, 23], [63, 28], [60, 31], [59, 35], [62, 38], [61, 41],
    [66, 45], [66, 49], [61, 52], [60, 57], [57, 59], [55, 64], [59, 65], [60, 70], [57, 75],
    [54, 75], [55, 79], [51, 82], [47, 87], [41, 88], [39, 94], [37, 92], [35, 96], [32, 95],
    [28, 100], [25, 96], [27, 90], [25, 88], [23, 92], [18, 89], [14, 90], [11, 93], [8, 92],
    [5, 99], [1, 96], [-2, 101], [-2, 103], [71, 103]]);
  tear([[15, 1], [22, 2], [21, 5], [17, 5]]);
  tear([[21, 9], [26, 9], [24, 14], [22, 14]]);
  tear([[6, 9], [11, 9], [11, 18], [8, 17], [7, 14], [5, 14]]);
  tear([[15, 12], [17, 15], [14, 19], [14, 24], [11, 22], [12, 18]]);
  tear([[12, 30], [15, 36], [10, 37], [7, 35], [9, 31]]);
  tear([[49, 18], [52, 18], [51, 21], [49, 22]]);
  tear([[56, 27], [60, 27], [58, 33], [55, 32], [54, 29]]);
  tear([[19, 39], [23, 39], [23, 41], [20, 42]]);
  tear([[45, 48], [47, 50], [45, 56], [45, 60], [42, 57], [43, 52]]);
  tear([[54, 49], [57, 50], [54, 57], [51, 56]]);
  tear([[16, 54], [23, 56], [25, 59], [20, 60], [19, 63], [16, 61]]);
  tear([[4, 72], [7, 70], [9, 72], [6, 76]]);
  tear([[16, 78], [20, 80], [19, 85], [17, 86], [15, 83]]);
}

export function shroud(e: Easel): void {
  const b = brushes(e);
  registers(e, b);
  falcon(b, 27, 14.7, 1);
  falcon(b, 55.8, 15.7, -1);
  tunic(e, b);
  sitter(e, b);
  wear(e, b);
  // Brushing takes a different number of random values on finer cloth.
  e.reseed(SHROUD);
  losses(e, b);
}
