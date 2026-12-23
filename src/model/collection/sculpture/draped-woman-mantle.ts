/** Himation. The projecting right knee takes a long taut diagonal. The three
 * loops underneath are close together around the shin and climb almost vertically
 * at the opposite hip. The more sparsely carved back has long scoops from the elbow. */
import { bell, curve, spot } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';
import { across, rough, skin, through } from './draped-woman-cloth.js';
import type { Strip } from './draped-woman-cloth.js';

// Pairs of X,Z stations at shin, knee, thigh, hip and waist, from centre back
// towards the bent leg. At the knee the centre of the drape is well off the leg.
const widths = [
  [34,-161, 26,-139, 16,-128, 30,-123, 38,-125],
  [-55,-153, -55,-127, -61,-114, -54,-110, -52,-113],
  [-145,-124, -131,-96, -131,-92, -124,-94, -117,-85],
  [-192,-88, -175,-51, -173,-53, -171,-59, -155,-47],
  [-218,-22, -209,28, -208,23, -202,3, -166,-14],
  [-222,55, -235,129, -222,105, -202,94, -179,50],
  [-210,119, -227,211, -203,154, -179,150, -162,115],
  [-172,153, -182,253, -164,188, -138,183, -129,162],
  [-116,173, -117,244, -111,207, -92,206, -93,190],
  [-63,187, -53,216, -50,204, -40,213, -56,208],
  [5,199, 13,200, 19,195, 20,213, 3,210],
  [79,203, 80,200, 88,197, 86,208, 76,202],
  [153,187, 154,187, 160,185, 159,183, 145,186],
  [220,161, 220,158, 215,143, 217,139, 216,168],
  [260,89, 256,86, 246,84, 254,81, 270,101],
  [260,9, 255,14, 248,17, 256,15, 281,29],
  [220,-77, 218,-61, 216,-57, 233,-61, 229,-60],
  [141,-136, 141,-115, 138,-109, 151,-119, 151,-110],
];

// Heights along each meridian. The top passes under the wound bundle. Each
// interior column follows one ridge through the whole visible sweep of the cloth.
const ridges = [
  [417,476,556,681,843,929,1005,1098,1182,1250,1318,1382],
  [400,455,544,649,811,900,964,1058,1134,1201,1268,1327],
  [385,439,525,613,766,835,913,1003,1083,1138,1200,1265],
  [377,432,501,584,742,811,891,969,1033,1097,1149,1204],
  [369,420,476,544,693,781,851,926,989,1058,1111,1169],
  [359,406,441,495,628,751,827,898,958,1024,1084,1142],
  [358,390,424,465,516,706,801,877,939,999,1069,1130],
  [360,391,419,449,505,760,824,886,940,997,1056,1121],
  [373,432,463,496,559,821,873,913,955,1004,1061,1123],
  [392,519,561,604,678,901,959,991,1021,1048,1093,1150],
  [405,646,697,746,825,985,1035,1060,1080,1103,1145,1195],
  [424,810,876,926,978,1051,1090,1116,1136,1163,1200,1245],
  [450,984,1042,1080,1111,1153,1187,1212,1238,1260,1280,1307],
  [510,1074,1130,1178,1207,1230,1256,1282,1307,1328,1351,1371],
  [523,1094,1174,1222,1258,1294,1328,1346,1364,1382,1409,1438],
  [510,1051,1134,1190,1249,1298,1338,1369,1396,1426,1462,1496],
  [475,815,920,1009,1122,1188,1246,1299,1346,1399,1458,1515],
  [442,611,708,828,970,1057,1140,1211,1276,1340,1408,1471],
];

function rise(s: number, k: number): number {
  const group = [
    [0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0],
    [1,1,0,2,0,0,0,0,0,0],
    [5,7,3,3,3,4,3,5,2,0],
    [7,10,5,7,8,6,11,6,5,0],
    [7,9,10,12,10,7,10,9,10,1],
    [6,6,10,6,8,6,11,3,7,4],
    [6,12,9,4,7,11,8,9,5,3],
    [9,14,11,3,10,12,4,7,3,2],
    [12,19,7,5,12,7,7,6,2,0],
    [15,16,10,4,13,11,6,3,1,0],
    [12,16,8,6,8,11,3,2,0,0],
    [8,10,6,4,3,5,2,0,0,0],
    [2,4,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0],
  ];
  return k > 0 && k < 11 ? across(group, s, k - 1) : 0;
}

function section(s: number): Strip {
  return [360,620,900,1090,1370].map((y,j) => [y, across(widths, s, j * 2), across(widths, s, j * 2 + 1)]);
}

