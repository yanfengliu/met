/** Randolph Rogers, Ruth Gleaning, 99.7.1. The head turns across the raised
 * shoulder. The free arm reaches back beside the nearer knee. */
import { Cage } from './cage.js';
import { bell, spot, TAU, turn } from './carve.js';
import type { Node } from './carve.js';
import { hand, handPoint } from './hand.js';
import { shoulders } from './limb.js';
import type { Limb } from './limb.js';
import type { Out } from './out.js';
import { add, norm, rot, smooth } from './vec.js';
import type { V3 } from './vec.js';

// Centre, transverse and sagittal radii, bearing, rise towards the high shoulder.
const chest = [
  [38, 485, -97, 110, 94, -19, 3],
  [36, 560, -91, 113, 91, -22, 3],
  [32, 603, -83, 111, 88, -27, 6],
  [24, 636, -70, 116, 91, -30, 10],
  [21, 675, -63, 121, 94, -32, 14],
  [18, 698, -57, 123, 99, -33, 16],
  [16, 716, -53, 125, 98, -34, 17],
  [14, 740, -49, 127, 99, -35, 18],
  [14, 761, -48, 130, 101, -36, 21],
  [13, 790, -45, 131, 99, -36, 22],
  [12, 819, -43, 133, 95, -36, 23],
  [10, 845, -42, 129, 91, -36, 24],
  [8, 868, -40, 118, 86, -35, 24],
  [5, 883, -35, 102, 77, -34, 21],
  [0, 894, -32, 88, 69, -29, 18],
  [-9, 906, -23, 74, 63, -23, 12],
  [-19, 925, -17, 64, 57, -13, 5],
  [-24, 949, -9, 59, 55, -3, 2],
  [-26, 983, 3, 55, 57, 7, 1],
  [-26, 1014, 13, 58, 63, 12, 1],
  [-26, 1043, 20, 54, 54, 17, 1],
  [-27, 1060, 19, 45, 46, 17, 1],
] as const;

function trunk(cage: Cage): number[][] {
  return chest.map(([cx, h, cz, w, d, yaw, slope]) => {
    const basis = turn(yaw);
    return cage.row(Array.from({ length: 24 }, (_, i) => {
      const a = i * TAU / 24, s = Math.sin(a), c = Math.cos(a);
      const x = s * (w - 35 * s ** 6 * bell((h - 781) / 50)), y = h + slope * s;
      let depth = c * d;
      if (c > 0) {
        // The long oblique planes of the rib cage, breast, clavicle and throat.
        const u = Math.abs(x), high = x > 0 ? 11 : -6;
        const mound = spot((u - 69) / 56, (y - 732 - high) / 61) + .20 * spot((u - 79) / 55, (y - 781 - high) / 58);
        const fold = spot((u - 67) / 53, (y - 691 - high) / 14);
        const bone = 852 + .16 * u + .14 * x + 6 * bell((u - 63) / 32);
        const tendon = spot((u - 19 - .29 * (y - 900)) / 9.6, (y - 943) / 51);
        depth += smooth(0, .44, c) * (57 * mound - 13 * fold + 4.5 * bell((y - bone) / 8.5)
          - 7 * spot(u / 19, (y - 866) / 22) + 7.4 * tendon - 5.4 * spot(u / 13, (y - 772) / 66));
      } else {
        const scapula = spot((Math.abs(x) - 65) / 43, (y - 813 - x * .17) / 64);
        depth += 5.8 * bell(x / 21) - 8 * scapula;
      }
      return add([cx, y, cz], rot(basis, [x, 0, depth]));
    }));
  });
}

const shoulder: V3 = [-.59, 0, .81];

