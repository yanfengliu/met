/** The fingers on the far hand are partly hidden from below by the breast.
 * The lower hand hangs in front of the lifted thigh. The struts supporting
 * those fingertips survive in the ancient marble. */
import { bell, sweep } from './carve.js';
import { hand } from './hand.js';
import type { Limb } from './limb.js';
import type { Out } from './out.js';
import { add, basisFrom, dot, mad, mul, smooth, sub } from './vec.js';
import type { V3 } from './vec.js';

const upper: V3 = [-65, 1253, 182];
const lower: V3 = [43, 967, 162];

const upperFingers = [
  [[-23, 1318, 176, 13], [-13, 1333, 177, 12], [8, 1344, 180, 11.5], [20, 1355, 179, 10.9], [26, 1367, 170, 9]],
  [[34, 1308, 182, 11], [54, 1310, 181, 12.8], [82, 1316, 173, 12.4], [103, 1324, 158, 11.35], [114, 1327, 142, 9.7]],
  [[38, 1286, 184, 11.9], [60, 1290, 183, 13], [89, 1297, 164, 13.1], [106, 1300, 141, 11.9], [113, 1308, 119, 10.6]],
  [[43, 1265, 185, 11.3], [63, 1270, 182, 12.5], [86, 1277, 154, 12.3], [100, 1287, 126, 11.8], [105, 1291, 100, 10.1]],
  [[41, 1241, 185, 10.4], [60, 1250, 177, 11.9], [80, 1257, 151, 11.6], [91, 1263, 119, 10], [94, 1270, 94, 8.9]],
] as const;

const lowerFingers = [
  [[-30, 977, 156, 13.2], [-45, 979, 151, 12.6], [-56, 976, 146, 12], [-64, 972, 138, 11.4], [-73, 976, 130, 9.8]],
  [[-51, 920, 170, 11.3], [-63, 908, 171, 12.9], [-84, 886, 166, 11.9], [-92, 872, 163, 10.5], [-97, 862, 156, 9.4]],
  [[-36, 904, 169, 10.1], [-48, 892, 170, 12.9], [-70, 863, 169, 12.3], [-78, 850, 161, 10.7], [-83, 839, 156, 9.6]],
  [[-18, 888, 167, 10.1], [-31, 876, 169, 12.6], [-47, 850, 163, 11.8], [-57, 837, 158, 10.3], [-63, 830, 151, 9.3]],
  [[3, 875, 166, 9.2], [-10, 863, 165, 11.3], [-22, 845, 153, 10.3], [-26, 836, 148, 9.1], [-31, 831, 141, 8.5]],
] as const;

export const highArm: Limb = {
  start: [-.61, -.79, -.05], forward: [-.14, 0, .99], end: [.86, .29, .43],
  rows: [
    [-179, 1473, -28, 61, 65], [-195, 1435, -28, 57, 66],
    [-201, 1399, -27, 57, 66], [-205, 1366, -24, 54, 62],
    [-210, 1326, -20, 53, 61], [-219, 1275, -11, 50, 56],
    [-224, 1236, 1, 48, 51], [-225, 1210, 18, 47, 48],
    [-218, 1193, 44, 50, 46], [-203, 1189, 74, 52, 46],
    [-181, 1194, 103, 53, 46], [-160, 1206, 128, 50, 46],
    [-135, 1222, 149, 45, 40], [-111, 1235, 165, 40, 35],
    [-86, 1245, 175, 35, 29], [...upper, 34, 26],
  ],
  sculpt: ([x, y, z], a, i) => {
    const c = Math.cos(a), s = Math.sin(a);
    const outer = Math.max(0, -s) * bell((i - 1) / 2);
    const elbow = Math.max(0, -c) * bell((i - 8) / 1.1);
    const biceps = Math.max(0, c) ** 3 * bell((i - 4.4) / 1.86);
    return [x - 5 * outer - 6 * elbow, y + 14 * outer - 9 * elbow, z + 7 * biceps];
  },
  finish: hand({
    left: false, wrist: upper, knuckles: [28, 1272, 186], back: [0, .08, 1], width: 46,
    fingers: upperFingers,
  }),
};

