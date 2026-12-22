/** The infant turns towards the fruit, one fist held near the trailing locks.
 * The opposite elbow projects beyond the dancer's arm and defines the width.
 * Section centres below use the same base axis as the dancer. */
import { figure } from './bacchante-body.js';
import { planes } from './bacchante-planes.js';
import { Cage } from './cage.js';
import { bell, TAU, turn } from './carve.js';
import type { Node } from './carve.js';
import { digit } from './extremities.js';
import { hand, handPoint } from './hand.js';
import type { Limb } from './limb.js';
import type { Out } from './out.js';
import { add, rot } from './vec.js';
import type { V3 } from './vec.js';

const body = [
  [300, 1319, 102, 72, 49, -44, -15],
  [300, 1339, 106, 78, 61, -43, -13],
  [299, 1361, 109, 84, 71, -41, -9],
  [298, 1383, 115, 81, 71, -39, -6],
  [296, 1409, 120, 76, 71, -37, -2],
  [294, 1433, 125, 72, 69, -35, -1],
  [293, 1454, 129, 73, 67, -33, 1],
  [293, 1475, 133, 75, 68, -32, 3],
  [293, 1497, 137, 76, 69, -31, 3],
  [293, 1515, 143, 74, 66, -31, 2],
  [294, 1531, 149, 68, 60, -34, 0],
  [294, 1545, 153, 57, 54, -41, -1],
  [295, 1554, 156, 51, 49, -44, -2],
  [295, 1561, 159, 43, 42, -49, -2],
  [296, 1571, 161, 47, 44, -55, -2],
  [295, 1590, 165, 47, 47, -61, -2],
  [293, 1602, 171, 37, 37, -65, -2],
] as const;

function trunk(cage: Cage): number[][] {
  return body.map(([cx, h, cz, w, d, yaw, rise], j) => {
    const basis = turn(yaw);
    return cage.row(Array.from({ length: 24 }, (_, i) => {
      const a = i * TAU / 24, s = Math.sin(a), c = Math.cos(a);
      const x = w * s - 17 * bell((j - 8.1) / 1.52) * s ** 7;
      const z = d * c + Math.max(0, c) * (12 * bell((h - 1386) / 40) - 6 * bell((h - 1415) / 12));
      return add([cx, h + s * rise, cz], rot(basis, [x, 0, z]));
    }));
  });
}

/** Padded hands, knuckle to knuckle, in the back-of-hand frame. */
function smallHand(left: boolean, wrist: V3, along: V3, back: V3): NonNullable<Limb['finish']> {
  const fingers: Node[][] = left
    ? [[[23, 13, -1, 6], [26, 20, -2, 5.6], [28, 26, -4, 5], [30, 30, -7, 4.4]]]
    : [[[-24, 15, 1, 6.4], [-25, 22, -5, 6.2], [-22, 28, -11, 5.4], [-17, 33, -15, 4.7]]];
  for (let i = 0; i < 4; i++) {
    const u = (1.5 - i) * (left ? 9.6 : -9.6);
    const bend = i === 3 ? 4 : i < 1 ? 2 : 0;
    const r = 5.3 - .27 * i;
    fingers.push(left ? [
      [u, 33 - bend, 0, r], [u * 1.04, 41 - bend, -2, r], [u * 1.18, 49 - bend, -6, r * .93],
      [u * 1.28, 56 - bend * 2, -10, r * .86],
    ] : [
      [u, 33 - bend, 0, r], [u, 41 - bend, 0, r], [u, 47 - bend, -6, r],
      [u * .94, 45 - bend, -14, r * .94], [u * .92, 38 - bend, -17, r * .85],
    ]);
  }
  return hand({ left, wrist, knuckles: add(wrist, along), back, width: 19.4,
    fingers: fingers.map(path => path.map(p => handPoint(wrist, along, back, p))) });
}

