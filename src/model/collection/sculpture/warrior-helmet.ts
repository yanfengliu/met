/** A pushed-up Corinthian helmet broken diagonally across the crown.
 * The side flanges and the central ridge are preserved. */
import { bell, cap, curve, loft, place, spot, turn } from './carve.js';
import type { Out } from './out.js';
import type { V3 } from './vec.js';
import { noise, smooth } from './vec.js';

// Radii and change in height from the bottom of the shell up to
// the chipped rim where it breaks across the top.
const profile = [
  [70, 89, 0, 0, 0], [75, 93, .012, 0, 0], [78, 96, .039, 0, 0],
  [78, 96, .083, 0, 0], [79, 95, .24, 0, -1], [80, 94, .42, 0, -1],
  [81, 95, .56, -1, -1], [82, 97, .64, -1, -2], [82, 98, .67, -1, -2],
  [82, 97, .72, -1, -2], [80, 95, .77, -2, -4], [76, 91, .832, -3, -7],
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

/** Map a square across the cut. Its four edges meet the shell at equal
 * angular intervals. Both the displaced surface and the darkening in the
 * split follow the stone coordinates, including across the high point. */
function breakPlane(o: Out, n: number, rim: number): void {
  const pos = (i: number): V3 =>
    [o.pos[3 * i] ?? 0, o.pos[3 * i + 1] ?? 0, o.pos[3 * i + 2] ?? 0];
  const shade: number[] = [];
  o.grid(n + 1, n + 1, (i, j) => {
    const u = Math.PI * (.5 * i / n - .25), v = Math.PI * (.25 - .5 * j / n);
    const s = Math.SQRT2 * Math.sin(u) * Math.cos(v), c = Math.SQRT2 * Math.cos(u) * Math.sin(v);
    const radius = Math.hypot(s, c);
    const at = n * (.5 + 2 * Math.atan2(s, c) / Math.PI + 4) % (4 * n);
    const k = Math.floor(at), t = at - k;
    const a = pos(rim + k), b = pos(rim + (k + 1) % (4 * n));
    const x = -9.9 + 73 * s, z = -16 + 91 * c;
    const vein = z - 18 - .62 * x + 3.1 * Math.sin(x / 13);
    const flaw = bell(vein / 3.7) * smooth(-37, 12, x);
    const rock = 3.9 * noise(x / 17, z / 14) + 1.94 * noise(x / 5, z / 6)
      + 1.2 * noise(x / 3, z / 2.7);
    const cleft = 4.6 * smooth(-1, 6, vein) * smooth(-31, 53, x);
    const point = 7.1 * spot((x + 46) / 13, (z + 62) / 19);
    const step = smooth(-22, -63, z) * (1.8 + 2.5 * spot((x - 8) / 44, (z + 57) / 23));
    const y = 125.8 - .095 * x - .00087 * (z + 11) ** 2 - .00137 * (x + 7) ** 2
      + point + rock - 4.6 * flaw - cleft - step;
    const w = smooth(.721, 1, radius);
    const r = Math.max(.001, radius);
    // The small high corner is at the rear of the break, above the ear.
    // Its highest point controls the surveyed height of the whole statue.
    const apex = spot((x + 42) / 11, (z + 89) / 14) * smooth(1, .946, radius);
    const plane = 125 - .45 * (z + 89);
    shade.push(.984 + .036 * rock - .24 * flaw - .041 * w);
    if (i === 0 || i === n || j === 0 || j === n) return pos(rim + Math.round(at) % (4 * n));
    return [
      x + w * (a[0] + t * (b[0] - a[0]) + 9.9 - 73 * s / r),
      (y * (1 - w) + w * (a[1] + t * (b[1] - a[1]))) * (1 - apex) + apex * plane,
      z + w * (a[2] + t * (b[2] - a[2]) + 16 - 91 * c / r),
    ];
  }, { shade: (i, j) => shade[j * (n + 1) + i] ?? 1 });
}

export function helmet(o: Out): void {
  const n = o.far ? 12 : 36;
  const m = (profile.length - 1) * (o.far ? 1 : 2);
  const rows = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: 5 }, (_, j) => curve(profile, (profile.length - 1) * i / m, j)));
  const theta = (i: number) => Math.PI * (.5 * i / n - .25);
  const station = (j: number) => j / m * (profile.length - 1) / 18;
  const first = o.grid(4 * n, m + 1, (i, j) => {
    const [w = 1, d = 1, u = 1, dx = 0, dz = 0] = rows[j] ?? [];
    const a = theta(i), t = station(j);
    const s = Math.sin(a), c = Math.cos(a);
    const x = dx + w * s;
    const peak = smooth(.32, .93, c);
    const ridge = peak * (7.8 * bell((x + 1.7 - u * 4.1) / 5) - 3.5 * bell((x + 6.8) / 2.6));
    const over = smooth(-.93, .11, c);
    const brow = 19 + 6.8 * bell(x / 24) + 1.6 * Math.sin(a * 5) + 1.1 * Math.cos(a * 9);
    const rim = brow + 7 * peak + 2 * s - 20 * (1 - over);
    const rise = 127 - .17 * x + .052 * (d * c + dz);
    const h = rim * (1 - u) + rise * u + 10 * Math.max(0, -c) * bell((u - .39) / .28);
    const top = smooth(.59, .84, u);
    const waviness = 2.3 * Math.sin(a * 4 + u * 8) + 1.14 * Math.cos(a * 11);
    const rough = noise(x / 13, h / 8, d * c / 11) + .72 * noise(x / 4, h / 4, d * c / 4);
    const fracture = bell((t - .43 - .021 * Math.sin(a * 7)) / .049);
    const damage = top * (2.1 * rough + .71 * waviness) + (.53 + .84 * (1 - u)) * rough;
    const edge = smooth(.71, .4, t) * ridge - 1.68 * fracture * peak;
    const z = -9 + dz + d * c + edge + .064 * peak * x;
    const dressed = 3.1 * s ** 3 * smooth(.36, .72, u);
    return [x + .19 * damage * s - 6.9 * smooth(.035, .64, u) - dressed, h + damage, z + .24 * damage * c];
  }, { wrap: true, shade: (i, j) => {
    const a = theta(i), t = station(j);
    const f = smooth(.65, 1, Math.cos(a));
    return 1 - .23 * f * bell((Math.sin(a) + .086) / .038) * smooth(.53, .23, t)
      - .38 * bell((t - .43 - .021 * Math.sin(a * 7)) / .023) - .24 * smooth(.19, 0, t);
  } });
  cap(o, first, 4 * n, false);
  breakPlane(o, n, first + m * 4 * n);
  cheek(o, -1);
  cheek(o, 1);
}
