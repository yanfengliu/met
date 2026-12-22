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
  [[-56, 548, 164, 6], [-8, 581, 179, 9.6], [36, 592, 178, 9], [87, 581, 170, 7.5]],
  [[17, 579, 161, 6.5], [64, 569, 170, 8.8], [95, 550, 163, 7], [118, 518, 137, 3.7]],
  [[-26, 569, 151, 6], [17, 599, 158, 8.7], [66, 607, 150, 8], [99, 603, 147, 7.4]],
  [[59, 594, 160, 7], [115, 571, 162, 10.9], [148, 539, 158, 10.6], [159, 501, 154, 9.6]],
  [[65, 608, 148, 8], [127, 587, 156, 9.7], [156, 560, 158, 9.3], [176, 522, 151, 9.4]],
  [[96, 615, 138, 8], [154, 590, 144, 11], [196, 550, 136, 10], [218, 499, 125, 10]],
  [[100, 628, 127, 7], [165, 607, 124, 10.8], [212, 570, 116, 10.2], [238, 528, 102, 9.3]],
  [[81, 629, 118, 6], [133, 620, 114, 8.7], [174, 611, 96, 8.6], [211, 598, 83, 8]],
  [[48, 615, 121, 6], [97, 630, 111, 9], [149, 642, 86, 8], [202, 644, 70, 7]],
];

function husks(o: Out, stations: Ear, row: number): void {
  const v = (t: number, i: number): number => curve(stations, 3 * t, i);
  const end = .724 + .052 * Math.sin(4.73 * row);
  const count = 14 + row % 3;
  const phase = 1.43 * row;
  const at = (t: number): V3 => [v(t, 0), v(t, 1), v(t, 2)];
  const seedAt = (i: number): number => .039 + (end - .061) * i / (count - 1) + .004 * Math.sin(3 * i + phase);
  if (o.far) {
    // Across the aisle one section per seed suffices. Raise the two
    // front corners alternately, following the bracts at the same
    // places on the stem. Close the furrow under the long awns.
    const n = count + 1;
    const station = (i: number): number => !i ? 0 : i === n ? 1 : seedAt(i - 1);
    const path = Array.from({ length: n + 1 }, (_, i): Node => {
      const t = station(i);
      return [...at(t), v(t, 3)];
    });
    const lean = (a: number, i: number): number => i && i < n ? (i % 2 ? 1 : -1) * Math.sin(a + Math.PI / 4) : 0;
    sweep(o, path, {
      sides: [4, 4], depth: .92,
      warp: (p, a, t) => {
        const i = Math.round(t * n), u = station(i), q = at(u);
        const axis = norm(sub(at(u + .04), at(u - .04)));
        const v = sub(p, q), along = cross(axis, v);
        const turn = add(v, along);
        const spread = (.756 + .126 * lean(a, i)) * (i === n ? .74 : 1);
        return mad(q, turn, spread);
      },
      shade: (a, t) => .81 + .15 * Math.cos(a + Math.PI / 4) + .24 * lean(a, Math.round(t * n)),
    });
    return;
  }
  sweep(o, stations, {
    sides: [6, 18], depth: .88, steps: 9,
    warp: ([x, y, z], a, t) => {
      const point = at(t);
      const chevron = Math.cos((53 + row % 3) * t + phase - 2.8 * Math.abs(Math.sin(a)));
      const furrow = .17 * bell(Math.sin(a * 2) / .32);
      const f = smooth(end - .035, end + .089, t);
      const lines = (.082 * (1 + Math.cos(8 * a)) + .036 * Math.cos(5 * a)) * f;
      return mad([x, y, z], sub([x, y, z], point), (.087 * chevron - furrow) * (1 - f) - lines);
    },
    shade: (a, t) => .79 - .135 * Math.cos(8 * a) * smooth(end, end + .1, t) + .21 * (1 - bell(Math.sin(a * 2) / .36)) - .13 * Math.cos((53 + row % 3) * t + phase - 2.8 * Math.abs(Math.sin(a))),
  });
  // Stagger the two rows by half a kernel. Each narrow bract overlaps the
  // seed below, splaying out from the centre line towards the next.
  for (let i = 0; i < count; i++) {
    const t = seedAt(i), sign = i % 2 ? -1 : 1;
    const along = norm(sub(at(t + .04), at(t - .04)));
    const across = norm(cross(along, Z)), top = norm(cross(across, along));
    const p = at(t), r = v(t, 3);
    const place = (x: number, z: number, d: number, w: number): Node =>
      [...add(add(mad(p, top, z * r), mul(along, d)), mul(across, sign * x * r)), w];
    sweep(o, [place(.09, .51, -6.7, 1.66), place(.34, .61, -2.3, 4.28),
      place(.49, .616, 2.7, 4.23), place(.74, .36, 8.3, 1.33)], { depth: .73, front: top, sides: [5, 7], steps: 1 });
  }
}

function stems(o: Out): void {
  for (const [i, ear] of ears.entries()) {
    const [x, y, z] = ear[0], f = i / (ears.length - 1);
    if (!o.far || i > 1) {
      const d = 5.1 * Math.sin(i * 2.17), w = o.far ? 5.1 : 3.8;
      const r = 14 * f + d, z0 = 142 + d - 12 * f;
      const stalk: Node[] = [
        [-149 + 1.14 * r, 197 + 36 * f + 8 * Math.sin(4 * i), 152 + d, w * .78],
        [-136 + r, 309, 149 + d - 4 * f, w],
        [-120 + r, 412, 150 + d - 13 * f, w],
        [-92 + r * .67, 492, 153 + d - 19 * f, w],
        [-69 + d, 521 + 7 * f, z0 + 8, w],
      ];
      if (x > -38) stalk.push([-41, 547 + 16 * f, z0 + 18, w]);
      if (x > 40) stalk.push([-3 + d, 572 + 22 * f, 172 - f * 32, w], [33, 583 + 24 * f, 165 - f * 36, w]);
      stalk.push([x, y, z, w]);
      sweep(o, stalk, { sides: [4, 7], steps: 2 });
    }
    husks(o, ear, i);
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