const wrist: V3 = [356, 1383, 198];
const fist: V3 = [181, 1548, 126];
const left: Limb = {
  start: [.84, -.43, .29], forward: [-.45, 0, .88], end: [-.87, -.47, .19],
  finish: smallHand(true, wrist, [-29, -7, 11], [.27, .1, .95]),
  rows: [
    [352, 1505, 166, 34, 36], [365, 1493, 172, 33, 34],
    [382, 1479, 179, 30, 32], [399, 1463, 184, 26, 30],
    [403, 1443, 188, 28, 28], [394, 1421, 192, 30, 27],
    [381, 1401, 196, 28, 25], [368, 1388, 197, 22, 22],
    [...wrist, 16, 17],
  ],
};
const right: Limb = {
  start: [-.8, -.38, -.44], forward: [-.51, 0, .86], end: [-.18, .9, .41],
  finish: smallHand(false, fist, [-6, 27, 14], [-.43, -.39, .8]),
  rows: [
    [231, 1492, 99, 29, 33], [217, 1480, 88, 30, 31],
    [202, 1474, 83, 27, 28], [185, 1480, 84, 24, 25],
    [176, 1497, 92, 24, 23], [176, 1515, 105, 22, 23],
    [179, 1531, 119, 18, 19], [...fist, 16, 16],
  ],
};

const lower: Limb = {
  start: [-.19, -.94, .28], forward: [-.62, .38, .71], end: [-.85, -.51, -.04],
  rows: [
    [324, 1291, 132, 39, 44], [309, 1269, 136, 41, 43],
    [291, 1248, 127, 37, 38], [279, 1242, 104, 35, 34],
    [274, 1237, 78, 32, 32], [268, 1235, 52, 30, 27],
    [265, 1232, 31, 22, 21], [262, 1219, 15, 20, 20],
    [253, 1205, 9, 18, 18], [238, 1193, 9, 20, 15],
    [224, 1185, 11, 21, 13], [216, 1181, 12, 15, 9],
  ],
};
// A nearly closed fold. Tip the ring planes along the thigh and turn them
// back on the inside of the knee before lifting the whole leg to the chest.
const fold: V3[] = [
  [0, 0, 0], [0, 0, 0], [7, 15, -10], [15, 38, -27], [20, 42, -30],
  [23, 34, -29], [23, 28, -26], [22, 24, -18], [18, 18, -7],
  [16, 13, 3], [12, 6, 10], [10, 5, 15],
];
const upper: Limb = {
  start: [-.75, -.64, .19], forward: [-.2, .5, .84], end: [-.67, -.7, .2],
  sculpt: (p, _a, j) => add(p, fold[j] ?? [0, 0, 0]),
  rows: [
    [240, 1307, 89, 33, 37], [214, 1316, 119, 36, 39],
    [209, 1334, 151, 38, 39], [215, 1336, 192, 34, 35],
    [222, 1311, 217, 31, 32], [211, 1282, 207, 28, 30],
    [207, 1269, 186, 21, 21], [206, 1268, 163, 19, 20],
    [207, 1266, 143, 17, 18], [203, 1263, 127, 20, 15],
    [198, 1257, 120, 18, 11], [191, 1251, 119, 12, 9],
  ],
};

function feet(out: Out): void {
  for (const high of [true, false]) {
    for (let i = 0; i < 5; i++) {
      const u = (i - 2) * (high ? -7 : 7);
      const r = 4.9 - i * .42, y = i * i * .6;
      if (high) {
        digit(out, [[213 + u * .57, 1270, 136, r * 1.25], [208 + u * .96, 1260, 143, r * 1.11],
          [206 + u, 1255 + y * .55, 151, r]], [0, .62, .78]);
        continue;
      }
      const p: V3 = [224, 1185, 11];
      digit(out, [
        [...add(p, [9, 5, u * .75]), r * 1.26],
        [...add(p, [-6, -3, u]), r * 1.09],
        [...add(p, [-13 + y * .44, -9 + y, u * 1.05]), r],
      ], [-.6, .8, 0]);
    }
  }
}

export function faun(out: Out): void {
  out.part('faun', () => {
    const cage = new Cage();
    figure(cage, trunk(cage), [[265, 1301, 129], [288, 1291, 101], [319, 1298, 65]],
      6, left, right, lower, upper);
    const first = out.vertexCount;
    cage.draw(out, out.far ? 0 : 1);
    planes(out, first, true);
  });
  out.part('faunFeet', () => { feet(out); });
}
