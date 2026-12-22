/** The near arm crosses behind the child and comes back over his ribs. His
 * outer arm hooks over her wrist. The opposite hand curls round the vine. */
import type { Node } from './carve.js';
import { bell, spot } from './carve.js';
import { hand, handPoint } from './hand.js';
import type { Limb } from './limb.js';
import { basisFrom, dot, mad, smooth, sub } from './vec.js';
import type { V3 } from './vec.js';

const palm: V3 = [342, 1437, 176];
const ribs: Node[][] = [
  [[342, 1485, 183, 13.6], [338, 1497, 182, 13.2], [330, 1508, 182, 12.3], [317, 1520, 171, 11], [306, 1523, 166, 9.8]],
  [[294, 1493, 210, 10.3], [280, 1500, 209, 11.3], [265, 1508, 204, 10.2], [251, 1515, 195, 9.3], [242, 1516, 186, 8.4]],
  [[285, 1472, 206, 10.8], [269, 1478, 202, 11.6], [251, 1483, 191, 10.3], [238, 1485, 180, 9.9], [231, 1484, 170, 8.9]],
  [[277, 1452, 200, 10.3], [265, 1457, 196, 11.1], [251, 1460, 187, 10.3], [242, 1460, 178, 9.4], [235, 1459, 169, 8.4]],
  [[273, 1432, 194, 9.1], [266, 1435, 195, 9.1], [255, 1439, 187, 8.6], [248, 1443, 179, 7.9], [243, 1445, 175, 7.4]],
];
const hold = hand({
  left: true, wrist: palm, knuckles: [289, 1461, 205], back: [.35, -.2, .96], width: 42,
  fingers: ribs,
});

export const cradle: Limb = {
  start: [.8, -.57, .10], forward: [-.24, 0, .97], end: [-.56, .5, .69], finish: hold,
  rows: [
    [154, 1472, 66, 56, 59], [174, 1457, 66, 59, 63],
    [192, 1436, 61, 54, 61], [218, 1398, 43, 47, 55],
    [251, 1350, 26, 45, 52], [279, 1308, 14, 41, 46],
    [298, 1283, 8, 39, 42], [317, 1272, 14, 39, 39],
    [332, 1281, 27, 45, 41], [342, 1302, 50, 50, 46],
    [350, 1331, 77, 49, 47], [353, 1365, 106, 45, 42],
    [354, 1400, 138, 34, 35], [348, 1419, 159, 29, 30],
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
  [[-46, 34, 2, 13.5], [-51, 52, -3, 14.7], [-50, 70, -12, 13], [-44, 84, -24, 11.8], [-36, 92, -35, 10]],
  [[-29, 83, 1, 10.5], [-30, 103, 2, 11.2], [-29, 117, -10, 10.1], [-27, 116, -27, 9.7], [-25, 104, -38, 9.3], [-25, 95, -39, 8.5]],
  [[-10, 84, 2, 10.6], [-10, 107, 2, 11.5], [-9, 120, -10, 10.9], [-8, 120, -27, 10.4], [-7, 106, -40, 9.6], [-6, 95, -40, 8.7]],
  [[11, 82, 1, 10.2], [11, 104, 1, 11.1], [11, 117, -12, 10.2], [13, 115, -28, 9.6], [13, 103, -39, 9.2], [13, 93, -38, 8.1]],
  [[30, 76, 0, 9.4], [30, 96, -1, 9.6], [30, 107, -11, 9.3], [30, 105, -26, 8.7], [30, 92, -35, 8.1], [30, 85, -33, 7]],
];
const grasp = joints.map(path => path.map(p => handPoint(wrist, along, back, p)));
const grip = hand({
  left: false, wrist, back, knuckles: [-76, 2076, 337], width: 40,
  fingers: grasp,
});

/** Orient the little plane on each fingertip by the final joint, after the
 * finger has curled under the stem or round the infant's flank. */
function pads(paths: readonly Node[][], finger: V3, thumb: V3) {
  return paths.map((path, i) => {
    const before = path.at(-2), tip = path.at(-1);
    if (!tip || !before) throw new Error('Missing end joint');
    const end: V3 = [tip[0], tip[1], tip[2]];
    const [across, along, up] = basisFrom(sub(end, [before[0], before[1], before[2]]), i ? finger : thumb);
    return { end, across, along, up, r: tip[3] };
  });
}

const low = pads(ribs, [-.72, 0, .69], [-.15, .84, -.5]);
const high = pads(grasp, [.89, -.109, -.45], [.04, .8, -.74]);

export function fingertips(p: V3): V3 {
  const [x, y, z] = p;
  const fingers = x > 190 && y > 1415 && z > 130 ? low : y > 2016 ? high : null;
  if (!fingers) return p;
  for (const { end, across, along, up, r } of fingers) {
    const d = sub(p, end), t = dot(d, along) / r;
    if (t < -2.2 || t > 1) continue;
    const s = Math.abs(dot(d, across)) / r, h = dot(d, up) / r;
    if (s > .89 || h < .36 || h > 1.3) continue;
    const top = smooth(.36, .64, h) * smooth(1.3, 1.1, h);
    const mask = top * smooth(.89, .69, s) * smooth(1, .57, t);
    const bed = smooth(-1.06, -.71, t);
    const rim = bell((s - .6) / .138) + bell((t + .76 - .25 * s * s) / .15);
    const dent = .094 * bell((t + 1.52 - .41 * s * s) / .21) * smooth(-2.2, -1.9, t);
    return mad(p, up, mask * r * (bed * (.56 * (.88 - h) - .117 * rim) - dent));
  }
  return p;
}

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
