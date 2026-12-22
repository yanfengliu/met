/** Frog Fountain, 06.967. The stepped circular plinth and three open-mouthed
 * frogs are part of Scudder's bronze. See docs/research/pool-figures.md. */
import { bell, centre, loft, oval, place, sweep, turn } from './carve.js';
import { dancer } from './frog-body.js';
import { Out } from './out.js';
import type { Built } from './out.js';
import { navel, patina } from './pool-figures.js';
import { loweredHead } from './pool-figures-head.js';
import { noise, smooth } from './vec.js';
import type { V3 } from './vec.js';

/** Mouth centres above the support in metres, after fitting the bronze to the
 * catalogue's box. Order matches the front, right and left frogs below. */
export const FROG_SPOUTS: readonly V3[] = [
  [-.0034, .1167, .2174], [.194, .1167, -.1618], [-.2008, .1167, -.1618],
];

const feet = [0, 120, -120] as const;

function drum(out: Out): void {
  loft(out, [
    [0, 0, 0, 181, 181], [0, 16, 0, 184, 184],
    [0, 18, 0, 182, 182], [0, 19.3, 0, 179.5, 179.5], [0, 21, 0, 183, 183],
    [0, 24, 0, 185, 185], [0, 28, 0, 185, 185],
    [0, 31, 0, 179, 179], [0, 32, 0, 160, 160],
    [0, 40, 0, 151, 151], [0, 53, 0, 142, 142], [0, 62, 0, 134, 134],
    [0, 66, 0, 145, 145], [0, 71, 0, 150, 150], [0, 76, 0, 150, 150],
    [0, 79, 0, 147, 147], [0, 81, 0, 139, 139], [0, 84, 0, 138, 138],
    [0, 85, 0, 135, 135],
    ...(out.far ? [] : [119, 102, 85, 68, 51, 35, 20, 8].map(r => [0, 85, 0, r, r] as const)),
  ], [22, 88], undefined, (_, t) => {
    const row = t * (out.far ? 18 : 26);
    return 1 - .38 * bell((row - 3) / .9) - .32 * bell((row - 11) / 1.8)
      - .19 * bell((row - 16) / .64);
  }, 1);
  for (const bearing of feet) for (let i = 0; i < 6; i++) {
    const seed = bearing + i * 19;
    place(out, centre, turn(bearing + 26.5 + i * 13.4 + .8 * Math.sin(seed)), 1, () => {
      // Buds emerging from the concave moulding between pairs of hind feet.
      const y = 40 + 2.4 * Math.sin(seed * 3.74);
      const r = 16.6 + 1.64 * Math.cos(3.4 * seed);
      sweep(out, [[8, 32, 170, 2.86], [3, y, 163, r], [-4, 43, 151, r * .93], [-10, 41, 136, 3.7]],
        { sides: [4, 12], steps: 2, depth: 1.07, front: [.7, .1, .1],
          warp: ([x, h, z], a, t) => {
            const seam = bell((x + .23 * (h - y) + Math.sin(seed)) / 3.7);
            const k = Math.sin(Math.PI * t) * (1.68 * noise(x / 4, h / 5, z / 5 + seed) + 1.4 * Math.cos(4 * a) - 4.24 * seam);
            return [x, h + k, z + k * .74];
          } });
    });
  }
}

function frogLegs(out: Out, s: number): void {
  // The hocks lie alongside the body. The broad knee doubles over the
  // slender ankle and the toes splay out over the bead on the base.
  sweep(out, [[23 * s, 59, 164, 11], [45 * s, 50, 161, 16], [65 * s, 45, 158, 17],
    [73 * s, 52, 149, 12], [70 * s, 58, 139, 5]], { sides: [5, 11], steps: 2 });
  sweep(out, [[69 * s, 54, 150, 8], [66 * s, 61, 166, 12], [54 * s, 60, 180, 13],
    [43 * s, 48, 189, 10], [37 * s, 41, 195, 6]], { sides: [4, 11], steps: 2, depth: .81 });
  sweep(out, [[25 * s, 68, 194, 10], [39 * s, 70, 201, 11], [51 * s, 71, 205, 10.6],
    [54 * s, 63, 207, 8.8], [48 * s, 43, 203, 8.1], [36 * s, 26, 193, 6.9], [30 * s, 21, 187, 5.6]],
    { sides: [5, 11], steps: 3, depth: .91 });
  if (out.far) return;
  for (let i = 0; i < 4; i++) {
    const u = i - 1.5;
    sweep(out, [[33 * s, 25, 192, 4.4], [(29 + 3 * u) * s, 19, 189 - .44 * u, 3.9],
      [(24 + 6 * u) * s, 16 - u * 2, 186 - u * 1.3, 2.5], [(22 + 9 * u) * s, 13 - 4 * u, 181 - 1.1 * u, 1.25]],
    { sides: [4, 6], steps: 2 });
  }
  for (let i = 0; i < 5; i++) {
    const k = i - 2;
    sweep(out, [[66 * s, 54, 146, 4.8], [(75 + 3 * k) * s, 46, 152 - 2 * k, 4.3],
      [(84 + k * 5.6) * s, 35, 158 - 3 * k, 3.5], [(88 + k * 7) * s, 23 + .5 * k, 164 - 3 * k, 2.45],
      [(84 + k * 8) * s, 14 + 3 * k, 159 - 4.1 * k, 1.2]], { sides: [4, 6], steps: 2 });
  }
}