function grasp(left: boolean): NonNullable<Limb['finish']> {
  const wrist: V3 = left ? [36, 565, 123] : [-187, 400, -114];
  const knuckles: V3 = left ? [-24, 535, 144] : [-237, 353, -114];
  const along: V3 = left ? [-60, -30, 21] : [-50, -47, 0];
  const back = left ? norm([-.39, .28, .9]) : norm([-.65, .74, .03]);
  // These are joint centres in the frame of the palm. The descending thumb
  // opens clear of the index and the little finger turns back at its last joint.
  const down: Node[][] = [
    [[-45, 34, -5, 14], [-51, 48, -10, 13], [-53, 61, -19, 11], [-55, 74, -27, 10], [-58, 84, -30, 8]],
    [[-29, 70, 0, 10.6], [-31, 87, 0, 9.7], [-34, 106, 2, 9.6], [-37, 121, 3, 8.4], [-39, 137, 10, 7.8]],
    [[-10, 76, 1, 10.4], [-10, 99, -4, 9.3], [-10, 113, -7, 9.1], [-12, 129, -19, 8.3], [-12, 141, -24, 7.4]],
    [[10, 74, 0, 10.3], [11, 94, -7, 9.3], [10, 108, -11, 9.2], [9, 123, -20, 8.4], [9, 135, -25, 7.5]],
    [[28, 68, -1, 9], [30, 83, -6, 8.6], [31, 98, -12, 8.1], [32, 111, -23, 7.2], [31, 118, -28, 6.4]],
  ];
  const up: Node[][] = [
    [[46, 34, 0, 14], [49, 49, 4, 12], [47, 65, 4, 11], [44, 80, 3, 10.5], [41, 91, 1, 9]],
    [[27, 76, 1, 10.1], [28, 96, -2, 9.3], [25, 113, -6, 9.1], [20, 126, -13, 8.4], [14, 138, -21, 7.7]],
    [[9, 76, 1, 10.3], [8, 96, 0, 9.6], [6, 114, -6, 9.3], [1, 129, -17, 8.4], [-4, 139, -26, 7.7]],
    [[-9, 74, 1, 10.1], [-11, 94, -2, 9.1], [-12, 111, -8, 9.2], [-17, 123, -20, 8], [-22, 130, -29, 7]],
    [[-30, 69, -1, 9], [-32, 85, -2, 8.2], [-33, 99, -8, 8.2], [-34, 106, -19, 7.5], [-35, 113, -24, 6.8]],
  ];
  const fingers = (left ? up : down).map((path, i) => path.map(([x, y, z, r], j): Node => {
    const point = handPoint(wrist, along, back, [x, y + (i && !j ? 6 : 0), z, i && !j ? r * .95 : r]);
    if (!left || i < 2) return point;
    const f = smooth(.6, 4.4, j) * ([0, 0, .37, .78, 1][i] ?? 0);
    return [point[0] - 9 * f, point[1] + (13 + 3 * smooth(1, 2.5, j)) * f, point[2] + 19 * f, point[3]];
  }));
  return hand({ wrist, knuckles, width: 38, back, fingers, left });
}

const high: Limb = {
  start: [.75, -.25, .52], forward: shoulder, end: [-.73, -.34, .62],
  finish: grasp(true),
  sculpt: ([x, y, z], a, j) => {
    const f = Math.max(0, Math.sin(a)) * (j === 0 ? 1 : j === 1 ? -.55 : 0);
    return [x - 13 * f, y + 7 * f, z - 9 * f];
  },
  rows: [
    [118, 845, 39, 55, 52], [137, 833, 45, 58, 56], [148, 803, 47, 54, 55],
    [155, 767, 42, 49, 53], [175, 711, 26, 47, 50], [190, 673, 15, 41, 44],
    [196, 639, 11, 39, 40], [194, 619, 16, 40, 40], [174, 607, 33, 44, 43],
    [145, 601, 57, 45, 43], [115, 589, 82, 42, 40], [81, 579, 101, 34, 34],
    [52, 568, 116, 28, 27], [36, 565, 123, 27, 25],
  ],
};
const low: Limb = {
  start: [-.72, -.34, -.51], forward: shoulder, end: [-.58, -.79, .19],
  finish: grasp(false),
  sculpt: ([x, y, z], a, j) => {
    const f = Math.max(0, -Math.sin(a)), d = [0, -12, -15, -12, -4][j] ?? 0;
    return [x + d * f, y + (j === 0 ? 5 : 0) * f, z + .61 * d * f];
  },
  rows: [
    [-91, 799, -116, 53, 52], [-102, 781, -121, 54, 55], [-105, 756, -125, 51, 53],
    [-105, 719, -130, 43, 48], [-104, 675, -135, 41, 46], [-101, 638, -144, 36, 41],
    [-101, 613, -152, 34, 38], [-108, 583, -151, 36, 40], [-122, 546, -145, 39, 41],
    [-138, 504, -136, 35, 37], [-158, 459, -125, 29, 33], [-179, 415, -116, 25, 28],
    [-187, 400, -114, 24, 25],
  ],
};

export function ruthBody(o: Out): void {
  o.part('shoulders', () => {
    const net = new Cage();
    shoulders(net, trunk(net), 8, high, low);
    net.draw(o);
  });
}
