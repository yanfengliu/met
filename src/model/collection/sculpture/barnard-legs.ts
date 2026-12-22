/** The overhanging soles turn towards the visitor in opposite directions.
 * The inside foot carries the standing man. The raised one dissolves into
 * the stone around the small bat before a single big toe breaks free. */
import { bell } from './carve.js';
import { foot } from './foot.js';
import type { Limb } from './limb.js';

export const planted: Limb = {
  start: [-.18, -.96, .14], forward: [-.24, 0, .97], end: [-.05, -.998, .02],
  rows: [
    [-188, 1381, -314, 124, 165],
    [-219, 1249, -253, 145, 158], [-233, 1177, -231, 139, 149],
    [-241, 1091, -203, 120, 136], [-248, 1012, -178, 103, 111],
    [-256, 959, -162, 88, 101], [-259, 923, -155, 89, 95],
    [-255, 876, -149, 87, 87],
    [-247, 742, -141, 99, 105], [-240, 674, -147, 107, 113],
    [-231, 611, -151, 96, 103], [-225, 537, -156, 72, 89],
    [-218, 451, -164, 63, 80],
    [-218, 332, -176, 64, 79],
  ],
  sculpt: ([x, y, z], a, j) => {
    j += j >= 8 ? 2 : 1;
    const c = Math.cos(a), s = Math.sin(a);
    const kneecap = Math.max(0, .83 * c + .55 * s) ** 4 * bell((j - 7) / .94);
    const tendon = Math.max(0, .75 * c + .65 * s) ** 8 * bell((j - 10.9) / 2.42);
    const sweep = Math.max(0, .72 * c - .69 * s) ** 4 * bell((j - 5) / 1.44);
    const gastrocnemius = Math.max(0, .58 * s - .66 * c) ** 2 * bell((j - 10.4) / 1.26);
    return [x - 8 * kneecap - 7 * tendon + 13 * sweep - 13 * gastrocnemius,
      y + 6 * sweep, z + 27 * kneecap + 12 * tendon + 18 * sweep - 9 * gastrocnemius];
  },
  finish: foot(false, [-225, 191, -173], [.35, 0, .91], [.04, 1, -.05], 2.83),
};

export const raised: Limb = {
  start: [0, -.48, .88], forward: [.03, .88, .48],
  rows: [
    [75, 1426, -181, 122, 143],
    [33, 1384, -52, 125, 138], [7, 1362, 14, 121, 129],
    [-12, 1328, 82, 108, 114], [-19, 1290, 141, 98, 102],
    [-17, 1259, 183, 88, 89], [5, 1224, 211, 85, 96],
    [53, 1184, 230, 86, 93], [113, 1143, 246, 96, 102],
    [176, 1093, 271, 108, 104], [229, 1030, 304, 105, 103],
    [317, 909, 382, 74, 77],
    [350, 854, 407, 64, 73], [366, 795, 426, 83, 81],
    [350, 742, 451, 97, 88], [310, 704, 482, 105, 87],
    [272, 679, 511, 84, 60], [238, 654, 522, 54, 38],
  ],
  tip: [209, 640, 541],
  sculpt: ([x, y, z], a, j) => {
    const c = Math.cos(a), s = Math.sin(a);
    j += j >= 11 ? 2 : 1;
    const kneecap = Math.max(0, .67 * c + .75 * s) ** 4 * bell((j - 6.32) / .92);
    const line = bell((j - 11.6) / 2.61) * Math.sin(4 * a + .27 * j);
    const notch = Math.max(0, -c) * bell((j - 6.7) / 1.38);
    const top = Math.max(0, .96 * c + .31 * s) ** 2 * bell((j - 3.4) / 1.9);
    return [x - 29 * kneecap - 6 * notch, y + 12 * notch + 20 * top, z + 24 * top + 22 * kneecap + 6 * line];
  },
};

export const forward: Limb = {
  start: [-1, -.03, .03], forward: [.04, .35, -.89], end: [-.016, -.4, .916],
  rows: [
    [-15, 341, 209, 148, 163],
    [-192, 348, 175, 143, 155], [-281, 356, 155, 134, 144],
    [-354, 373, 136, 123, 136], [-426, 399, 118, 110, 119],
    [-478, 404, 107, 101, 108], [-528, 394, 115, 97, 99],
    [-574, 367, 141, 92, 92], [-618, 338, 169, 94, 94],
    [-668, 308, 201, 101, 103], [-730, 290, 242, 99, 109],
    [-799, 275, 280, 90, 93],
    [-912, 253, 327, 60, 73], [-963, 256, 349, 67, 71],
    [-995, 267, 391, 69, 84],
  ],
  sculpt: ([x, y, z], a, j) => {
    const c = Math.cos(a), s = Math.sin(a);
    j += j >= 12 ? 2 : 1;
    if (j <= 2) {
      // Leave a fold between the thighs where the left one bends sharply away.
      const t = Math.max(0, (y - 333) / 156);
      return [x - t * (j === 1 ? 8 : 1.2), y - t * t * (j === 1 ? 54 : 13.5), z];
    }
    const kneecap = Math.max(0, c * .8 + s * .55) ** 3 * bell((j - 7) / 1.12);
    const cord = Math.max(0, .45 * c - .88 * s) ** 5 * bell((j - 6.55) / 2.45);
    const muscle = Math.max(0, -.75 * c + .66 * s) ** 4 * bell((j - 10.35) / 1.5);
    return [x - kneecap * 13, y + kneecap * 15 - 12 * muscle, z - kneecap * 9 + 23 * cord + muscle * 19];
  },
  finish: foot(false, [-1001, 202, 538], [-.88, .45, .18], [.33, .25, -1], 3.23, -3.9),
};

export const crossed: Limb = {
  start: [-.97, .04, -.24], forward: [-.43, .54, -.77], end: [-.166, -.067, .984],
  rows: [
    [5, 653, 238, 164, 164], [-71, 639, 116, 156, 153],
    [-80, 647, 9, 134, 142],
    [-63, 642, -76, 125, 136], [-72, 650, -151, 119, 121],
    [-86, 655, -219, 101, 106], [-136, 654, -269, 99, 98],
    [-190, 642, -305, 90, 97], [-257, 622, -312, 97, 101],
    [-346, 605, -291, 98, 112], [-422, 587, -271, 90, 102],
    [-504, 570, -253, 84, 87],
    [-629, 531, -234, 63, 72], [-675, 516, -219, 68, 74],
    [-707, 496, -182, 69, 78],
  ],
  sculpt: ([x, y, z], a, j) => {
    const c = Math.cos(a), s = Math.sin(a);
    j += j >= 12 ? 2 : 1;
    if (j === 1) {
      const inner = Math.max(0, s) ** 3;
      return [x - inner * 38, y + inner * 12, z + inner * 49];
    }
    const knee = Math.max(0, c) ** 4 * bell((j - 7) / .96);
    const calf = Math.max(0, -.73 * c + .66 * s) ** 4 * bell((j - 10) / 1.9);
    return [x + 9 * knee, y + 11 * knee + 12 * calf, z - 16 * knee + 19 * calf];
  },
  finish: foot(true, [-731, 486, -38], [-.65, -.74, -.16], [.26, .17, -1], 2.92, -2.4),
};
