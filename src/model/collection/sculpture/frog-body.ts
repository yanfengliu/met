/** Scudder's figure in DT5103, weight over the straight leg. The lifted knee
 * comes towards the viewer and the arms make two very different angles. */
import { bell, spot, TAU, turn } from './carve.js';
import { supportingToes } from './frog-step.js';
import type { Limb } from './limb.js';
import type { Out } from './out.js';
import { body, fingers, foot, toes } from './pool-figures-body.js';
import { add, rot, smooth } from './vec.js';
import type { V3 } from './vec.js';

// Centre, breadth, depth, bearing, rise to the high shoulder, dip at the midline.
const sections = [
  [41, 517, -7, 80, 73, 6, -20, 48], [43, 531, -5, 83, 78, 6, -12, 40],
  [44, 544, -2, 86, 85, 7, -6, 27], [45, 558, 3, 87, 92, 8, -1, 13],
  [45, 571, 8, 88, 97, 8, 2, 3], [43, 586, 11, 88, 98, 7, 2, 0],
  [41, 605, 10, 85, 92, 7, 3, 0], [39, 624, 9, 83, 84, 7, 4, 0],
  [38, 645, 6, 84, 82, 8, 5, 0], [36, 663, 4, 86, 81, 8, 6, 0],
  [34, 674, 2, 86, 80, 9, 7, 0], [33, 686, 0, 86, 78, 9, 9, 0],
  [32, 701, -2, 86, 78, 10, 10, 0], [31, 715, -4, 84, 75, 10, 10, 0],
  [30, 730, -7, 81, 69, 10, 10, 0], [29, 745, -8, 79, 63, 11, 11, 0],
  [27, 760, -8, 77, 57, 11, 12, 0], [25, 777, -10, 73, 50, 11, 11, 0],
  [22, 787, -10, 63, 46, 10, 9, 0], [17, 793, -7, 49, 43, 10, 7, 0],
  [14, 806, -1, 44, 43, 9, 4, 0], [12, 821, 5, 43, 42, 9, 0, 0],
  [10, 840, 16, 41, 42, 9, 0, 0], [8, 854, 24, 37, 39, 9, 0, 0],
] as const;

// The opening around the raised thigh turns from facing down to facing
// forward. Tuck its top edge behind the knee and lift the skin over the hip.
const joint = [
  [0, 4, 0], [0, 11, 0], [0, 15, 0], [0, 12, 0], [0, 8, 0], [0, 4, 0],
  [0, 2, 0], [0, 2, 0], [0, 8, 0], [0, 14, 0], [0, 19, 0], [0, 14, 0],
  [0, 10, 0], [0, 14, 0], [0, 16, 0], [0, 12, 0], [5, 8, 0], [11, 9, -4],
  [14, 16, -10], [15, 32, -11], [9, 44, -13], [4, 53, -10], [1, 36, 0], [0, 11, 0],
] as const;

function trunk(): V3[][] {
  return sections.map(([x, y, z, w, d, yaw, slope, sink], row) => {
    const basis = turn(yaw);
    return Array.from({ length: 24 }, (_, i) => {
      const a = i * TAU / 24, s = Math.sin(a), c = Math.cos(a);
      const u = s * (w - 23 * s ** 6 * bell((y - 743) / 29));
      const v = y + s * slope - sink * Math.abs(c) ** 2.2;
      const q = Math.abs(u);
      let depth = d * c;
      if (c > 0) {
        const breast = spot((q - 40) / 30, (v - 699 - .105 * u) / 24);
        const collar = spot((q - 44) / 27, (v - 744 - .22 * u - .13 * q) / 9);
        const margin = spot((q - 35) / 35, (v - 660 + .18 * q - .22 * u) / 10);
        const line = 494 + .5 * q + .005 * q * q - .12 * u;
        depth += smooth(0, .6, c) * (19 * breast + 9 * collar + 6 * margin - 5 * bell((v - line) / 8)
          - 6 * spot(u / 13, (v - 688) / 32) + 3.4 * spot(u / 11, (v - 629) / 45) - 3 * spot(u / 14, (v - 735) / 17));
      } else {
        const blade = spot((q - 49) / 43, (v - 706 - .2 * u) / 43);
        const haunch = spot((q - 38) / 32, (v - 526 + .1 * u) / 41);
        depth += 7 * bell(u / 15) - 7 * blade - 10 * haunch;
      }
      const [dx, dy, dz] = joint[i] ?? [0, 0, 0];
      const f = [1, .85, .69, .52, .35, .2, .09, .03][row] ?? 0;
      return add([x + dx * f, v + dy * f, z + dz * f], rot(basis, [u, 0, depth]));
    });
  });
}

