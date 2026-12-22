/** MacMonnies's Boy and Duck. Sections follow the sweeping diagonal of
 * the embrace, with the feet bearing on two different surfaces. */
import { bell, place, spot, TAU, turn } from './carve.js';
import type { Limb } from './limb.js';
import type { Out } from './out.js';
import { chase, navel } from './pool-figures.js';
import { body, fingers, foot, toes } from './pool-figures-body.js';
import { head } from './pool-figures-head.js';
import { add, noise, rot, smooth } from './vec.js';
import type { V3 } from './vec.js';

// Centre, transverse and sagittal radii, yaw, slope from side to side,
// drop of the pelvis towards its lower midline.
const chest = [
  [-5, 282, -34, 77, 60, 1, 3, 37], [-5, 291, -35, 78, 68, 1, 3, 23],
  [-5, 305, -35, 77, 71, 2, 2, 15], [-5, 321, -34, 75, 77, 3, 0, 7],
  [-4, 337, -35, 74, 80, 3, 0, 0], [-3, 351, -36, 73, 81, 4, 0, 0],
  [-2, 363, -38, 73, 80, 5, 1, 0], [0, 380, -43, 75, 77, 7, 2, 0],
  [0, 396, -49, 76, 76, 10, 4, 0], [0, 419, -54, 79, 75, 11, 7, 0],
  [0, 438, -57, 82, 74, 13, 9, 0], [0, 454, -61, 84, 72, 15, 11, 0],
  [-2, 470, -63, 85, 70, 16, 13, 0], [-4, 485, -65, 85, 65, 17, 15, 0],
  [-6, 500, -67, 82, 62, 17, 16, 0], [-10, 513, -68, 76, 56, 15, 16, 0],
  [-14, 525, -69, 68, 51, 13, 16, 0], [-18, 537, -68, 53, 46, 6, 13, 0],
  [-23, 550, -63, 43, 42, 0, 13, 0], [-30, 563, -57, 41, 41, -6, 12, 0],
  [-42, 580, -51, 41, 41, -8, 15, 0], [-51, 596, -45, 40, 39, -8, 15, 0],
] as const;

function trunk(): V3[][] {
  return chest.map(([x, y, z, w, d, yaw, rise, sink]) => {
    const basis = turn(yaw);
    return Array.from({ length: 24 }, (_, i) => {
      const a = i * TAU / 24, s = Math.sin(a), c = Math.cos(a);
      const u = (w - 21 * s ** 6 * bell((y - 488) / 33)) * s, v = y + rise * s - sink * c * c;
      const q = Math.abs(u);
      let depth = d * c;
      if (c > 0) {
        depth += smooth(0, .51, c) * (10 * spot((q - 43) / 28, (v - 452 - .21 * u) / 23)
          + 6 * spot((q - 41) / 31, (v - 501 - .27 * u) / 12) - 5 * spot(u / 14, (v - 445) / 27)
          - 7 * bell((v - 273 - .65 * q) / 9) - 3 * spot(u / 17, (v - 386) / 55)
          + 4 * spot((q - 35) / 26, (v - 313) / 21));
      } else {
        depth += 6 * bell(u / 16) - 8 * spot((q - 47) / 27, (v - 459 - .16 * u) / 46)
          - 11 * spot((q - 32) / 29, (v - 280) / 36);
      }
      return add([x, v, z], rot(basis, [u, 0, depth]));
    });
  });
}

