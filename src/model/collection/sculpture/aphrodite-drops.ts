/** The folded edge crosses the vase diagonally before it hangs over
 * the free side. Work in successive oblique sections of that arch. */
import { bell, curve, loft, shell, spot, sweep, TAU } from './carve.js';
import type { Ring } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';

// X, Y, Z, half-width, half-depth and angle of the section. Keeping the
// steep part oblique gives a deeper undercut below the outer roll.
const path = [
  [131, 420, 50, 10, 44, -6],
  [134, 446, 57, 17, 73, -7],
  [136, 516, 59, 20, 87, -7],
  [143, 611, 57, 22, 99, -7],
  [150, 697, 53, 25, 102, -10],
  [160, 749, 43, 28, 107, -22],
  [175, 776, 30, 31, 117, -39],
  [195, 792, 19, 32, 122, -65],
  [219, 799, 11, 31, 125, -88],
  [247, 795, 2, 30, 130, -106],
  [276, 782, -6, 31, 139, -122],
  [298, 759, -10, 33, 145, -144],
  [312, 732, -9, 34, 144, -159],
  [320, 698, -5, 35, 138, -174],
  [322, 658, 3, 35, 128, -184],
  [315, 611, 11, 31, 115, -192],
  [306, 581, 21, 25, 95, -201],
  [293, 558, 30, 17, 69, -215],
  [283, 549, 35, 7, 32, -228],
] as const;

export function roll(o: Out): void {
  const n = o.far ? 29 : 72, span = (path.length - 1) * (o.far ? 1 : 3);
  const valley = new Float32Array(n * (span + 1));
  shell(o, n, span, (a, t) => {
    const u = t * (path.length - 1);
    const x = curve(path, u, 0), y = curve(path, u, 1);
    const width = curve(path, u, 3), z = curve(path, u, 2), depth = curve(path, u, 4);
    const twist = curve(path, u, 5) * Math.PI / 180;
    const strength = smooth(.025, .22, t) * smooth(1, .89, t);
    const c = Math.cos(a), s = Math.sin(a);
    // Three converging cuts, one high on the roll and two that change
    // direction inside the loop hanging clear of the side.
    const turn = smooth(.22, .81, t);
    const d = c - .18 * Math.sin(8 * t + .38) + .12 * s;
    const outer = -11 * bell((d - .62 + .17 * turn) / .088)
      - 8 * bell((d - .12 + .49 * turn) / .14)
      - 13 * bell((d + .48 + .12 * turn) / .16)
      + 5 * bell((d - .36 + .28 * turn) / .21);
    const lip = 8 * spot((d - .64) / .26, (t - .81) / .1);
    const taper = smooth(.63, .93, Math.abs(c));
    const side = (outer + lip) * (1 - taper);
    const stria = s - .23 * Math.cos(13 * t + .3) + .2 * Math.sin(7 * t);
    const front = 4 * Math.sin(10 * a + 4 * t)
      - 18 * bell((stria + .40) / .151)
      + 13 * bell((stria + .12) / .22)
      - 14 * bell((stria - .24) / .135)
      + 17 * bell((stria - .49) / .22);
    // Change depth on the front and breadth on the flanks independently.
    // A single radial ripple turns the grooves parallel to the side wall.
    const r = width + strength * (o.far ? .56 : 1.06) * side;
    const q = s * r + 5 * strength * c * Math.cos(t * 10);
    const dz = c * (depth + (o.far || c < 0 ? .38 : .85) * taper * front * strength);
    const cut = Math.max(0, -side) * .019 + Math.max(0, -front) * taper * .014;
    valley[Math.round(t * span) * n + Math.round(a * n / TAU)] = 1 - strength * cut;
    return [x + q * Math.cos(twist), y + q * Math.sin(twist), z + dz];
  }, (a, t) => valley[Math.round(t * span) * n + Math.round(a * n / TAU)] ?? 1);

  // One free fold tips towards the vase and turns back into the hanging
  // loop on its outer side. It cuts across the other ridges at the top.
  const edge = [[142, 542, 127, 5], [150, 686, 145, 10], [171, 739, 141, 12.5],
    [196, 761, 140, 11], [219, 769, 141, 12.5], [247, 758, 143, 13],
    [268, 731, 132, 14], [278, 688, 130, 13], [285, 639, 120, 11.8],
    [287, 602, 112, 10], [291, 580, 110, 10], [300, 569, 108, 10.5],
    [311, 576, 110, 9], [320, 610, 113, 11], [318, 659, 114, 9],
    [309, 708, 98, 6]] as const;
  sweep(o, edge, {
    sides: [8, 15], depth: 1.73, steps: 3,
    shade: (a, t) => .865 + .165 * Math.cos(3 * a + 4 * t),
    warp: ([x, y, z], a, t) => {
      const u = (edge.length - 1) * t, k = (o.far ? 0 : .143) * Math.cos(3 * a + 4 * t);
      return [x + (x - curve(edge, u, 0)) * k, y + (y - curve(edge, u, 1)) * k,
        z + (z - curve(edge, u, 2)) * k];
    },
  });
}

