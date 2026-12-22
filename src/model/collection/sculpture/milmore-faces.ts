/** The two profile lines measured in DT96. Narrow the spacing of the rings at the lips and
 * nose, and of the meridians across the face. Yeo's angle from the right shows both cheeks. */
import { station } from './milmore-stone.js';
import type { Row, Section, Stone } from './milmore-stone.js';
import { smooth } from './vec.js';
import type { V3 } from './vec.js';

/** Each vertical station of the face before its head turns, in the plane of the ear.
 * Rows give height from the ear, the back of the jaw or skull, the front and the half breadth.
 * The cheek and chin keep bending independently of the finer cuts for the features. */
const SKULL: Row[] = [
  [-62, -14, 14, 11], [-56, -26, 31, 27], [-45, -36, 44, 35],
  [-35, -40, 50, 37], [-24, -41, 51, 38], [-13, -37, 49, 37],
  [-3, -31, 48, 36], [6, -22, 48, 35], [13, -14, 47.8, 33],
  [21, -5, 47, 30], [28, 5, 45.5, 26], [35, 18, 46.5, 21], [40, 31, 44, 13], [42, 36, 42, 7],
];

const levels = [-62, -56, -45, -35, -29, -23, -18, -14, -10, -6, -1, 3, 6, 9, 12,
  15, 17, 19, 20, 22, 24, 27, 31, 35, 39, 42];
function stationAt(v: number): Row {
  const j = SKULL.findIndex(([y]) => y >= v);
  const a = SKULL[j - 1]?.[0] ?? -62, h = SKULL[j]?.[0] ?? 42;
  const [, back, front, d] = station(SKULL, j > 0 ? j - 1 + (v - a) / (h - a) : 0);
  return [(front + back) / 2, v, 0, (front - back) / 2, d];
}
const face = levels.map(stationAt);
const closeFace = [...levels, -16, -13, -12, -11, -8, 2, 5, 8].sort((a, b) => a - b).map(stationAt);
const ridge = (x: number): number => Math.exp(-x * x);

/** Left and right are mirrored about the profile meridian. Each head has its own inclination.
 * The angel's lids close and her features recede in the shade at the back of the hood. */
