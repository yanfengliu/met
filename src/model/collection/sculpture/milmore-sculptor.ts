/** The sculptor seen from behind. His left knee is up on the ledge, the other heel on the foot of the block. */
import type { Row, Stone } from './milmore-stone.js';
import { mix, smooth } from './vec.js';
import type { V3 } from './vec.js';

function back(b: Stone): void {
  const hump = (t: number): number => Math.exp(-t * t);
  // The shirt twists towards the striking arm. The shoulder blades cross it
  // obliquely and the fabric is gathered at the belt on his right.
  const shoulder = (y: number): Row => {
    const nape = hump((y - 262) / 38);
    const waist = smooth(374, 471, y);
    const centre = 1063 - .412 * (y - 311) + 6 * smooth(448, 503, y);
    const w = 85 - 42 * nape - 17 * hump((y - 279) / 23) - waist * 24;
    const d = 56 - 26.5 * nape - waist * 10;
    const twist = -11 - 28 * smooth(270, 335, y) + 17 * smooth(386, 474, y);
    return [centre, y, 173 + .143 * (y - 293) - 6.5 * nape, w, d, twist];
  };
  const levels = [273, 280, 289, 299, 309, 321, 333, 353, 373, 394, 410, 424, 438, 448, 456, 462, 470, 493];
  b.body(levels.map(shoulder), 17, 56, {
    steps: 3,
    shade: (a, t) => .976 - .027 * Math.max(0, Math.cos(a)) * hump((a - .33) * 4) * Math.sin(Math.PI * t),
    shape: ([x, y, z], a) => {
      const s = Math.sin(a), c = Math.cos(a);
      const body = smooth(292, 332, y) * smooth(468, 406, y);
      const scapula = 6.8 * hump((x - 1017 + .25 * (y - 338)) / 39) * hump((y - 338) / 46)
        + 8.3 * hump((x - 1104 + .53 * (y - 361)) / 46) * hump((y - 365) / 62);
      const spine = 3.2 * hump((x - 1079 + .32 * (y - 358)) / 13);
      const flank = 3.3 * Math.cos(4.4 * a - .004 * (y - 409));
      const pull = 2.6 * Math.sin(9.7 * a - .023 * y + 1.1 * Math.cos(4 * a)) * smooth(320, 442, y);
      const seam = y - 455 - 10 * s + 5 * Math.cos(a * 2);
      const gather = smooth(401, 456, y) * smooth(479, 453, y);
      const fold = Math.sin(.31 * seam + 5 * Math.sin(a + 1.1)) * smooth(-.78, .39, s);
      const binding = hump(seam / 5);
      const wrap = gather * (3.8 * fold + 5.4 * binding);
      return [x + s * wrap, y, z + c * (body * (scapula + flank - spine) + pull + wrap)];
    },
  });
  // The armhole turns under the deltoid before the shirt gathers around the waist.
  b.body([[991, 439, 199, 42, 26, -18], [1000, 451, 199, 57, 49, -24], [1012, 463, 194, 69, 53, -29],
    [1009, 475, 198, 63, 61, -27], [1004, 484, 197, 61, 57, -22], [1001, 500, 192, 63, 53, -21]],
  15, 35, { shade: .934, shape: ([x, y, z], a, t) => [x, y, z + Math.cos(a) * (2.3 * Math.sin(8 * t + 2 * a) + 1.7 * Math.sin(14 * t - 2 * a))] });
  // The two tails part at the belt. They turn towards the eye as they spill over the hips.
  b.body([[993, 475, 222, 39, 26, -9], [985, 491, 230, 50, 38, -8],
    [977, 510, 238, 61, 45, -7], [974, 524, 242, 68, 48, -6], [970, 536, 245, 72, 47, -4],
    [963, 545, 243, 68, 43], [942, 554, 233, 49, 37], [912, 562, 230, 21, 23], [899, 569, 225, 6, 11]],
  14, 39, {
    shade: .97, polish: 1, steps: 3,
    shape: ([x, y, z], a, t) => {
      const h = y - 7 * Math.sin(a) * smooth(0, .47, t) * smooth(.95, .66, t);
      const d = 1033 - x;
      const turn = h - 480 - .12 * d - .0037 * d * d;
      const crease = 7.2 * hump(turn / 8.6) - 5.7 * hump((turn - 10) / 6);
      const swell = 3.7 * Math.sin(a * 4 + 5 * t) + crease;
      return [x, h, z + Math.cos(a) * swell * smooth(.01, .31, t) * smooth(1, .71, t)];
    },
  });
  const tail = (z: number) => (u: number, v: number): V3 => {
    const h = Math.sin(Math.PI * u);
    return [mix(1026 + 39 * u, 1051 + 57 * u, v) + 6 * Math.sin(16 * v) * (1 - u) ** 2 * v,
      mix(469 - 4 * u, 545 - 9 * h + 6 * u, v), z - 31 * u - (24 + 9 * u) * smooth(.31, 0, v) + 16 * v + 7 * Math.sin(9 * u - v * 5) * v + 6 * Math.exp(-(((u - .12) / .13) ** 2))];
  };
  b.panel(b.far ? 6 : 16, b.far ? 5 : 17, tail(252), tail(239), .97, { polish: 1 });
  if (b.far) return;
  b.body([[1077, 274, 163, 30, 27, -3], [1076, 278, 166, 37, 31, -7],
    [1073, 283, 168, 40, 34, -11], [1071, 290, 165, 39, 32, -13]],
  9, 32, { shade: .963, shape: ([x, y, z], a, t) => [x, y + 6 * Math.sin(a), z + 1.7 * Math.cos(5 * a + 6 * t)] });
}
function legs(b: Stone): void {
  b.body([[1007, 466, 193, 45, 42], [1001, 491, 193, 68, 65],
    [993, 532, 200, 94, 74, -13], [990, 557, 196, 100, 72, -17],
    [992, 577, 192, 88, 62, -18], [982, 603, 192, 51, 43, -20]], 16, 32, {
    shade: .955, shape: ([x, y, z], a, t) => [x, y - Math.sin(a) * Math.sin(t * Math.PI) * 9,
      z + Math.cos(a) * (4 * Math.sin(5 * a + t) - 9 * Math.exp(-((Math.sin(a) - .39) ** 2) * 64)) * t],
  });
  // Weight-bearing leg. Calf fuller on its outside, with a crease behind the straight knee.
  b.body([[1036, 540, 167, 36, 33, -8], [1038, 562, 169, 47, 49, -12], [1047, 592, 177, 44, 47, -9],
    [1060, 645, 190, 35, 40, -9], [1069, 688, 199, 29, 31, -5], [1076, 710, 204, 28, 30],
    [1086, 738, 211, 26, 24], [1093, 770, 227, 28, 29], [1097, 796, 241, 26, 30],
    [1100, 836, 255, 20, 21], [1099, 867, 264, 17, 19], [1098, 884, 266, 18, 20, 3],
    [1098, 894, 264, 19, 21, 6], [1095, 902, 256, 21, 24, 17],
    [1088, 911, 243, 30, 26, 31], [1084, 918, 237, 36, 28, 42], [1085, 927, 237, 37, 29, 43],
    [1086, 932, 238, 37, 27, 42]], 12, 28, {
    shade: .967, polish: 1,
    shape: ([x, y, z], a, t) => {
      const heel = smooth(897, 925, y) * ((z - 238) * .059 - 2.1);
      const knee = Math.exp(-(((y - 731) / 28) ** 2));
      const tendon = 2.6 * Math.sin(3 * a + 3.7 * t) * Math.sin(Math.PI * t);
      return [x, y + heel, z + Math.cos(a) * (tendon + 1.6 * Math.sin(.23 * y + a) * knee)];
    },
  });
  // The toe turns away into the block. The sole meets the flat step.
  b.body([[1085, 926, 239, 37, 27, 42], [1086, 929, 238, 39, 29, 43], [1086, 935, 238, 39, 29, 43]],
  12, 26, { shade: .919, shape: ([x, y, z]) => [x, y + (z - 238) * .059 - 2.1, z] });
  // Raised thigh presses down on the ledge, with the lower leg foreshortened in front of it.
  b.body([[972, 511, 210, 32, 32], [961, 543, 219, 57, 48],
    [949, 561, 220, 62, 54], [937, 584, 215, 59, 52], [922, 609, 203, 51, 47],
    [906, 639, 187, 44, 43], [895, 659, 178, 43, 39], [885, 673, 174, 38, 39],
    [880, 685, 171, 35, 36], [877, 696, 167, 28, 32], [878, 705, 161, 16, 19]],
  13, 29, {
    shade: .97, steps: 3,
    shape: ([x, y, z], a, t) => {
      const gather = Math.exp(-(((t - .67 + .045 * Math.sin(a)) / .101) ** 2));
      const crease = 4.2 * gather * Math.sin(46 * t + 2 * Math.sin(a));
      return [x, y, z + Math.cos(a) * (2.6 * Math.sin(4 * a + t * 3.1) + crease)];
    },
  });
  b.cut([[854, 686, 163, 12, 14], [870, 685, 169, 22, 28], [884, 683, 177, 28, 32],
    [906, 687, 198, 31, 36], [940, 704, 236, 28, 34], [970, 724, 267, 22, 27],
    [996, 741, 294, 17, 19], [1011, 748, 295, 14, 16]], 11, 24, {
    angle: Math.PI / 2, shade: .966, shape: ([x, y, z], a, t) => [x, y, z + 2.7 * Math.cos(a) * Math.sin(a * 3 - t * 7)],
  });
  // Distinct sole rim, heel, instep and toe box on the lifted slipper.
  b.body([[1021, 724, 296, 4, 7], [1015, 731, 293, 22, 18, 4], [1009, 745, 289, 30, 23, 8],
    [1009, 761, 287, 26, 25, 9], [1011, 780, 293, 19, 23, 9], [1015, 801, 303, 17, 26, 5],
    [1019, 822, 305, 16, 25, 3], [1017, 839, 299, 12, 22], [1016, 845, 298, 5, 11]],
  10, 24, {
    shade: .968, shape: ([x, y, z], a, t) => [x, y, z + 1.8 * Math.cos(a) * Math.cos(5 * a + t * 6)],
  });
  b.body([[1033, 729, 305, 3, 6], [1036, 737, 307, 10, 17, -2],
    [1034, 754, 305, 9, 20, -2], [1025, 778, 308, 7, 19], [1026, 801, 316, 9, 15],
    [1023, 825, 318, 11, 15], [1018, 838, 314, 9, 13], [1017, 844, 302, 4, 7]], 8, 18,
  { shade: .925 });
  trouser(b);
}

