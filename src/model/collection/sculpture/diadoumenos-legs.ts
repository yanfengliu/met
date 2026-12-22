/** Weight is carried over the right ankle. The other heel clears the paving
 * and the foot turns out over the raised corner of the marble bed. */
import { bell, spot } from './carve.js';
import { foot } from './foot.js';
import type { Limb } from './limb.js';

export const planted: Limb = {
  start: [-.04, -1, .1], forward: [-.12, 0, 1], end: [.06, -1, .005],
  rows: [
    [-146, 913, 32, 107, 124], [-149, 880, 32, 106, 125],
    [-147, 833, 29, 103, 122], [-146, 759, 23, 98, 113],
    [-146, 677, 20, 89, 93], [-147, 619, 14, 75, 79],
    [-147, 578, 13, 69, 73], [-145, 550, 13, 68, 76],
    [-144, 534, 12, 64, 73], [-145, 515, 11, 64, 71],
    [-146, 490, 7, 63, 67], [-145, 462, 0, 61, 64],
    [-142, 427, -4, 65, 64], [-137, 391, -7, 70, 65],
    [-136, 345, -3, 67, 65], [-135, 314, 3, 60, 61],
    [-130, 268, 11, 53, 54], [-122, 214, 23, 44, 46],
    [-113, 164, 31, 35, 42], [-109, 132, 37, 36, 40],
    [-108, 109, 41, 41, 43],
  ],
  sculpt: ([x, y, z], a) => {
    const b = Math.sin(a), c = Math.cos(a), lateral = Math.max(0, b);
    const quad = bell((y - 748) / 155) * Math.max(0, c) ** 4;
    const knee = spot((x + 142) / 39, (y - 520 + 5 * b) / 24) * c;
    const upper = spot((x + 142) / 54, (y - 543 + 8 * b) / 9) * c;
    const inner = bell((y - 596) / 69) * Math.max(0, .65 * c - .8 * b) ** 4;
    const calf = bell((y - 363) / 86) * Math.max(0, -.67 * c - .85 * b) ** 6;
    const ankle = bell((y - 108 + 8 * b) / 22) * b ** 4;
    return [x - 9 * lateral ** 3 * bell((y - 819) / 92) + 11 * inner + 9 * calf - 5 * ankle * b -
      14 * Math.max(0, -b) ** 3 * bell((y - 923) / 88),
      y + 3 * quad, z + 8 * quad + 8 * knee - 7 * upper + 9 * inner - 6 * calf];
  },
  finish: foot(false, [-106, 11, 39], [-.167, 0, .99], [0, 1, 0], 2.07, 0, true),
};

export const raised: Limb = {
  start: [.065, -1, .11], forward: [.23, 0, 1], end: [-.20, -1, -.28],
  rows: [
    [36, 898, 47, 102, 119], [40, 850, 53, 100, 119],
    [47, 795, 59, 102, 117], [54, 730, 64, 98, 105],
    [62, 668, 67, 89, 93], [66, 612, 67, 80, 81],
    [66, 567, 65, 69, 75], [66, 528, 52, 65, 74],
    [67, 502, 43, 69, 69], [67, 478, 32, 69, 66],
    [64, 458, 17, 66, 65], [62, 437, -5, 59, 62],
    [59, 404, -39, 63, 65], [54, 371, -78, 69, 67],
    [49, 344, -110, 67, 64], [43, 305, -132, 55, 60],
    [40, 276, -143, 45, 54], [47, 248, -154, 39, 46],
    [53, 226, -162, 36, 44], [57, 206, -169, 39, 43],
  ],
  sculpt: ([x, y, z], a) => {
    const b = Math.sin(a), c = Math.cos(a);
    const quad = bell((y - 734) / 154) * Math.max(0, c) ** 4;
    const outer = bell((y - 714) / 111) * Math.max(0, -b) ** 5;
    const inside = bell((y - 602) / 64) * Math.max(0, .64 * c + .81 * b) ** 5;
    const knee = spot((x - 83) / 45, (y - 486 - 9 * b) / 34);
    const fold = spot((x - 90) / 37, (y - 464 + 16 * b) / 12);
    const calf = bell((y - 381) / 61) * Math.max(0, -.62 * c + .81 * b) ** 5;
    return [x + 4 * outer - 9 * inside + 6 * knee - 10 * calf +
      16 * Math.max(0, b) ** 3 * bell((y - 915) / 87), y - 4 * knee + 6 * calf,
      z + 8 * quad + 6 * inside + 11 * knee - 7 * fold - 9 * calf];
  },
  finish: foot(true, [19, 104, -194], [.831, -.402, .388], [.38, .9, .21], 2.19, 0, true),
};
