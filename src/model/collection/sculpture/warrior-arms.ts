/** The hand and spear on the right survive only as rough stubs. A pair
 * of raised lips frames the broad shield strap on the left forearm. */
import { bell, loft, place, sweep, turn } from './carve.js';
import type { Limb } from './limb.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';

export const raised: Limb = {
  start: [-.98, -.09, .14], forward: [.13, 0, 1], end: [.25, .77, .43],
  rows: [
    [-456, 1841, -135, 81, 80], [-497, 1836, -127, 79, 79],
    [-532, 1837, -121, 76, 82], [-562, 1838, -116, 78, 86],
    [-598, 1843, -108, 74, 83], [-643, 1848, -95, 64, 71],
    [-683, 1852, -82, 56, 58], [-707, 1855, -72, 51, 55],
    [-725, 1862, -57, 48, 52], [-729, 1881, -45, 48, 51],
    [-725, 1908, -29, 50, 58], [-721, 1947, -12, 53, 60],
    [-714, 1984, 6, 49, 55], [-704, 2028, 27, 40, 48],
    [-687, 2066, 44, 33, 37], [-676, 2084, 54, 32, 30],
    [-670, 2100, 64, 36, 32], [-665, 2118, 75, 41, 33],
    [-662, 2138, 85, 37, 29], [-660, 2148, 91, 33, 26],
  ],
  tip: [-663, 2150, 95],
  sculpt: ([x, y, z], a, i) => {
    const c = Math.cos(a), s = Math.sin(a);
    const fold = Math.max(0, -s + .05 * c) * smooth(1.5, -.5, i);
    const high = Math.max(0, s) ** 3 * bell((i - .64) / 1.43);
    const elbow = Math.max(0, -s * .90 - c * .28) ** 3 * bell((i - 8.1) / .91);
    const tendon = 6 * bell((i - 12) / 2.1) * Math.max(0, c) ** 3;
    return [x + 10 * fold - 13 * elbow, y - 14 * fold - 7 * elbow + 6 * high, z + tendon];
  },
};

export const shield: Limb = {
  start: [.95, -.26, -.2], forward: [.19, 0, .98], end: [-.02, -.14, .98],
  rows: [
    [-30, 1797, -206, 76, 81], [-7, 1763, -210, 74, 80],
    [-4, 1717, -213, 72, 74], [3, 1684, -217, 63, 71],
    [16, 1636, -221, 60, 70], [27, 1595, -225, 53, 65],
    [43, 1555, -228, 51, 59], [61, 1523, -229, 47, 53],
    [73, 1499, -224, 47, 52], [80, 1478, -210, 50, 54],
    [84, 1466, -186, 55, 56], [86, 1458, -160, 56, 56],
    [86, 1454, -133, 54, 56], [86, 1451, -104, 48, 54],
    [86, 1448, -93, 45, 49], [86, 1448, -90, 42, 47],
    [86, 1448, -87, 29, 32],
  ],
  tip: [86, 1447, -87],
  sculpt: ([x, y, z], a, i) => {
    const s = Math.sin(a);
    const fold = Math.max(0, s) ** 2;
    const cap = Math.max(0, -s) * smooth(2, 0, i);
    const broken = smooth(10, 15, i);
    const dent = broken * (12 * noise(x / 11, y / 15, z / 13) + .082 * (y - 1448) - .16 * (x - 86));
    return [x + ([8, 31, 22, 11][i] ?? 0) * fold, y + 7 * cap + ([10, -12, -5, -2][i] ?? 0) * fold, z + dent];
  },
};

export function remnants(o: Out): void {
  o.part('strap', () => {
    place(o, [86, 1452, -144], turn(7, 101, 3), 1, () => {
      loft(o, [[0, -38, 0, 58, 59], [0, -36, 0, 64, 65], [0, -32, 0, 65, 66],
        [0, -27, 0, 58, 61], [0, -21, 0, 59, 60], [0, 7, 0, 59, 61],
        [0, 11, 0, 64, 65], [0, 14, 0, 65, 66], [0, 19, 0, 62, 63],
        [0, 21, 0, 56, 57], [0, 22, 0, 50, 50]], [14, 39],
      ([x, y, z], a) => {
        const chip = 1.36 * noise(x / 8.3, y / 11, z / 9.3);
        return [x + 5 * Math.sin(a * 3) + chip, y + 8 * Math.sin(a + .28) - 3.2 * Math.cos(3 * a),
          z + 3.8 * Math.cos(4 * a) + chip];
      }, (_a, t) => .94 - .32 * bell((t - .36) / .11), 2);
    });
  });
  o.part('grip', () => {
    // The unequal high points either side of the remaining palm.
    sweep(o, [[-674, 2105, 51, 22], [-668, 2141, 75, 25.4], [-659, 2174, 92, 18],
      [-654, 2182, 96, 14]], { sides: [7, 17], depth: .79,
      warp: ([x, y, z], a) => [x + 3 * Math.sin(3 * a), y, z + 3.1 * Math.sin(a * 5 + .06 * y)] });
    sweep(o, [[-649, 2114, 72, 22], [-633, 2131, 84, 24], [-618, 2148, 93, 19.5]], {
      sides: [7, 16], depth: .82,
      warp: ([x, y, z], a) => [x + 2 * Math.sin(3 * a), y + 3 * Math.cos(4 * a), z],
    });
    sweep(o, [[-669, 2104, 72, 24], [-650, 2071, 61, 23], [-634, 2056, 49, 19.5]],
      { sides: [7, 18], depth: .86, warp: ([x, y, z], a) => [x + 2.7 * Math.sin(a * 4), y, z] });
  });
  o.part('bridges', () => {
    sweep(o, [[-502, 1878, -123, 24], [-499, 1910, -114, 26], [-503, 1926, -110, 16],
      [-506, 1934, -104, 8]], { sides: [6, 17], depth: .85,
      warp: ([x, y, z], a) => [x + 2.1 * Math.sin(a * 2), y, z + 2.4 * Math.sin(a * 3)] });
    sweep(o, [[-409, 1200, -96, 27], [-439, 1233, -96, 25], [-455, 1250, -90, 16]],
      { sides: [6, 14], depth: .8 });
  });
}
