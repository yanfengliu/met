/** Boy and Duck, 22.61. The height listed for the figure includes the
 * turtle but excludes the Siena marble and ducklings. */
import { bell, loft, oval, place, sweep, turn } from './carve.js';
import { mother } from './duck-bird.js';
import { boy } from './duck-body.js';
import { Out } from './out.js';
import type { Built } from './out.js';
import { patina } from './pool-figures.js';

function turtle(out: Out): void {
  // Low domed carapace. Hexagonal scutes and marginal plates are cut into
  // the same surface so the foot rests on a continuous back.
  loft(out, [
    [0, 0, 0, 30, 42], [0, 4, 0, 37, 46], [0, 12, 0, 42, 53],
    [0, 15, 0, 44, 54], [0, 19, 0, 41, 52], [0, 25, 0, 38, 48],
    [0, 37, 0, 31, 39], [0, 47, 0, 21, 26], [0, 50, 0, 7, 8],
  ], [10, 56], ([x, y, z], a) => {
    const groove = y > 16 ? bell((Math.abs(x) - 12 - 2.6 * Math.sin(z * .25)) / 1.5)
      + bell(Math.sin(z * .17 + Math.abs(x) * .10) * 5) : 0;
    const rim = y > 0 ? bell((y - 15) / 5.2) * Math.cos(a * 18) : 0;
    return [x, y - 1.1 * groove + .64 * rim, z];
  }, undefined, 3);
  sweep(out, [[0, 15, 37, 10], [0, 9.5, 51, 8], [0, 9.4, 66, 10], [0, 9, 77, 8], [0, 9, 82, 4]],
    { front: [0, 1, 0], sides: [6, 13], depth: .84 });
  for (const s of [-1, 1]) {
    if (!out.far) oval(out, [7.8 * s, 12, 71], [2.2, 2.2, 2.6], undefined, [4, 8]);
    for (const f of [-1, 1]) {
      sweep(out, [[20 * s, 13, 24 * f, 11], [34 * s, 10, 38 * f, 11], [47 * s, 6, 41 * f, 8],
        [53 * s, 4, 39 * f, 5]], { front: [0, 1, 0], sides: [5, 9], steps: 2, depth: .57 });
      if (out.far) continue;
      for (const k of [-1, 0, 1]) {
        sweep(out, [[46 * s, 5, 40 * f + 4 * k, 3.3], [54 * s, 4, 39 * f + 5 * k, 2.7],
          [58 * s, 2, 35 * f + 6 * k, 1.2]], { sides: [4, 6], steps: 2 });
      }
    }
  }
}

export function duck(near: boolean): Built {
  const out = new Out('macmonnies', !near);
  boy(out);
  out.as('animal', () => { mother(out); });
  out.as('foot', () => out.part('turtle', () => { place(out, [-61, 0, -21], turn(-51), 1, () => { turtle(out); }); }));
  return patina(out, .078);
}
