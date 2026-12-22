/** The turn from the seated pelvis to the raised elbow. The chest, arms,
 * wrists, hands and all ten fingers are one continuous surface. Millimetres. */
import { Cage } from './cage.js';
import { bell, spot, TAU, turn } from './carve.js';
import type { Node } from './carve.js';
import { hand, handPoint } from './hand.js';
import { shoulders } from './limb.js';
import type { Limb } from './limb.js';
import type { Out } from './out.js';
import { add, rot, smooth } from './vec.js';
import type { V3 } from './vec.js';

// Centre, width, depth, twist and rise under the left shoulder. At the
// bottom the back of the pelvis all but disappears into the hide.
const sections = [
  [90, 640, -202, 114, 107, -12, -7],
  [99, 684, -203, 145, 133, -11, -12],
  [110, 716, -204, 144, 129, -9, -13],
  [122, 751, -207, 131, 113, -6, -14],
  [132, 783, -210, 118, 103, -2, -13],
  [144, 808, -213, 117, 99, 2, -11],
  [152, 830, -217, 122, 99, 6, -9],
  [160, 848, -221, 126, 102, 9, -7],
  [167, 865, -226, 131, 103, 12, -4],
  [175, 882, -231, 134, 102, 14, 1],
  [181, 900, -235, 138, 101, 16, 4],
  [188, 923, -239, 143, 105, 17, 8],
  [194, 947, -241, 148, 110, 18, 13],
  [198, 968, -243, 152, 112, 18, 15],
  [203, 996, -246, 161, 112, 18, 19],
  [208, 1026, -248, 170, 108, 18, 21],
  [210, 1056, -247, 173, 103, 17, 23],
  [211, 1084, -245, 169, 92, 16, 23],
  [210, 1108, -242, 148, 78, 15, 22],
  [208, 1125, -233, 118, 70, 13, 20],
  [205, 1138, -223, 92, 66, 11, 19],
  [201, 1147, -215, 71, 62, 11, 17],
  [192, 1165, -199, 62, 61, 10, 14],
  [180, 1182, -187, 60, 62, 10, 14],
  [168, 1202, -173, 59, 64, 9, 14],
  [163, 1221, -161, 52, 61, 8, 11],
] as const;

function trunk(cage: Cage): number[][] {
  return sections.map(([x, h, z, w, d, yaw, rise]) => {
    const basis = turn(yaw);
    return cage.row(Array.from({ length: 24 }, (_, i) => {
      const a = i * TAU / 24, s = Math.sin(a), c = Math.cos(a);
      const u = (w - s ** 8 * 39 * bell((h - 1026) / 47)) * s;
      const q = Math.abs(u), cap = smooth(1047, 1088, h) * smooth(65, 142, q);
      const y = h + rise * s + cap * (s > 0 ? 51 - 15 * smooth(1083, 1122, h) : 53);
      let v = d * c;
      if (c > 0) {
        const breast = h - 967 - .046 * q;
        const sternum = spot(u / 16, (h - 994) / 77);
        const abdomen = h - 852 - .045 * u + 4 * Math.sin(.042 * u);
        const collar = h - 1089 - .137 * q - 4 * Math.sin(.042 * q);
        const neck = q - 22 - .41 * (h - 1128);
        v += smooth(0, .46, c) * (
          39 * spot((q - 66) / 64, (breast + 4) / 46) + 13 * spot((q - 87) / 52, (breast - 40) / 61)
          - 19 * spot((q - 59) / 55, (breast + 46) / 12) - 10 * sternum
          - 5 * spot((q - 119) / 22, (h - 1001) / 44) + 6 * spot((q - 96) / 25, (h - 894) / 43)
          - 8 * spot((u + 24) / 101, abdomen / 9) + 6 * spot((u + 39) / 72, (abdomen - 10) / 13)
          + 9 * spot((q - 33) / 47, (h - 807) / 38) - 5 * spot((u - 2) / 9, (h - 807) / 11)
          + 6 * spot((q - 65) / 59, collar / 11) - 7 * spot(u / 23, (h - 1098) / 15)
          + 6 * spot(neck / 12, (h - 1141) / 46) - 4 * spot(u / 15, (h - 1166) / 39)
        );
      } else {
        v += 8 * bell(u / 19) - 11 * spot((q - 71) / 42, (h - 1022) / 71)
          - 9 * spot((q - 74) / 43, (h - 879) / 35) - 5 * spot((q - 42) / 25, (h - 775) / 59);
      }
      return add([x, y, z], rot(basis, [u, 0, v]));
    }));
  });
}

