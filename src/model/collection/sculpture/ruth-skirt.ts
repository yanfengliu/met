/** Ruth Gleaning. Below the waist the skirt follows the weight-bearing right
 * knee all the way to the stubble. Its left side turns over the raised knee
 * and drops almost vertically to the instep. */
import { Cage } from './cage.js';
import { bell, curve, loft, place, shell, spot, TAU, turn } from './carve.js';
import { drape } from './cloth.js';
import { foot } from './foot.js';
import type { Out } from './out.js';
import { add, rot, smooth, Y, Z } from './vec.js';

function kneeling(o: Out): void {
  loft(o, [[-60, 62, 12, 53, 100], [-65, 71, -3, 66, 153],
    [-76, 91, -9, 83, 192], [-76, 123, -13, 88, 212], [-72, 161, -12, 90, 223],
    [-64, 199, -12, 94, 213], [-54, 244, -12, 102, 195], [-37, 296, -19, 115, 176],
    [-16, 336, -27, 131, 161], [4, 391, -52, 145, 159], [17, 427, -70, 146, 157],
    [26, 467, -87, 147, 147], [29, 496, -89, 136, 127], [33, 532, -91, 121, 109],
    [34, 560, -93, 113, 101], [32, 575, -87, 108, 94], [31, 588, -84, 94, 81]],
  [38, 96], ([x, y, z], a) => {
    const s = Math.sin(a), c = Math.cos(a);
    const waist = smooth(309, 514, y) * smooth(582, 546, y) * (.56 + .44 * smooth(-.6, .7, c));
    const p = a + .0026 * (y - 441) - .21 * c + .047 * Math.cos(11 * a + .013 * y);
    const pleats = 6.6 * Math.cos(16 * p) - 3.4 * Math.sin(8 * p + 1.14)
      + 3.2 * Math.cos(25 * p + .012 * y) + 1.8 * Math.cos(36 * p);
    // Low diagonal tension from hip to kneecap and small ripples against the ground.
    const t = y - 271 + c * 104 + s * 43;
    const tuck = 9.1 * bell((t - 27) / 21) - 8.4 * bell((t - 1) / 12) + 4.8 * bell((t - 98) / 34);
    const hem = 3.3 * Math.sin(y * .153 + 8 * s + 7 * c) + 3.9 * Math.cos(10 * a + .062 * y);
    const inner = -22 * spot((y - 223) / 82, (a - .73) / .56);
    const drag = 7.1 * Math.sin(7 * a + .006 * y) + 7 * Math.cos(13 * a + c + y * .008);
    const dr = .84 * pleats * waist + tuck * smooth(.61, -.57, s) + inner
      + hem * bell((y - 102) / 31) + drag * smooth(.4, -.79, c) * smooth(578, 413, y);
    const drop = -19 * c * smooth(476, 559, y) - 9 * s * smooth(224, 557, y) + 34 * smooth(432, 553, y) * smooth(-.5, -.97, s) * smooth(.8, .31, c);
    return [x + s * dr + c * (8 - 24 * bell((y - 218) / 144)), y + drop, z + c * dr];
  }, undefined, 3);
}

// Thin end at the ankle. The sections rise, then rotate to span the sloping
// thigh. The inside corner remains open behind the bent knee.
const stations = [
  [79, 121, 105, 35, 35, 0],
  [78, 137, 114, 53, 54, 0],
  [71, 155, 119, 58, 63, 0],
  [70, 168, 124, 55, 64, 0],
  [59, 197, 128, 61, 65, 0],
  [41, 243, 145, 65, 76, 0],
  [21, 299, 159, 71, 82, 0],
  [8, 346, 170, 75, 83, 2],
  [-2, 370, 171, 78, 83, 10],
  [-6, 393, 165, 81, 80, 25],
  [-8, 416, 151, 82, 78, 42],
  [-6, 429, 131, 83, 79, 57],
  [1, 435, 101, 87, 82, 72],
  [16, 435, 66, 94, 86, 84],
  [39, 432, 28, 103, 92, 92],
  [68, 419, -24, 99, 99, 97],
  [71, 405, -67, 91, 96, 104],
  [62, 394, -103, 82, 83, 108],
  [46, 383, -132, 67, 66, 112],
  [30, 374, -151, 44, 44, 119],
  [26, 365, -159, 18, 18, 122],
];

