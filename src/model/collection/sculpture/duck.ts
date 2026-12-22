/** Boy and Duck, 22.61. The height listed for the figure includes the
 * turtle but excludes the Siena marble and ducklings. */
import { bell, loft, oval, place, sweep, turn } from './carve.js';
import { mother } from './duck-bird.js';
import { boy } from './duck-body.js';
import { Out } from './out.js';
import type { Built } from './out.js';
import { patina } from './pool-figures.js';
import { noise, smooth } from './vec.js';

function turtle(out: Out): void {
  // Low domed carapace. Hexagonal scutes and marginal plates are cut into
  // the same surface so the foot rests on a continuous back.
  loft(out, [
    [0, 0, 0, 30, 42], [0, 4, 0, 37, 46], [0, 12, 0, 42, 53],
    [0, 15, 0, 44, 54], [0, 19, 0, 41, 52], [0, 25, 0, 38, 48],
    [0, 37, 0, 31, 39], [0, 47, 0, 21, 26], [0, 50, 0, 7, 8],
  ], [12, 60], ([x, y, z], a) => {
    const u = Math.abs(x), ring = Math.cos(a * 18);
    const groove = bell((u - 12 - 3.1 * Math.sin(z * .25)) / 1.9) + bell(Math.sin(z * .177 + .12 * u) * 4.6);
    const fluting = .95 * Math.sin(56 * a + .24 * y) - 1.4 * groove;
    const skin = y > 15.4 ? bell((y - 30) / 13) * fluting : 0;
    const rim = y > 0 ? bell((y - 15) / 4.2) * ring : 0;
    return [x + Math.sin(a) * (skin + rim), y + skin + .75 * rim, z + Math.cos(a) * (skin + rim)];
  }, (a, t) => .94 - .4 * bell((t - .34) / .065) - .13 * bell(Math.sin(9 * a - .9 * t) * 7), 3);
  sweep(out, [[0, 15, 37, 10], [0, 9.5, 49, 8.5], [0, 9.4, 61, 11], [0, 8.5, 71, 9], [0, 7, 76, 3.1]],
    { front: [0, 1, 0], sides: [6, 13], depth: .84 });
  for (const s of [-1, 1]) {
    if (!out.far) oval(out, [9.2 * s, 12, 64], [2.1, 2.2, 2.5], undefined, [4, 8]);
    for (const f of [-1, 1]) {
      sweep(out, [[20 * s, 13, 24 * f, 11], [34 * s, 10, 37 * f, 12], [46 * s, 6, 40 * f, 9],
        [53 * s, 4, 39 * f, 5.6]], { front: [0, 1, 0], sides: [5, 9], steps: 2, depth: .57 });
      if (out.far) continue;
      for (const k of [-1, 0, 1]) {
        sweep(out, [[46 * s, 5, 40 * f + 4 * k, 3.3], [54 * s, 4, 39 * f + 5 * k, 2.7],
          [58 * s, 2, 35 * f + 6 * k, 1.2]], { sides: [4, 6], steps: 2 });
      }
    }
  }
}

// The alternate museum photograph shows a local patch of blue-green
// corrosion along the inner ankle and smaller deposits on the turtle.
function deposits(cast: Built): Built {
  const { colour: c, finish: f, mesh: { position: p } } = cast;
  for (let i = 0, j = 0; i < p.length; i += 3, j += 2) {
    const y = p[i + 1] ?? 0;
    if (y > .1) continue;
    const x = p[i] ?? 0, z = p[i + 2] ?? 0;
    const scale = noise(175 * x, 185 * y, 184 * z);
    const rim = noise(54 * x, 48 * y, 55 * z);
    const spread = smooth(-.18, .6, scale + .52 * rim);
    const shell = x < 0;
    const area = shell ? .55 : bell((x - .091 + .61 * (y - .043)) / .022)
      * bell((y - .05) / .024) * bell((z - .047) / .026);
    const green = area * (.21 + .79 * spread);
    const wax = shell ? .79 + .29 * scale : 1;
    c[i] = (c[i] ?? 0) * wax * (1 - .38 * green);
    c[i + 1] = (c[i + 1] ?? 0) * wax + .078 * green;
    c[i + 2] = (c[i + 2] ?? 0) * wax + .093 * green;
    f[j] = (f[j] ?? .32) + .17 * green;
    f[j + 1] = (f[j + 1] ?? .74) - .27 * green;
  }
  return cast;
}

export function duck(near: boolean): Built {
  const out = new Out('macmonnies', !near);
  boy(out);
  out.as('animal', () => { mother(out); });
  out.as('foot', () => out.part('turtle', () => { place(out, [-61, 0, -21], turn(-51), 1, () => { turtle(out); }); }));
  return deposits(patina(out, .078));
}