const panel = [
  [216, 390, 86, 27, 29], [209, 410, 86, 52, 36],
  [204, 426, 81, 68, 42], [203, 441, 79, 72, 50],
  [204, 458, 77, 71, 53], [205, 523, 75, 70, 61],
  [209, 598, 72, 66, 63], [213, 669, 69, 65, 65],
  [218, 721, 76, 68, 73], [221, 759, 66, 68, 78],
  [221, 781, 54, 51, 69], [222, 790, 32, 29, 54],
] as const;

export function pleats(o: Out): void {
  const sides = o.far ? 20 : 51, steps = (panel.length - 1) * (o.far ? 1 : 5);
  const shade = new Float32Array(sides * (steps + 1));
  loft(o, panel, [20, 51], ([x, y, z], a, t) => {
    const s = Math.sin(a), c = Math.cos(a);
    const edge = 42 * s + 18 * Math.sin(4.46 * s) + 6 * Math.sin(8 * s + .4);
    const h = y - .56 * edge * smooth(650, 447, y);
    const b = smooth(390, 453, y) * smooth(787, 732, y);
    const dx = x - 220 + .105 * (695 - h);
    const loop = h - .033 * dx * dx;
    const peak = h - 1.94 * Math.abs(dx + 2 * Math.sin(.04 * y));
    const lip = 13 * bell((loop - 662) / 21) - 13 * bell((loop - 690) / 18)
      + 8 * bell((loop - 714) / 16) - 8 * bell((loop - 730) / 13);
    const lower = 12 * bell((peak - 526) / 31) - 14 * bell((peak - 557) / 23);
    const flow = -14 * bell((x - 168 - .044 * (y - 384)) / 8)
      + 6 * bell((x - 156 - .05 * (y - 384)) / 11)
      - 12 * bell((x - 229 - .234 * (y - 506)) / 8);
    const hem = smooth(.11, .23, t) * smooth(.35, .25, t);
    const cut = b * (lip + lower + flow) + 2.9 * hem;
    shade[Math.round(a * sides / TAU) + Math.round(t * steps) * sides] =
      .952 - Math.min(.48, Math.max(0, -cut * c) * .024) - .11 * smooth(653, 754, h);
    return [x, h, z + Math.max(0, c) * cut];
  }, (a, t) => shade[Math.round(a * sides / TAU) + Math.round(t * steps) * sides] ?? 1, 5);
}

// The surviving tassels across the shoulder of the vessel have uneven
// lengths. The fourth hangs past the upper ends of the channels.
const tassels = [
  [139, 484, 112, 381, 19, 2.6],
  [160, 476, 119, 353, 13, .41],
  [179, 464, 121, 352, 15, 3.2],
  [204, 447, 122, 343, 16, 1.2],
  [221, 423, 118, 327, 13, 2.9],
  [244, 417, 105, 302, 12, -1.1],
  [260, 398, 89, 274, 11, .39],
  [282, 375, 67, 244, 11, 2.9],
] as const;

export function fringe(o: Out): void {
  for (const [x, h, z, low, w, phase] of tassels) {
    const path = [0, .08, .19, .32, .54, .73, .91, 1].map((t): Ring => {
      const r = .85 * w * (.21 + .78 * smooth(0, .27, t) + .11 * Math.cos(12 * t + phase));
      const u = x - 8 + 12 * t + (o.far ? 3.7 : 5.5) * Math.sin(13 * t + phase)
        - (x === 282 ? 9 + 20 * smooth(.18, .85, t) : 0);
      const depth = z + (x === 282 ? 10 : 0) - 9 * t + 6 * Math.sin(9 * t + phase + .2)
        - 39 * smooth(.52, 1, t) - 8 * smooth(.26, 0, t);
      return [u, low + (h + 26 - low) * t, depth, r, r * 1.63];
    });
    loft(o, path, [6, 14], ([x, y, z], a, t) => {
      const q = Math.sin(3 * a + 8.3 * t + phase + 1.81 * Math.cos(12 * t)) + .13 * noise(x / 9, y / 8);
      const amp = (o.far ? .53 : 1) * smooth(.03, .19, t) * smooth(1, .83, t);
      return [x + amp * 2.6 * q * Math.sin(a), y, z + amp * 4.25 * q * Math.cos(a)];
    }, (a, t) => .89 + .14 * Math.sin(3 * a + 8.3 * t + phase + 1.81 * Math.cos(12 * t)), 2);
  }
}