function leaper(out: Out, id: number): void {
  // One continuous rising curve from the abdomen to the point of the
  // upper jaw. The back is rough, with a ridge from each eye to the thigh.
  loft(out, [
    [0, 31, 175, 18, 16], [0, 38, 175, 35, 31], [0, 47, 177, 49, 39],
    [0, 57, 178, 52, 44], [0, 72, 178, 50, 45], [0, 83, 181, 46, 43],
    [0, 94, 189, 38, 35], [0, 99, 193, 35, 31], [0, 108, 198, 31, 25],
    [0, 116, 200, 29, 21], [0, 125, 203, 25, 17], [0, 134, 208, 20, 13],
    [0, 145, 214, 12, 8], [0, 150, 216, 1.8, 1.4],
  ], [8, 45], ([x, y, z], a, t) => {
    const around = Math.abs(a - Math.PI);
    const w = Math.sin(Math.PI * t);
    const rough = w * (z > 193 ? .74 : 1.75);
    const band = around - (.59 + .31 * t + .08 * Math.sin(11 * t));
    const seam = w * (3.8 * bell(band / .091) - 1.3 * bell((band + .12) / .08));
    const n = noise(x / 5, y / 5.1 + id, z / 5.2);
    const warts = z < 193 && n > .1 ? 1.86 * n : 0;
    // A low turning ridge blends the socket into the mouth corner.
    const bend = bell((Math.PI - around - 1.01 - .0102 * (y - 107)) / .135);
    const rise = seam + rough * (n + warts) + 3.2 * bend * bell((y - 112) / 19);
    return [x + Math.sin(a) * rise, y, z + Math.cos(a) * rise];
  }, undefined, 3);
  // The lower jaw and inflated throat flare from a single section. Let the
  // lip slope down towards the corners of the mouth.
  loft(out, [
    [0, 46, 192, 14, 10], [0, 53, 200, 24, 14], [0, 68, 207, 34, 20.5],
    [0, 89, 212, 35, 22], [0, 103, 222, 31, 18.7], [0, 111, 232, 27, 12.5],
    [0, 119, 239, 21, 8], [0, 123, 244, 11, 4.5], [0, 124, 245, 4.3, 2],
  ], [8, 29], ([x, y, z], a, t) => {
    const rim = bell((t - .773) / .19) * Math.sin(a) ** 2;
    const neck = Math.sin(Math.PI * t) * noise(x / 8, y / 9, z / 9 + id);
    // The outlet sits in the hollow of the lower jaw. Hollow just the
    // inside under the lip, leaving the visible flared profile intact.
    const hollow = 3.9 * bell(x / 12) * bell((y - 114) / 11) * Math.max(0, -Math.cos(a));
    return [x, y - 4.7 * rim, z + neck * 1.45 * (1 - t) - 1.35 * rim + hollow];
  }, (a, t) => 1 - .43 * bell((a - Math.PI) / .97) * bell((t - .5) / .24), 2);
  out.as('throat', () => out.part('outlet', () => { oval(out, [0, 114, 225], [11, 4.5, 9.4], turn(0, 25), [6, 12]); }));
  for (const s of [-1, 1]) {
    frogLegs(out, s);
    oval(out, [s * 22, 119, 198], [8.6, 11.8, 11.5], turn(0, 20), [6, 16]);
    if (out.far) continue;
    oval(out, [s * 28.3, 122, 200], [3.9, 4.8, 4.6], turn(0, 23), [6, 12]);
    sweep(out, [[s * 21, 97, 178, 1.5], [s * 25.8, 114, 191, 4.3], [s * 25.2, 126, 196, 4.6],
      [s * 22.5, 129, 203, 3.3], [s * 18, 122, 211, 1.2]], { sides: [4, 9], steps: 2 });
  }
}

// Close to the splash line DT5103 shows dull, uneven deposits on the backs
// and along the rim. The disc darkens around the bearing foot.
function waterline(out: Out): void {
  for (let i = 0; i < out.vertexCount; i++) {
    const y = out.pos[3 * i + 1] ?? 0;
    if (y > 154) continue;
    const x = out.pos[3 * i] ?? 0, z = out.pos[3 * i + 2] ?? 0;
    const dx = x - 46, dz = z - 10;
    const across = .91 * dx - .416 * dz, along = .416 * dx + .91 * dz;
    const toe = bell((y - 84) / 6) * bell((across / 34) ** 2) * bell((along / 22) ** 2);
    const edge = smooth(78, 100, Math.hypot(x, z));
    const stain = noise(x * .088, y * .1, z * .088) + .52 * noise(x * .19, y * .19, z * .19);
    out.shade[i] = (out.shade[i] ?? 1) * (1 - .64 * toe) * (1 + (.4 * stain - .17) * edge);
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
  waterline(out);
  return patina(out, .13);
}
