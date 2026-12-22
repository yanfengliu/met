/** Two folded wings. The far wing falls away behind the shoulder and fans out under the sleeve. */
import { station } from './milmore-stone.js';
import type { Row, Stone } from './milmore-stone.js';
import { clamp, smooth } from './vec.js';

const leading: Row[] = [
  [392, 47, 123, 7, 5], [386, 56, 129, 26, 20], [369, 83, 136, 42, 29],
  [341, 116, 124, 58, 40], [319, 163, 117, 71, 46], [291, 214, 109, 79, 52],
  [272, 282, 103, 77, 56], [270, 354, 99, 80, 59], [269, 428, 95, 85, 53],
  [278, 551, 88, 79, 45], [282, 742, 86, 68, 38], [264, 860, 93, 38, 22],
  [235, 919, 99, 11, 9],
];

const ridge = (x: number): number => Math.exp(-x * x);

/** Flight feather with a narrow raised shaft and an asymmetric vane. Flutes along
 * the stem disappear before the end, where the whole feather draws to a point. */
function primary(b: Stone, rows: readonly Row[], side: number, tone: number): void {
  const shaft = (s: number, t: number): number => (s * side - .64 + t * .17 - .13 * Math.sin(5 * t));
  b.body(rows, 7, 32, {
    steps: 2, polish: 1,
    shade: (a, t) => tone - .051 * (1 - t) - .036 * Math.sin(a) ** 2 - .063 * ridge((shaft(Math.sin(a), t) + .09) / .094),
    shape: ([x, y, z], a, t) => {
      const s = Math.sin(a), c = Math.cos(a);
      const k = smooth(0, .22, t) * smooth(.98, .68, t);
      const stem = shaft(s, t);
      const vane = 2.36 * Math.cos(2.8 * a - 1.3 * t) + .99 * Math.sin(5 * a - 13 * t);
      const recess = 3.1 * ridge((stem - .18) / .134) + 2.1 * ridge((stem + .22) / .153);
      const relief = 5.6 * ridge(stem / .146) - recess + vane;
      return [x, y, z + c * k * relief];
    },
  });
}

/** Where the coverts rest on the folded wing. The section follows its slope as well
 * as its depth so the shallow feathers nest into one another. */
