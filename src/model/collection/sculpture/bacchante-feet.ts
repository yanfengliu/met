/** Two different arches. The lowered leg is extended to the moulded disc.
 * Its heel points back, clear of the ground. The free foot trails the knee. */
import { bell, spot, sweep, turn } from './carve.js';
import type { Node } from './carve.js';
import { digit } from './extremities.js';
import type { Limb } from './limb.js';
import type { Out } from './out.js';
import { add, axisAngle, RAD, rot, smooth, sub } from './vec.js';
import type { V3 } from './vec.js';

function turnFoot(limb: Limb, j: number, angle: number, point: V3): V3 {
  const row = limb.rows[j];
  if (!row || j < 11) return point;
  const mid: V3 = [row[0], row[1], row[2]];
  return add(mid, rot(axisAngle(limb.end ?? [0, -1, 0], RAD * angle * smooth(10, 21, j)), sub(point, mid)));
}

export const planted: Limb = {
  start: [.13, -.98, .04], forward: [-.29, 0, .96], end: [0, -1, 0],
  rows: [
    [-127, 945, -71, 89, 103], [-121, 898, -65, 85, 99],
    [-109, 854, -54, 77, 88], [-94, 809, -40, 65, 75],
    [-75, 774, -34, 59, 63], [-61, 744, -28, 55, 58],
    [-52, 716, -30, 53, 56], [-42, 688, -40, 48, 53],
    [-31, 656, -51, 54, 57], [-21, 620, -63, 59, 65],
    [-5, 579, -70, 58, 67], [10, 538, -73, 50, 56],
    [29, 483, -73, 39, 43], [49, 425, -68, 32, 37],
    [64, 386, -66, 32, 35], [73, 366, -68, 36, 39],
    [79, 345, -72, 35, 42], [80, 325, -72, 32, 40],
    [79, 300, -70, 30, 34], [77, 270, -68, 35, 32],
    [70, 247, -62, 46, 37], [65, 233, -58, 48, 43],
    [64, 218, -56, 45, 39], [65, 211, -57, 35, 27],
  ],
  sculpt: ([x, y, z], a, j) => {
    const c = Math.cos(a), s = Math.sin(a);
    const ridge = spot((c - .98) / .19, (y - 562) / 113);
    const knee = spot((s - .12) / .53, (y - 735) / 34) * Math.max(0, c);
    const calf = bell((y - 608) / 67) * Math.max(0, -c);
    const heel = spot((x - z - 201) / 42, (y - 337) / 27);
    const ankle = bell((y - 362 + 5 * s) / 12) * s ** 4;
    const toes = j > 18 ? bell((y - 229) / 40) * Math.sin(x * .25 + z * .23) : 0;
    const [u, v, w] = turnFoot(planted, j, 37, [x + 13 * heel - 4.4 * ankle * s + 2.6 * calf + toes, y, z
      + 2.7 * ridge + 6 * knee - 4 * calf + 2.1 * ankle - 19 * heel + toes]);
    const back = spot((v - 343) / 31, (u - w - 220) / 42);
    return [u + 11 * back, v, w - 14 * back];
  },
};

export const lift: Limb = {
  start: [-.36, -.6, .715], forward: [-.17, .77, .62], end: [-.06, -.98, -.2],
  rows: [
    [3, 1005, 35, 91, 89], [-23, 992, 75, 94, 97],
    [-56, 976, 119, 87, 99], [-96, 955, 169, 75, 87],
    [-137, 933, 213, 66, 76], [-169, 919, 243, 58, 65],
    [-190, 904, 253, 54, 57], [-207, 887, 254, 50, 54],
    [-218, 869, 238, 49, 49], [-222, 852, 214, 48, 48],
    [-220, 827, 182, 55, 54], [-218, 797, 146, 58, 62],
    [-217, 763, 109, 56, 61], [-220, 730, 77, 47, 51],
    [-226, 687, 38, 36, 41], [-231, 651, 13, 31, 36],
    [-235, 625, -7, 32, 39], [-237, 607, -19, 35, 45],
    [-239, 588, -36, 33, 45], [-241, 568, -46, 33, 34],
    [-245, 543, -58, 38, 30], [-248, 521, -67, 46, 28],
    [-249, 503, -72, 47, 23], [-249, 495, -73, 40, 16],
  ],
  sculpt: ([x, y, z], a, j) => {
    const s = Math.sin(a), c = Math.cos(a);
    const heel = j > 14 ? spot((z + 68) / 32, (y - 612) / 23) : 0;
    const ankle = spot((x + 267) / 17, (y - 622) / 16);
    const tendon = 1.4 * spot((z + 43) / 18, (y - 535) / 24) * Math.cos((x + 247) * .22);
    const knee = spot((j - 7) / 1.32, s / .55) * Math.max(0, c);
    const plane = spot((j - 4) / 3.4, (s - .48) / .32);
    // The flexed thigh leaves the inside of the hip almost horizontally.
    const groin = spot((s - .62) / .54, j / 1.57) * Math.max(0, c) ** .4;
    const [u, v, w] = turnFoot(lift, j, -72, [x - 6 * knee - 3 * ankle + 7 * heel - 2.6 * plane, y + 3.3 * plane - 23 * groin,
      z - 10 * heel + 6 * knee + tendon + 35 * groin]);
    const back = bell((v - 626) / 29) * smooth(-6, -58, w);
    return [u + 14 * back, v + 3 * back, w - 39 * back];
  },
};

export function toes(out: Out): void {
  const onDisc = turn(-51);
  out.part('contact', () => {
    for (const [u, r, len] of [[30, 14.1, 64], [6, 10.7, 64], [-12, 9.9, 59], [-28, 9.1, 53], [-40, 8.2, 46]] as const) {
      const p = (x: number, y: number, z: number): V3 => add([73, 212.4, -62], rot(onDisc, [x, y, z]));
      const path: Node[] = [
        [...p(u * .61, 23, 6), r * 1.34], [...p(u * .8, 19, len * .41), r * 1.21],
        [...p(u * .95, r + 2.3, len * .62), r * 1.06], [...p(u, r + 1, len * .8), r * 1.01],
        [...p(u * 1.04, r - .64, len), r * .91], [...p(u * 1.04, r - 1, len + .43 * r), r * .71],
        [...p(u * 1.04, r - 1, len + .69 * r), r * .13],
      ];
      sweep(out, path, {
        front: [0, 1, 0], depth: .89, steps: 2, sides: [6, 12],
        warp: ([x, y, z], a, t) => {
          const top = Math.max(0, Math.cos(a));
          const seam = bell((t - .58) / .05) + bell((Math.abs(Math.sin(a)) - .63) / .18) * smooth(.57, .73, t);
          return [x, y - top * smooth(1, .75, t) * (1.5 * seam + smooth(.66, .92, t)), z];
        },
      });
    }
  });
  out.part('freeToes', () => {
    for (const [u, r, len] of [[-32, 12.7, 464], [-6, 10.4, 459], [11, 9.9, 461], [25, 8.8, 469], [38, 7.5, 480]] as const) {
      digit(out, [
        [-248 + .60 * u, 524, -61, r * 1.21], [-250 + .94 * u, 501, -66, r * 1.10],
        [-253 + 1.03 * u, (len + 501) * .5, -67, r], [-254 + 1.08 * u, len, -71, r * .9],
      ], [0, 0, 1], 1.08);
    }
  });
}
