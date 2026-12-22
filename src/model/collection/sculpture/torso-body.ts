/** The trunk, neck and four broken limbs share a single surface. The
 * first full ring follows the high outside of the pelvis, the last one
 * runs inside the neck break. Positive X is the figure's left side. */
import { opening } from './cage.js';
import type { Cage } from './cage.js';
import { bell, spot, TAU } from './carve.js';
import { smooth } from './vec.js';
import type { V3 } from './vec.js';
import { fracture } from './torso-fracture.js';
import { shoulder, thighs } from './torso-ends.js';

// Axis, radii and half the difference of height between the two sides.
const rings = [
  [-11, 342, -16, 160, 135, -9],
  [-9, 373, -13, 155, 137, -11],
  [-5, 406, -12, 148, 132, -14],
  [-3, 432, -9, 151, 129, -11],
  [0, 463, -4, 146, 116, -10],
  [7, 495, 0, 133, 108, -9],
  [10, 516, 2, 134, 108, -7],
  [10, 545, 4, 144, 112, -6],
  [10, 571, 4, 149, 110, -3],
  [9, 610, 5, 149, 110, -1],
  [7, 645, 5, 145, 107, 0],
  [5, 681, 4, 155, 109, 5],
  [4, 725, 0, 161, 107, 9],
  [3, 769, -2, 166, 96, 11],
  [2, 807, -5, 155, 73, 10],
  [0, 821, -6, 120, 67, 8],
  [-3, 841, 2, 88, 62, 7],
  [-6, 852, 10, 62, 62, 8],
  [-9, 870, 17, 55, 61, 9],
  [-9, 873, 17, 44, 49, 11],
] as const;

function station(j: number): V3[] {
  const [cx, h, cz, width, depth, lift] = rings[j] ?? rings[0];
  return Array.from({ length: 24 }, (_, i): V3 => {
    const a = i * TAU / 24, s = Math.sin(a), c = Math.cos(a);
    const front = Math.max(0, c), reverse = Math.max(0, -c);
    const foot = [1, .58, .23, .08][j] ?? 0;
    const neck = smooth(804, 862, h);
    const x = width * s, t = Math.abs(x);
    let z = c * depth * (1 + .21 * s * s);
    let y = h + lift * s - foot * (50 * front ** 3 + 82 * reverse ** 2);
    // On the left the break climbs through the collar. Its front edge
    // stops well below the tallest point of the back of the neck.
    y -= (c * 27 + 5 * s * c + 5.6 * Math.sin(2 * a)) * neck;
    y += neck * (4 * s + 1.8 * Math.sin(3 * a));
    if (j > 18) y = 875 + .15 * (cx + x + 8) - .5 * (cz + z - 18);
    y += 15 * s ** 4 * bell((h - 810) / 25);
    if (c > 0) {
      const sternum = spot(x / 23, (h - 682) / 65);
      const mass = spot((t - 90) / 62, (h - 689) / 81);
      const crease = spot((t - 68) / 59, (h - 625) / 25);
      const ribs = h - 611 + .23 * t + .0021 * t * t;
      const hip = h - 298 - .64 * t - .0014 * t * t;
      const collar = h - 779 - .251 * t + .00092 * t * t;
      z += smooth(0, .39, c) * (
        27 * mass + 12 * spot((t - 110) / 46, (h - 706) / 74)
        - 5 * sternum - 10 * crease
        - 13 * spot((t - 139) / 22, (h - 700) / 44)
        + 7.4 * spot((t - 93) / 52, collar / 13)
        - 8 * spot(x / 18, (h - 792) / 16)
        + 6 * spot((t - 36) / 16, (h - 824) / 44)
        + 8 * spot((t - 60) / 71, ribs / 28)
        - 2 * spot((t - 57) / 54, (h - 497) / 22)
        + 5.6 * spot((t - 46) / 42, (h - 549) / 56)
        + 14 * spot(x / 67, (h - 403) / 61)
        + 14 * spot((t - 109) / 43, (h - 421) / 38)
        - 12 * spot((t - 92) / 49, hip / 21)
      );
    } else {
      const blades = spot((t - 83) / 54, (h - 744) / 89);
      const back = spot((t - 39) / 39, (h - 535) / 128);
      z += 9 * bell(x / 17) - 12 * blades - 8 * back
        - 16 * spot((t - 86) / 65, (h - 336) / 69)
        + 24 * spot(x / 21, (h - 341) / 65)
        + 6 * spot((t - 57) / 18, (h - 430) / 26);
    }
    return [cx + x, y, cz + z];
  });
}

export function body(cage: Cage): void {
  const profile = rings.map((_, i) => station(i));
  const trunk = profile.map(points => cage.row(points));
  const left = { x: 4, y: 10, w: 4, h: 4 };
  const right = { ...left, x: 16 };
  const patch = { y: 0, w: 1, h: 1 };
  cage.skin(trunk, [left, right, { ...patch, x: 0 }, { ...patch, x: 23 }]);
  fracture(cage, trunk.at(-1) ?? [], profile.at(-1) ?? [], [-9, 875, 16]);
  shoulder(cage, opening(trunk, left, 14), true);
  shoulder(cage, opening(trunk, right, 6), false);
  thighs(cage, trunk[0] ?? [], trunk[1] ?? []);
}
