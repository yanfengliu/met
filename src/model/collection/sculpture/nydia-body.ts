/** Nydia's raised left hand cups the right ear. Both arms pass into the same
 * continuous net as the shoulders, wrists and hands. Local mm from the bed. */
import { Cage } from './cage.js';
import { bell, spot, TAU, turn } from './carve.js';
import type { Node } from './carve.js';
import { hand } from './hand.js';
import { shoulders } from './limb.js';
import type { Limb } from './limb.js';
import { polish } from './nydia-polish.js';
import type { Out } from './out.js';
import { add, basisFrom, cross, mad, mul, norm, rot, smooth, sub, X } from './vec.js';
import type { V3 } from './vec.js';

export const stickTop: V3 = [-310, 897, 324], stickBottom: V3 = [-111, 73, -97];

// The rib cage is pitched forward at the hips. Sections are taken normal to
// the spine, increasingly oblique up to the beginning of the throat.
const sections = [
  [-8, 816, 53, 127, 97, 30], [-15, 882, 99, 124, 98, 34],
  [-18, 925, 137, 126, 96, 38], [-20, 956, 166, 128, 98, 41],
  [-23, 976, 186, 129, 101, 42], [-25, 992, 203, 130, 103, 43],
  [-27, 1009, 219, 131, 104, 43], [-28, 1028, 238, 132, 101, 43],
  [-29, 1046, 256, 132, 97, 43], [-30, 1068, 277, 135, 94, 43],
  [-30, 1091, 298, 135, 91, 42], [-31, 1110, 316, 127, 84, 42],
  [-32, 1129, 334, 116, 76, 42], [-33, 1142, 347, 96, 70, 42],
  [-35, 1153, 357, 77, 65, 42], [-38, 1166, 370, 63, 59, 42],
  [-42, 1180, 386, 57, 55, 42], [-49, 1195, 403, 57, 57, 40],
  [-56, 1214, 423, 59, 61, 37], [-61, 1230, 442, 53, 57, 32],
  [-64, 1244, 451, 42, 53, 27],
] as const;

function trunk(net: Cage): number[][] {
  return sections.map(([x, y, z, w, d, angle], j) => {
    const basis = turn(-8 + 15 * smooth(12, 20, j), angle, 7);
    return net.row(Array.from({ length: 24 }, (_, i) => {
      const a = i * TAU / 24, s = Math.sin(a), c = Math.cos(a);
      const u = (w - 32 * s ** 6 * bell((j - 9.5) / 2.2)) * s;
      const m = Math.abs(u);
      let v = d * c;
      if (c > 0) {
        const rise = u > 0 ? .38 : -.1;
        const chest = spot((m - 67) / 58, (j - 6.65 - rise) / 2.65);
        const fold = spot((m - 69) / 56, (j - 4.65 - rise) / .82);
        const bone = bell((j - 11.05 - m * .007 + .46 * bell((m - 58) / 34)) / .48);
        const tendon = spot((m - 17 - 6.1 * (j - 13)) / 13, (j - 15.5) / 2.45);
        v += smooth(0, .47, c) * (56 * chest - 14 * fold + 7 * bone + 6 * tendon
          - 6 * spot(m / 15, (j - 7.2) / 2.6) - 10 * spot(m / 24, (j - 11.5) / .78));
      } else {
        v += 6 * bell(m / 19) - 7 * spot((m - 57) / 37, (j - 10) / 3.9);
      }
      return add([x, y, z], rot(basis, [u, 0, v]));
    }));
  });
}

// Right hand. The joint positions spiral about the hollow cane, and the
// thumb crosses over the index on the viewer's side of the staff.
function grip(wrist: V3): NonNullable<Limb['finish']> {
  const up = norm(sub(stickTop, stickBottom)), side = basisFrom(up, X)[2], front = cross(side, up);
  const centre = mad(stickTop, up, -117);
  const node = (v: number, x: number, z: number, r: number): Node =>
    [...mad(mad(mad(centre, up, v), side, x), front, z), r];
  const paths: Node[][] = [
    [node(43, -4, -26, 12.8), node(42, 10, -13, 13.3), node(35, 16, 5, 12.4),
      node(31, 13, 22, 11.1), node(27, 2, 31, 9.9), node(25, -10, 33, 8.9)],
  ];
  for (const [a, b, d, r] of [[28, 25, 17, 10], [10, 8, 19, 10.2], [-9, -8, 18, 9.5], [-26, -22, 15, 8.7]] as const) {
    paths.push([node(a, -23.6, 11.5, .92 * r), node(a, -15, 22, r), node(b, -3, 22, r),
      node(b, 9, 20, r * .94), node(b, d, 15, r * .87), node(b, d + 4, 5, r * .77)]);
  }
  return hand({ left: false, wrist, knuckles: mad(mad(centre, side, -21), front, 1),
    width: 36.6, back: mul(side, -1), fingers: paths });
}