function raised(o: Out): void {
  const sides = o.far ? 36 : 88, n = (stations.length - 1) * (o.far ? 1 : 3);
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const j = i * (stations.length - 1) / n;
    const v = (column: number): number => curve(stations, j, column);
    return { j, x: v(0), y: v(1), z: v(2), w: v(3), d: v(4), m: turn(0, -v(5)) };
  });
  shell(o, sides, n, (a, t) => {
    const row = rows[Math.round(t * n)];
    if (!row) throw new Error('Knee station missing');
    const { j, x, y, z, w, d, m } = row;
    const s = Math.sin(a), c = Math.cos(a), u = Math.atan2(s, c);
    const pull = u - .057 * j + .18 + .068 * Math.cos(5 * a + .52 * j);
    const toe = smooth(0, 2, j) * smooth(5.2, 2.6, j);
    const pleat = Math.sin(12 * pull + .75 * Math.sin(4 * a)) * 5.1 + Math.sin(21 * pull) * 1.3;
    const loose = 5.8 * Math.cos(5 * a + j * 2.1 - .44) + Math.cos(13 * a + j * 2.2) * 4;
    const outer = 9 * bell((pull - .57) / .19) - 8 * bell((pull + .13) / .12)
      + 8 * bell((pull + .37) / .11) + 6.1 * bell((pull - .2) / .15);
    const folds = 7 * Math.cos(6 * a + j * .5 + .37 * s) - 3.1 * Math.cos(11 * a - j * .33);
    const taut = 1 - .87 * spot(u / 1.6, (j - 10.8) / 2.95);
    const amount = taut * (loose * toe + (.36 * pleat + .58 * outer) * smooth(0, 3, j) * smooth(12, 7, j)
      + folds * smooth(9, 14, j) * smooth(19, 16, j) * smooth(-.77, .72, s));
    // The folds descending towards the instep start as a fan of shallow
    // ridges in the fabric stretched over the knee. Only lower down does
    // the cloth double back on itself and let daylight behind the hem.
    const outerThigh = smooth(.06, .96, s) * smooth(5.2, 9.6, j) * smooth(16, 11.8, j);
    const rib = u - .43 - .042 * (12 - j) + .048 * Math.sin(.89 * j + .3);
    const pinch = 12.4 * bell((rib + .03) / .127) - 6.7 * bell((rib + .19) / .09)
      + 4.9 * bell((rib + .33) / .083) + 7.4 * bell((rib - .23) / .092);
    const pleating = pinch * smooth(3, 6.4, j) * smooth(12.1, 9.1, j);
    const lap = smooth(.5, 4.2, j) * smooth(10.2, 5.4, j);
    const lip = rib - .14 + .03 * j + .048 * Math.sin(2.4 * j + 2.1 * u);
    const wing = lap * (26 * bell((lip - .31) / .61) + 13 * bell(lip / .195)
      - 8 * bell((lip - .28) / .133) + 7 * bell((lip - .63) / .18));
    const hang = smooth(2.19, 1.1, u) * smooth(-.11, .93, u) * smooth(9, 4, j) * smooth(.3, 3, j);
    const padding = 7 * spot((u - 1.79) / .55, (j - 14) / 3.2) + pleating + wing
      + 6.1 * Math.sin(5.7 * u + 2.41 * j) * spot((u - .78) / .74, (j - 3) / 1.4)
      + 14 * outerThigh * smooth(-.27, .8, c);
    const open = smooth(389, 168, y);
    return add([x + 28 * open + 12 * outerThigh + 7 * hang, y - 17 * hang, z - 8 * open + 12 * outerThigh + 8 * hang], rot(m, [s * (w + amount + padding), 0, c * (d + amount + padding)]));
  });
}

