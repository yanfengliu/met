/** Two different points of the foot. On the globe, a sharp turn of the
 * toes carries the weight. The other ankle extends into a long, loose fan. */
import { bell, spot, TAU } from './carve.js';
import type { Ring } from './carve.js';
import { branch } from './limb.js';
import type { Limb } from './limb.js';
import { add, cross, dot, mad, mix, mul, norm, RAD, smooth, sub } from './vec.js';
import type { V3 } from './vec.js';

const reach: V3 = [.842, 0, .54];
const trailing: V3 = norm([-.387, -.897, .178]);
const flat: V3 = norm(cross([0, 1, 0], reach));
const narrow: V3 = norm(cross([.09, .148, 1], trailing));
const top: V3 = norm(cross(trailing, narrow));
const onGlobe: V3 = [-1.5, 135, 6];
const behind: V3 = [-502, 282, -201];
const widths = [7.9, 8.7, 9.6, 10.8, 13.1];
const running = [20, 24, 31, 37, 40], supporting = [15, 20, 26, 30, 33];
const offset = (j: number, left: boolean): number =>
  (left ? 1 : -1) * ([41, left ? 25.7 : 27.7, 8.6, -10.4, -32.7][j] ?? 0);

/** Add the margins after subdivision. On the forefoot the last joint
 * lies almost level. The trailing nails lie in a single sloping plane. */
export function nails(p: V3): V3 {
  const left = p[0] > -200;
  const v = sub(p, left ? onGlobe : behind);
  const a = dot(v, left ? reach : trailing);
  if (a < -8) return p;
  const axis: V3 = left ? [0, 1, 0] : top;
  const x = dot(v, left ? flat : narrow), h = dot(v, axis);
  let relief = 0, lift = 0;
  for (let j = 0; j < 5; j++) {
    const r = widths[j] ?? 1, u = (x - offset(j, left)) / r;
    if (Math.abs(u) > 1.2) continue;
    const length = (left ? supporting : running)[j] ?? 1;
    const t = a / length;
    const centre = left ? -10.8 - x * .043 : -2.3 * t * t;
    const crown = (h - centre) / r;
    const edge = Math.hypot(u / .57, (t - .886) / .184);
    const f = smooth(.06, .48, crown) * smooth(1.24, .93, crown);
    const groove = bell((edge - 1) / .227);
    const plane = .72 - .21 * (t - .86) - .36 * u * u;
    relief += f * r * (.63 * smooth(1.26, .68, edge) * (plane - crown) - .075 * groove);
    relief += f * 1.2 * spot(u / .47, (t - .56) / .13);
    lift += 1.63 * bell(u / .57);
  }
  const arch = left ? spot((a - 18) / 11, (h - 2.8) / 16) : 0;
  const web = left ? spot((a - 14) / 10, (h + .6) / 14) : 0;
  relief += web * (5.9 + lift);
  return mad(mad(p, axis, relief), left ? reach : trailing, arch * (2.9 + .69 * lift));
}

/** The ten rays share webs with their neighbours and carry on the surface
 * of the arch. The major toe has its own dorsal plane and a longer nail. */
