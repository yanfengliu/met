/** The infant turns towards the fruit, one fist held near the trailing locks.
 * The opposite elbow projects beyond the dancer's arm and defines the width.
 * Section centres below use the same base axis as the dancer. */
import { figure } from './bacchante-body.js';
import { planes } from './bacchante-planes.js';
import { Cage } from './cage.js';
import { bell, sweep, TAU, turn } from './carve.js';
import type { Node } from './carve.js';
import { hand, handPoint } from './hand.js';
import type { Limb } from './limb.js';
import type { Out } from './out.js';
import { add, mad, norm, rot, smooth, sub } from './vec.js';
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

/** The short hand follows the abdomen. Tilt the little-finger side back to
 * meet the lower ribs while the index reaches towards the opposite elbow. */
const wrist: V3 = [352, 1373, 176.4];
const fist: V3 = [181, 1538, 127];

function smallHand(left: boolean, start: V3, along: V3, back: V3): NonNullable<Limb['finish']> {
  const fingers: Node[][] = left
    ? [[[23, 13, -1, 6], [26, 20, -2, 5.6], [28, 26, -3, 5.3], [30, 30, -4, 5]]]
    : [[[-24, 15, 1, 6.4], [-25, 22, -5, 6.2], [-22, 28, -11, 5.4], [-17, 33, -15, 4.7]]];
  for (let i = 0; i < 4; i++) {
    const u = (1.5 - i) * (left ? 9.6 : -9.6);
    const bend = i === 3 ? 4 : i < 1 ? 2 : 0;
    const r = 5.3 - .27 * i;
    fingers.push(left ? [
      [u, 33 - bend, 0, r], [u * 1.04, 41 - bend, -1.7, r * 1.06], [u * 1.16, 49 - bend, -5, r * 1.06],
      [u * (i < 1 ? 1.26 : 1.35), 58 - bend * 2 - i, -11 + i * .7, r * .91],
    ] : [
      [u, 33 - bend, 0, r], [u, 41 - bend, 0, r], [u, 47 - bend, -6, r],
      [u * .94, 45 - bend, -14, r * .94], [u * .92, 38 - bend, -17, r * .85],
    ]);
  }
  return hand({ left, wrist: start, knuckles: add(start, along), back, width: 19.4,
    fingers: fingers.map(path => path.map(p => handPoint(start, along, back, p))) });
}

const left: Limb = {
  start: [.84, -.43, .29], forward: [-.45, 0, .88], end: [-.87, -.47, .19],
  finish: smallHand(true, wrist, [-29, -7, 14], [.34, -.12, .95]),
  rows: [
    [352, 1505, 166, 34, 36], [365, 1493, 172, 33, 34],
    [382, 1479, 179, 30, 32], [399, 1463, 184, 26, 30],
    [403, 1443, 186, 28, 28], [395, 1421, 185, 30, 27],
    [380, 1401, 179, 28, 25], [365, 1383, 173, 22, 22],
    [...wrist, 17, 17],
  ],
};
const right: Limb = {
  start: [-.8, -.38, -.44], forward: [-.51, 0, .86], end: [-.18, .9, .41],
  finish: smallHand(false, fist, [-6, 27, 14], [-.43, -.39, .8]),
  rows: [
    [231, 1492, 99, 29, 33], [217, 1480, 88, 30, 31],
    [202, 1474, 83, 27, 28], [185, 1480, 84, 24, 25],
    [176, 1497, 92, 24, 23], [176, 1510, 105, 22, 23],
    [179, 1526, 119, 18, 19], [...fist, 16, 16],
  ],
};

/** Section centre followed by two conjugate radii. An explicit section plane
 * keeps the thigh, kneecap and shin on opposite sides of the very tight bend.
 * The two folds open in different directions in the three museum plates. */
type Section = readonly [number, number, number, number, number, number, number, number, number];

function bentLeg(rows: readonly Section[]): (cage: Cage, root: number[]) => void {
  return (cage, root) => {
    let before = root;
    for (const [x, y, z, a, b, c, d, e, f] of rows) {
      const next = cage.row(root.map((_, i) => {
        const u = Math.cos(TAU * i / root.length), v = Math.sin(TAU * i / root.length);
        return [x + u * a + v * d, y + u * b + v * e, z + u * c + v * f];
      }));
      cage.join(before, next);
      before = next;
    }
    cage.cap(before);
  };
}