function profile(b: Stone, angel: boolean): void {
  const sign = angel ? 1 : -1;
  const turn = (angel ? 24 : 17) * Math.PI / 180;
  const c = Math.cos(turn), s = Math.sin(turn);
  const size = angel ? 1.035 : 1;
  const origin: V3 = angel ? [498, 151, 202] : [1081, 240, 166];
  const centre = (x: number, y: number, z: number): V3 => {
    if (angel) y += 27 * smooth(-21, -68, y);
    return [
      origin[0] + size * (c * x * sign - s * y), origin[1] + size * (s * x * sign + c * y), origin[2] + z,
    ];
  };
  const surface = (_p: V3, a: number, _t: number, row: Section): V3 => {
    const [x, y, , w, d] = row;
    const angle = a - sign * Math.PI / 2;
    const alpha = angle - .47 * Math.sin(angle);
    const f = Math.cos(alpha), lateral = -sign * d * Math.sin(alpha);
    const u = Math.abs(lateral);
    if (f <= 0) return centre(x + f * w, y, lateral);
    const v = y + 12 + .08 * (u - 13);
    // The plane of the eye recedes behind the brow. One lid covers the upper part of the globe.
    const orbit = ridge((u - 15) / 10.5);
    const lid = ridge((u - 15) / 7.4);
    const orbital = (3.9 * ridge((v + 10) / 4.7) - 7.8 * ridge(v / 8.8)) * orbit;
    const arch = ((u - 15) / 8.1) ** 2;
    const globe = 4.5 * ridge((v - .4) / 3.6) + 2.1 * ridge((v + 1.35 - 1.6 * arch) / 1.15)
      - 1.9 * ridge((v + 3.3 - 1.6 * arch) / 1.2) + 1.4 * ridge((v - 2.8 + .75 * arch) / 1.1);
    const cheek = 3.9 * ridge((v - 10) / 8) * ridge((u - 22) / 10) + 1.3 * ridge((v - 17) / 10) * ridge((u - 14) / 12);
    // Bridge, tip, nostrils and the shallow hollow below the septum.
    const q = y - 4;
    const bridge = (angel ? 13.7 : 14.7) * ridge(u / (5.3 + 1.84 * ridge(q / 4))) * smooth(-26, 4, y) * smooth(11, 4, y);
    const nostril = ridge((u - 6) / 3.55) * (5.45 * ridge((q - 2) / 3.4) - 2.4 * ridge((q - 4.4) / 1.3));
    const philtrum = .88 * ridge((u - 2.8) / 1.6) * ridge((q - 9.5) / 3.4);
    // The lower lip catches a little light above the chin.
    const corner = y - 19.2 - .06 * u - .58 * ridge(u / 2);
    const mouth = (1.7 + 2.7 * ridge((corner + 2.1) / 2.1) + 2.5 * ridge((corner - 2.3) / 1.9)
      - 1.35 * ridge(corner / .94) - .93 * ridge((corner - 5.8) / 1.9)) * ridge(u / 11.8) * ridge(corner / 13);
    const detail = orbital + lid * globe + cheek + bridge + nostril + philtrum + mouth;
    return centre(x + w * f + detail * smooth(0, .59, f), y, lateral - (angel ? .09 : .025) * w * f);
  };
  const rows = b.far ? face : closeFace;
  const n = (rows.length - 1) * (b.far ? 1 : 2);
  const sections = Array.from({ length: n + 1 }, (_, j) => station(rows, j * (rows.length - 1) / n));
  b.body(rows, 20, angel ? 56 : 64, {
    steps: 2, shape: surface, centre, shade: (angle, t) => {
      const [, y, , , d] = sections[Math.round(n * t)] ?? station(rows, t * (rows.length - 1));
      const a = angle - sign * Math.PI / 2;
      const f = a - .47 * Math.sin(a);
      const cover = angel ? .79 + .2 * smooth(-41, -5, y) : .984;
      if (Math.cos(f) <= 0) return cover;
      const u = Math.abs(d * Math.sin(f));
      const orbit = (u - 15) / 8.6;
      const v = y + 12 + .08 * (u - 13);
      const eye = .13 * ridge(v / 6.9) + .24 * ridge((v + 3 - 1.6 * orbit * orbit) / 1.27)
        + .22 * ridge((v + (angel ? -1.6 : .42) - .8 * orbit * orbit) / 1.19);
      const nostril = ridge((u - 6) / 3.4) * ridge((y - 8.28) / 1.37);
      const mouth = ridge(u / 11.9) * ridge((y - 19.47 - .06 * u) / 1.26);
      return cover - eye * ridge(orbit) - .28 * nostril - .235 * mouth;
    },
  });
}