function covert(b: Stone, x: number, y: number, width: number, shift: number, length: number, lift: number): void {
  const levels = [[0, .22, 3], [.37, .81, 8], [.72, 1, 9], [.893, .9, 9], [.978, .52, 5], [1, .19, 2]] as const;
  const rows: Row[] = levels.map(([t, f, d]) => {
    const right = x + shift * (1 - t) ** 1.42;
    const down = y - length * (1 - t);
    const j = Math.max(1, leading.findIndex((r) => r[1] >= down));
    const top = leading[j - 1]?.[1] ?? 0;
    const bottom = leading[j]?.[1] ?? 1;
    const [cx, , z, w, depth] = station(leading, j - 1 + clamp((down - top) / (bottom - top), 0, 1));
    const lateral = clamp((right - cx) / w, -.84, .84);
    const c = Math.sqrt(1 - lateral * lateral);
    const level = z + c * depth + lift * smooth(.08, .89, t) - 5 * (1 - t);
    return [right, down, level, width * f, d, -.93 * depth * lateral * width * f / (w * c)];
  });
  b.body(rows, 6, 13, {
    polish: 1, shade: (a, t) => .906 + .08 * t + .018 * Math.cos(a),
    shape: ([u, v, z], a, t, row) => {
      const s = Math.sin(a), c = Math.cos(a);
      const midrib = ridge((s + .29 * (1 - t)) / .228);
      const ripple = 1.15 * midrib + 1.2 * (1 - 3 * s * s) + .79 * Math.sin(5 * a - t * 3);
      return [u, v, z + c * Math.sin(Math.PI * t) * ripple * Math.min(1, row[4] / 6)];
    },
  });
}
export function wings(b: Stone): void {
  // Behind the angel. The sharply lifted outer edges sit just under the line of the arch.
  b.body([[461, 54, 69, 7, 3], [461, 61, 68, 21, 15], [457, 88, 68, 39, 26],
    [464, 169, 68, 69, 32], [524, 319, 67, 66, 30], [560, 488, 63, 57, 30],
    [590, 655, 69, 64, 33], [617, 728, 127, 60, 20], [646, 805, 145, 12, 7]], 10, 22, { shade: .9 });
  // Primaries overlap like roof slates, with distinct spatulate ends.
  for (let i = 2; i >= 0; i--) {
    const h = i * 27, z = 218 - 20 * i;
    primary(b, [[547, 292, z - 120, 30, 6], [572, 423, z - 140, 38, 10], [600, 524, z - 103, 30 + 6 * i, 14],
      [621 - i * 6, 635 + h, z - 23, 38, 14], [648, 712 + h, z, 43, 14],
      [692, 772 + h, z, 39, 12], [717 + i, 793 + h, z, 21, 9],
      [730 + i, 804 + h, z, 8, 4], [734 + i, 806 + h, z, 2, 1]], 1, .986 - .035 * i);
  }
  // Folded left wing. A high ridge turns above the shoulder and sweeps over the leading edge.
  b.body(leading, 13, 36, {
    shade: .94, shape: ([x, y, z], a, t) => {
      const sweep = smooth(360, 179, y) * smooth(46, 126, y);
      const ridgeLine = ridge((Math.sin(a) + .47) / .4);
      return [x, y, z + Math.cos(a) * (13 * sweep * ridgeLine + 3 * Math.cos(4 * a + 1.2 * t) * smooth(0, .12, t))];
    },
  });
  for (let i = 2; i >= 0; i--) {
    const h = i * 24, z = 168 - 23 * i, u = i * 2;
    primary(b, [[238, 270, z - 32, 24, 6], [226, 348, z - 20, 32, 11], [231, 454, z - 10, 39, 12],
      [237 + u, 600, z - 2, 41 + u, 14], [236 + u, 739 + h, z + 4, 35 + u, 14],
      [231 + u, 798 + h, z + 11, 31 + u, 14], [225 + u, 832 + h, z + 22, 25 + u, 13],
      [215 + u, 865 + h, z + 39, 17, 9], [206 + u, 881 + h, z + 42, 8, 4],
      [205 + u, 884 + h, z + 41, 3, 2]], -1, .988 - i * .039);
  }
  // Slow arcs under the hood. The smaller scales overlap towards the outer edge.
  for (const [x, y, w, dx, length, lift] of [
    [260, 411, 25, 34, 162, 4], [237, 461, 30, 16, 165, 17], [220, 428, 29, 25, 147, 20],
    [275, 326, 22, 53, 139, 5], [254, 307, 17, 51, 133, 11], [242, 275, 23, 69, 137, 12],
    [286, 274, 17, 52, 135, 12], [304, 224, 14, 49, 108, 12], [331, 226, 18, 34, 123, 4],
    [306, 194, 14, 46, 81, 16], [270, 237, 22, 75, 125, 14],
    [216, 400, 24, 23, 124, 21], [225, 361, 22, 36, 113, 20],
    [270, 187, 12, 43, 57, 15], [304, 151, 14, 46, 55, 15], [344, 106, 13, 39, 45, 13],
  ] as const) covert(b, x, y, w, dx, length, lift);
  if (b.far) return;
  for (const [x, y, w, dx, length, lift] of [
    [346, 211, 15, 35, 118, 0], [326, 199, 13, 44, 96, 2], [325, 180, 13, 45, 90, 7],
    [279, 292, 19, 54, 118, 7], [286, 254, 15, 56, 111, 13], [279, 235, 16, 62, 111, 14],
    [212, 370, 20, 29, 108, 19],
    [231, 324, 22, 34, 104, 21], [212, 315, 15, 33, 91, 18], [226, 286, 17, 40, 81, 17],
    [244, 257, 18, 48, 79, 19], [254, 236, 18, 59, 86, 18], [271, 219, 19, 61, 84, 19],
    [286, 196, 16, 51, 72, 18], [294, 160, 13, 44, 57, 13], [324, 128, 12, 42, 52, 14],
  ] as const) covert(b, x, y, w, dx, length, lift);
}
