/** Two continuous skins, including both armpits of each figure. The standing
 * figure leans and turns. On the recumbent one both the inclination and the
 * roll of each cross section change along the arc of his back. */
import { Cage, opening } from './cage.js';
import { bell, spot, TAU } from './carve.js';
import { branch } from './limb.js';
import type { Limb } from './limb.js';
import type { Out } from './out.js';
import { add, cross, mad, mul, RAD, smooth } from './vec.js';
import type { V3 } from './vec.js';
import { brace, clench, prop, reach } from './barnard-arms.js';
import { extremities } from './barnard-finish.js';
import { relief } from './barnard-relief.js';
import { crossed, forward, planted, raised } from './barnard-legs.js';

function skin(
  cage: Cage, rows: number[][], saddle: readonly V3[], shoulder: number,
  leftArm: Limb, rightArm: Limb, leftLeg: Limb, rightLeg: Limb,
): void {
  const base = rows[0] ?? [];
  const mid = cage.row(saddle);
  const patch = (x: number) => ({ x, y: shoulder, w: 4, h: 4 });
  const left = patch(4), right = patch(16);
  cage.skin(rows, [left, right]);
  cage.cap(rows.at(-1) ?? []);
  branch(cage, opening(rows, left, 14), leftArm);
  branch(cage, opening(rows, right, 6), rightArm);
  // The three midline vertices form a shared seam between the upper thighs.
  const start = (loop: number[], k: number): number[] => loop.slice(k).concat(loop.slice(0, k));
  branch(cage, start([...base.slice(0, 13).reverse(), ...mid], 11), leftLeg);
  branch(cage, start([base[0] ?? 0, ...base.slice(12).reverse(), ...mid.reverse()], 2), rightLeg);
}

// Centres, half breadth and depth, rise at the left side, fall at the front.
const standing = [
  [-45, 1454, -322, 210, 159, 33, -23],
  [-42, 1515, -334, 221, 172, 29, -9],
  [-41, 1564, -346, 231, 173, 22, 0],
  [-43, 1619, -350, 213, 163, 14, 8],
  [-46, 1678, -341, 216, 150, 10, 12],
  [-52, 1711, -326, 207, 153, 8, 18],
  [-56, 1743, -309, 213, 161, 7, 23],
  [-62, 1789, -284, 222, 170, 9, 33],
  [-67, 1830, -257, 235, 180, 15, 44],
  [-72, 1867, -230, 243, 184, 20, 52],
  [-77, 1902, -206, 246, 181, 25, 58],
  [-81, 1944, -185, 252, 180, 28, 63],
  [-86, 1983, -162, 257, 176, 33, 65],
  [-89, 2026, -137, 261, 169, 38, 66],
  [-92, 2066, -116, 257, 157, 40, 63],
  [-96, 2115, -101, 224, 140, 34, 57],
  [-99, 2152, -89, 185, 126, 28, 43],
  [-102, 2194, -76, 146, 118, 18, 31],
  [-109, 2231, -65, 125, 119, 10, 21],
  [-116, 2283, -48, 104, 110, 6, 12],
  [-126, 2336, -23, 86, 92, 3, 5],
] as const;

function erect(cage: Cage): void {
  const rows = standing.map(([cx, h, cz, w, d, up, down], j) =>
    cage.row(Array.from({ length: 24 }, (_, i): V3 => {
      const a = i * TAU / 24, s = Math.sin(a), c = Math.cos(a);
      const hollow = 82 * s ** 7 * bell((j - 11.3) / 1.2);
      const x = w * s - hollow, u = Math.abs(x);
      const t = [1, .58, .19][j] ?? 0;
      const y = h + up * s - down * c + t * (28 * Math.max(0, c) - 46 * Math.max(0, -c));
      let z = d * c + t * (s > 0 ? 36 : -17) * s * s;
      if (c > 0) {
        const abdomen = spot((u - 64) / 59, (h - 1744) / 171);
        const pectorals = spot((u - 132) / 96, (h - 1965) / 94);
        const clavicle = 2126 + .33 * u - .0016 * u * u;
        const tendon = 32 + (h - 2143) * .32;
        z += smooth(0, .42, c) * (13 * abdomen + 34 * pectorals
          - 8 * spot(x / 22, (h - 1997) / 109) - 11 * spot(x / 25, (h - 1690) / 16)
          - 7 * spot((u - 134) / 101, (h - 1898) / 27)
          + 16 * bell((h - clavicle) / 26) - 15 * spot(x / 36, (h - 2151) / 34)
          + 16 * spot((u - tendon) / 23, (h - 2221) / 87));
      } else {
        const buttock = spot((u - 102) / 107, (h - 1489) / 112);
        const scapula = spot((u - 126) / 69, (h - 2014) / 121);
        z += (15 + 33 * bell((h - 1460) / 120)) * bell(x / 22) - 43 * buttock - 24 * scapula;
      }
      return [cx + x, y, cz + z];
    })));
  skin(cage, rows, [[-68, 1406, -249], [-62, 1379, -324], [-35, 1362, -403]], 11,
    reach, brace, raised, planted);
}