function ears(b: Stone, x: number, y: number, z: number, tilt: number): void {
  for (const side of [-1, 1]) {
    // The helix turns under at the lobe, framing the recessed concha.
    const concha = (a: number, t: number): number => {
      const u = Math.sin(a);
      const r = ((u + .12) / .59) ** 2 + ((t - .49) / .255) ** 2;
      return Math.max(0, Math.cos(a) * side) * (Math.exp(-r) + .36 * Math.exp(-2 * r));
    };
    b.body([[x - tilt, y - 13, z + side * 32, 2, 2], [x - tilt, y - 10, z + side * 34, 6, 5],
      [x, y - 3, z + side * 34, 9.2, 8], [x, y + 5, z + side * 33, 8, 7],
      [x + tilt, y + 10, z + side * 32, 6.5, 6], [x + tilt, y + 12, z + side * 32, 2, 2]],
    7, 21, {
      steps: 3, shade: (a, t) => .965 - .225 * concha(a, t),
      shape: ([u, v, r], a, t) => [u, v, r - 5.5 * concha(a, t) * side],
    });
  }
}
function curls(b: Stone): void {
  b.body([[1087, 159, 164, 11, 9], [1083, 163, 164, 27, 29], [1085, 172, 164, 38, 38],
    [1093, 188, 164, 43, 45], [1103, 202, 164, 39, 43], [1105, 223, 164, 36, 41],
    [1116, 243, 164, 22, 32], [1114, 258, 164, 12, 24], [1113, 267, 164, 6, 14]], 14, 42,
  { shade: .94, steps: 3, shape: ([x, y, z], a, t) => {
    const k = (1.2 + .8 * Math.sin(Math.PI * t)) * (Math.sin(9 * a - 7 * t + .8 * Math.sin(16 * t + a)) + .52 * Math.cos(14 * a + t * 23));
    return [x + Math.sin(a) * k, y, z + Math.cos(a) * k];
  } });
  // The swept forelock and the smaller return over the brow.
  b.cut([[1098, 166, 171, 3], [1081, 164, 176, 7.5, 13], [1065, 165, 178, 9.3, 16],
    [1054, 169, 173, 12, 16], [1047, 173, 168, 8.6, 11], [1043, 174, 165, 2, 5]], 7, 16, { angle: -Math.PI / 2 });
  for (const s of [-1, 1]) {
    const lock = (coords: readonly Row[], far = 6): void => {
      b.cut(coords.map(([x, y, z, w, d]) => [x, y, 164 + z * s, w, d ?? w]), far, 12, {
        shade: .958,
        shape: ([x, y, z], a, t, row) => [x, y, z + Math.cos(a) * Math.min(1.1, .3 * row[4]) * Math.sin(3 * a + 5 * t)],
      });
    };
    lock([[1098, 169, 20, 4], [1084, 169, 26, 6, 9], [1067, 171, 28, 8, 10],
      [1061, 177, 30, 8], [1060, 185, 31, 4]]);
    lock([[1062, 172, 30, 3], [1072, 180, 31, 7, 9], [1083, 187, 35, 7, 12],
      [1085, 200, 38, 7, 11], [1095, 214, 38, 5, 8], [1103, 217, 34, 2]]);
    lock([[1071, 191, 32, 2], [1078, 207, 37, 7], [1081, 218, 39, 8, 9],
      [1087, 226, 39, 7, 8], [1095, 230, 37, 2]]);
    lock([[1097, 216, 38, 3], [1095, 229, 39, 6], [1097, 243, 36, 7], [1107, 249, 30, 4]]);
    lock([[1099, 240, 30, 4], [1105, 251, 28, 8, 10], [1113, 260, 23, 8], [1120, 266, 18, 4]]);
    if (b.far) continue;
    lock([[1081, 188, 39, 1.6], [1089, 193, 41, 3], [1091, 207, 43, 3], [1099, 215, 43, 2.2], [1106, 213, 42, 1]]);
    lock([[1095, 177, 33, 1], [1112, 185, 36, 5], [1124, 201, 33, 6], [1127, 216, 32, 4], [1130, 222, 27, 1]]);
    lock([[1117, 200, 37, 3], [1111, 208, 39, 5], [1114, 217, 39, 4], [1112, 227, 37, 1]]);
    lock([[1063, 173, 37, 1.3], [1066, 179, 37, 3], [1074, 184, 39, 3.6], [1079, 201, 43, 1.4]]);
    lock([[1091, 230, 41, 2], [1098, 235, 42, 3], [1104, 244, 38, 4], [1112, 249, 36, 1]]);
    lock([[1108, 244, 29, 1], [1119, 252, 26, 5], [1123, 259, 24, 3], [1121, 265, 19, 1]]);
  }
}

export function faces(b: Stone): void {
  b.part('angelFace', () => {
    b.body([[491, 135, 195, 16, 20], [486, 157, 195, 32, 32],
      [479, 179, 195, 32, 32], [466, 204, 191, 32, 32],
      [460, 222, 184, 41, 37], [462, 236, 181, 52, 43], [464, 247, 181, 48, 42]],
    12, 24, { shade: .942 });
    profile(b, true);
    if (!b.far) ears(b, 497, 151, 202, 5);
  });
  b.part('sculptorFace', () => {
    b.body([[1083, 217, 166, 20, 21], [1084, 238, 166, 30, 29],
      [1081, 254, 164, 32, 29], [1082, 272, 164, 30, 28],
      [1076, 289, 164, 38, 32, -10], [1074, 306, 166, 43, 32, -11]],
    12, 24, { shade: .96 });
    profile(b, false);
    ears(b, 1080, 242, 166, -3.8);
    curls(b);
  });
}
