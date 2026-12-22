/** The antique torso has grey weathering on the shoulders, breast, knee
 * and ankles. Several of the supplied areas are lighter or more polished.
 * Apply these differences in the original frame of the statue. */
import { armStart, elbow, neckEnd, neckStart } from './aphrodite-joins.js';
import { bell, spot } from './carve.js';
import type { Built } from './out.js';
import { clamp, noise, smooth } from './vec.js';

function supplied(x: number, y: number, z: number): number {
  if (y > 1460) return smooth(-2, 1, y - neckStart(x, z)) * smooth(2, -1, y - neckEnd(x, z));
  if (y < 81 && z > 34) {
    // The inside and hallux of the two feet seen on either side of the gap.
    const inner = smooth(-14, -42, x) * smooth(-119, -81, x) * smooth(45, 104, z);
    const toe = spot((x + 167) / 23, (z - 92) / 30);
    return Math.max(inner, toe);
  }
  if (y > 1110 && y < 1411) {
    const forearm = smooth(-1, 2, elbow(x, y, z)) * smooth(1298, 1225, y)
      * smooth(14, -87, x) * smooth(-64, 53, z);
    const hand = smooth(103, 155, z) * smooth(141, 103, x) * smooth(1111, 1206, y);
    const tip = Math.hypot(x - (x < 0 ? -124 : 96), y - (x < 0 ? 1365 : 1355));
    return Math.max(forearm, hand, smooth(22, 10, tip) * smooth(47, 85, z));
  }
  if (y > 451 && y < 620 && z > 149) {
    return smooth(17, 11, Math.hypot(.89 * (x + 92), 1.28 * (y - 532 + .18 * (x + 92))));
  }
  return 0;
}

function seams(x: number, y: number, z: number): number {
  if (y > 1516 && y < 1707) {
    const crease = bell((y - neckStart(x, z)) / 4.5) + bell((y - neckEnd(x, z)) / 4.1);
    const split = bell((x - 7 - .05 * (y - 1547)) / 2.14) * smooth(1548, 1555, y)
      * smooth(1597, 1582, y) * smooth(62, 90, z);
    return .132 * crease + .25 * split;
  }
  if (x < -147 && y > 1127) {
    const wrap = smooth(-144, -183, x);
    const a = y - armStart(x, z), b = x + 212 - .16 * a;
    const low = Math.max(Math.abs(b) - 15, Math.abs(a + 23) - 23);
    const high = Math.max(Math.abs(b + 17) - 22, Math.abs(a - 12) - 13);
    const patch = bell(low / 3.2) + bell(high / 3.7);
    return wrap * (.105 * bell(a / 5) + .132 * bell(elbow(x, y, z) / 4.3) + .18 * patch);
  }
  return 0;
}

function worn(x: number, y: number, z: number): number {
  const shoulder = spot((Math.abs(x) - 180) / 77, (y - 1470) / 59);
  const chest = spot((x + 81) / 76, (y - 1430) / 55) * smooth(41, 79, z);
  const heel = smooth(191, 21, y) * (.5 + .55 * smooth(4, -126, x));
  const knee = spot((x + 99) / 59, (y - 528) / 53) * smooth(45, 152, z);
  return .8 * shoulder + .68 * chest + .84 * heel + .6 * knee;
}

export function marble(g: Built): Built {
  const p = g.mesh.position;
  for (const [name, ranges] of Object.entries(g.partRanges)) {
    const body = name === 'body', portrait = name === 'portrait', floor = name === 'ground';
    for (const [a, b] of ranges) for (let i = a; i < b; i++) {
      const k = 3 * i;
      const x = (p[k] ?? 0) * 1000, y = (p[k + 1] ?? 0) * 1000, z = (p[k + 2] ?? 0) * 1000;
      const broad = noise(x / 77, y / 114, z / 84);
      const cloud = noise(x / 39, y / 37, z / 32);
      const grit = noise(x / 9.4, y / 11, z / 9);
      const grain = noise(x / 3.8, y / 4.6, z / 3.5);
      const replacement = body ? supplied(x, y, z) : 0;
      const join = body ? seams(x, y, z) : 0;
      const age = body ? .91 + worn(x, y, z) : portrait ? .72 : floor ? 1.5 : .7;
      const surface = Math.max(0, age - .48 * replacement);
      const patch = smooth(.53, 1.63, cloud + grit * .88 + grain * .84);
      const manganese = smooth(.57, 1.08, -grit * .72 + .59 * cloud);
      const ochre = smooth(.24, 1.22, broad - .64 * cloud + .73 * grain);
      const knee = !body || y > 340 || z < -7 ? 0 : spot((x - 25) / 15, (y - 285) / 19);
      const scale = 1.003 - (portrait ? .037 : 0) + .036 * replacement + .135 * knee - join
        + surface * (.082 * broad + .061 * cloud + .112 * grain - .362 * patch - .275 * manganese);
      const shade = (j: number, d: number): number =>
        clamp((g.colour[k + j] ?? 0) * (scale - d * ochre * surface), 0, 1);
      g.colour[k] = shade(0, .045);
      g.colour[k + 1] = shade(1, .127);
      g.colour[k + 2] = shade(2, .207);
      g.finish[2 * i] = clamp((g.finish[2 * i] ?? .51) + .162 * patch + .18 * join - .096 * replacement, .32, .88);
    }
  }
  return g;
}
