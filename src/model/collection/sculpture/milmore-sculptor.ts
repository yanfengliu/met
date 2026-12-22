/** The sculptor seen from behind. His left knee is up on the ledge, the other heel on the foot of the block. */
import { station, type Row, type Stone } from './milmore-stone.js';
import { mix, smooth } from './vec.js';
import type { V3 } from './vec.js';

const hump = (t: number): number => Math.exp(-t * t);

function back(b: Stone): void {
  // Through the armhole, two oblique shoulders, ribs and sash. One volume
  // preserves the turn of the ribs under the tightly gathered shirt.
  const torso: Row[] = [
    [1073, 275, 162, 29, 25, -4], [1069, 282, 164, 39, 30, -8],
    [1063, 292, 167, 51, 36, -15], [1060, 301, 169, 61, 39, -20],
    [1061, 311, 171, 68, 41, -25], [1062, 320, 174, 73, 44, -28],
    [1062, 331, 178, 77, 48, -31], [1059, 347, 180, 82, 50, -35],
    [1055, 362, 183, 85, 54, -37], [1048, 380, 186, 85, 55, -39],
    [1035, 398, 190, 80, 56, -38], [1024, 414, 193, 76, 56, -37],
    [1015, 427, 194, 70, 56, -36], [1011, 437, 195, 66, 55, -34],
    [1010, 445, 196, 64, 54, -33], [1009, 452, 197, 64, 53, -31],
    [1009, 459, 198, 67, 54, -28], [1007, 466, 198, 65, 55, -27],
    [1004, 474, 199, 62, 54, -25], [1002, 480, 199, 61, 52, -23],
    [1003, 485, 199, 63, 55, -22], [1001, 491, 199, 64, 55, -20],
    [999, 499, 201, 61, 54, -18], [997, 512, 198, 54, 49, -17],
  ];
  b.body(torso, 25, 67, {
    steps: 3, polish: 1,
    shade: (a, t) => .995 - .026 * Math.max(0, Math.cos(a)) * hump((a - .33) * 4) * Math.sin(Math.PI * t),
    shape: ([x, y, z], a, t) => {
      const s = Math.sin(a), c = Math.cos(a);
      const spine = x - 1096 + .42 * (y - 294);
      const blade = x - 1021 + .21 * (y - 360);
      const shoulder = 8.7 * hump((blade - 5) / 40) * hump((y - 344 - .22 * blade) / 29)
        + 7.7 * hump((spine - 28) / 36) * hump((y - 359) / 56)
        - 5.2 * hump(spine / 11) * hump((y - 352) / 56);
      const rib = (y - 374 - .47 * (x - 995)) / 19;
      const ribcage = (4.9 * hump((rib + .34) / .91) - 2.2 * hump((rib + 1.33) / .63)
        + 2.9 * hump((rib - .83) / .6)) * hump((x - 985) / 30);
      const flank = smooth(307, 356, y) * smooth(454, 406, y)
        * (3.7 * Math.cos(4 * a - .008 * (y - 410)) - 4 * hump((spine + 35) / 12));
      const diagonal = (y - 459 - .31 * (x - 1011)) / 5;
      const pinch = (y - 459 + .013 * (x - 1062) ** 2) / 6;
      const edge = (y - 451 - 11 * s) / 4;
      const sash = (y - 477 + .067 * (1029 - x)) / 4.3;
      const gathering = hump((x - 1042) / 34)
        * (6 * hump(pinch) - 4.3 * hump(pinch + 1.2) + 3.6 * hump(pinch + 2.3))
        + 4.9 * hump(edge) + 4.7 * hump(diagonal) - 3.5 * hump(diagonal + 1.27);
      const belt = 4.7 * hump(sash + .92) - 3.8 * hump(sash - .29)
        + 3.6 * hump(sash - 1.6) - 2.4 * hump((x - 1028) / 3.4) * hump((y - 476) / 11);
      const tuck = 3.5 * hump((spine + 5) / 8.5) * hump((y - 420) / 42)
        + .94 * Math.sin(8 * a - 17 * t) * Math.sin(Math.PI * t);
      const shirt = shoulder + ribcage + flank + tuck;
      const fold = (gathering + belt) * smooth(498, 489, y) * smooth(390, 424, y);
      return [x + s * (.64 * fold + .17 * shirt), y, z + c * (shirt + fold)];
    },
  });
  // Light catches both edges where the collar turns over the shirt.
  b.body([[1077, 275, 163, 28, 24, -2], [1076, 278, 164, 33, 29, -5],
    [1073, 282, 165, 36, 31, -8], [1070, 286, 165, 38, 32, -11],
    [1068, 290, 164, 39, 31, -12]], 12, 32, {
    shade: 1, steps: 3, shape: ([x, y, z], a, t) => [x, y + 6 * Math.sin(a),
      z + 2.3 * Math.cos(3 * a + .6 * t) * Math.sin(Math.PI * t)],
  });
  // Roll the armhole around the raised deltoid. The last few centimetres
  // sink under it, a line still visible from the left of the relief.
  b.cut([[1035, 281, 185, .72, 1.3], [1034, 284, 192, 1.5, 2.6],
    [1032, 291, 202, 1.8, 3], [1028, 300, 212, 1.9, 3],
    [1024, 306, 217, 1.9, 3.2], [1021, 310, 220, 1.9, 3.1],
    [1016, 315, 223, 2, 3.1], [1008, 320, 227, 2.1, 3.3],
    [997, 325, 226, 2.3, 3.8], [990, 328, 222, 2.4, 4.4],
    [985, 330, 214, 2.4, 5.1], [984, 332, 206, 1.4, 3.5]], 6, 13, {
    shade: 1.01, steps: 3, shape: ([x, y, z]) => [x, y, z - 1.4], centre: (x, y, z) => [x, y, z - 1.4],
  });
  tails(b);
}

