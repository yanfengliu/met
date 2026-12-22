/** The near arm crosses behind the child and comes back over his ribs. His
 * outer arm hooks over her wrist. The opposite hand curls round the vine. */
import type { Node } from './carve.js';
import { bell, spot } from './carve.js';
import { hand, handPoint } from './hand.js';
import type { Limb } from './limb.js';
import type { V3 } from './vec.js';

const palm: V3 = [336, 1444, 181];
const hold = hand({
  left: true, wrist: palm, knuckles: [282, 1471, 207], back: [.35, -.2, .96], width: 40,
  fingers: [
    [[339, 1491, 184, 14], [335, 1505, 178, 13], [321, 1518, 162, 11], [306, 1525, 149, 10], [294, 1530, 141, 8]],
    [[288, 1502, 212, 10.2], [267, 1512, 207, 9.9], [253, 1520, 198, 9.4], [242, 1524, 189, 8.9], [234, 1525, 180, 8.2]],
    [[279, 1481, 208, 10.6], [260, 1487, 200, 10.5], [246, 1490, 190, 9.5], [236, 1491, 182, 8.9], [228, 1490, 171, 8.2]],
    [[271, 1461, 201, 10.1], [254, 1466, 192, 9.8], [241, 1469, 182, 9.4], [233, 1469, 172, 8.8], [226, 1468, 161, 8.1]],
    [[267, 1442, 196, 9.1], [254, 1445, 188, 8.4], [243, 1448, 181, 7.7], [236, 1450, 172, 7.4], [230, 1451, 162, 7]],
  ],
});

export const cradle: Limb = {
  start: [.8, -.57, .10], forward: [-.24, 0, .97], end: [-.56, .5, .69], finish: hold,
  rows: [
    [154, 1472, 66, 56, 59], [174, 1457, 66, 59, 63],
    [192, 1436, 61, 54, 61], [218, 1401, 43, 47, 55],
    [251, 1359, 26, 45, 52], [283, 1322, 13, 41, 46],
    [306, 1301, 5, 39, 42], [330, 1292, 12, 38, 39],
    [346, 1297, 26, 45, 41], [354, 1315, 50, 50, 46],
    [358, 1340, 77, 49, 47], [357, 1369, 106, 45, 42],
    [351, 1403, 142, 34, 35], [342, 1428, 165, 29, 30],
    [...palm, 28, 25],
  ],
  sculpt: ([x, y, z], a, j) => {
    const s = Math.sin(a), c = Math.cos(a);
    const elbow = bell((j - 7.5) / 1.55);
    const notch = elbow * Math.max(0, c * .53 - s * .84) ** 2;
    const inside = Math.max(0, c * .58 - s * .81);
    const arc = inside * (bell((j - 8.9) / 1.51) - bell((j - 5.9) / 1.56));
    const shoulder = bell((j - 1) / 1.55) * Math.max(0, s);
    return [x - 9 * shoulder + 3 * notch + 13 * arc, y + 5 * shoulder - 12 * notch, z + 10 * arc];
  },
};

const wrist: V3 = [-110, 2036, 280];
const along: V3 = [34, 40, 57];
const back: V3 = [-.59, .34, .75];
const joints: Node[][] = [
  [[-47, 34, 2, 13], [-54, 53, 0, 13], [-54, 69, -12, 12], [-49, 83, -25, 10], [-44, 92, -37, 9]],
  [[-29, 83, 1, 10.5], [-30, 105, 2, 10.2], [-29, 118, -10, 9.8], [-27, 118, -29, 9.3], [-25, 107, -40, 8.6]],
  [[-10, 84, 2, 10.7], [-9, 109, 2, 10.1], [-8, 123, -11, 10], [-6, 121, -30, 9.5], [-6, 106, -41, 8.8]],
  [[11, 82, 1, 10.2], [12, 106, 0, 9.9], [12, 118, -13, 9.6], [14, 115, -32, 9.2], [13, 100, -40, 8.4]],
  [[30, 76, 0, 9.4], [31, 96, -1, 9.1], [32, 107, -10, 8.6], [32, 104, -26, 8.2], [32, 93, -34, 7.4]],
];
const grip = hand({
  left: false, wrist, back, knuckles: [-76, 2076, 337], width: 40,
  fingers: joints.map(path => path.map(p => handPoint(wrist, along, back, p))),
});

export const reach: Limb = {
  start: [-.64, .74, -.18], forward: [-.22, 0, .98], end: [.29, .57, .78],
  finish: grip,
  rows: [
    [-58, 1624, 28, 61, 58], [-66, 1658, 27, 55, 59],
    [-82, 1692, 34, 52, 61], [-101, 1727, 39, 46, 53],
    [-122, 1784, 57, 37, 44], [-144, 1840, 84, 36, 37],
    [-154, 1875, 106, 37, 35], [-158, 1893, 119, 40, 39],
    [-158, 1912, 132, 43, 42], [-153, 1941, 158, 43, 43],
    [-140, 1979, 202, 39, 41], [-127, 2008, 238, 32, 33],
    [-118, 2025, 261, 27, 29], [...wrist, 27, 24],
  ],
  sculpt: ([x, y, z], a, j) => {
    const crease = spot((j - 7) / 1.17, (Math.cos(a) - .98) / .42);
    const shoulder = bell(j / 1.1) * Math.min(0, Math.sin(a));
    const deltoid = bell(j / 1.3) * Math.max(0, Math.sin(a));
    const tendon = bell((j - 12) / 1.8) * Math.sin(a * 4);
    return [x + 4 * shoulder - 4 * crease + tendon, y + 5 * shoulder - 8 * deltoid, z - 5 * crease + tendon];
  },
};