function trouser(b: Stone): void {
  // Turned-back cloth below the raised knee. It encloses the shin but the lower folds hang free.
  b.cut([[937, 659, 219, 4, 5], [931, 673, 238, 14, 18], [931, 700, 254, 21, 26],
    [934, 725, 258, 22, 29], [939, 758, 256, 20, 25], [936, 789, 258, 21, 17],
    [934, 805, 266, 15, 13], [925, 811, 273, 4, 6]], 10, 24, {
    steps: 3,
    shape: ([x, y, z], a, t, row) => [x, y, z + Math.min(5.7, row[4] * .34) * Math.cos(a) * Math.sin(6 * a + t * 8) * Math.sin(Math.PI * t)],
  });
  b.cut([[922, 676, 225, 7, 11], [944, 675, 245, 7, 11], [953, 698, 262, 6, 12],
    [953, 718, 269, 5, 17], [951, 741, 264, 3, 7]], 6, 14, { shade: .99 });
  b.cut([[951, 698, 246, 5], [971, 698, 246, 10, 13], [996, 710, 240, 9, 14],
    [1024, 743, 221, 16, 16], [1049, 781, 206, 7, 12], [1051, 797, 209, 3, 5]], 7, 16, { shade: .95 });
  b.body([[980, 695, 230, 8, 9], [1004, 726, 222, 25, 20], [1026, 766, 228, 30, 22],
    [1017, 792, 239, 39, 17], [1008, 802, 241, 28, 13]], 8, 17, { shade: .86 });
  if (b.far) return;
  b.cut([[940, 671, 245, 3], [951, 702, 274, 4, 7], [929, 718, 282, 5, 10], [916, 731, 272, 4, 9],
    [922, 755, 261, 2, 5], [929, 793, 265, 2, 4]], 4, 10, { shade: .98 });
}
export function sculptor(b: Stone): void {
  b.part('back', () => { back(b); });
  b.part('legs', () => { legs(b); });
}
