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
  [-3, -31, 48, 36], [6, -23, 48, 35], [13, -15, 47.8, 33.5],
  [21, -6, 47, 31], [28, 3, 45.5, 27.5], [35, 12, 46.5, 23],
  [39, 23, 45.7, 17], [41, 31, 43.7, 11], [42, 36, 41, 5], [42.3, 37, 39, 2],
];

const levels = [-62, -56, -45, -35, -29, -23, -18, -14, -10, -6, -1, 3, 6, 9, 12,
  15, 17, 19, 20, 22, 24, 27, 31, 35, 39, 41, 42.3];
function stationAt(v: number): Row {
  const j = SKULL.findIndex(([y]) => y >= v);
  const a = SKULL[j - 1]?.[0] ?? -62, h = SKULL[j]?.[0] ?? 42;
  const [, back, front, d] = station(SKULL, j > 0 ? j - 1 + (v - a) / (h - a) : 0);
  return [(front + back) / 2, v, 0, (front - back) / 2, d];
}
const face = levels.map(stationAt);
const closeFace = [...levels, -16, -13, -12, -11, -9, -8, 2, 5, 7, 8, 10, 18, 21].sort((a, b) => a - b).map(stationAt);
const ridge = (x: number): number => Math.exp(-x * x);

/** Left and right are mirrored about the profile meridian. Each head has its own inclination.
 * The angel's lids close and her features recede in the shade at the back of the hood. */