function tails(b: Stone): void {
  // Station pairs connect the free lower hem to the cloth crossing
  // the waist. The knot lies where the two shorter edges meet.
  const wide: Row[] = [
    [895, 570, 252, 944, 469, 210], [909, 560, 266, 947, 471, 229],
    [928, 551, 274, 952, 473, 242], [940, 544, 279, 960, 474, 251],
    [963, 542, 285, 975, 475, 254], [992, 543, 287, 994, 476, 251],
    [1016, 540, 279, 1011, 476, 242], [1034, 535, 263, 1024, 475, 235],
    [1042, 527, 249, 1029, 475, 231],
  ];
  const narrow: Row[] = [
    [1058, 547, 267, 1028, 472, 235], [1064, 546, 260, 1035, 471, 232],
    [1076, 542, 249, 1045, 471, 223], [1088, 538, 241, 1053, 471, 212],
    // The tail runs down and right from the waist. Carry the last seam
    // outwards too so the strip keeps its width as it turns behind the hip.
    [1096, 539, 230, 1060, 472, 203], [1104, 544, 216, 1064, 473, 188],
    [1108, 549, 202, 1068, 474, 173],
  ];
  const leaf = (right: boolean, rear: boolean) => (u: number, v: number): V3 => {
    const rows = right ? narrow : wide;
    const [x1, y1, z1, x0, y0, z0] = station(rows, u * (rows.length - 1));
    const s = Math.sin(Math.PI * v);
    const curl = (9 * hump((v - .42) / .124) - 5 * hump((v - .57) / .092) + 6.2 * hump((v - .72) / .12)) * (1 - u) ** 3;
    const x = mix(x0, x1, v) + (right ? curl : 6 * Math.sin(2 * Math.PI * v - 1.5) * (u - .5) * s);
    const y = mix(y0, y1, v);
    const z = mix(z0, z1, v);
    const seam = (y - 482 - .09 * (1028 - x) - .0039 * (1028 - x) ** 2) / 9.5;
    const pleat = 5.3 * hump(seam) - 6.2 * hump(seam - 1.1) + 3 * hump((seam - 2) / 2);
    const returnEdge = Math.sin(12 * u - v * 5) * (1 - .53 * u);
    const turn = right ? -.52 * curl + returnEdge * 7 * v + 17.3 * s : pleat + 2 * returnEdge * s + 14 * s;
    const lip = 2.1 * hump((v - .92) / .077) - 1.4 * hump((v - .814) / .076);
    return [x, y, z + turn + lip - (rear ? 8.4 : 0)];
  };
  const join = { polish: 1, roll: [0, -.005, .002] } as const;
  b.panel(b.far ? 11 : 30, b.far ? 8 : 23, leaf(false, false), leaf(false, true), .989, join);
  b.panel(b.far ? 8 : 21, b.far ? 7 : 22, leaf(true, false), leaf(true, true), .995, join);
}
/** The farther leg bears his weight. The heel is nearest us and the
 * foot turns away from the viewer towards the centre of the ledge. */