/** Each channel has a broad peeled side, a low notch at its root, a narrow,
 * softer crest and a second notch. The overhanging side changes at the knee. */
function flutes(s: number, h: number, row: number, amplitudes: readonly number[]): number {
  const j = Math.floor(row);
  let p = 0;
  for (let k = j; k <= j + 1; k++) {
    const turn = smooth(5.7, 8.3, s) * smooth(5.2, 3.6, k);
    const v = row - k, a = v * (1 - turn * 1.8);
    const w = k === 5 ? .22 : .33 + .075 * Math.sin(k * 2.9 + s * 2);
    const lip = bell(v / w) * (.81 + .19 * Math.cos(5.4 * v) - .63 * a)
      - (.36 + .53 * turn) * bell((v + .36 - .74 * turn) / .217)
      - .44 * bell((v - .43 + .74 * turn) / .34);
    p += (amplitudes[k] ?? 0) * lip * (1 + .21 * noise(2.36 * s, h * .019));
  }
  return p;
}

function back(s: number, y: number): number {
  const t = s > 10 ? s - 18 : s;
  const v = (y - 400) / 1000;
  const trough = (u: number, w: number): number => .61 * bell((t - u - w) / (1.41 * w)) - bell((t - u) / w);
  const twist = 3.93 - v * 3.68;
  return (19 * trough(twist, .47) + 12 * trough(twist - .63, .24)
    + 18 * trough(twist - 1.42, .35)) * smooth(.013, .54, v) * smooth(1.05, .65, v)
    + (14 * trough(2.77 - v * 5.07, .29) + 16 * trough(1.56 - v * 3.19, .38)
    + 10 * trough(.41 - v * 1.99, .29)) * smooth(.55, .89, v)
    + 9 * trough(-3.73 + 1.21 * v, .4) * smooth(.36, .93, v);
}

export function mantle(o: Out): void {
  const m = o.far ? 2 : 10, n = widths.length * m, steps = o.far ? 29 : 144;
  const stations = Array.from({ length: n }, (_, i) => {
    const s = i / m;
    return {
      s, profile: section(s), before: section(s - .18), after: section(s + .18),
      y: Array.from({ length: 12 }, (_, k) => [across(ridges, s, k)]),
      amps: Array.from({ length: 12 }, (_, k) => rise(s, k)),
    };
  });
  o.part('himation', () => {
    skin(o, n, steps, (i, j) => {
      const st = stations[i];
      if (!st) throw Error('Missing station');
      const { s, y: heights, amps, before, after, profile } = st;
      const row = 11 * Math.max(0, j - 1) / (steps - 1);
      const v = curve(heights, row, 0);
      const x = through(profile, v, 1), z = through(profile, v, 2);
      const nx = through(before, v, 2) - through(after, v, 2), nz = through(after, v, 1) - through(before, v, 1);
      const length = Math.hypot(nx, nz);
      const f = rough(x, v, z), ripple = noise(s * 1.45, v * .012);
      let r = flutes(s, v, row + .043 * ripple + .008 * f, amps) + back(s, v);
      // The patella, its broken upper edge and the slack on the outside.
      r += 19 * spot((s - 6.84) / .91, (v - 624) / 58) + 4 * spot((s - 6.26) / .51, (v - 667) / 89)
        - 9 * spot((s - 6.89) / .68, (v - 554) / 49);
      const fold = smooth(5.2, 6.9, s) * smooth(12.9, 11, s) * smooth(1.1, 0, row);
      r -= fold * 6 * bell((v - 584 - 1.08 * x) / 8);
      // Straight press folds continue over the broader planes, crossing the
      // sweeping folds at an angle, as in the close view DP107615.
      const exposed = smooth(3.8, 6, s) * smooth(14, 12.5, s);
      const crease = v - .24 * x + 3 * ripple + f;
      for (const h of [542, 697, 874, 1046]) {
        const h1 = crease - h;
        r += exposed * (2.9 * bell((h1 - 6) / 10) - 2.5 * bell((h1 + 2) / 6));
      }
      r += .93 * f + 2.5 * ripple + 2.57 * noise(x * .017, v * .009, z * .021);
      const damage = spot((s - 5.46) / .102, (v - 1021) / 8);
      r -= damage * 11;
      const edge = smooth(.8, 0, row);
      const y = v + (j === 0 ? 0 : o.far ? 8 : 6) + 3.74 * ripple + .91 * f * edge;
      r -= j === 0 ? 6.8 : 0;
      return [x + nx / length * r, y, z + nz / length * r, 1 - .67 * damage - .099 * edge - .079 * smooth(-3, -16, r)];
    }, [[12, 415, 21], [14, 1220, 42]]);
  });
}