const highWrist: V3 = [267, 810, 10];
const high: Limb = {
  start: [1, .09, -.19], end: [.9, .32, .24], forward: [.17, 0, 1],
  rows: [
    [103, 759, -20, 33, 34], [120, 758, -23, 32, 34], [141, 756, -26, 31, 32],
    [165, 756, -27, 28.7, 30], [184, 757, -26, 27.5, 27.5], [200, 759, -24, 26.5, 27],
    [213, 764, -19, 28.2, 29], [228, 772, -12, 26, 28], [245, 782, -3, 23, 26],
    [254, 795, 4, 20, 21], [260, 802, 8, 18, 19], [...highWrist, 18, 18],
  ],
  finish: fingers(true, highWrist, [30, 12, 9], [-.29, .68, -.79], 24.5, [
    [[24, 15, -3, 8], [27, 22, -7, 8], [30, 28, -12, 7.6], [31, 32, -18, 6.3]],
    [[17, 35, 2, 6.9], [21, 46, 3, 7.15], [25, 59, 6, 6.5], [30, 73, 3, 5.4]],
    [[5, 36, 1, 6.8], [6, 47, 1, 7.2], [9, 53, -8, 7.2], [11, 48, -18, 6.7], [13, 40, -23, 5.6]],
    [[-6, 35, 0, 6.7], [-6, 47, -1, 7.1], [-4, 52, -10, 6.7], [-1, 48, -19, 6.1], [1, 40, -23, 5.6]],
    [[-18, 32, -1, 6], [-18, 44, -3, 6.3], [-20, 54, -9, 6], [-15, 58.9, -15, 5.4]],
  ]),
};

const lowWrist: V3 = [-251, 752, 74];
const low: Limb = {
  start: [-.85, -.46, .21], end: [-.7, .61, .4], forward: [.18, 0, .98],
  rows: [
    [-51, 743, 5, 32, 34], [-65, 732, 10, 34, 35], [-81, 718, 14, 33, 35],
    [-98, 702, 18, 31.3, 33], [-117, 689, 21, 29, 30.3], [-135, 679, 25, 28, 28.8],
    [-147, 677, 28, 27, 27.3], [-161, 681, 33, 27.7, 29], [-176, 690, 39, 28, 30],
    [-197, 701, 49, 26, 28.5], [-218, 716, 60, 21, 24], [-236, 738, 69, 18, 19],
    [...lowWrist, 18.7, 17.4],
  ],
  finish: fingers(false, lowWrist, [-31, 17, 11], [-.36, .06, -.94], 25.3, [
    [[-24, 13, -5, 8], [-30, 18, -14, 8.25], [-35, 21, -22, 7.8], [-38, 27, -31, 6.7]],
    [[-18, 35, 0, 7.1], [-20, 46, 2, 7.4], [-22, 59, 5, 6.4], [-24, 74, 1, 5.65]],
    [[-5.5, 37, 1, 7], [-2, 51, 3, 7.5], [.9, 66, 4, 6.65], [5, 80, -.5, 5.6]],
    [[6, 35, 1, 6.7], [7, 46, -7, 7.55], [4.2, 43, -20, 7], [2.5, 31, -29, 6.9], [-2.6, 21, -27, 5.6]],
    [[18, 30, -1, 5.9], [20.5, 40, -9, 6.55], [19, 41, -20, 6.3], [16, 34, -27, 6.25], [11, 25, -27, 5.5]],
  ]),
};

const rise: V3 = [-123, 306, 103], tilt: V3 = [-.31, .182, .927], sky: V3 = [.1, 1, -.24];
const liftedToes = toes(rise, tilt, sky, 1.02, false);