function planted(b: Stone): void {
  const shoe: Row[] = [
    [1036, 538, 166, 36, 31, -8], [1041, 558, 169, 43, 45, -12],
    [1046, 578, 172, 44, 48, -12], [1047, 594, 177, 43, 47, -10],
    [1055, 626, 184, 37, 42, -9], [1061, 655, 194, 33, 37, -8],
    [1068, 689, 199, 29, 31, -5], [1075, 709, 204, 28, 29, -4],
    [1081, 725, 210, 27, 26, -2], [1086, 738, 215, 26, 24],
    [1091, 752, 222, 27, 25], [1094, 771, 230, 28, 29],
    [1096, 795, 241, 26, 30], [1099, 818, 248, 23, 25],
    [1100, 843, 257, 20, 21], [1099, 867, 264, 17, 18],
    [1098, 881, 265, 18, 20, 2], [1098, 888, 265, 18.6, 21, 4],
    [1098, 894, 263, 19, 21, 6], [1097, 899, 260, 20, 22, 12],
    [1095, 903, 255, 21, 23, 17], [1093, 907, 250, 23, 26, 24],
    [1091, 910, 246, 26, 27.5, 29],
    [1087, 915, 240, 32, 29, 39], [1085, 920, 235, 36, 29, 43],
    [1085, 925, 232, 38, 29, 46], [1086, 929, 233, 39, 29, 46],
    [1086, 932, 234, 39, 28, 46], [1085, 934, 234, 38, 26, 45],
    [1085, 936, 234, 35, 24, 43],
  ];
  b.body(shoe, 16, 41, {
    steps: 2, shade: (a, t) => .99 - .036 * smooth(.91, 1, t) + .009 * Math.sin(5 * a), polish: 1,
    shape: ([x, y, z], a, t) => {
      const c = Math.cos(a), s = Math.sin(a);
      const knee = hump((y - 733) / 22);
      const tendon = 2.2 * Math.sin(3 * a + 3.7 * t) * Math.sin(Math.PI * t);
      const calf = 1.9 * Math.cos(3 * a + .25) * hump((y - 785) / 46);
      const gather = 1.76 * Math.sin(.54 * y + 4 * a) * knee * smooth(.31, -.69, s)
        - 2.7 * hump((y - 586 + .19 * (x - 1060)) / 5.4);
      const crease = y - 903 - s * 4 + 1.6 * Math.cos(2 * a);
      const ankle = (.63 * Math.sin(.51 * crease) + .58 * Math.sin(.32 * crease + 2 * a)) * hump(crease / 13);
      const instep = .9 * hump((x - 1088) / 12) * hump((y - 916) / 9)
        - .83 * hump((y - 918 + .1 * (x - 1090)) / 1.8);
      const edge = -1.1 * hump((y - 928.4 - 1.8 * Math.cos(3 * a)) / 1.21);
      const spread = ankle + edge + calf;
      const d = z + c * (tendon + gather + instep + spread);
      // The foot rail is level in metres. Its image in DT96 rises towards the back.
      const rise = smooth(885, 921, y) * (d - 255) * .0593;
      return [x + s * (spread + .33 * tendon), y + rise, d];
    },
  });
}

/** The bent knee carries the same smooth plane from the thigh onto
 * the upper shin. Recess either section as it turns under the other. */
function knee(x: number, y: number, z: number, front: number, shin: boolean): number {
  if (x < 858 || x > 921 || y < 660 || y > 713 || front <= .26) return z;
  const line = x - 887 + .58 * (y - 690);
  const u = x - 890, v = y - 686 - .315 * u;
  const joint = 218 + .525 * u + .0027 * u * u - .017 * v * v
    - 1.25 * hump((line + 7) / 3.6) + (shin ? .076 : -.076) * line;
  const amount = smooth(660, 677, y) * smooth(713, 702, y)
    * smooth(858, 873, x) * smooth(921, 905, x) * smooth(.26, .73, front);
  return mix(z, joint, amount);
}

/** A continuous line from the belt to the bent thigh at the centre
 * of the composition. His knee rests on the moulding of the panel. */