const upperWrist: V3 = [292, 1070, -70], lowerWrist: V3 = [70, 755, 236];
function grip(upper: boolean): NonNullable<Limb['finish']> {
  const wrist = upper ? upperWrist : lowerWrist;
  const along: V3 = upper ? [-66, 4, -5] : [24, -58, 22];
  const back: V3 = upper ? [.12, -.18, 1] : [-.32, .26, .85];
  // The left index supports the chin. The right hand still closes around
  // a narrow space where the now missing arrow would have passed.
  const raised: Node[][] = [
    [[44, 28, -12, 15], [46, 44, -30, 15], [37, 65, -38, 14], [30, 78, -42, 13], [17, 84, -46, 11]],
    [[29, 71, 0, 11.8], [33, 90, 1, 14], [33, 105, -6, 14.2], [31, 111, -21, 13.3], [29, 105, -38, 12], [26, 91, -47, 10]],
    [[10, 73, 1, 12.3], [10, 88, -5, 13.5], [9, 94, -17, 13.1], [10, 93, -32, 12.3], [11, 82, -44, 11], [11, 69, -46, 9.7]],
    [[-10, 70, 0, 11.8], [-10, 79, -6, 13.3], [-11, 82, -19, 13.2], [-10, 79, -34, 11.6], [-9, 68, -45, 10.9], [-8, 55, -45, 9]],
    [[-29, 63, -2, 10.8], [-31, 71, -6, 12.4], [-32, 75, -19, 11.8], [-31, 72, -33, 10.9], [-28, 61, -43, 9.9], [-27, 50, -43, 8.4]],
  ];
  const resting: Node[][] = [
    [[-47, 27, -4, 15], [-48, 48, -13, 15], [-48, 64, -22, 14.5], [-46, 77, -31, 13.7], [-44, 88, -43, 11]],
    [[-29, 70, 0, 12], [-31, 85, 1, 12], [-35, 99, -6, 11.8], [-40, 105, -19, 11], [-43, 105, -34, 10.2], [-45, 98, -47, 8.7]],
    [[-9, 74, 0, 12.5], [-11, 90, 0, 12.8], [-15, 102, -8, 11.7], [-19, 111, -22, 11.4], [-22, 111, -40, 10.3], [-24, 101, -51, 9.1]],
    [[10, 72, -2, 11.7], [9, 90, -4, 12], [6, 104, -13, 11.7], [4, 110, -28, 11], [2, 105, -43, 9.9], [1, 94, -51, 8.5]],
    [[29, 65, -5, 10.7], [28, 81, -7, 10.6], [26, 92, -16, 10.1], [26, 98, -29, 9.5], [24, 94, -42, 9], [24, 85, -49, 7.5]],
  ];
  const fingers = (upper ? raised : resting).map((path, i) => path.map(([x, y, z, r], j) =>
    handPoint(wrist, along, back, [x, y + (i ? (j === 0 ? 4 : j === 1 ? 5 : j === 2 ? 2 : 0) : j === 0 ? 3 : 0), z, r * (j === 0 ? .79 : j === 1 ? 1.06 : 1.17)])));
  return hand({ left: upper, wrist, knuckles: add(wrist, along), width: 41, back, fingers });
}

const raised: Limb = {
  start: [.99, -.035, .03], forward: [.29, 0, 1], end: [-.957, .27, .11],
  rows: [
    [368, 1092, -287, 59, 57], [394, 1084, -270, 61, 60],
    [409, 1068, -243, 62, 63], [426, 1048, -224, 55, 58],
    [447, 1027, -198, 51, 54], [466, 1001, -171, 47, 52],
    [478, 980, -147, 43, 47], [478, 966, -125, 41, 46],
    [467, 962, -103, 43, 45], [446, 969, -86, 46, 50],
    [419, 986, -77, 50, 49], [391, 1006, -70, 46, 45],
    [365, 1027, -66, 41, 40], [340, 1045, -64, 35, 35],
    [314, 1058, -63, 30, 31], [...upperWrist, 27, 31],
  ],
  sculpt: ([x, y, z], a, i) => {
    const f = Math.max(0, Math.sin(a) + .52 * Math.cos(a)) * (i === 0 ? 1 : i === 1 ? .18 : 0);
    const cap = Math.max(0, Math.cos(a)) ** 6 * ([5, 12, 6][i] ?? 0);
    const round = Math.max(0, -Math.sin(a)) * ([16, 10, 3][i] ?? 0);
    return [x - 21 * f + cap, y - 31 * f + round, z + .28 * cap];
  },
  finish: grip(true),
};

const resting: Limb = {
  start: [-.955, -.16, .31], forward: [.29, 0, 1], end: [.17, -.75, .63],
  rows: [
    [37, 1055, -189, 58, 54], [18, 1036, -170, 57, 56],
    [16, 1008, -139, 55, 54], [16, 982, -114, 48, 52],
    [20, 959, -87, 43, 50], [25, 933, -58, 43, 50], [32, 899, -27, 41, 45],
    [39, 871, 2, 37, 40], [46, 853, 34, 38, 43], [52, 839, 65, 44, 47],
    [56, 828, 96, 48, 49], [59, 818, 133, 45, 46], [62, 805, 169, 41, 42],
    [65, 792, 196, 35, 39], [68, 774, 218, 28, 33], [...lowerWrist, 27, 30],
  ],
  sculpt: ([x, y, z], a, i) => {
    const f = Math.max(0, -.93 * Math.sin(a) + .63 * Math.cos(a)) * (i === 0 ? 1 : i === 1 ? .24 : 0);
    const sweep = bell((i - 3.2) / 3.4) * smooth(86, -58, x);
    return [x + 19 * f + 25 * sweep, y - 29 * f, z];
  },
  finish: grip(false),
};

export function hiawathaBody(out: Out): void {
  const cage = new Cage();
  shoulders(cage, trunk(cage), 13, raised, resting);
  out.part('arms', () => { cage.draw(out, out.far ? 0 : 2); });
}
