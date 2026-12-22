/** The left arm folds up past the narrow marble bridge to the surviving fist.
 * The opposite arm breaks diagonally above the chip in the forearm. */
import { bell, loft, spot, sweep } from './carve.js';
import type { Node } from './carve.js';
import type { Limb } from './limb.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';

export const broken: Limb = {
  start: [-.94, -.34, .09], forward: [.18, -.1, 1], end: [-.26, .88, .4],
  rows: [
    [-233, 1471, 17, 84, 82], [-264, 1448, 18, 72, 70], [-287, 1415, 21, 65, 67],
    [-313, 1385, 31, 61, 67], [-343, 1338, 51, 61, 63],
    [-369, 1300, 66, 56, 57], [-393, 1278, 81, 47, 49],
    [-408, 1271, 108, 45, 53], [-422, 1297, 137, 47, 49],
    [-430, 1337, 160, 46, 49], [-445, 1378, 176, 41, 46],
    [-454, 1405, 185, 35, 41], [-461, 1422, 189, 34, 40],
    [-464, 1430, 191, 34, 39], [-465, 1433, 192, 32, 37],
    [-465, 1435, 193, 26, 31], [-465, 1437, 193, 15, 18],
  ],
  tip: [-465, 1434, 194],
  sculpt: ([x, y, z], a, j) => {
    const c = Math.cos(a), s = Math.sin(a);
    const head = bell(j / 1.18) * Math.max(0, s);
    const biceps = bell((j - 3.7) / 1.46) * Math.max(0, c) ** 4;
    const bend = Math.max(0, 1 - (y - 1228) / 43) * bell((j - 7.2) / .74);
    const edge = smooth(10, 13, j), notch = smooth(11, 13, j) * bell((x + 452) / 18) * smooth(193, 222, z);
    const stone = noise(x / 9, y / 9, z / 9);
    return [x - 5 * head - 4 * bend + edge * 1.6 * stone,
      y + 11 * head - 19 * bend - 11 * notch + edge * (4 * Math.sin(3 * a) + 2.5 * stone),
      z + 8 * biceps - 5 * notch + 2.3 * edge * stone];
  },
};

export const folded: Limb = {
  start: [.95, -.19, -.13], forward: [0, 0, 1], end: [-.96, -.12, .17],
  rows: [
    [214, 1512, 20, 74, 82], [249, 1491, 8, 68, 74], [273, 1475, -4, 57, 64],
    [302, 1462, -7, 61, 75], [335, 1451, -11, 62, 72],
    [370, 1433, -17, 55, 60], [398, 1419, -22, 46, 45],
    [427, 1409, -17, 43, 43], [449, 1415, 5, 43, 42],
    [452, 1443, 34, 46, 48], [444, 1478, 55, 50, 54],
    [427, 1525, 77, 47, 54], [402, 1572, 93, 41, 45],
    [374, 1614, 113, 32, 38], [354, 1635, 127, 30, 33],
    [334, 1647, 136, 29, 30], [304, 1654, 138, 37, 29],
    [276, 1660, 139, 44, 32], [253, 1660, 137, 47, 32],
    [237, 1657, 134, 41, 28], [221, 1652, 128, 26, 22],
  ],
  tip: [213, 1648, 126],
  sculpt: ([x, y, z], a, j) => {
    const c = Math.cos(a), s = Math.sin(a);
    const crest = bell((j - 3.78) / 1.11) * Math.max(0, c) ** 3;
    const cord = bell((j - 5.39) / .92) * Math.max(0, c) ** 4;
    const triceps = bell((j - 4.4) / 2.51) * Math.max(0, s) ** 5;
    const outer = bell((j - 8.8) / .98) * smooth(455, 490, x);
    const ridge = Math.sin(a * 4 - j * .28) * bell((j - 12.8) / 1.92);
    const tendon = spot((j - 16.7) / 2.1, (y - 1680) / 15) * Math.cos((z - 134) * .27);
    return [x + 11 * outer - 3.2 * ridge, y - 9 * triceps + 6 * crest + 2.1 * tendon,
      z + 28 * crest - 11 * cord + 3 * ridge];
  },
};

function digits(o: Out): void {
  const fingers: Node[][] = [
    [[236, 1646, 107, 16], [217, 1640, 104, 13], [204, 1639, 114, 12], [202, 1637, 125, 8]],
    [[239, 1677, 111, 15], [211, 1660, 118, 15], [210, 1638, 128, 12], [218, 1623, 128, 10], [221, 1622, 126, 6]],
    [[271, 1670, 134, 16], [238, 1672, 138, 15], [219, 1655, 148, 14], [227, 1634, 145, 12], [241, 1617, 136, 8]],
    [[294, 1666, 139, 15], [266, 1668, 154, 16], [241, 1645, 165, 15], [243, 1617, 158, 13], [249, 1607, 149, 11]],
    [[297, 1661, 151, 15], [282, 1656, 164, 14], [268, 1649, 174, 13], [263, 1643, 181, 12]],
  ];
  for (const [index, finger] of fingers.entries()) {
    sweep(o, finger, {
      sides: [6, 14], steps: 4, depth: .93,
      warp: ([x, y, z], a, t) => {
        const broken = smooth(.44, .92, t) * smooth(1, 4, index);
        const chip = broken * noise(x / 4, y / 3, z / 4);
        const nail = spot((x - 214) / 7, (y - 1631) / 10) * smooth(131, 138, z);
        return [x + 1.29 * chip, y + chip * 2.08, z + nail + 1.47 * chip - .74 * Math.cos(3 * a)];
      },
      shade: (a, t) => .94 + .09 * Math.cos(a) + .05 * Math.cos(4 * Math.PI * t),
    });
  }
  loft(o, [[255, 1602, 126, 8, 8], [256, 1607, 124, 14, 15], [259, 1613, 123, 20, 17],
    [261, 1632, 126, 26, 23], [263, 1641, 128, 28, 28]], [7, 19], ([x, y, z]) => {
    const e = 1.1 * noise(x / 8, y / 6, z / 7);
    return [x + e, y + 2 * e, z - e];
  }, undefined, 2);
}

export function fist(o: Out): void {
  o.part('fist', () => { digits(o); });
}