function raised(b: Stone): void {
  b.body([[1001, 478, 193, 55, 42, -16], [1001, 493, 195, 63, 52, -16],
    [999, 514, 197, 78, 59, -17], [997, 535, 198, 89, 67, -17],
    [993, 552, 197, 96, 71, -19], [987, 568, 197, 100, 69, -20],
    [961, 583, 202, 86, 65, -17], [939, 600, 208, 71, 57, -15],
    [925, 618, 206, 62, 52, -12], [910, 639, 192, 53, 46, -8],
    [902, 651, 181, 50, 43, -5], [897, 661, 177, 48, 42],
    [891, 667, 176, 44, 39, 3], [888, 674, 177, 43, 38, 6],
    [886, 682, 178, 42, 37, 8], [885, 692, 176, 38, 35, 8],
    [885, 701, 174, 32, 30, 8], [889, 707, 177, 25, 24, 10],
    [893, 711, 178, 12, 14, 7]], 20, 43, {
    shade: .99, polish: 1, steps: 3,
    shape: ([x, y, z], a, t) => {
      const s = Math.sin(a), c = Math.cos(a);
      const fold = y - 668 + .18 * (x - 878);
      const tuck = (4.9 * hump((fold - 4) / 6) - 4.8 * hump(fold / 3.4)
        + 1.5 * Math.sin(.4 * fold + 2 * a)) * hump((y - 667) / 13);
      const side = y - 577 - .37 * (x - 927);
      const turn = (4.4 * hump((side - 3) / 11) - 2.2 * hump((side + 7) / 5))
        * hump((x - 942) / 47);
      const grain = 1.83 * Math.sin(4 * a + 3.1 * t) - 1.7 * Math.cos(2 * a - 8 * t);
      const shape = (grain + turn + tuck) * Math.sin(Math.PI * t);
      return [x + .52 * s * shape, y, knee(x, y, z + c * shape, c, false)];
    },
  });
}

/** From knee to toe, the two measured edges bend by different amounts
 * as the foreshortened shin opens into the long sole of the slipper.
 * At each pair of points the last three values are depth, half the
 * thickness of the leg and the cant of its cross section. */
