/** The weight falls towards the left leg. The other foot turns nearly
 * across the slope on its higher, rear edge. */
import { bell, spot } from './carve.js';
import { foot } from './foot.js';
import type { Limb } from './limb.js';

export const advance: Limb = {
  start: [.05, -.93, .37], forward: [.19, .41, .92], end: [-.02, -.995, -.07],
  rows: [
    [-131, 1124, -29, 107, 130], [-125, 1068, -6, 106, 128],
    [-117, 1006, 15, 101, 121], [-110, 952, 32, 95, 110],
    [-103, 909, 46, 84, 97], [-100, 873, 55, 77, 90],
    [-97, 832, 68, 73, 85], [-95, 798, 76, 68, 82],
    [-94, 768, 80, 60, 76], [-92, 741, 83, 60, 68],
    [-89, 706, 85, 60, 63], [-87, 674, 85, 63, 64],
    [-85, 628, 85, 70, 67], [-85, 585, 87, 73, 72],
    [-87, 524, 91, 72, 71], [-95, 463, 100, 62, 65],
    [-103, 404, 114, 48, 57], [-113, 351, 126, 42, 53],
    [-118, 313, 129, 39, 49], [-121, 291, 131, 40, 47],
  ],
  sculpt: ([x, y, z], a, i) => {
    const c = Math.cos(a), s = Math.sin(a);
    const patella = Math.max(0, .96 * c + .29 * s) ** 6 * bell((i - 8.86) / 1.06);
    const tendon = Math.max(0, .89 * c + .51 * s) ** 7 * bell((i - 13.2) / 3.06);
    const muscle = Math.max(0, .72 * c - .72 * s) ** 5 * bell((i - 3.3) / 3.1);
    const inside = Math.max(0, .66 * c + .72 * s) ** 4 * bell((i - 6.53) / 1.6);
    const bone = spot(c / .47, (i - 18.44 + .58 * s) / .84);
    const fold = Math.max(0, -c) * bell((i - 8.85) / .74);
    return [
      x + ([24, 17, 7][i] ?? 0) * Math.max(0, s) ** 2 - 8 * inside + 9 * muscle - 6 * patella - 7 * tendon - 7 * s * bone,
      y + 12 * inside + 5 * s * bone,
      z + 11 * muscle + 11 * inside + 23 * patella + 9 * tendon + 11 * fold,
    ];
  },
  finish: foot(true, [-121, 175, 108], [.19, -.19, 1], [0, 1, .19], 2.16, -1.9, true),
};

export const trail: Limb = {
  start: [-.035, -.99, .13], forward: [-.24, .1, .97], end: [.31, -.9, -.26],
  rows: [
    [-332, 1118, -103, 106, 126], [-339, 1062, -93, 103, 123],
    [-343, 1002, -76, 99, 113], [-347, 941, -58, 91, 102],
    [-348, 891, -47, 81, 91], [-348, 850, -40, 74, 85],
    [-346, 820, -37, 72, 81], [-341, 791, -35, 65, 75],
    [-333, 767, -34, 65, 69], [-322, 737, -42, 60, 63],
    [-302, 710, -60, 56, 60], [-279, 688, -78, 59, 64],
    [-252, 661, -98, 63, 69], [-226, 625, -123, 71, 74],
    [-198, 579, -153, 72, 74], [-164, 530, -183, 63, 65],
    [-136, 488, -210, 47, 56], [-113, 448, -230, 42, 49],
    [-93, 413, -245, 39, 48], [-78, 381, -255, 40, 45],
  ],
  sculpt: ([x, y, z], a, i) => {
    const c = Math.cos(a), s = Math.sin(a);
    const front = Math.max(0, .92 * c + .39 * s);
    const muscle = Math.max(0, .42 * c + .92 * s) ** 4 * bell((i - 3.1) / 2.66);
    const inner = Math.max(0, .81 * c - .55 * s) ** 4 * bell((i - 5.7) / 1.8);
    const fold = Math.max(0, -.68 * c - .71 * s) ** 4 * bell((i - 8.1) / 1.07);
    const ankle = spot((c + .34 * s) / .5, (i - 18.4) / .69);
    const knee = front ** 6 * bell((i - 7.8) / .97);
    const shin = front ** 7 * bell((i - 12.2) / 2.93);
    return [x - ([16, 13, 4][i] ?? 0) * Math.max(0, -s) ** 2 - 11 * muscle + 12 * inner - 14 * knee - 8 * shin - 5 * s * ankle - 15 * fold,
      y - 7 * knee + 14 * fold, z + 16 * knee + 13 * shin + 11 * muscle + 10 * inner + 13 * fold];
  },
  finish: foot(false, [-75, 249, -254], [-.886, -.1, .46], [0, 1, .19], 2.14, -1, true),
};
