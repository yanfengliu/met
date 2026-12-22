/** A pushed-up Corinthian helmet broken diagonally across the crown.
 * The side flanges and the central ridge are preserved. */
import { bell, curve, loft, place, shell, spot, turn } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';

// Radii and change in height from the bottom of the shell. The last
// stations turn in across the broken surface to the high point at rear.
const profile = [
  [70, 89, 0, 0, 0], [75, 93, .012, 0, 0], [78, 96, .039, 0, 0],
  [78, 96, .083, 0, 0], [79, 95, .24, 0, -1], [80, 94, .42, 0, -1],
  [81, 95, .56, -1, -1], [82, 97, .64, -1, -2], [82, 98, .67, -1, -2],
  [82, 97, .72, -1, -2], [80, 95, .77, -2, -4], [76, 91, .832, -3, -7],
  [71, 86, .873, -5, -9], [61, 75, .916, -11, -16],
  [48, 61, .94, -17, -25], [31, 43, .97, -23, -33],
  [19, 28, .982, -29, -39], [9, 15, .996, -34, -44], [4, 7, 1, -38, -47],
] as const;

function cheek(o: Out, s: number): void {
  place(o, [s * 71, 25, 7], turn(15 * s, 2, -10 * s), 1, () => {
    loft(o, [[-5 * s, -9, 0, 6, 11], [1 * s, -7, 1, 9, 14], [4 * s, -2, 2, 10, 17],
      [7 * s, 5, 2, 12, 18], [9 * s, 11, 2, 13, 18], [9 * s, 16, 1, 13, 16],
      [8 * s, 18, 1, 10, 12]], [9, 26], ([x, y, z]) => {
      const f = smooth(1, 12, z) * smooth(-6, 1, y);
      return [x, y, z - f * 12.1 * spot((x - s * 9) / 6.2, (y - 9) / 9)];
    }, (a, t) => 1 - .47 * spot((Math.sin(a) + .25 * s) / .41, (t - .62) / .21), 2);
  });
}

export function helmet(o: Out): void {
  const m = (profile.length - 1) * (o.far ? 1 : 2);
  const rows = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: 5 }, (_, j) => curve(profile, (profile.length - 1) * i / m, j)));
  shell(o, o.far ? 29 : 102, m, (a, t) => {
    const [w = 1, d = 1, u = 1, dx = 0, dz = 0] = rows[Math.round(m * t)] ?? [];
    const s = Math.sin(a), c = Math.cos(a);
    const x = dx + w * s;
    const peak = smooth(.32, .93, c);
    const ridge = peak * (7.8 * bell((x + 1.7 - u * 4.1) / 5) - 3.5 * bell((x + 6.8) / 2.6));
    const over = smooth(-.93, .11, c);
    const brow = 19 + 6.8 * bell(x / 24) + 1.6 * Math.sin(a * 5) + 1.1 * Math.cos(a * 9);
    const rim = brow + 7 * peak + 2 * s - 20 * (1 - over);
    const rise = 127 - .17 * x + .052 * (d * c + dz);
    const h = rim * (1 - u) + rise * u + 10 * Math.max(0, -c) * bell((u - .39) / .28);
    const cut = smooth(.81, 1, t);
    const crown = 131 - .0028 * (x + 38) ** 2;
    const top = smooth(.59, .84, u);
    const waviness = 2.3 * Math.sin(a * 4 + u * 8) + 1.14 * Math.cos(a * 11);
    const rough = noise(x / 13, h / 8, d * c / 11) + .72 * noise(x / 4, h / 4, d * c / 4);
    const fracture = bell((t - .43 - .021 * Math.sin(a * 7)) / .049);
    const damage = top * (1 - cut) * (2.1 * rough + .71 * waviness) + (.53 + .84 * (1 - u)) * rough;
    const y = (1 - cut) * h + cut * crown + damage;
    const edge = smooth(.71, .4, t) * ridge - 1.68 * fracture * peak;
    const z = -9 + dz + d * c + edge + .064 * peak * x;
    return [x + .19 * damage * s, y, z + .24 * damage * c];
  }, (a, t) => {
    const f = smooth(.65, 1, Math.cos(a));
    return 1 - .23 * f * bell((Math.sin(a) + .086) / .038) * smooth(.53, .23, t)
      - .38 * bell((t - .43 - .021 * Math.sin(a * 7)) / .023) - .24 * smooth(.19, 0, t);
  });
  cheek(o, -1);
  cheek(o, 1);
}