const gripWrist: V3 = [-267, 822, 219];

const right: Limb = {
  start: [-.91, -.28, -.36], forward: [.03, -.61, .8], end: [-.46, -.56, .75],
  rows: [
    [-146, 1083, 277, 56, 54], [-164, 1083, 275, 60, 56], [-183, 1074, 262, 58, 57],
    [-197, 1059, 244, 53, 52], [-211, 1033, 207, 47, 48], [-223, 1000, 165, 42, 46],
    [-231, 978, 142, 40, 43], [-237, 954, 136, 40, 39], [-242, 937, 140, 43, 41],
    [-249, 917, 150, 43, 40], [-257, 883, 172, 37, 36],
    [-260, 854, 191, 31, 30], [-264, 836, 205, 29, 25], [...gripWrist, 28, 24],
  ],
  finish: grip(gripWrist),
};

const wrist: V3 = [-116, 1124, 473];

// The knuckles turn away from the ear. The tips fan at distinctly different
// heights. The lowest phalanx of the small finger stands free of its neighbour.
const left: Limb = {
  start: [.93, .01, .38], forward: [-.08, -.72, .72], end: [-.59, .79, .19],
  rows: [
    [89, 1114, 337, 52, 57], [109, 1115, 343, 57, 59], [124, 1113, 355, 58, 57],
    [130, 1105, 378, 54, 54], [127, 1089, 405, 49, 51], [110, 1060, 449, 48, 52],
    [87, 1028, 499, 46, 49], [65, 1006, 529, 44, 45], [42, 992, 544, 45, 45],
    [19, 995, 541, 43, 43], [-3, 1009, 531, 45, 44], [-32, 1034, 514, 43, 41],
    [-63, 1063, 494, 38, 34], [-89, 1090, 480, 31, 30], [-102, 1108, 475, 31, 26],
    [...wrist, 33, 23],
  ],
  finish: hand({ left: true, wrist, knuckles: [-151, 1175, 485], width: 37.8,
    back: [.75, .41, .29],
    fingers: [
      [[-138, 1163, 430, 13], [-142, 1179, 430, 11.9], [-143, 1192, 437, 10.7],
        [-145, 1201, 444, 9.5], [-150, 1208, 447, 8]],
      [[-153, 1194, 459, 9.8], [-160, 1204, 470, 10.3], [-164, 1215, 478, 9.9],
        [-165, 1226, 487, 8.8], [-166, 1232, 492, 8]],
      [[-162, 1190, 481, 10.2], [-170, 1206, 488, 10.2], [-177, 1217, 494, 9.9],
        [-182, 1228, 497, 9], [-185, 1236, 497, 7.8]],
      [[-164, 1178, 499, 10.1], [-175, 1191, 500, 10], [-185, 1201, 501, 9.4],
        [-192, 1211, 503, 8.4], [-195, 1217, 504, 7.4]],
      [[-163, 1165, 515, 9.6], [-175, 1172, 517, 9.2], [-184, 1178, 517, 8.6],
        [-191, 1186, 515, 7.8], [-196, 1193, 514, 6.6]],
    ] }),
};

export function body(out: Out): void {
  out.part('figure', () => {
    const net = new Cage(), first = out.vertexCount, index = out.idx.length;
    shoulders(net, trunk(net), 8, left, right);
    net.draw(out, out.far ? 0 : 2, ([x, y, z]) => {
      // The heel of the listening hand continues into a broad wrist.
      const wrist = spot((x + 122) / 29, (y - 1115) / 18) * smooth(427, 491, z);
      const inner = spot((x + 144) / 19, (y - 1138) / 32) * smooth(464, 493, z);
      return [x + inner * 5.2, y - inner * 2.3, z + wrist * 4.1 - inner * 2.1];
    });
    polish(out, first, index, (x, y, z) => .83 * spot((x + 121) / 61, (y - 1127) / 29) * smooth(363, 429, z));
  });
}
