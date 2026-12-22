/** The Met 10.142.1. The separately carved head, convex insertion tenon and three
 * empty attachment holes at the back. See docs/research/court-sculpture.md. */
import { bell, finish, loft, place, plinth, spot, turn } from './carve.js';
import type { Node } from './carve.js';
import { Out } from './out.js';
import type { Built } from './out.js';
import { crests } from './locks.js';
import { visage } from './portrait.js';
import { clamp, noise, smooth } from './vec.js';

// Locks at the forehead. They turn back on themselves at different heights, the outside
// ones chipped short on the brow, the middle ones curling up over the part.
const locks: readonly (readonly Node[])[] = [
  [[9, 56, 72, 2.5], [11, 66, 76, 8], [22, 70, 72, 11], [25, 80, 60, 11], [17, 92, 47, 12], [14, 99, 31, 11], [19, 103, 12, 9.5], [13, 106, -8, 6], [13, 102, -25, 3]],
  [[25, 46, 71, 2.7], [29, 53, 74, 7], [42, 60, 65, 10], [43, 70, 51, 11], [35, 87, 39, 10], [35, 95, 22, 10], [38, 97, 6, 7], [29, 100, -21, 4]],
  [[44, 39, 64, 2.7], [45, 44, 66, 7], [55, 50, 58, 11], [61, 57, 43, 10], [56, 68, 32, 10], [49, 82, 14, 9], [51, 82, -4, 10], [41, 91, -27, 4]],
  [[54, 26, 53, 3.4], [61, 36, 53, 7], [69, 43, 42, 10], [66, 54, 24, 9], [67, 62, 6, 9], [60, 71, -15, 9], [51, 78, -36, 4]],
  [[59, 11, 51, 1.6], [67, 20, 49, 6.5], [75, 25, 34, 9], [74, 37, 19, 10], [76, 46, 3, 9], [70, 54, -12, 8], [67, 61, -33, 6]],
  [[66, -4, 32, 2], [71, 3, 38, 5.2], [78, 10, 28, 9], [79, 12, 13, 8], [77, 24, 3, 9], [79, 30, -11, 9], [77, 39, -28, 8], [70, 49, -43, 5]],
  [[70, -24, 22, 2.6], [72, -15, 24, 5], [80, -10, 11, 8], [79, 0, -3, 10], [76, 7, -12, 8], [80, 12, -24, 9], [76, 24, -37, 9], [67, 34, -55, 5]],
];

const ridges = crests(locks, .94);

function coils(x: number, y: number, z: number): number {
  if (y < -70) return 0;
  const a = Math.atan2(x, z + 12), c = Math.cos(a);
  const h = 10 + 46 * c - 16 * smooth(.42, -.34, c) + 4 * Math.sin(9 * a);
  const start = smooth(h - 10, h + 9, y);
  const variation = .88 * noise(x / 7, y / 9, z / 6) + 1.4 * noise(x / 21, y / 19, z / 25);
  const nape = Math.cos(16 * a + y * .042 + 1.6 * Math.sin(.08 * y - a * 3));
  let relief = start * (5.3 + variation + 1.6 * nape * smooth(8, 52, Math.hypot(x, z + 12)));
  relief += 1.04 * ridges(x, y, z);
  // The missing knot leaves three sockets. Their placement is estimated.
  if (z < -55 && y > -8) {
    for (const [cx, cy] of [[-26, 28], [4, 58], [28, 18]] as const) {
      relief -= 14 * smooth(7.8, 3.7, Math.hypot(x - cx, y - cy));
    }
  }
  return relief;
}

function tenon(o: Out): void {
  // The tenon is broader on the sitter's left. Its torn upper rim rises at the back, with
  // a broken shoulder in front which catches the light along the edge of the fracture.
  loft(o, [
    [5, 4, -6, 41, 48], [5, 7, -6, 50, 59], [5, 13, -6, 62, 68],
    [6, 19, -6, 70, 75], [6, 29, -6, 80, 78], [6, 43, -6, 83, 80],
    [5, 47, -5, 83, 79], [4, 50, -5, 80, 75], [4, 53, -5, 70, 68],
    [3, 60, -6, 58, 58], [2, 74, -7, 52, 50], [0, 101, -8, 51, 48],
    [-1, 134, -10, 51, 48], [-2, 172, -12, 54, 54], [-3, 211, -12, 57, 54],
  ], [30, 96], ([x, y, z], a) => {
    const i = smooth(4, 43, y) * smooth(148, 46, y);
    const crack = noise(x / 12, z / 9, y / 19) * 2.3 + noise(x * .23, y * .22, z * .21) * .93;
    const neck = smooth(49, 87, y) * (1 - smooth(155, 194, y));
    const tendon = spot((Math.abs(x) - 14 - .23 * (y - 50)) / 11, (z - 25) / 21);
    return [x + Math.sin(a) * i * crack, y + i * (9 + .088 * x - .171 * z + crack * .53), z + i * crack * Math.cos(a) + neck * (4.3 * tendon - 2.1 * bell(x / 9))];
  }, undefined, 4);
}

export function goddess(near: boolean): Built {
  const o = new Out('pentelic', !near);
  o.part('mount', () => o.as('bronze', () => {
    place(o, [5, 0, -6], turn(), 1, () => { plinth(o, 57, 62, 12, .85, 1, 24); });
  }));
  o.part('tenon', () => { tenon(o); });
  place(o, [-3, 230, 0], turn(-.7, -3.7, -1.3), .98, () => {
    o.part('face', () => { visage(o, { width: 1.02, jaw: .022, brow: 1.12, bridge: 1.06, worn: .94, parted: 1.1, hair: coils }); });
  });
  for (let k = 0; k < o.vertexCount; k++) {
    const x = o.pos[3 * k] ?? 0, y = o.pos[3 * k + 1] ?? 0, z = o.pos[3 * k + 2] ?? 0;
    const oxides = .29 * spot((x - 47) / 36, (y - 57) / 24) + .09 * noise(x / 52, y / 43, z / 33);
    o.shade[k] = clamp((o.shade[k] ?? 1) * (1 - oxides), .12, 1.08);
  }
  return finish(o, {
    pentelic: { colour: '#dfc2ac', roughness: .57, metalness: 0 },
    bronze: { colour: '#3b3029', roughness: .42, metalness: .64 },
  });
}
