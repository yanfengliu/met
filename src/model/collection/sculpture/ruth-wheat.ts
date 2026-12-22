/** The gleaned grain lies through Ruth's thumb. Short ears double back
 * across her palm. The longer ones hang over the front of the forearm. */
import { bell, curve, sweep } from './carve.js';
import type { Node } from './carve.js';
import type { Out } from './out.js';
import { add, cross, mad, mul, norm, smooth, sub, Z } from './vec.js';
import type { V3 } from './vec.js';

type Ear = readonly [Node, Node, Node, Node];

// First kernels through the tip of each seed head. Where the uncut marble
// connects adjacent awns, a narrow groove divides them.
const ears: Ear[] = [
  [[-63, 534, 166, 6], [-13, 562, 174, 9], [29, 565, 179, 8], [79, 546, 172, 6]],
  [[-2, 556, 163, 7], [46, 542, 168, 9], [76, 520, 165, 8], [95, 487, 157, 5]],
  [[-29, 568, 156, 6], [13, 586, 149, 9], [69, 597, 142, 9], [105, 585, 142, 6]],
  [[62, 576, 153, 7], [99, 545, 162, 10], [119, 504, 166, 9], [124, 469, 163, 6]],
  [[48, 589, 151, 7], [98, 571, 155, 9], [127, 538, 155, 9], [147, 499, 157, 6]],
  [[73, 596, 146, 7], [126, 565, 146, 10], [163, 531, 140, 9], [184, 484, 129, 7]],
  [[81, 611, 139, 8], [137, 588, 134, 10], [188, 551, 123, 9], [224, 507, 100, 6]],
  [[99, 617, 128, 7], [155, 604, 112, 10], [207, 570, 93, 10], [239, 524, 77, 7]],
  [[54, 602, 127, 6], [96, 622, 117, 9], [150, 640, 86, 8], [218, 641, 56, 7]],
];

function husks(o: Out, stations: Ear): void {
  const v = (t: number, i: number): number => curve(stations, 3 * t, i);
  const at = (t: number): V3 => [v(t, 0), v(t, 1), v(t, 2)];
  sweep(o, stations, {
    sides: [5, 14], depth: .85, steps: 11,
    warp: ([x, y, z], a, t) => {
      const point = at(t);
      const chevron = Math.cos(64 * t - 2.8 * Math.abs(Math.sin(a)));
      const furrow = .17 * bell(Math.sin(a * 2) / .32);
      const f = smooth(.79, .98, t);
      const lines = (.118 * (1 + Math.cos(6 * a)) + .061 * Math.cos(3 * a)) * f;
      return mad([x, y, z], sub([x, y, z], point), (.087 * chevron - furrow) * (1 - f) - lines);
    },
    shade: (a, t) => .79 - .16 * Math.cos(6 * a) * smooth(.79, .97, t) + .21 * (1 - bell(Math.sin(a * 2) / .36)) - .13 * Math.cos(64 * t - 2.8 * Math.abs(Math.sin(a))),
  });
  if (o.far) return;
  // Stagger the two rows by half a kernel. Each narrow bract overlaps the
  // seed below, splaying out from the centre line towards the next.
  for (let i = 0; i < 16; i++) {
    const t = .035 + .051 * i, sign = i % 2 ? -1 : 1;
    const along = norm(sub(at(t + .04), at(t - .04)));
    const across = norm(cross(along, Z)), top = norm(cross(across, along));
    const p = at(t), r = v(t, 3);
    const place = (x: number, z: number, d: number, w: number): Node =>
      [...add(add(mad(p, top, z * r), mul(along, d)), mul(across, sign * x * r)), w];
    sweep(o, [place(.09, .54, -6.7, 1.34), place(.32, .65, -2.3, 4.43),
      place(.51, .67, 2.7, 4.49), place(.79, .4, 8.6, 1.91)], { depth: .73, front: top, sides: [5, 7], steps: 1 });
  }
}

function stems(o: Out): void {
  for (const [i, ear] of ears.entries()) {
    const [x, y, z] = ear[0], f = i / (ears.length - 1);
    if (!o.far || i > 1) {
      const d = 5.1 * Math.sin(i * 2.17), w = o.far ? 4.6 : 3.1;
      const r = 14 * f + d, z0 = 142 + d - 12 * f;
      const stalk: Node[] = [
        [-146 + 1.31 * r, 217 + 27 * f + 13 * Math.sin(4 * i), 118 + d * 1.52, w * .78],
        [-132 + r, 309, 134 + d - 9 * f, w],
        [-122 + r, 412, 145 + d - 16 * f, w],
        [-92 + r * .67, 492, 153 + d - 19 * f, w],
        [-69 + d, 521 + 7 * f, z0 + 8, w],
      ];
      if (x > -20) stalk.push([-39, 544 + 19 * f, z0 + 14, w]);
      if (x > 40) stalk.push([3 + d, 553 + 31 * f, 164 - f * 32, w], [33, 570 + 27 * f, 165 - f * 36, w]);
      stalk.push([x, y, z, w]);
      sweep(o, stalk, { sides: [4, 7], steps: 2 });
    }
    husks(o, ear);
  }
  sweep(o, [[-126, 325, 135, 3], [-129, 343, 122, 10], [-138, 375, 115, 11],
    [-141, 395, 119, 9], [-137, 407, 128, 6], [-133, 399, 134, 2]], { depth: .39 });
  sweep(o, [[-107, 428, 156, 6], [-124, 451, 146, 10], [-129, 487, 124, 9],
    [-125, 514, 103, 6], [-112, 524, 87, 1]], { depth: .34 });
  sweep(o, [[14, 577, 137, 5], [41, 595, 145, 6], [52, 582, 165, 7],
    [65, 557, 165, 8], [70, 544, 159, 3]], { depth: .43 });
}

export function ruthWheat(o: Out): void {
  o.part('sheaf', () => { stems(o); });
}
