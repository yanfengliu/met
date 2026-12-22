/** The vine between the bent fingers divides into two dense bunches.
 * The higher one turns outward towards the child. */
import { oval, sweep, TAU, turn } from './carve.js';
import type { Node } from './carve.js';
import type { Out } from './out.js';
import { hash } from './vec.js';

function cluster(o: Out, layers: readonly Node[], seed: number): void {
  const path: Node[] = layers.map(([x, y, z, r]) => [x, y, z, Math.max(6, r * .85)]);
  sweep(o, path, { sides: [6, 10], steps: 2, front: [0, 0, 1] });
  for (const [j, [x, y, z, radius]] of layers.entries()) {
    const n = Math.max(1, Math.ceil(radius * .22));
    for (let k = 0; k < n; k++) {
      const angle = k * TAU / n + j * 1.91;
      const s = 12.7 + 4.1 * hash(j, k, seed);
      const u = radius * (1 + .05 * Math.cos(angle * 3));
      const v = 4.4 * Math.cos(k * 4.5 + j * 2.1);
      oval(o, [x + u * Math.cos(angle), y + v, z + u * Math.sin(angle)], [s, s * 1.09, s * .99],
        turn(angle * 57.3, 23, 34), [5, 12], ([x, y, z], a, t) => {
          const ridge = .57 * Math.sin(a * 3.0 + 2 * t);
          return [x + ridge * Math.sin(a), y, z + ridge * Math.cos(a)];
        });
    }
  }
}

export function grapes(o: Out): void {
  o.part('vine', () => {
    sweep(o, [[-77, 2109, 333, 4], [-65, 2096, 336, 9], [-53, 2084, 348, 11],
      [-50, 2069, 361, 12], [-65, 2052, 383, 14], [-81, 2040, 388, 9]],
    { sides: [6, 12], front: [0, 0, 1] });
    sweep(o, [[-58, 2076, 351, 10], [-42, 2088, 368, 12], [-31, 2100, 388, 14],
      [-17, 2107, 402, 13], [1, 2107, 417, 10]], { sides: [6, 12] });
  });
  o.part('fruit', () => {
    cluster(o, [[-61, 2067, 370, 11], [-79, 2054, 386, 24], [-88, 2037, 397, 33],
      [-86, 2019, 405, 27], [-87, 2004, 405, 12], [-96, 1995, 399, 2]], 81);
    cluster(o, [[-24, 2109, 397, 10], [-11, 2110, 414, 19], [4, 2101, 430, 22],
      [9, 2084, 443, 22], [13, 2070, 454, 10], [12, 2064, 466, 2]], 43);
  });
}