function profile(b: Stone, angel: boolean): void {
  const sign = angel ? 1 : -1;
  const turn = (angel ? 24 : 17) * Math.PI / 180;
  const c = Math.cos(turn), s = Math.sin(turn);
  const size = angel ? 1.035 : 1;
  const origin: V3 = angel ? [500, 152, 207] : [1081, 240, 166];
  const centre = (x: number, y: number, z: number): V3 => {
    if (angel) y += 27 * smooth(-21, -68, y);
    return [
      origin[0] + size * (c * x * sign - s * y), origin[1] + size * (s * x * sign + c * y), origin[2] + z,
    ];
  };
  const surface = (_p: V3, a: number, _t: number, row: Section): V3 => {
    const [x, y, , w, d] = row;
    const angle = a - sign * Math.PI / 2;
    const alpha = angle - .52 * Math.sin(angle);
    const f = Math.cos(alpha), lateral = -sign * d * Math.sin(alpha);
    const u = Math.abs(lateral);
    if (f <= 0) return centre(x + f * w, y, lateral);
    const v = y + 12 + .08 * (u - 13);
    // The plane of the eye recedes behind the brow. One lid covers the upper part of the globe.
    const orbit = ridge((u - 15) / 10.5);
    const lid = ridge((u - 15) / 7.4);
    const brow = v + 10 + .8 * ridge((u - 13) / 6);
    const orbital = ((angel ? 3.1 : 4.9) * ridge(brow / 5.2) - (angel ? 6.8 : 8.1) * ridge(v / 8.8)) * orbit;
    const arch = ((u - 15) / 8.1) ** 2;
    const globe = angel ? 3.5 * ridge(v / 3.7) + 1.6 * ridge((v - .45 + 1.6 * arch) / 1.8)
      - 1.3 * ridge((v - 1.96 + 1.37 * arch) / .89)
      : 5.8 * ridge((v - .45) / 4.5) + 2.4 * ridge((v + 2.1 - 1.6 * arch) / 1.1)
        - 2.1 * ridge((v + 4.5 - 1.6 * arch) / 1.21) + 1.32 * ridge((v - 3.4 + .75 * arch) / 1.24);
    const cheek = 4.4 * ridge((v - 10) / 8) * ridge((u - 22) / 10) + 1.3 * ridge((v - 17) / 10) * ridge((u - 14) / 12);
    // Bridge, tip, nostrils and the shallow hollow below the septum.
    const q = y - 4;
    const bridge = (angel ? 12.7 : 13.5) * ridge(u / (5.7 + 1.6 * ridge(q / 4)))
      * smooth(-25, 1, y) * smooth(11, 2, y) + 1.13 * ridge(u / 4.5) * ridge(q / 4);
    const root = (1.9 * ridge((y + 24) / 4) - .83 * ridge((y + 18) / 4)) * ridge(u / 8.6);
    const nostril = ridge((u - 6.3) / 3.2) * (5.47 * ridge((q - 1.5) / 3.6) - 2.66 * ridge((q - 4.3) / 1.36));
    const philtrum = 1.07 * ridge((u - 2.8) / 1.7) * ridge((q - 9.5) / 3.4);
    // The lower lip catches a little light above the chin.
    const corner = y - (angel ? 19.2 : 18.1) - .06 * u - .58 * ridge(u / 2);
    const mouth = ((angel ? 1.7 : 2.9) + 2.65 * ridge((corner + 2.1) / 2.43) + 2.62 * ridge((corner - 2.3) / 2.13)
      - 1.47 * ridge(corner / .91) - 1.14 * ridge((corner - 5.8) / 1.9)) * ridge(u / 12.8) * ridge(corner / 11);
    const jaw = 1.2 * ridge((y - 34) / 5.63) * ridge(u / 11.8) + 2.6 * ridge((y - 19) / 13) * ridge((u - 23) / 9);
    const detail = orbital + lid * globe + cheek + root + bridge + nostril + philtrum + mouth + jaw;
    return centre(x + w * f + detail * smooth(0, .59, f), y, lateral - (angel ? .09 : .025) * w * f);
  };
  const rows = b.far ? face : closeFace;
  const n = (rows.length - 1) * (b.far ? 1 : 2);
  const sections = Array.from({ length: n + 1 }, (_, j) => station(rows, j * (rows.length - 1) / n));
  b.body(rows, 28, angel ? 72 : 80, {
    steps: 2, shape: surface, centre, shade: (angle, t) => {
      const [, y, , , d] = sections[Math.round(n * t)] ?? station(rows, t * (rows.length - 1));
      const a = angle - sign * Math.PI / 2;
      const f = a - .52 * Math.sin(a);
      // The deep hood encloses a second white surface facing the cheek.
      const cover = angel ? 1.09 + .102 * smooth(-41, -5, y) : .995;
      if (Math.cos(f) <= 0) return cover;
      const u = Math.abs(d * Math.sin(f));
      const orbit = (u - 15) / 8.6;
      const v = y + 12 + .08 * (u - 13);
      const eye = .11 * ridge(v / 6.9) + .19 * ridge((v + 3.8 - 1.6 * orbit * orbit) / 1.27)
        + .21 * ridge((v + (angel ? -1.6 : 1.21) - .8 * orbit * orbit) / 1.19);
      const nostril = ridge((u - 6) / 3.4) * ridge((y - 8.28) / 1.37);
      const mouth = ridge(u / 12.6) * ridge((y - (angel ? 19.47 : 18.34) - .06 * u) / 1.15);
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
    b.body([[x - tilt, y - 13, z + side * 32, 2, 2], [x - tilt, y - 11, z + side * 33, 5.4, 5],
      [x - tilt, y - 7, z + side * 34, 8.2, 7], [x - .3 * tilt, y - 2, z + side * 34, 9.1, 8],
      [x, y + 3, z + side * 34, 9.5, 7.5], [x + .64 * tilt, y + 7.2, z + side * 33, 8.6, 7],
      [x + tilt, y + 10, z + side * 32, 6.1, 5.5], [x + tilt, y + 11, z + side * 32, 3, 3]],
    8, 21, {
      steps: 3, shade: (a, t) => .965 - .225 * concha(a, t),
      shape: ([u, v, r], a, t) => {
        const q = Math.sin(a);
        const inner = ridge((q - .21) / .17) * ridge((t - .36) / .16);
        const rim = ridge((q + .39) / .25) * ridge((t - .51) / .114);
        return [u, v, r + ((1.45 * inner + 1.9 * rim) * Math.cos(a) - 5.75 * concha(a, t) * side)];
      },
    });
  }
}
function curls(b: Stone): void {
  // The crown wraps behind the ears. A row of shorter curls at each
  // temple merges into the crown below a diagonal wave from the brow.
  b.body([[1085, 157, 164, 7, 7], [1081, 161, 164, 25, 24], [1083, 167, 164, 36, 32],
    [1089, 178, 164, 44, 42], [1095, 188, 164, 44, 46], [1100, 200, 164, 43, 47],
    [1104, 214, 164, 39, 45], [1108, 224, 164, 34, 41], [1113, 237, 164, 28, 37],
    [1111, 247, 164, 25, 31], [1112, 259, 164, 13, 24], [1114, 266, 164, 6, 14]], 16, 69, {
    shade: .987, steps: 4,
    shape: ([x, y, z], a, t) => {
      const s = Math.sin(a), c = Math.cos(a);
      const flow = 9 * a - 7 * t + .99 * Math.sin(17 * t + 2 * a);
      const wave = .8 * Math.sin(flow) + .53 * Math.sin(16 * a + 18 * t)
        + .74 * Math.cos(12 * a - 32 * t + .77 * Math.sin(12 * t + 3 * a));
      const delta = x - 1091 - .37 * (y - 194) + 4.6 * Math.cos(.19 * y);
      const ripple = (5.4 * ridge(delta / 8) - 4.1 * ridge((delta - 9) / 4)
        + 4.8 * ridge((delta - 17) / 7)) * ridge((y - 198) / 24);
      const crest = 8.1 * ridge((x - 1081 - .31 * (y - 213)) / 13) * ridge((y - 215) / 19);
      const nape = 3.1 * Math.cos(.31 * x + Math.sin(.21 * y)) * ridge((y - 245) / 14);
      const k = (2.04 * wave + c * c * (ripple + crest + nape)) * Math.sin(Math.PI * t);
      return [x + s * k, y, z + c * k];
    },
  });
  // A low return over the brow. Only the curl's end clears the forehead.
  b.cut([[1098, 166, 168, 3, 7], [1081, 164, 171, 8, 18], [1065, 166, 175, 10.6, 21],
    [1055, 169, 173, 11, 19], [1047, 172, 169, 8.8, 14], [1043, 173, 166, 5.4, 9],
    [1041, 173, 165, .81, 1.8]], 8, 20, {
    angle: -Math.PI / 2, steps: 3, shape: ([x, y, z], a, t) => {
      const lift = 2.4 * Math.sin(4 * a - 7 * t) * Math.sin(Math.PI * t);
      return [x, y + Math.sin(a) * lift, z + Math.cos(a) * lift];
    },
  });
  for (const side of [-1, 1]) {
    const lock = (coords: Row[]): void => {
      b.body(coords.map(([x, y, z, w, d, cant]) => [x, y, 164 + z * side, w, d ?? w, (cant ?? 0) * side]), 6, 18, {
        shade: .99, steps: 3,
        shape: ([x, y, z], a, t) => {
          const flow = 5 * a + side * (5.6 * t - .86 * Math.cos(8 * t));
          const curl = Math.sin(Math.PI * t) * (1.8 * Math.sin(flow) - .54 * Math.cos(2 * flow - 3 * t));
          return [x + .83 * Math.sin(a) * curl, y, z + Math.cos(a) * curl];
        },
      });
    };
    lock([[1078, 162, 17, 5, 6], [1069, 167, 23, 13, 12, 4], [1064, 176, 29, 14, 13, 6],
      [1068, 184, 33, 14, 11, 5], [1075, 191, 34, 10, 9, 3], [1079, 197, 29, 5, 6]]);
    lock([[1076, 183, 28, 6], [1077, 194, 32, 10, 10, 4], [1079, 204, 35, 12, 11, 5],
      [1075, 214, 35, 9, 8, 3], [1072, 222, 31, 6], [1073, 227, 28, 2, 3]]);
    lock([[1090, 214, 34, 5], [1093, 222, 36, 9, 9], [1097, 232, 35, 9, 10],
      [1101, 241, 30, 10, 8], [1110, 246, 28, 8, 7], [1113, 253, 22, 8, 7],
      [1118, 261, 17, 5, 6], [1118, 264, 15, 2]]);
  }
}
export function faces(b: Stone): void {
  b.part('angelFace', () => {
    b.body([[491, 135, 198, 17, 22], [486, 157, 198, 32, 32],
      [478, 179, 197, 35, 34], [466, 204, 193, 33, 32],
      [460, 222, 185, 41, 37], [462, 236, 182, 52, 43], [464, 247, 181, 48, 42]],
    14, 30, { shade: 1.11 });
    profile(b, true);
    if (!b.far) ears(b, 499, 152, 207, 5);
  });
  b.part('sculptorFace', () => {
    b.body([[1083, 217, 166, 20, 21], [1083, 238, 166, 31, 29],
      [1079, 252, 164, 35, 30], [1076, 260, 164, 36, 29],
      [1077, 271, 164, 31, 28], [1076, 278, 164, 32, 28],
      [1076, 288, 164, 37, 30, -9], [1074, 304, 166, 42, 30, -11]],
    14, 29, {
      shade: .996, shape: ([x, y, z], a, t) => [x, y,
        z + Math.cos(a) * 2.7 * ridge((x - 1074 + .53 * (y - 257)) / 8) * Math.sin(Math.PI * t)],
    });
    profile(b, false);
    ears(b, 1080, 242, 166, -3.8);
    curls(b);
  });
}
