/** A single vine over the index, through the grasp and out under the little
 * finger. The projecting broken spur is visible in DT251834 and 4603-POS.IT. */
import { oval, sweep, TAU, turn } from './carve.js';
import type { Node } from './carve.js';
import type { Out } from './out.js';
import { hash, smooth } from './vec.js';

function cluster(o: Out, layers: readonly Node[], seed: number): void {
  const path: Node[] = layers.map(([x, y, z, r]) => [x, y, z, Math.max(6, r * .89)]);
  sweep(o, path, { sides: [6, 13], steps: 2, front: [0, 0, 1] });
  for (const [j, [x0, y0, z0, radius]] of layers.entries()) {
    const n = Math.max(1, Math.ceil(radius * .204));
    for (let k = 0; k < n; k++) {
      const jitter = hash(k, j, seed);
      const angle = k * TAU / n + j * 1.91 + .23 * (jitter - .5);
      const s = 12.4 + 5.4 * hash(j, k, seed);
      const u = radius * (1 + .08 * Math.cos(angle * 3));
      const v = 6.1 * Math.cos(k * 4.5 + j * 2.1);
      const x = x0 + u * Math.cos(angle), z = z0 + u * Math.sin(angle);
      oval(o, [x, y0 + v, z], [s, s * (1.03 + .21 * jitter), s * .98],
        turn(angle * 57.3, 18 + 48 * jitter, 21 + 47 * hash(j, seed, k)), [5, 16], ([x, y, z], a, t) => {
          const clay = Math.sin(Math.PI * t) * (.92 * Math.sin(a * 3 + 2 * t) + .46 * Math.cos(a * 5 - j - t));
          return [x + clay * Math.sin(a), y + .38 * clay, z + clay * Math.cos(a)];
        });
    }
  }
}

export function grapes(o: Out): void {
  o.part('vine', () => {
    sweep(o, [[-3, 2105, 406, 10], [-21, 2104, 396, 13], [-27, 2112, 378, 12],
      [-21, 2119, 353, 7.6], [-27, 2120, 330, 8.2], [-43, 2118, 319, 8], [-55, 2106, 326, 12],
      [-52, 2093, 335, 14], [-49, 2076, 346, 14], [-51, 2057, 354, 13],
      [-59, 2045, 368, 13], [-74, 2040, 389, 10]], {
      sides: [6, 17], front: [1, 0, 0],
      warp: ([x, y, z], a, t) => {
        const flute = (.56 + .49 * smooth(.43, .24, t)) * Math.sin(4 * a + t * 12);
        return [x + flute * Math.sin(a), y, z + flute * Math.cos(a)];
      },
    });
    sweep(o, [[-11, 2097, 401, 11], [-28, 2102, 418, 10], [-36, 2110, 423, 9],
      [-42, 2124, 422, 8.7], [-43, 2130, 424, 6.5]], {
      sides: [6, 13], front: [0, 0, 1],
      warp: ([x, y, z], a, t) => {
        const rim = smooth(.85, 1, t);
        return [x + rim * Math.sin(3 * a) * .76, y + rim * (1.67 * Math.sin(a) + .82 * Math.cos(4 * a)), z];
      },
    });
  });
  o.part('fruit', () => {
    cluster(o, [[-60, 2076, 388, 8], [-70, 2057, 399, 23], [-82, 2038, 405, 36],
      [-81, 2021, 406, 29], [-85, 2004, 408, 14], [-92, 1998, 404, 2]], 81);
    cluster(o, [[-16, 2109, 393, 10], [-2, 2110, 400, 17], [10, 2096, 404, 21],
      [15, 2078, 411, 17], [20, 2070, 422, 6]], 43);
    cluster(o, [[-38, 2104, 424, 10], [-48, 2087, 435, 14],
      [-47, 2071, 452, 10], [-48, 2065, 466, 2]], 53);
  });
}
