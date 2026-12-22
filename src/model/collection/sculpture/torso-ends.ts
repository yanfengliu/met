/** Broken shoulder caps and upper thighs. Each fractured end turns a tight
 * edge into its own plane. The mounting holes are hidden by the two pins. */
import type { Cage } from './cage.js';
import { fracture } from './torso-fracture.js';
import { TAU } from './carve.js';
import { mix, noise } from './vec.js';
import type { V3 } from './vec.js';

// Top and bottom of an oblique section, then the front and back positions.
// On the figure's left, the exposed cut runs up to the outer deltoid.
const raised = [
  [168, 830, 155, 629, 71, -83],
  [194, 823, 165, 624, 70, -86],
  [220, 803, 172, 623, 66, -83],
  [241, 752, 181, 632, 61, -80],
  [243, 694, 184, 637, 54, -63],
  [241, 688, 190, 641, 46, -57],
  [230, 679, 199, 651, 28, -46],
] as const;
const lower = [
  [162, 812, 149, 632, 73, -74],
  [185, 804, 161, 622, 72, -83],
  [212, 778, 179, 625, 67, -81],
  [231, 724, 193, 633, 59, -80],
  [235, 666, 199, 635, 50, -65],
  [232, 655, 204, 639, 40, -60],
] as const;

export function shoulder(cage: Cage, root: number[], left: boolean): void {
  const side = left ? 1 : -1;
  let prev = root, face: V3[] = [];
  for (const [j, [top, y, bottom, h, front, rear]] of (left ? raised : lower).entries()) {
    face = prev.map((_, i): V3 => {
      const a = i * TAU / 16, c = Math.cos(a), s = Math.sin(a) * side;
      const t = (1 + s) / 2;
      const cut = [0, 0, .15, .44, 1, 1, .9][j] ?? 0;
      const f = noise(i * 2, j, side) * cut;
      const u = mix(top, bottom, t) + f * 2;
      const v = mix(y, h, t) + 2.6 * f + cut * (left ? 11 : -4) * c;
      const z = mix(rear, front, (1 + c) / 2);
      return [side * u, v, z + 3 * f + 7 * s];
    });
    const rim = cage.row(face);
    cage.join(prev, rim);
    prev = rim;
  }
  fracture(cage, prev, face, left ? [214, 666, -7] : [-218, 647, -9]);
}

const cut = [
  // Axis, half-width, depth and taper towards the cut.
  [73, 281, -14, 80, 123, .28],
  [74, 259, -12, 80, 114, .66],
  [73, 246, -11, 79, 104, 1],
  [72, 241, -11, 76, 98, 1],
  [72, 241, -11, 49, 62, 1],
] as const;
const bearing = [
  [-93, 260, -19, 80, 123, 0],
  [-91, 202, -11, 78, 111, 0],
  [-81, 105, 1, 76, 81, .52],
  [-80, 72, 3, 66, 74, 1],
  [-80, 69, 5, 38, 47, 1],
] as const;

function leg(cage: Cage, root: number[], left: boolean): number[] {
  let prev = root, rim = root, face: V3[] = [];
  const rows = left ? cut : bearing;
  for (const [j, [cx, h, cz, u, v, tilt]] of rows.entries()) {
    face = prev.map((_, i): V3 => {
      const a = i * TAU / 16, c = Math.cos(a), s = Math.sin(a);
      const inside = left ? s : -s;
      const x = cx - u * s;
      const z = cz + v * c + 8 * c * s * s;
      const saddle = [1, .53, 0][j] ?? 0;
      const slope = left ? -.412 * u * s + .406 * v * c : -4 * c - 2 * Math.sin(3 * a);
      const n = noise(i + .23, j, cx) * tilt;
      const y = h - saddle * (left ? 39 : 52) * Math.max(0, inside) ** 3
        - saddle * 31 * Math.max(0, -c) + tilt * slope;
      return [x + 2.6 * n, y + 2.8 * n, z - 4.4 * n];
    });
    const ring = cage.row(face);
    if (j === 0) {
      rim = ring;
      cage.join(prev, ring, i => left ? i === 1 || i === 2 : i === 13 || i === 14);
    } else cage.join(prev, ring);
    prev = ring;
  }
  fracture(cage, prev, face, left ? [69, 236, -7] : [-81, 71, 4]);
  return rim;
}

export function thighs(cage: Cage, base: number[], next: number[]): void {
  const saddle = cage.row([[-9, 245, 49], [-9, 242, -7], [-10, 249, -66]]);
  const shift = (ring: number[], n: number): number[] => ring.slice(n).concat(ring.slice(0, n));
  const short = leg(cage, shift([...base.slice(0, 13).reverse(), ...saddle], 10), true);
  const long = leg(cage, shift([base[0] ?? 0, ...base.slice(12).reverse(), ...[...saddle].reverse()], 2), false);
  // Carry the break below the belly into both inner thighs. The first
  // three points of each new loop follow the upper lip of the loss.
  let prev = [base[1], next[1], next[0], next[23], base[23], long[15], long[14],
    long[13], saddle[0], short[3], short[2], short[1]].map(i => i ?? 0);
  for (const row of [
    [[18, 290, 81], [10, 306, 96], [-10, 312, 106], [-34, 305, 96],
      [-40, 288, 85], [-42, 270, 79], [-34, 256, 67], [-22, 248, 59],
      [-10, 244, 57], [2, 247, 57], [6, 255, 62], [13, 270, 71]],
    [[10, 284, 95], [6, 294, 103], [-9, 299, 105], [-26, 295, 104],
      [-34, 282, 98], [-35, 268, 96], [-31, 257, 89], [-22, 249, 81],
      [-10, 246, 78], [1, 249, 82], [5, 256, 85], [11, 270, 91]],
    [[4, 280, 102], [0, 287, 109], [-9, 290, 112], [-21, 287, 111],
      [-26, 278, 109], [-31, 269, 104], [-27, 257, 102], [-19, 253, 100],
      [-13, 251, 97], [-3, 254, 97], [6, 262, 101], [5, 271, 103]],
  ] as const) {
    const loop = cage.row(row);
    cage.join(prev, loop);
    prev = loop;
  }
  cage.cap(prev, false, [-10, 274, 105]);
}