function liftedShoe(b: Stone): void {
  const edges = [
    [862, 696, 864, 674, 169, 18, -7], [875, 705, 877, 661, 172, 30, -9],
    [890, 712, 896, 657, 186, 34, -10], [909, 718, 916, 659, 204, 36, -11],
    [927, 725, 938, 669, 229, 33, -9], [940, 729, 955, 681, 248, 31, -4],
    [949, 734, 972, 692, 264, 27, -1], [958, 738, 984, 703, 275, 23, 1],
    [966, 742, 1000, 714, 282, 22, 5], [974, 749, 1015, 721, 286, 22, 7],
    [982, 758, 1027, 724, 289, 22, 8], [990, 770, 1036, 725, 292, 21, 9],
    [995, 783, 1043, 728, 294, 21, 9], [998, 794, 1048, 735, 295, 21, 10],
    [1001, 805, 1048, 746, 296, 23, 8], [1001, 812, 1043, 756, 297, 24, 6],
    [1001, 817, 1038, 766, 298, 25, 4], [1002, 821, 1037, 779, 300, 26, 2],
    [1004, 826, 1038, 794, 302, 27, 2], [1006, 832, 1039, 811, 301, 25, 0],
    [1007, 838, 1035, 822, 300, 23, 0], [1010, 843, 1029, 835, 299, 18, 0],
    [1013, 845, 1024, 842, 298, 12, 0], [1015, 845.5, 1021, 845, 298, 6, 0],
  ] as const;
  const rows: Row[] = edges.map(([x, y, u, v, d, depth, turn]) =>
    [.5 * (x + u), .5 * (y + v), d, .5 * (u - x), depth, turn]);
  const tilt: Row[] = edges.map(([, y, , v]) => [.5 * (v - y), 0, 0, 1]);
  const n = b.far ? 1 : 3;
  const dy = Array.from({ length: n * (rows.length - 1) + 1 }, (_, j) => station(tilt, j / n)[0]);
  b.body(rows, 20, 53, {
    shade: (a, t) => .992 - .047 * hump((Math.sin(a) - .69 + t) / .24),
    polish: 1, steps: n,
    shape: ([x, level, z], a, t) => {
      const c = Math.cos(a), s = Math.sin(a);
      const y = level + s * (dy[Math.round(t * (dy.length - 1))] ?? 0);
      const u = (x - 1035 + .32 * (y - 728)) / 5.2;
      const open = smooth(719, 733, y) * smooth(844, 830, y);
      const bevel = (4.3 * hump(u) - 2 * hump((u + .93) / .61)) * open;
      const crease = hump((y - 733 - 3 * s) / 2.3) * hump((x - 1026) / 23);
      const sole = smooth(0, 1, u) * open;
      const arch = 4.8 * hump((x - 1006) / 13) * hump((y - 767) / 19);
      const roll = 1.81 * Math.sin(3 * a + 11 * t) * Math.sin(Math.PI * t) + 2.1 * sole;
      return [x, y, knee(x, y, z + c * (bevel - arch - 1.34 * crease + roll), c, true)];
    },
  });
}
function trouser(b: Stone): void {
  // The turn at the knee drops in a loose S. Its front corner folds back
  // over a hollow, the shin visible beyond the lip from the right.
  const falls: Row[] = [
    [924, 652, 201, 15, 8, 3], [918, 660, 210, 25, 13, 9],
    [920, 668, 224, 26, 18, 11], [919, 679, 238, 31, 20, 12],
    [916, 696, 249, 39, 21, 13], [914, 707, 256, 42, 21, 12],
    [912, 714, 261, 42, 23, 12], [911, 719, 263, 46, 22, 11],
    [910, 727, 264, 52, 20, 10], [910, 743, 262, 50, 19, 10],
    [913, 758, 261, 45, 19, 11], [918, 774, 260, 38, 17, 11],
    [922, 784, 260, 37, 15, 9], [919, 792, 262, 40, 15, 9],
    [918, 800, 265, 30, 12, 9], [920, 808, 268, 18, 8, 6], [924, 811, 270, 7, 3, 2],
  ];
  const fall = (rear: boolean) => (u: number, v: number): V3 => {
    const [left, level, z, width, shift, bow] = station(falls, v * (falls.length - 1));
    const x = left + width * u;
    const y = level + (1 - 2 * u) * 5.6 * hump((level - 716) / 19);
    const s = Math.sin(Math.PI * u);
    const hem = y - 718 + .41 * (x - 926);
    const turn = 5.8 * hump((hem + 3) / 5) - 8.6 * hump((hem - 4) / 5.4);
    const crease = Math.sin(10 * u - 2.2 * v) + .43 * Math.sin(18 * u + 8 * v);
    const lip = (5.7 * hump((u - .87) / .18) - 5.9 * hump((u - .64) / .15)) * hump((y - 688) / 22);
    const corner = (4.6 * Math.cos(9 * u + .19 * y) + 2.2 * crease) * hump((y - 793) / 12);
    const taper = smooth(811, 794, y);
    const front = z + u * shift + s * bow + lip + turn + (4.6 * crease * smooth(713, 747, y) + corner) * taper;
    return [x, y, front - (rear ? 7 + 13 * hump((y - 682) / 26) + 19 * s * taper : 0)];
  };
  b.panel(b.far ? 8 : 21, b.far ? 16 : 38, fall(false), fall(true), .985, { polish: 1 });
  // Lower half of the return hangs behind the lifted foot. Its far
  // edge curves around the lobe visible next to the other calf.
  b.body([[934, 661, 205, 7, 7], [948, 672, 219, 12, 14], [955, 682, 234, 18, 21],
    [964, 694, 246, 25, 29, -6], [979, 704, 252, 26, 34, -9],
    [985, 714, 245, 27, 36, -22], [1002, 724, 230, 31, 32, -20],
    [1021, 746, 220, 31, 24], [1022, 767, 223, 37, 19], [1016, 786, 229, 42, 18],
    [1015, 799, 229, 30, 14], [1015, 802, 231, 16, 10]], 10, 26, {
    shade: .965, steps: 2, polish: 1,
    shape: ([x, y, z], a) => {
      const q = (y - 768 - .79 * (x - 1038)) / 11;
      const fold = -10.7 * hump(q) + 6.8 * hump(q + 1.7) + 4.6 * hump(q - 1.4);
      return [x, y, z + Math.cos(a) * fold * hump((y - 776) / 26)];
    },
  });
}

function legs(b: Stone): void {
  planted(b);
  raised(b);
  liftedShoe(b);
  trouser(b);
}
export function sculptor(b: Stone): void {
  b.part('back', () => { back(b); });
  b.part('legs', () => { legs(b); });
}