// The left knee tips towards the viewer. Its shin runs back under the forearm
// before turning through the narrow ankle to a broad diagonal row of toes.
const lower = bentLeg([
  [318.4, 1291.7, 123.2, -25.5, 13, 28.4, -28, -1, -22.3],
  [306.3, 1269.1, 123.4, -26.8, 7.3, 27, -18.2, 19.2, -22.3],
  [297.1, 1261.7, 115.1, -28.1, 3.3, 22.8, -11.3, 29.5, -17.6],
  [284, 1249, 104, -29.6, 0.1, 18, -7.2, 29.6, -11.7],
  [279, 1243, 89, -29, -2.4, 10.8, -5.3, 29.5, -7.8],
  [276, 1239, 73, -27.3, -3.4, 5, -4, 25.3, -4.5],
  [275, 1237, 53, -25.7, -3.7, 1.8, -3.8, 24.3, -4.3],
  [275, 1233, 36, -26.7, -4.2, 0.3, -4.3, 27, -6.1],
  [276, 1229, 17, -24.7, -4, -0.1, -3.9, 24.6, -7.5],
  [278, 1221, -2, -19.8, -2.5, 1.7, -3, 18, -8.1],
  [278, 1215, -16, -17.9, 0.7, 7, -3, 13.3, -10.5],
  [271, 1207, -22, -18, 10, 6.5, -1, 7.5, -18],
  [261, 1198, -20, -13, 13, 2, 1, 2, -18.5],
  [251, 1194, -13, -10, 13, -3, 4, -5, -18.7],
  [242, 1190, -5, -8.8, 11.6, -6.8, 7, -10, -18.3],
  [236, 1186, 1, -6.5, 8.5, -6.5, 9.4, -13, -16.4],
  [232, 1184, 4, -6, 6, -6, 8, -12, -13],
]);

// The opposite knee is brought right up against the belly.
const upper = bentLeg([
  [239.6, 1306, 84, -3.9, 20, 26.9, -19.2, 21.2, -17.8],
  [213.4, 1312.6, 111.1, 18.6, 32.4, 5.2, -21.1, 23.1, -13.1],
  [213.3, 1364.9, 124.6, 21.4, 28, 4, -28, 18.9, -1],
  [219.2, 1397, 141.2, 21.7, 23.2, 11.6, -26.8, 17.1, 6.5],
  [220.9, 1365, 168.8, 13.1, 15.9, 13.7, -27, 5.8, 3.2],
  [206.5, 1329.2, 132.4, 7.4, -13.2, 13.8, -26.8, -2.6, 8],
  [207.3, 1312, 120.4, 5.4, -17, 3.9, -20.2, -5.8, 3.8],
  [212, 1308, 110, 5, -16, 1, -19, -5, 2],
  [215, 1301, 101, 6, -13, 5, -18.5, -5, 0],
  [216.8, 1290.5, 96.8, 4.8, -8.6, 12.5, -20, -4, -3],
  [215.7, 1279.7, 94.6, 2.7, -.3, 15.8, -21.6, -3.9, -5],
  [215.4, 1267.1, 96.6, -.8, 7.4, 14.4, -23, -4.7, -7.2],
  [210.1, 1264.7, 103.2, -3.9, 12.3, 7.1, -22.5, -5.9, -8.1],
  [207, 1263, 112, -5, 9, 3, -20, -5, -8],
  [208, 1263, 116, -3, 6, 1, -15, -4, -6],
]);

/** A short, broad pad with a shallow nail bed, ending in a very small cap. */
function toe(o: Out, [root, ball, tip]: [Node, Node, Node], back: V3): void {
  const end: V3 = [tip[0], tip[1], tip[2]], r = tip[3];
  const along = norm(sub(end, [ball[0], ball[1], ball[2]]));
  sweep(o, [root, ball, tip, [...mad(end, along, r * .53), r * .82],
    [...mad(end, along, r * .83), r * .115]], {
    front: back, sides: [5, 14], steps: 3, depth: .88,
    warp: (p, a, t) => {
      const line = bell((Math.abs(Math.sin(a)) - .59) / .15) + bell((t - .44) / .065);
      const nail = smooth(.25, .65, Math.cos(a)) * smooth(.28, .45, t) * smooth(.91, .78, t);
      return mad(p, back, r * nail * (.027 - .15 * line));
    },
  });
}

function feet(out: Out): void {
  for (let i = 0; i < 5; i++) {
    const u = i - 2;
    const r = 6.95 - i * .68, s = 6.5 - i * .56;
    const y = .46 * i * i;
    toe(out, [
      [213 - u * 5.3, 1265 - u * 1.6, 100 - u * 3, r * 1.05],
      [209 - u * 7.8, 1264 - u * 3, 112 - u * 4 - y * .5, r * 1.16],
      [205 - u * 7.6, 1262 - u * 3.2, 122 - u * 3.7 - y, r],
    ], [-.37, .91, .12]);
    toe(out, [
      [246 + u * 1.5, 1189 - 1.7 * u, -7 - 2.9 * u, s],
      [233 + u * 3.3, 1186 - 4.6 * u, 3 - 6 * u, s * 1.25],
      [228 + u * 4.3 + y * .6, 1183 - 6.1 * u, 8 - 7.1 * u, s],
    ], [-.57, .69, -.45]);
  }
}

/** Lift the elbow over the dancer's shoulder, fading the turn out towards
 * both the wrist in the hair and the ribs under the supporting fingers. */
function elbow([x, y, z]: V3): V3 {
  const f = smooth(246, 187, x) * smooth(1557, 1473, y) * smooth(1394, 1450, y);
  return [x - 3 * f, y + 15 * f, z + 43 * f * smooth(184, 96, z)];
}

export function faun(out: Out): void {
  out.part('faun', () => {
    const cage = new Cage();
    figure(cage, trunk(cage), [[265, 1301, 129], [288, 1291, 101], [319, 1298, 65]],
      6, left, right, lower, upper);
    const first = out.vertexCount;
    cage.draw(out, out.far ? 0 : 1, elbow);
    planes(out, first, true);
  });
  out.part('faunFeet', () => { feet(out); });
}
