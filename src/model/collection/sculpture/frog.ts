/** Frog Fountain, 06.967. The stepped circular plinth and three open-mouthed
 * frogs are part of Scudder's bronze. See docs/research/pool-figures.md. */
import { centre, loft, oval, place, sweep, turn } from './carve.js';
import { dancer } from './frog-body.js';
import { Out } from './out.js';
import type { Built } from './out.js';
import { navel, patina } from './pool-figures.js';
import { loweredHead } from './pool-figures-head.js';
import { noise } from './vec.js';
import type { V3 } from './vec.js';

/** Mouth centres above the support in metres, after fitting the bronze to the
 * catalogue's box. Order matches the front, right and left frogs below. */
export const FROG_SPOUTS: readonly V3[] = [
  [-.0034, .1167, .2174], [.194, .1167, -.1618], [-.2008, .1167, -.1618],
];

const feet = [0, 120, -120] as const;

function drum(out: Out): void {
  loft(out, [
    [0, 0, 0, 181, 181], [0, 18, 0, 184, 184],
    [0, 24, 0, 185, 185], [0, 28, 0, 185, 185],
    [0, 31, 0, 179, 179], [0, 38, 0, 153, 153],
    [0, 47, 0, 146, 146], [0, 61, 0, 131, 131], [0, 65, 0, 139, 139],
    [0, 74, 0, 151, 151], [0, 79, 0, 149, 149],
    [0, 82, 0, 140, 140], [0, 84, 0, 139, 139],
    [0, 85, 0, 135, 135],
    ...(out.far ? [] : [119, 102, 85, 68, 51, 35, 20, 8].map(r => [0, 85, 0, r, r] as const)),
  ], [26, 92], undefined, undefined, 1);
  for (const bearing of feet) for (let i = 0; i < 7; i++) {
    place(out, centre, turn(bearing + 24 + i * 12), 1, () => {
      const y = 41 + 1.7 * Math.sin((bearing + i) * 3.74);
      sweep(out, [[10, 34, 167, 5.2], [4, y, 158, 14], [-5, 46, 145, 14], [-11, 45, 133, 5]],
        { sides: [4, 9], steps: 2, depth: 1.2, front: [1, 0, 0] });
      if (!out.far) sweep(out, [[9, 36, 171, 2.1], [9, 44, 170, 3.5], [0, 51, 161, 3.8],
        [-7, 54, 148, 3.7], [-9, 52, 143, 1]], { sides: [4, 6], steps: 2 });
    });
  }
}

function frogLegs(out: Out, s: number): void {
  // Hocks, knees, and the long folded hind feet clinging to the rim.
  sweep(out, [[22 * s, 66, 168, 11], [46 * s, 52, 165, 15], [67 * s, 48, 163, 17],
    [73 * s, 54, 152, 11], [68 * s, 56, 142, 6]], { sides: [5, 11], steps: 2 });
  sweep(out, [[68 * s, 55, 155, 7], [65 * s, 60, 170, 11], [54 * s, 56, 183, 10],
    [44 * s, 48, 193, 8], [36 * s, 38, 200, 5]], { sides: [4, 10], steps: 2 });
  // Forearm bowed in front of the breast.
  sweep(out, [[19 * s, 77, 197, 10], [37 * s, 72, 204, 10], [50 * s, 73, 208, 9.2],
    [53 * s, 66, 210, 8], [45 * s, 46, 212, 8.5], [34 * s, 32, 209, 7], [31 * s, 23, 204, 5.6]],
    { sides: [5, 11], steps: 3 });
  if (out.far) return;
  for (let i = 0; i < 4; i++) {
    const u = i - 1.5;
    sweep(out, [[33 * s, 29, 206, 4.4], [(29 + 4 * u) * s, 21, 201, 3.4],
      [(27 + 7 * u) * s, 16, 193, 2.7], [(25 + 9 * u) * s, 11 + 2 * u, 181, 1.8]],
    { sides: [4, 6], steps: 2 });
  }
  for (let i = 0; i < 5; i++) {
    const k = i - 2;
    sweep(out, [[66 * s, 54, 147, 4.7], [(75 + 4 * k) * s, 44, 152 - 1.8 * k, 4],
      [(84 + k * 5) * s, 35, 159 - 3 * k, 3.2], [(89 + k * 5) * s, 23 + 2 * k, 166 - 3 * k, 2.3],
      [(88 + k * 5) * s, 15 + 2 * k, 162 - 3 * k, 1.6]], { sides: [4, 6], steps: 2 });
  }
}

function leaper(out: Out, id: number): void {
  const sides = [7, 20] as const;
  loft(out, [
    [0, 30, 181, 12, 16], [0, 39, 181, 34, 31], [0, 49, 177, 51, 42],
    [0, 65, 179, 49, 44], [0, 80, 183, 44, 40], [0, 94, 194, 38, 37],
    [0, 107, 201, 35, 24], [0, 115, 199, 21, 17], [0, 120, 199, 11, 10],
  ], [8, 33], ([x, y, z]) => {
    const rough = z < 196 ? 3 : .85;
    return [x + noise(x / 7, y / 8, z / 8 + id) * rough, y, z + rough * noise(x / 7, y / 8, id)];
  });
  // The lower jaw flares outward. The upper jaw rises almost vertically.
  loft(out, [
    [0, 78, 209, 29, 14], [0, 89, 218, 34, 14], [0, 103, 226, 31, 13], [0, 108, 234, 29, 10],
    [0, 117, 239, 20, 7], [0, 120, 244, 10, 4.5], [0, 121, 245, 4, 2],
  ], [8, 20], undefined, undefined, 2);
  loft(out, [
    [0, 100, 200, 32, 26], [0, 110, 203, 35, 19], [0, 121, 205, 29, 14],
    [0, 135, 210, 21, 11], [0, 145, 214, 12, 7], [0, 149, 216, 4, 3],
  ], [8, 20], undefined, undefined, 2);
  out.as('throat', () => out.part('outlet', () => { oval(out, [0, 114, 225], [11, 4.5, 9.4], turn(0, 25), [6, 12]); }));
  for (const s of [-1, 1]) {
    frogLegs(out, s);
    oval(out, [s * 27, 120, 206], [8.2, 9, 11.6], turn(0, 22), sides);
    if (out.far) continue;
    oval(out, [s * 32, 124, 211], [4.3, 4.9, 5.3], turn(0, 14), [6, 12]);
    sweep(out, [[s * 33, 102, 191, 1.2], [s * 33, 117, 202, 3.5], [s * 29, 128, 206, 3.1],
      [s * 25, 131, 211, 2.2], [s * 21, 128, 216, 1.1]], { sides: [4, 7], steps: 2 });
    sweep(out, [[s * 35, 59, 151, 1.8], [s * 29, 82, 156, 3.4], [s * 20, 94, 166, 2.7],
      [s * 24, 108, 183, 3.4], [s * 30, 116, 198, 2.5]], { sides: [4, 7], steps: 3 });

  }
}

export function frog(near: boolean): Built {
  const out = new Out('scudder', !near);
  out.part('dancer', () => {
    dancer(out);
    navel(out, [60, 577, 103], 1.09);
  });
  loweredHead(out);
  out.as('foot', () => {
    out.part('disc', () => { drum(out); });
    for (const [i, angle] of feet.entries()) {
      out.part('frog' + String(i), () => { place(out, centre, turn(angle), 1, () => { leaper(out, i); }); });
    }
  });
  return patina(out, .13);
}