function gathered(o: Out): void {
  // The loose cloth hangs away from the outer side of the thigh. Leave
  // daylight under the sweep before it tucks back against the leg.
  drape(o, [
    [78, 800, -69, 87, 805, 12, 1, .18, .07, 0, 8],
    [118, 712, -124, 103, 718, 55, 1, .17, .12, 21, 16],
    [133, 614, -155, 111, 600, 36, 1, .23, .05, 21, 17],
    [129, 559, -157, 104, 536, 54, 1, .17, .1, 35, 16],
    [88, 523, -143, 67, 510, 120, 1, .22, .20, 88, 16],
    [70, 487, -151, 41, 483, 157, 1, .23, .27, 127, 16],
    [55, 446, -167, 26, 449, 159, 1, .1, .343, 146, 21],
    [49, 389, -155, 30, 412, 160, 1, -.04, .354, 146, 19],
    [34, 346, -131, 56, 379, 146, 1, -.19, .318, 136, 19],
    [23, 298, -105, 63, 336, 119, .89, -.49, .17, 97, 16],
    [15, 277, -92, 57, 298, 103, .66, -.82, .09, 60, 12],
    [10, 267, -63, 43, 276, 74, .14, -1, .03, 9, 8],
  ], {
    fold: (u, s) => {
      const x = u + .065 * Math.sin(5 * u + s * .98) + .032 * Math.cos(3.2 * u - s * .84);
      const radial = 10 * bell((x - .22) / .11) - 6.5 * bell((x - .35) / .057) + 8 * bell((x - .49) / .11);
      const hip = 9.8 * bell((x - .69) / .076) - 4.8 * bell((x - .8) / .08) + 9 * bell((x - .91) / .069);
      const sash = s - 1.1 * Math.sin(4.5 * u - .52) + .66 * u;
      const gather = 15.6 * bell((sash - 7.74) / .61) - 9.5 * bell((sash - 8.46) / .41)
        + 6.2 * bell((sash - 8.98) / .56) - 8.3 * bell((sash - 5.15) / .34);
      const slack = smooth(.15, .4, u) * smooth(.99, .7, u);
      const slackness = 1.22 - .48 * bell((s - 5.3) / .92);
      return ((radial + hip) * slackness + gather * slack) * smooth(10.6, 8.2, s) - 6.2 * bell((s - 3.22) / .31);
    },
    sides: [48, 84], density: 5,
    shift: ([x, y, z], u, s) => {
      const sweep = s + 1.6 * Math.cos(4.9 * u - .4) + 1.1 * u;
      const wave = 9 * bell((sweep - 7.3) / .52) - 10 * bell((sweep - 7.78) / .33)
        + 12 * bell((sweep - 8.32) / .39) - 6 * bell((sweep - 8.78) / .24);
      const pull = 5 * Math.cos(29 * u - .94 * s) + 4 * Math.cos(17 * u + 1.5 * s);
      const front = smooth(.55, .79, u) * smooth(1, .9, u);
      const lift = smooth(4.2, 6.4, s) * smooth(9.85, 8.14, s);
      const fall = 8 * Math.sin(9 * u + .38) * smooth(4, 8, s) * smooth(10.2, 8.2, s);
      return [x + wave * lift * .68, y + fall, z + (wave + pull) * lift * front];
    },
  });
}

function trailing(o: Out): void {
  drape(o, [
    [72, 232, 151, 106, 217, 121, .64, .13, 1, 0, 4],
    [99, 196, 163, 144, 182, 105, .57, .15, 1, 8, 12],
    [122, 145, 190, 179, 156, 95, .49, .44, 1, 18, 13],
    [137, 108, 175, 186, 129, 59, .3, .82, .66, 21, 13],
    [181, 99, 161, 218, 108, 25, .21, 1, .23, 18, 16],
    [217, 87, 124, 252, 100, 24, .21, 1, .13, 7, 15],
    [239, 52, 101, 250, 59, 40, .24, .95, .11, 0, 8],
  ], {
    reverse: true, sides: [30, 80], density: 5,
    shift: ([x, y, z]) => [x + 22 * smooth(423, 163, y) - 7 * smooth(162, 65, y), y - 9 * smooth(130, 64, y), z - 11 * smooth(352, 138, y)],
    fold: (u, s) => {
      const v = u + .08 * Math.sin(.7 * (s + 4) + u * 3);
      return 6.2 * bell((v - .19) / .1) - 4 * bell((v - .31) / .09) + 4.2 * bell((v - .57) / .14)
        + 6 * Math.cos(13 * u - (s + 4) * 3) * smooth(1, 5, s);
    },
  });
}

export function ruthSkirt(o: Out): void {
  o.part('low knee', () => { kneeling(o); });
  o.part('raised knee', () => { raised(o); });
  o.part('hip', () => { gathered(o); });
  o.part('hem', () => { trailing(o); });
  o.part('foot', () => {
    place(o, [99, 75.5, 84], turn(14, -.15), 1.47, () => {
      const cage = new Cage();
      const ankle = (h: number, dz: number, r: number) => cage.row(Array.from({ length: 16 }, (_, i) => {
        const a = i * TAU / 16;
        return [-r * Math.sin(a), h, dz + r * 1.12 * Math.cos(a)];
      }));
      const a = ankle(81, 5, 18), b = ankle(65, 3, 19), c = ankle(52, 2, 21.4);
      cage.cap(a, true);
      cage.join(a, b);
      cage.join(b, c);
      foot(true, [0, 0, 0], Z, Y, 1, -.89)(cage, c, [0, -1, 0], Z);
      cage.draw(o, o.far ? 0 : 1);
    });
  });
}