const supporting: Limb = {
  start: [.13, -1, -.1], end: [-.1, -.96, -.24], forward: [.12, 0, 1],
  rows: [
    [85, 463, -21, 49, 60], [84, 446, -20, 51, 61], [83, 432, -18, 52, 58],
    [79, 412, -15, 51, 55], [76, 392, -15, 48, 50], [70, 372, -15, 43, 46],
    [65, 353, -16, 38, 40], [58, 333, -15, 37, 38], [55, 314, -16, 34.5, 37],
    [53, 301, -18, 32.5, 35.5], [48, 279, -22, 34, 35], [41, 256, -25, 33, 36],
    [36, 235, -27, 30, 34], [32, 216, -30, 26, 30], [30, 201, -31, 22.4, 26],
    [29, 195, -32, 21.6, 24.6], [29, 187, -31, 22.3, 24.7], [28, 179, -31, 22.3, 24],
    [28, 170, -32, 21.5, 22.7],
  ],
  sculpt: ([x, y, z], a, i) => {
    const c = Math.cos(a), s = Math.sin(a);
    const kneecap = Math.max(0, c) ** 6 * bell((y - 323 + s * 6) / 19);
    const shin = Math.max(0, Math.cos(a + .25)) ** 10 * bell((y - 249) / 48);
    const inside = Math.max(0, -s) ** 5;
    const bump = 3.1 * inside * (bell((y - 335) / 13) + bell((y - 190) / 9));
    return [x + 1.8 * Math.sin(2 * a) - bump, y + s * (i === 15 ? 4 : 0),
      z + 5.8 * kneecap + 2.87 * shin - 2.36 * inside * bell((y - 310) / 14)];
  },
  finish: supportingToes,
};

const lifted: Limb = {
  start: [-.66, -.11, .75], end: [-.14, -1, .33], forward: [.31, .88, .59],
  rows: [
    [-19, 500, 46, 51, 53], [-34, 511, 63, 52, 54], [-53, 521, 81, 48, 51],
    [-65, 528, 95, 44, 47], [-76, 536, 108, 40, 43], [-87, 539, 120, 37, 39],
    [-94, 534, 128, 35, 37], [-97, 518, 130, 34, 36], [-97, 500, 129, 32, 36],
    [-99, 473, 126, 34, 38], [-101, 451, 121, 35, 39], [-103, 430, 116, 33, 36],
    [-106, 408, 107, 29, 31], [-109, 390, 99, 25, 27], [-110, 376, 93, 22, 24],
    [-111, 363, 90, 23, 25], [-111, 351, 92, 22, 24],
  ],
  // The inside of this tightly bent knee pinches together. Pull the rows
  // towards the crease instead of forcing a full ellipse through the bend.
  sculpt: ([x, y, z], a, i) => {
    const inner = bell((a - 4.6) / .77);
    const dy = [0, 0, -.7, -2.1, -4.2, -6.3, -7, -4.9, -2.1][i] ?? 0;
    const dz = [0, 0, 0, 0, -.2, .2, 1.4, 1.4, .6][i] ?? 0;
    const dx = [0, 0, 0, .4, 1.2, 1.6, 0, -.8, -.4][i] ?? 0;
    // Compress the two sides of the knee into the inside of the bend.
    // The shin faces the thigh along a different meridian than the patella.
    const crease = bell((a - 3.64) / .86);
    const xy = ([0, 0, 4, 10, 12.6, 8.3, .4, -6, -7.5, -6, -3][i] ?? 0) * crease;
    const lift = ([0, 0, 0, 1, 1.7, -.5, -3, -5.5, -4, -1.8][i] ?? 0) * crease;
    return [x + dx * inner + xy, y + dy * inner + lift, z + dz * inner - xy * .82];
  },
  finish: foot(false, rise, tilt, sky, 1.02, 1.6),
};

export function dancer(out: Out): void {
  body(out, {
    trunk: trunk(), shape: p => p[0] < -64 && p[1] < 394 ? liftedToes(p) : p,
    armsAt: 13, left: high, right: low, leftLeg: supporting, rightLeg: lifted,
    saddle: [[40, 455, 32], [36, 463, -4], [35, 465, -36]],
  });
}