// Along the second spine, angles give the inclination, fore-aft slope and roll.
const reclining = [
  [76, 460, 197, 251, 194, -9, 8, 23],
  [127, 450, 196, 263, 209, -9, 8, 24],
  [191, 436, 186, 254, 203, -8, 8, 26],
  [252, 428, 177, 247, 198, -6, 9, 29],
  [317, 429, 164, 235, 184, -4, 9, 32],
  [378, 420, 150, 232, 183, 0, 9, 35],
  [435, 427, 126, 221, 180, 6, 9, 37],
  [494, 434, 117, 236, 193, 14, 9, 39],
  [557, 455, 107, 248, 199, 23, 9, 42],
  [614, 490, 100, 251, 198, 31, 10, 45],
  [666, 534, 91, 256, 193, 39, 11, 48],
  [706, 582, 79, 253, 186, 46, 13, 51],
  [735, 631, 63, 244, 174, 51, 16, 54],
  [759, 677, 47, 236, 169, 56, 19, 57],
  [776, 719, 29, 225, 159, 60, 21, 60],
  [790, 755, 8, 211, 149, 64, 23, 62],
  [817, 795, -55, 154, 123, 69, 20, 65],
  [827, 837, -111, 111, 111, 75, 17, 70],
  [830, 875, -163, 94, 105, 80, 13, 74],
  [829, 916, -191, 88, 105, 85, 9, 78],
  [826, 966, -206, 82, 96, 87, 6, 84],
] as const;

function recumbent(cage: Cage): void {
  const rows = reclining.map(([cx, cy, cz, w, d, rise, slope, roll], j) => {
    const a = rise * RAD, b = slope * RAD, r = roll * RAD;
    const tx = Math.cos(a), ty = Math.sin(a), dz = Math.sin(b), k = Math.cos(b);
    const spine: V3 = [tx * k, ty * k, -dz];
    const across = add(mul([-ty, tx, 0], Math.cos(r)), mul([tx * dz, ty * dz, k], Math.sin(r)));
    const front = cross(across, spine);
    return cage.row(Array.from({ length: 24 }, (_, i): V3 => {
      const angle = TAU * i / 24, s = Math.sin(angle), c = Math.cos(angle);
      const x = s * w - 91 * s ** 7 * bell((j - 11.35) / 1.49), u = Math.abs(x);
      const saddle = [1, .55, .19][j] ?? 0;
      const origin = mad([cx, cy, cz], spine, saddle * (49 * Math.max(0, c) - 68 * Math.max(0, -c)));
      let z = d * c;
      if (c < 0) {
        const buttock = spot((u - 115) / 123, (j - .87) / 2.7);
        const scapula = spot((u - 114) / 75, (j - 11.8 + .006 * x) / 2.4);
        const shoulder = spot((u - 169) / 81, (j - 13.4) / 2.1);
        const spineGroove = (9 + 12 * bell((j - 1) / 2.95)) * bell(x / 36);
        z += spineGroove - 43 * buttock - 26 * scapula - 19 * shoulder;
      } else {
        const pectorals = spot((u - 121) / 95, (j - 12.3) / 2.2);
        const abdomen = spot((u - 66) / 68, (j - 6.1) / 3.4);
        z += 39 * pectorals + 13 * abdomen - 13 * spot(x / 26, (j - 5.45) / .45);
      }
      return mad(mad(origin, across, x), front, z);
    }));
  });
  skin(cage, rows, [[83, 485, 80], [35, 464, 169], [17, 436, 267]], 11,
    clench, prop, crossed, forward);
}

export function bodies(out: Out): void {
  out.part('standing', () => {
    const man = new Cage();
    erect(man);
    const first = out.vertexCount, from = out.idx.length;
    man.draw(out);
    extremities(out, first, from, false);
    relief(out, first, false);
  });
  out.part('recumbent', () => {
    const man = new Cage();
    recumbent(man);
    const first = out.vertexCount, from = out.idx.length;
    man.draw(out);
    extremities(out, first, from, true);
    relief(out, first, true);
  });
}
