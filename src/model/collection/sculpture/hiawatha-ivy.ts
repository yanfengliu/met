/** Carved ivy curling round the broken branch, plus the two clusters of
 * larger leaves opposite the shin. Each leaf has a folded blade and rib. */
import { bell, shell, sweep } from './carve.js';
import type { Node } from './carve.js';
import { trunkRows } from './hiawatha-rock.js';
import type { Out } from './out.js';
import { add, basisFrom, mad, mix, mul, smooth, sub } from './vec.js';
import type { V3 } from './vec.js';

function leaf(out: Out, stem: V3, tip: V3, radius: number, normal: V3, bow: number, lobed = true): void {
  const axis = sub(tip, stem);
  const [u, , v] = basisFrom(axis, normal);
  const phase = tip[1] * .07;
  const point = (t: number) => mad(mad(stem, axis, t), v, bow * Math.sin(Math.PI * t));
  const bend = (t: number) => radius * Math.sin(3.6 * t + phase) * .18;
  const span = (t: number) => .068 + smooth(-.015, .32, t) * smooth(1, .35, t) * .97;
  shell(out, out.far ? 6 : 12, out.far ? 3 : 11, (a, t) => {
    const vAngle = out.far ? a + Math.PI / 6 : a;
    const s = Math.sin(vAngle), c = Math.cos(vAngle);
    const w = out.far ? .212 + Math.sin(Math.PI * t) * .76 : span(t);
    const lobe = lobed && !out.far ? .255 * Math.sin(17 * t - .75 * s + phase * .084) + .092 * Math.sin(41 * t) : 0;
    const fold = (.22 + .11 * Math.sin(7 * t + phase)) * s * s + .11 * s;
    const depth = c * (out.far ? .347 : .208 + .125 * bell(s * 7)) - (out.far ? 0 : Math.sin(Math.PI * t) * (fold + .046 * Math.cos(8 * t + 4 * s)));
    return mad(mad(point(t), u, (1 + lobe) * w * radius * s + bend(t)), v, w * radius * depth);
  }, (a, t) => .95 + .05 * Math.cos(2 * a) - .2 * bell((t - .056) / .17));
}

function bark(y: number, angle: number, offset: number): V3 {
  const i = Math.max(1, trunkRows.findIndex(p => p[1] >= y));
  const a = trunkRows[i - 1], b = trunkRows[i];
  if (!a || !b) throw new Error('Ivy outside its trunk');
  const t = (y - a[1]) / (b[1] - a[1]);
  return [mix(a[0], b[0], t) + (mix(a[3], b[3], t) + offset) * Math.sin(angle),
    y, mix(a[2], b[2], t) + (mix(a[4], b[4], t) + offset) * Math.cos(angle)];
}

function ivy(out: Out): void {
  // Elevation and meridian round the trunk.
  const trail = [
    [903, -.69], [860, -.37], [841, .02], [799, .09], [783, .41], [771, .85],
    [740, 1.02], [695, 1.18], [642, 1.21], [589, 1.26], [547, 1.14],
    [499, 1.03], [464, 1.14], [416, 1.09], [393, .82], [369, .31],
    [332, .39], [299, .67], [261, .56], [219, .36], [155, .24], [89, .1],
  ] as const;
  const vine: Node[] = trail.map(([y, a], i) => [...bark(y, a, i === 0 ? -9 : 2.3), 3 + (1 - y / 950) * 5.3]);
  sweep(out, vine, { sides: [5, 9], front: [0, 0, 1] });
  for (let i = 1; i < trail.length - 1; i++) {
    if (out.far && i % 4 === 1) continue;
    const [y, a] = trail[i] ?? trail[0];
    const s = i % 2 ? -1 : 1;
    const r = 18.4 + 5 * Math.sin(i * 1.9) + 4 * Math.cos(i * 1.42);
    const n: V3 = [Math.sin(a), 0, Math.cos(a)];
    const root = bark(y, a, 2.4);
    const tip = bark(y - 27 - 8 * Math.sin(i), a + s * (.27 + r * .009), 11);
    leaf(out, root, tip, r, n, 10.2);
    if (!out.far && (i % 3 !== 2)) {
      leaf(out, bark(y, a, .5), bark(y - 14 + 31 * Math.cos(i), a - s * .42, 9), r * .61, n, 11);
    }
  }
  sweep(out, [[...bark(92, .9, -9), 8], [...bark(191, 1.15, 5), 12],
    [...bark(268, 1.32, 5), 9], [...bark(337, 1.58, -1), 6],
    [...bark(395, 1.51, -8), 3]], { sides: [5, 9] });
}

function herbs(out: Out): void {
  const heart: V3 = [53, 143, 181];
  const low: V3 = [168, 108, 226];
  sweep(out, [[32, 65, 191, 22], [...heart, 16], [74, 210, 181, 9], [95, 289, 122, 5],
    [127, 340, 109, 1.6]], { sides: [5, 9] });
  sweep(out, [[120, 65, 238, 12], [...low, 15], [194, 123, 232, 10],
    [229, 102, 255, 7], [231, 31, 278, 2]], { sides: [5, 8] });
  for (const [x, y, z, half, camber] of [
    [-25, 57, 268, 33, 11], [19, 49, 291, 27, 7], [121, 61, 246, 35, 14],
    [148, 129, 221, 24, 18], [138, 241, 173, 34, 15], [-26, 287, 179, 14, 14],
    [-23, 196, 225, 26, 19], [46, 356, 121, 10, 13],
    [68, 285, 170, 9, 14], [118, 113, 124, 32, 12], [82, 101, 311, 26, 21],
    [7, 184, 137, 25, 16], [-53, 122, 190, 27, 19], [89, 124, 311, 23, 16],
  ] as const) {
    if (out.far && (z < 142 || z > 303)) continue;
    const n: V3 = [0, z > 205 ? 1 : .17, 1];
    leaf(out, heart, [x, y, z], half, n, camber, half > 18);
  }
  for (const [x, y, z, half, camber] of [
    [104, 57, 281, 21, 13], [163, 43, 304, 23, 15], [221, 39, 298, 26, 14],
    [242, 22, 219, 25, 13], [201, 141, 226, 18, 14], [127, 133, 247, 14, 12],
    [229, 27, 273, 20, 14], [216, 140, 197, 23, 14],
  ] as const) {
    if (out.far && half < 18) continue;
    leaf(out, low, [x, y, z], half, [0, 1, 1], camber);
  }
  // Two curling runners trail onto the roughened front ledge.
  const run = [[150, 47, 220, 9], [121, 85, 282, 7], [99, 73, 322, 5],
    [123, 54, 352, 4], [160, 31, 371, 1.5]] as const;
  sweep(out, run, { sides: [4, 8] });
  if (!out.far) {
    for (let i = 0; i < 5; i++) {
      const [x, y, z] = run[i % 3] ?? run[0];
      const p: V3 = [x, y, z];
      leaf(out, p, add(p, mul([Math.sin(i * 3.7), -.58, 1], 53)), 16, [0, 1, .5], 7);
    }
  }
}

export function hiawathaIvy(out: Out): void {
  out.as('stone', () => {
    out.part('ivy', () => { ivy(out); });
    out.part('plants', () => { herbs(out); });
  });
}