function toes(left: boolean): NonNullable<Limb['finish']> {
  const side = left ? flat : narrow;
  const origin = left ? onGlobe : behind;
  const up = left ? norm(mad([0, 1, 0], reach, .93)) : top;
  const axis = left ? norm(mad(reach, [0, 1, 0], -.92)) : trailing;
  return (cage, prev) => {
    const at = (i: number): number => prev[(16 + i) % 16] ?? 0;
    const cuts = left ? [-4, -3, -2, 0, 2, 4] : [-4, -2, 0, 2, 3, 4];
    const webs = cuts.map((q, i) => i === 0 || i === 5 ? at(q) :
      cage.point(mad(mad(origin, side, -q * 12.3), axis, 3 - q * q * .29)));
    for (let i = 0; i < 5; i++) {
      const a = cuts[i] ?? 0, b = cuts[i + 1] ?? 0;
      const rim: number[] = [];
      for (let k = a; k <= b; k++) rim.push(at(k));
      if (i < 4) rim.push(webs[i + 1] ?? 0, at(8 - b));
      for (let k = b - 1; k > a; k--) rim.push(at(8 - k));
      if (i > 0) rim.push(at(8 - a), webs[i] ?? 0);
      const j = left ? i : 4 - i;
      const x = offset(j, left);
      const r = widths[j] ?? 0;
      const length = (left ? supporting : running)[j] ?? 0;
      const along = (t: number): V3 => {
        const w = mix(-6.15 * (a + b), x, .43 + .57 * t);
        const base = mad(origin, side, w);
        if (left) return mad(mad(base, reach, t * length), [0, 1, 0], -10.8 * (1 - (1 - t) ** 2) - .043 * w + 2.9 * (1 - t) * (1 - (w / 51) ** 2));
        const f = j === 4 ? -.01 : .058 * (j - 1.65);
        return mad(mad(mad(base, trailing, t * length), side, f * length * t * t), top, -2.3 * t * t);
      };
      const sections = [[.27, .83, 1.23], [.43, 1.09, 1.135], [.61, 1, .982], [.74, 1.03, .93], [.94, 1.01, .83], [1.064, .878, .738]] as const;
      const rows: Ring[] = sections.map(([t, w, h]) => [...along(!left && t < .3 ? .308 : t), r * (left || t > .3 ? w : .69), r * h]);
      const angle = -((b - a) * .5 + (i === 0 ? .4 : i === 4 ? -.4 : 0)) * TAU / rim.length;
      branch(cage, rim, {
        rows, start: axis, forward: add(mul(up, Math.cos(angle)), mul(side, -Math.sin(angle))),
        tip: along(1.025 + .36 * r / length),
        sculpt: (p, _a, k) => {
          const row = rows[k];
          if (!row) return p;
          const local = sub(p, [row[0], row[1], row[2]]);
          const dorsal: V3 = left ? [0, 1, 0] : top;
          const d = dot(dorsal, local) / row[4], lateral = dot(side, local) / row[3];
          // The flat nail turns over a low ridge into a fuller, squared pad.
          const root = k === 0;
          const nail = k === 2 ? -.17 : k === 3 ? .049 : k === 4 ? .09 : 0;
          const edge = Math.max(0, d) * (nail + .054 - .21 * d * d);
          const pad = Math.min(0, d) * (.31 - .39 * d * d);
          const plane = (edge + pad) * r;
          const toe = mad(p, side, .21 * row[3] * lateral * (1 - lateral * lateral));
          return root ? p : mad(toe, dorsal, plane);
        },
      });
    }
  };
}

// The ankle twists towards the same side as the bow. Tangent stations
// through the heel need not be perpendicular to the axis of the tibia.
const arch = [
  [-12, 402, -30, 33, 38, 33, -4],
  [-20, 365, -32, 30, 37, 37, -4],
  [-25, 338, -34, 30, 39, 42, -3],
  [-30, 316, -36, 32, 43, 47, 0],
  [-37, 297, -40, 35, 52, 50, 1],
  [-41, 280, -41, 33, 61, 54, 3],
  [-38, 263, -37, 32, 59, 56, 4],
  [-32, 248, -29, 31, 49, 57, 6],
  [-26, 226, -20, 32, 40, 57, 7],
  [-21, 205, -14, 34, 36, 57, 8],
  [-17, 180, -9, 40, 34, 57, 10],
  [-12, 162, -5, 46, 34, 57.3, 14],
  [-7, 148, 0, 51, 31, 57.3, 24],
  [...onGlobe, 49, 22, 57.3, 32],
] as const;

const standing = [
  [107, 1088, 40, 91, 107], [101, 1054, 41, 94, 107],
  [96, 1019, 44, 93, 104], [86, 960, 49, 86, 98],
  [80, 915, 51, 80, 91], [76, 866, 53, 73, 83],
  [69, 824, 52, 65, 75], [62, 785, 47, 61, 67],
  [56, 761, 43, 59, 62], [51, 735, 39, 56, 60],
  [48, 714, 34, 53, 58], [47, 689, 28, 49, 54],
  [42, 659, 12, 49, 53], [35, 625, -3, 55, 57],
  [27, 590, -14, 60, 64], [18, 553, -20, 60, 65],
  [12, 518, -24, 54, 60], [4, 475, -27, 47, 52],
  [-5, 432, -29, 38, 43],
] as const;

