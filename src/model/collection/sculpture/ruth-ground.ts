/** The rough stubble field beneath Ruth's foot and skirt. A low turned
 * lip runs under the broken, tooled edge of the earth. */
import { bell, curve, loft, plinth, shell } from './carve.js';
import type { Out } from './out.js';
import { hash, noise, smooth } from './vec.js';

// A chart over the turned crown. Its coordinate is the distance along the
// surface, continuing down over the edge. Columns are elevation, two radii
// and the pitch in degrees of the local normal.
const field = [
  [91, 120, 127, 4], [89, 140, 148, 4], [87, 160, 169, 4], [86, 180, 190, 4],
  [85, 200, 210, 5], [83, 220, 230, 6], [82, 240, 249, 12], [76, 259, 266, 29],
  [63, 271, 276, 62], [44, 278, 282, 81], [24, 279, 284, 86],
];

/** Low, serrated leaves from a shared centre. The centre vein, divisions
 * and upturned lip belong to the leaf, so the field cannot clip through a
 * separate stem. The pitch follows the radial section over the rim. */
function rosette(o: Out, yaw: number, start: number, size: number, petals: readonly number[], salt: number): void {
  const radians = Math.PI / 180;
  for (const [i, direction] of petals.entries()) {
    const angle = radians * direction, seed = i * 5 + salt, depth = Math.cos(angle), side = Math.sin(angle);
    const length = size * (.73 + .34 * hash(seed, 1));
    const width = size * (.19 + .13 * hash(seed, 4));
    const bow = length * (.069 - .145 * hash(seed, 2));
    const level = .62 + .38 * hash(seed, 3);
    const phase = 6 * hash(seed, 7);
    shell(o, o.far ? 6 : 16, o.far ? 4 : 14, (a, t) => {
      const v = -Math.sin(a), up = Math.cos(a);
      const end = Math.sin(Math.PI * t), span = .078 + Math.pow(end, .72) * (.61 + .76 * t);
      const lobes = .16 * Math.sin(6.9 * Math.PI * t + phase + v * .63) + .086 * Math.cos(14 * t + v * 1.7);
      const r = width * v * span * (1 + lobes * v * v) + bow * Math.sin(4.86 * t - .33);
      const u = length * t + 5.2 * (1 - t);
      const at = (start + depth * u - side * r - 120) * .05;
      const heading = yaw * radians + (side * u + depth * r) / 264;
      const theta = curve(field, at, 3) * radians;
      const crease = Math.abs(v) * span * (2.4 + 1.35 * Math.sin(phase + 7 * t + v));
      const vein = bell(v / .16) * (1.81 + .37 * Math.cos(6 * t));
      const relief = -3.8 + (1 - t) * (level * 7 - 5.8) + smooth(0, .38, t) * 3.7 + level * (3.6 * end + 1.4 * t)
        + .58 * crease + up * ((3.5 + vein) * span + .64);
      const over = relief * Math.sin(theta);
      return [Math.sin(heading) * (curve(field, at, 1) + over), curve(field, at, 0) + relief * Math.cos(theta),
        Math.cos(heading) * (curve(field, at, 2) + over)];
    }, (a, t) => .84 + .12 * Math.cos(a) - .14 * bell((t - .27) / .13));
  }
}

function gleanings(o: Out): void {
  rosette(o, -63, 241, 75, [-116, -73, -29, 2, 35, 83, 134], 41);
  rosette(o, -84, 233, 62, [-65, -19, 22, 61], 98);
  rosette(o, -16, 240, 49, [-92, -31, 13, 70, 133], 65);
  rosette(o, 47, 249, 51, [-43, 2, 66], 127);
}

export function ground(o: Out): void {
  o.part('base', () => {
    plinth(o, 279, 286, 28, 2.3, 1, o.far ? 36 : 40);
  });
  o.part('gleanings', () => { gleanings(o); });
  o.part('stubble', () => {
    o.as('ground', () => {
      loft(o, [[0, 24, 0, 265, 270], [0, 26, 0, 277, 283], [0, 32, 0, 279, 284],
        [0, 48, 0, 277, 282], [0, 66, 0, 270, 274], [0, 75, 0, 262, 269],
        [0, 82, 0, 240, 249], [0, 85, 0, 207, 217], [0, 87, 0, 166, 176],
        [0, 91, 0, 116, 123], [0, 96, 0, 72, 79], [0, 99, 0, 32, 33]],
      [42, 120], ([x, y, z], a) => {
        const s = Math.sin(a), c = Math.cos(a);
        const fade = smooth(28, 55, y) * smooth(99, 91, y);
        const r = 3.5 * noise(x / 17, y / 11, z / 23) + 2.6 * noise(x / 7, y / 6, z / 6)
          + 2.1 * Math.cos(24 * a + y * .32) * Math.sin(7 * a - y * .106);
        const nearFoot = bell((x - 113) / 88) * smooth(91, 171, z);
        const ridge = 11 * noise(x / 48, y / 66, z / 45) + 9 * Math.cos(a * 3 - .47) * Math.min(0, c);
        const earth = (r + ridge) * (1 - .94 * nearFoot) + 1.8 * nearFoot;
        return [x + fade * s * (.7 * r + .32 * ridge), y + fade * earth, z + fade * c * r];
      }, undefined, 2);
    });
  });
}
