/** The left arm folds up past the narrow marble bridge to the surviving fist.
 * The opposite arm breaks diagonally above the chip in the forearm. */
import { bell, loft, place, spot, sweep } from './carve.js';
import type { Node } from './carve.js';
import type { Limb } from './limb.js';
import type { Out } from './out.js';
import { basisFrom, noise, smooth } from './vec.js';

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
      z + 28 * crest - 11 * cord + 3 * ridge - 15.8 * smooth(107, 153, z) *
        spot((x - 246) / 49, (y - 1647) / 38)];
  },
};

/** The conspicuous short broken end faces outward. Its remaining joint
 * tapers at the back of the hand. A series of inward sections picks up
 * the pitted face of the break and keeps its edge blunt. */
function stump(o: Out): void {
  place(o, [268.5, 1652, 163], basisFrom([-.338, -.279, 1], [0, 1, 0]), 1, () => {
    loft(o, [
      [9, -14, 2, 13.6, 14], [3.4, -2, 1.5, 14.2, 14], [0, 10, 0, 13.6, 13.8],
      [-1, 18, 0, 12, 13], [-1, 20, 0, 10.7, 11.2],
      [-1, 20.4, 0, 8, 8.4], [-1, 20.6, 0, 4, 4], [-1, 20.7, 0, 1.4, 1.4],
    ], [6, 18], ([x, y, z], a) => {
      const lip = smooth(10, 20, y);
      const grain = noise(x / 3.42, y / 5.7, z / 3.67) + .38 * noise(z, x, y);
      const q = (1 + lip * (.062 * Math.sin(3 * a) + .039 * grain));
      return [q * x, y + lip * (1.49 * grain + z * .28), q * z];
    }, (a, t) => .946 + .094 * Math.cos(a) + .044 * Math.sin(9 * a + t * 31), 2);
  });
}

function digits(o: Out): void {
  const fingers: Node[][] = [
    [[236, 1646, 107, 16], [217, 1640, 104, 13], [204, 1639, 114, 12], [202, 1637, 124, 8.36], [203, 1637, 128, 4]],
    [[241, 1671, 116, 11.5], [211, 1665, 116, 14], [209, 1639, 125, 11.8], [214, 1622, 128, 10.4], [218, 1619, 125, 6.1]],
    [[266, 1673, 132, 10], [240, 1674, 142, 15], [222, 1651, 146, 13], [230, 1630, 146, 13], [243, 1614, 141, 10]],
    [[288, 1668, 137, 11.72], [265, 1665, 154, 17], [244, 1644, 166, 16.8], [248, 1619, 157, 14], [254, 1605, 151, 9.8]],
  ];
  stump(o);
  for (const [index, finger] of fingers.entries()) {
    sweep(o, finger, {
      sides: [6, index === 3 ? 20 : 16], steps: index === 3 ? 6 : 4, depth: .965,
      warp: ([x, y, z], a, t) => {
        const broken = smooth(.44, .77, t) * smooth(1, 3, index);
        const side = x - 249 + .171 * (y - 1627);
        const loss = index === 3 ? smooth(.277, .532, t) *
          Math.max(0, z - 163 + .36 * side - .39 * (y - 1624)) : 0;
        const chip = broken * noise(x / 4, y / 3, z / 4);
        const nail = spot((x - 214) / 7, (y - 1631) / 10) * smooth(131, 138, z);
        const facet = Math.cos(4 * a) * smooth(0, .412, t) * (1 - .51 * smooth(.67, 1, t));
        return [x + chip - .094 * loss, y + chip * 1.61 - 1.11 * facet,
          z + nail + 1.61 * chip - 1.03 * facet - .774 * loss];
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