export const bearing: Limb = {
  start: [-.13, -.99, .04], forward: [.28, 0, 1], end: [.48, -.8, .29],
  rows: [...standing, ...arch.map(([x, y, z, w, d]): Ring => [x, y, z, w, d])],
  sculpt: ([x, y, z], a, j) => {
    const b = Math.sin(a), c = Math.cos(a), foot = arch[j - standing.length];
    if (foot) {
      const [cx, h, cz, w, d, yaw, slope] = foot;
      const flatten = smooth(190, 136, h);
      const u = -w * mix(b, .25 * (b + 6 / Math.PI * Math.asin(b)), flatten);
      const ankle = 5 * bell((h - 314 + 6 * b) / 19) * b ** 4;
      const heel = 4.8 * bell((h - 279) / 20) * Math.min(0, c) ** 3;
      const tendon = 2.7 * bell((h - 210) / 47) * Math.max(0, c) ** 5;
      const back = d * c * (1 + .42 * flatten * b * b) + heel + tendon;
      const v = u - ankle * b;
      const away = back * Math.cos(slope * RAD);
      const height = h + back * Math.sin(slope * RAD) + 3 * b * flatten;
      return [cx + v * Math.cos(yaw * RAD) + away * Math.sin(yaw * RAD), height,
        cz - v * Math.sin(yaw * RAD) + away * Math.cos(yaw * RAD)];
    }
    const quad = bell((y - 938) / 164) * Math.max(0, c) ** 5;
    const knee = spot((x - 74) / 37, (y - 723 - 6 * b) / 37) * c;
    const seam = spot((x - 73) / 38, (y - 750 - 4 * b) / 11) * c;
    const inner = bell((y - 809) / 76) * Math.max(0, .68 * c + .85 * b) ** 5;
    const calf = bell((y - 563) / 73) * Math.max(0, -.72 * c + .82 * b) ** 5;
    const ridge = bell((y - 548) / 130) * Math.max(0, c - .13 * b) ** 9;
    const low = j < 2 ? (1 - .58 * j) * Math.max(0, b) ** 2 : 0;
    return [x - 7 * inner - 6 * calf + 4.1 * knee + 11 * low, y - 37 * low,
      z + 7 * quad + 7 * knee - 5 * seam + 6 * inner - 5 * calf + 4.2 * ridge];
  },
  finish: toes(true),
};

export const free: Limb = {
  start: [-.39, -.922, -.03], forward: [.04, 0, 1], end: trailing,
  rows: [
    [-61, 1087, 33, 90, 110], [-76, 1052, 26, 90, 108],
    [-95, 1018, 23, 86, 102], [-117, 972, 21, 82, 94],
    [-144, 917, 20, 74, 83], [-164, 873, 17, 66, 73],
    [-186, 832, 15, 59, 65], [-200, 803, 13, 55, 59],
    [-215, 777, 5, 54, 58], [-230, 756, -8, 52, 58],
    [-246, 737, -26, 51, 55], [-263, 719, -42, 48, 51],
    [-285, 692, -62, 49, 53], [-310, 663, -82, 54, 59],
    [-334, 630, -101, 56, 61], [-356, 596, -119, 51, 54],
    [-376, 562, -135, 44, 46], [-399, 523, -151, 37, 41],
    [-419, 487, -168, 32, 38], [-436, 458, -182, 33, 42],
    [-449, 436, -195, 37, 50], [-460, 414, -204, 36, 53],
    [-466, 395, -206, 34, 45], [-470, 376, -205, 33, 34],
    [-477, 354, -202, 35, 31], [-484, 333, -200, 41, 29],
    [-492, 313, -201, 47, 26], [-497, 298, -202, 51, 23],
    [...behind, 50, 20],
  ],
  sculpt: ([x, y, z], a, j) => {
    const b = Math.sin(a), c = Math.cos(a);
    const quad = bell((y - 954) / 131) * Math.max(0, c) ** 4;
    const knee = spot((x + 198) / 36, (y - 758 + 6 * b) / 35) * c;
    const upper = spot((x + 202) / 44, (y - 788 + 6 * b) / 13) * c;
    const inner = bell((y - 840) / 64) * Math.max(0, .65 * c - .79 * b) ** 5;
    const calf = bell((y - 634) / 88) * Math.max(0, -.74 * c - .74 * b) ** 6;
    const ankle = bell((y - 439 + 8 * b) / 18) * b ** 4;
    const ridge = bell((y - 562) / 114) * Math.max(0, c + .06 * b) ** 9;
    const plane = 1.7 * bell((y - 326) / 25) * Math.max(0, c) * Math.cos(a * 9);
    if (j === 28) {
      const u = -12.5 * (b + 6 / Math.PI * Math.asin(b));
      return mad(mad(behind, narrow, u), top, 19 * c * (1 + .49 * b * b));
    }
    return [x + 6 * inner + 8 * calf - 5 * ankle * b + 3 * knee, y - 4 * quad,
      z + 7 * quad + 9 * knee - 4 * upper + 7 * inner - 7 * calf + 4 * ridge + plane];
  },
  finish: toes(false),
};