// The high hand closes over the projecting breast. The lower elbow points at
// the viewer and the little finger curls back under the bird's flank.
const highWrist: V3 = [119, 528, 137];
const high: Limb = {
  start: [1, .07, .12], end: [-.99, .15, .08], forward: [-.11, 0, 1],
  rows: [
    [87, 507, -74, 35, 34], [105, 506, -61, 35, 36], [122, 501, -43, 34, 34],
    [136, 492, -20, 33, 33], [144, 484, 6, 29, 31], [153, 480, 28, 28, 29],
    [156, 480, 44, 26, 28], [155, 485, 63, 28, 29], [151, 494, 84, 30, 32],
    [148, 511, 110, 30, 31], [137, 523, 131, 25, 26], [...highWrist, 20, 21],
  ],
  finish: fingers(true, highWrist, [-31, 5, 1], [.09, .14, 1], 25, [
    [[24, 15, -1, 8.2], [29, 24, -3, 8.8], [33, 35, -6, 8.1], [32, 42, -15, 7.1]],
    [[18, 35, 0, 7], [19, 45, 3, 7.7], [19, 54, 1, 7.9], [20, 60, -9, 7.1], [20, 62, -22, 6.3]],
    [[6, 37, 1, 7.5], [6, 47, 5, 8.1], [5, 56, 5, 8.4], [3, 63, -4, 7.8], [4, 65, -18, 6.7]],
    [[-6, 36, 0, 7.2], [-8, 45, 4, 7.5], [-9, 54, 5, 7.8], [-12, 61, -2, 7.4], [-13, 63, -17, 6.6]],
    [[-18, 32, -2, 6.8], [-21, 42, 3, 6.9], [-24, 50, 3, 7], [-27, 55, -4, 6.8], [-26, 57, -17, 6]],
  ]),
};

const lowWrist: V3 = [-5, 445, 156];
const low: Limb = {
  start: [-.87, .07, .5], end: [.84, -.49, .21], forward: [.48, 0, .87],
  rows: [
    [-87, 480, -37, 36, 37], [-99, 482, -16, 36, 38], [-103, 486, 5, 35, 36],
    [-101, 490, 26, 34, 36], [-94, 494, 47, 33, 35], [-88, 497, 67, 31, 32],
    [-78, 498, 87, 29, 31], [-68, 493, 105, 29, 33], [-53, 483, 121, 33, 35],
    [-36, 470, 137, 31, 33], [-18, 455, 149, 25, 27], [...lowWrist, 21, 22],
  ],
  finish: fingers(false, lowWrist, [25, -19, 0], [.04, -.08, 1], 26, [
    [[-26, 16, -4, 9.7], [-29, 25, -9, 9.4], [-30, 33, -18, 8.6], [-25, 39, -31, 7.8]],
    [[-18, 37, 1, 7.9], [-18, 46, -3, 7.7], [-19, 53, -11, 7.5], [-18, 57, -23, 7], [-17, 55, -36, 6]],
    [[-6, 39, 2, 7.8], [-5, 49, -2, 8], [-4, 57, -11, 7.7], [-4, 60, -24, 7.4], [-4, 56, -38, 6.5]],
    [[7, 37, 0, 7.6], [9, 47, -3, 7.8], [11, 53, -13, 7], [10, 55, -25, 7], [10, 51, -38, 6]],
    [[20, 32, -2, 6.9], [23, 43, -4, 6.9], [26, 50, -12, 6.3], [26, 51, -23, 6.6], [24, 49, -35, 5.9]],
  ]),
};

// The left heel just kisses the marble, the sole and toes turned towards us.
// The right foot lies over the carapace of the little tortoise.
const free: V3 = [112, 10, 64], forward: V3 = [.35, .43, .87], back: V3 = [-.02, .88, -.49];
const weight: V3 = [-46, 43, -38], slant: V3 = [-.72, -.35, .66], backRight: V3 = [-.08, .92, .4];
const sole = toes(free, forward, back, .925, true, .11);
const drape = toes(weight, slant, backRight, .871, false, .18);

const heel: Limb = {
  start: [.29, -.94, .17], end: [.39, -.73, .54], forward: [.11, .32, 1],
  rows: [
    [43, 230, -28, 46, 53], [48, 216, -23, 48, 54], [52, 196, -16, 46, 52],
    [57, 178, -11, 42, 48], [60, 158, -5, 38, 41], [64, 144, 1, 35, 39],
    [68, 130, 6, 35, 38], [75, 117, 11, 32, 35], [81, 102, 15, 33, 36],
    [85, 88, 19, 31, 33], [91, 76, 21, 27, 29], [96, 64, 24, 24, 26],
    [101, 53, 28, 22, 24], [104, 46, 33, 21, 24],
  ],
  finish: foot(true, free, forward, back, .925, 6, true),
};

const resting: Limb = {
  start: [-.22, -.91, .36], end: [.19, -.92, -.34], forward: [-.15, .34, 1],
  rows: [
    [-51, 231, -26, 46, 51], [-55, 218, -19, 48, 54], [-60, 202, -7, 47, 53],
    [-65, 189, 4, 43, 49], [-68, 175, 13, 39, 45], [-70, 161, 18, 36, 42],
    [-69, 148, 18, 35, 38], [-66, 135, 12, 33, 35], [-63, 124, 4, 32, 34],
    [-58, 114, -4, 29, 32], [-54, 103, -11, 26, 28], [-51, 95, -17, 23, 26],
  ],
  finish: foot(false, weight, slant, backRight, .871, -1.7, true),
};

