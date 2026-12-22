/** Surface of 07.286.87. Small patches of red and yellow over a very dark
 * green patina. The mottling is in the frame of the bronze, in millimetres. */
import { bell, spot, sweep } from './carve.js';
import type { Node } from './carve.js';
import type { Built, Out } from './out.js';
import { clamp, noise, smooth } from './vec.js';

export function patina(g: Built, bronzeEnd: number): Built {
  for (let i = 0; i < bronzeEnd; i++) {
    const j = i * 3, k = i * 2;
    const p = g.mesh.position;
    const x = (p[j] ?? 0) * 1000, y = (p[j + 1] ?? 0) * 1000, z = (p[j + 2] ?? 0) * 1000;
    const cloud = noise(.098 * x, .088 * y, .11 * z);
    const crust = noise(.343 * x, .315 * y, .317 * z);
    const edge = noise(.962 * x, .891 * y, .99 * z);
    const speck = noise(2.71 * x, 2.21 * y, 2.54 * z);
    const grain = .16 * cloud + .47 * crust + .59 * edge + .51 * speck;
    const upper = smooth(123, 185, y);
    const splash = spot((x + 20.8 - .74 * edge) / 4.68, (y - 177.58 - .78 * speck) / 4.14) * smooth(-3, 6, z);
    const red = smooth(.074, .81, splash * (.84 + 1.21 * speck - .33 * crust + .17 * edge));
    const stripe = spot((x - 9.38 - .016 * (y - 97) - .36 * grain) / .77, (y - 97.22) / 14.03) * smooth(10, 18, z);
    const cheek = smooth(208, 213.19, y) * smooth(224, 216, y) * smooth(2, 9, z) * smooth(0, -6, x);
    const palm = smooth(211, 219, y) * smooth(232, 224, y) * smooth(12, 27, x);
    const hip = spot((x - 2.47) / 12.61, (y - 135.12) / 19.52) * smooth(3, 15, z);
    const deposit = smooth(.26, .97, grain + .41 * hip + .29 * palm);
    const gold = stripe * (.62 + .23 * edge) + deposit * (.17 + .16 * hip + .27 * palm) + .15 * palm;
    const stain = smooth(.12, .87, .41 * cloud - .34 * edge - .27 * speck + .64 * crust);
    const weather = smooth(.27, .92, -grain + .076 * upper);
    const abrasion = smooth(.38, .86, .29 * cloud + .42 * speck - .53 * edge + .26 * upper);
    const breakLine = smooth(171, 167, y + .33 * (x + 29)) * smooth(-22, -29, x)
      * smooth(-4, -12, z) * smooth(159, 166, y);
    const silver = cheek * .85 + .34 * upper + abrasion * .38;
    const color = 1.06 + silver + .22 * cloud + .29 * grain - .13 * weather;
    const grey = .12 * stain + .11 * cloud;
    // Multiply the modelling shade, especially in the eye sockets. Use
    // reddish and mineral inclusions where highlights break the oxide.
    const shade = (channel: number, value: number): number =>
      clamp((g.colour[j + channel] ?? 0) * value, .001, .76);
    g.colour[j] = shade(0, color - .21 * grey + 2.75 * gold + 2.71 * red + .51 * breakLine);
    g.colour[j + 1] = shade(1, color + grey + 1.24 * gold + .15 * red + .11 * breakLine);
    g.colour[j + 2] = shade(2, color + grey * .33 - .41 * gold - .13 * red - .09 * breakLine);
    const rough = .404 - .084 * upper + .054 * cheek + .019 * edge - .042 * speck
      + .065 * deposit + .115 * red + .11 * breakLine + .048 * weather;
    g.finish[k] = clamp(rough, .226, .81);
    g.finish[k + 1] = clamp(.69 + .077 * upper - .156 * cheek - .17 * deposit - .26 * red - .16 * weather + .11 * edge, .18, .926);
  }
  return g;
}

// A short, brushed accession number on the inside of the raised heel.
// Station pairs are local to a single numeral, from the lower left.
const glyphs = {
  '0': [[.41, .06], [.07, .3], [0, 1], [.21, 1.83], [.62, 2.12], [1.08, 1.89], [1.21, 1], [.97, .29], [.66, .06]],
  '7': [[0, 1.71], [.15, 2.04], [1.34, 2.14], [.58, .91], [.32, .08]],
  '.': [[.1, .09], [.16, .27]],
  '2': [[0, 1.58], [.28, 2.03], [.88, 2.13], [1.28, 1.81], [1.17, 1.3], [.27, .59], [.11, .16], [1.31, .24]],
  '8': [[.87, 1.04], [1.22, 1.41], [1.19, 1.89], [.67, 2.19], [.09, 1.93], [.08, 1.44],
    [.81, .85], [1.16, .53], [.96, .09], [.53, .04], [.09, .28], [.07, .69], [.42, 1.04]],
  '6': [[1.17, 1.94], [.75, 2.13], [.31, 1.89], [0, 1.04], [.1, .37], [.57, .06], [.98, .19],
    [1.21, .66], [.99, 1.15], [.54, 1.24], [.13, .96]],
} as const;

type Heel = readonly [number, number, number];

/** Interpolate the outermost triangle on an oblique projection of the heel.
 * The strokes follow its curvature even where it turns away at the back. */
function mould(o: Out): (x: number, y: number) => number {
  const heel: [Heel, Heel, Heel][] = [];
  const at = (j: number): Heel => {
    const i = (o.idx[j] ?? 0) * 3;
    const x = (o.pos[i] ?? 0) + 21.5, z = (o.pos[i + 2] ?? 0) - 9;
    return [(x - z) * Math.SQRT1_2, o.pos[i + 1] ?? 0, (x + z) * Math.SQRT1_2];
  };
  for (let j = 0; j < o.idx.length; j += 3) {
    if ((o.pos[(o.idx[j] ?? 0) * 3 + 1] ?? 0) > 11) continue;
    const a = at(j);
    if (Math.abs(a[0]) < 11 && a[2] > -6) heel.push([a, at(j + 1), at(j + 2)]);
  }
  return (x, y) => {
    let height = -Infinity;
    for (const [[u, v, w], b, c] of heel) {
      const det = (b[0] - u) * (c[1] - v) - (c[0] - u) * (b[1] - v);
      if (det < 1e-8) continue;
      const r = ((x - u) * (c[1] - v) - (y - v) * (c[0] - u)) / det;
      const s = ((y - v) * (b[0] - u) - (x - u) * (b[1] - v)) / det;
      if (r < 0 || s < 0 || r + s > 1) continue;
      height = Math.max(height, w + r * (b[2] - w) + s * (c[2] - w));
    }
    if (!Number.isFinite(height)) throw new Error('Accession mark missed the heel');
    return height;
  };
}

export function accession(o: Out): void {
  if (o.far) return;
  const surface = mould(o);
  o.as('red', () => o.part('accession', () => {
    let at = -6.83;
    for (const digit of ['0', '7', '.', '2', '8', '6', '.', '8', '7'] as const) {
      const path = glyphs[digit].map(([u, v]): Node => {
        const x = at + u + .098 * v;
        const y = 5.23 + v + .081 * x + .14 * Math.sin(at);
        const z = surface(x, y) - .065;
        return [(x + z) * Math.SQRT1_2 - 21.5, y, (z - x) * Math.SQRT1_2 + 9,
          .177 + .037 * bell((v - .37) / .37)];
      });
      sweep(o, path, { front: [1, 0, 1], sides: [6, 6], steps: 1 });
      at += digit === '.' ? .72 : 1.79;
    }
  }));
}