export const lowArm: Limb = {
  start: [.70, -.71, .1], forward: [.1, 0, .99], end: [-.765, -.61, .22],
  rows: [
    [150, 1457, 20, 62, 68], [165, 1437, 22, 62, 69],
    [175, 1406, 23, 56, 65], [178, 1366, 24, 53, 61],
    [177, 1320, 28, 52, 60], [176, 1271, 34, 52, 58],
    [176, 1234, 41, 49, 54], [176, 1204, 51, 48, 52],
    [172, 1182, 62, 47, 51], [162, 1158, 77, 48, 53],
    [151, 1132, 94, 51, 55], [137, 1098, 114, 51, 53],
    [120, 1064, 134, 47, 47], [99, 1029, 147, 42, 40],
    [75, 998, 154, 37, 33], [59, 980, 158, 34, 28],
    [...lower, 34, 26],
  ],
  sculpt: ([x, y, z], a, i) => {
    const c = Math.cos(a), s = Math.sin(a);
    const cap = Math.max(0, s) * bell((i - .9) / 1.8);
    const elbow = Math.max(0, -c) * bell((i - 8.1) / 1.23);
    const inner = Math.max(0, .83 * c + .55 * s) ** 4 * bell((i - 4.6) / 1.98);
    return [x + 7 * cap + 6 * elbow, y + 11 * cap - 3 * elbow, z + 7 * inner - 5 * elbow];
  },
  finish: hand({
    left: true, wrist: lower, knuckles: [-15, 908, 169], back: [.08, 0, 1], width: 47,
    fingers: lowerFingers,
  }),
};

export function struts(o: Out): void {
  o.part('struts', () => {
    for (const [x, y, z] of [[-97, 861, 156], [-83, 839, 156], [-63, 830, 151], [-31, 831, 141]] as const) {
      sweep(o, [[x, y, z, 6.4], [x, y - 3, z - 13, 5.1], [x, y - 7, z - 28, 5.4],
        [x < -40 ? x : x - 6, y - 9, z - 48, 8], [x < -40 ? x : x - 13, y - 10, z - 62, 9]], { sides: [5, 10] });
    }
  });
}


const nails = [...upperFingers, ...lowerFingers].map((path, i) => {
  const [x, y, z, r] = path[4], [u, v, w] = path[3];
  const [side, axis, up] = basisFrom([x - u, y - v, z - w], i < 5 ? [0, .08, 1] : [.08, 0, 1]);
  return { centre: mad([x, y, z], axis, -r * .16), side, axis, up, r };
});

/** Shallow beds cut across the taper of each fingertip. Tip and palm remain
 * part of one skin. Work from the two final knuckles, including thumb turns. */
export function nail(p: V3): V3 {
  const [x, y, z] = p;
  for (const { centre, side, axis, up, r } of nails) {
    if (Math.abs(x - centre[0]) > 19 || Math.abs(y - centre[1]) > 18 || Math.abs(z - centre[2]) > 18) continue;
    const d = sub(p, centre), h = dot(d, up) / r;
    if (h < .27 || h > 1.22) continue;
    const across = dot(d, side) / (.63 * r), along = dot(d, axis) / (.85 * r);
    const edge = Math.hypot(across, along);
    if (edge > 1.47) continue;
    const top = smooth(.25, .7, h) * smooth(1.22, 1.11, h);
    const under = .38 * bell((along + 1.06) / .25) * bell(across);
    const rim = 1.32 * bell((edge - 1) / .196) * smooth(1.14, .54, along);
    const plane = .28 * r * (h - .83) * smooth(1.15, .45, edge);
    return add(p, mul(up, -top * (plane + rim + under)));
  }
  return p;
}