// A convex kneecap above the short patellar furrow, with the softer pads
// to either side. The right leg is bent further than the left.
function model([x, y, z]: V3): V3 {
  const left = x > 0;
  if (y < 250) {
    const u = left ? x - 64 : -x - 70;
    const v = y - (left ? 139 : 156);
    const depth = left ? z - 5 : z - 19;
    const front = smooth(0, 27, depth);
    const knee = 4.5 * spot(u / 15, v / 16) - 3.7 * spot(u / 24, (v + 15 - .21 * u) / 5.6)
      + 3.3 * spot((u + 19) / 12, (v + 6) / 8) + 2.4 * spot((u - 22) / 8, (v + 3) / 8)
      - 2.6 * spot((u - 16) / 6, (v - 4) / 13);
    const shin = 2.6 * spot((u + .13 * v) / 10, (v + 44) / 36);
    const back = 3.7 * spot(u / 25, (v - 2) / 9) - 3.2 * spot((u + 11) / 14, (v + 29) / 18);
    const ankle = 2.3 * spot((x - (left ? 115 : -66)) / 12, (y - (left ? 45 : 85)) / 11)
      - 1.9 * spot((x - (left ? 107 : -55)) / 22, (y - (left ? 38 : 75)) / 5);
    return [x, y, z + front * (knee + shin + ankle) + smooth(0, -24, depth) * back];
  }
  if (z < 26 || y < 350) return [x, y, z];
  const upper = y > 497;
  const crease = upper ? x - 119 + .13 * (y - 528) : x + 5 - .73 * (y - 445);
  const v = y - (upper ? 528 : 445);
  const wrist = -2.35 * spot(crease / 3.2, v / 19) + 3.3 * spot((crease + (upper ? 12 : -12)) / 11, v / 17);
  const clay = .64 * noise(x / 13, y / 14, z / 19);
  // Sink the pads of the descending hand into the feathering. Work on
  // the whole palm so that the web between two fingers follows the bend.
  const length = .796 * (x + 5) - .607 * (y - 445);
  const pad = smooth(19, 51, length) * smooth(479, 454, y) * smooth(-3, 11, x);
  const thumb = smooth(125, 96, x) * smooth(512, 570, y);
  const pinch = 7.5 * spot((x - 89) / 21, (y - 561) / 14);
  const grip = smooth(55, 122, z);
  const tip = smooth(0, 26, 86 - x) * smooth(500, 517, y) * smooth(34, 54, x);
  const swell = 2.9 * spot((x - 94) / 8, (y - 531) / 21) + 2.5 * spot((length - 33) / 9, (y - 424) / 18);
  const wrap = smooth(137, 116, z);
  return [x + grip * (tip * (6 + 3 * wrap) - pad * (6.6 + 5 * wrap)), y + grip * 3.6 * pad,
    z + grip * (wrist + clay + swell - 7.5 * pad - 17 * thumb - pinch - 2 * tip)];
}

export function boy(out: Out): void {
  out.part('boy', () => {
    chase(out, () => { body(out, {
      trunk: trunk(), shape: p => p[1] < 122 ? (p[0] > 0 ? sole : drape)(p) : p,
      armsAt: 12, left: high, right: low, leftLeg: heel, rightLeg: resting,
      saddle: [[-4, 230, -9], [-5, 229, -33], [-6, 233, -58]],
    }); }, model);
    navel(out, [-4, 336, 43], .81);
  });
  place(out, [-55, 588, -10], turn(-29, -26, 50), .818, () => { head(out, true); });
  // Subdivision rounds the heel to a slightly different depth at each scale.
  // Land the very bottom of the casting on the same plane as the turtle.
  let bottom = Infinity;
  for (let i = 1; i < out.pos.length; i += 3) bottom = Math.min(bottom, out.pos[i] ?? Infinity);
  for (let i = 1; i < out.pos.length; i += 3) out.pos[i] = (out.pos[i] ?? 0) - bottom;
}
