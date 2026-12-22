/** 99.7.2. Paired waves over the temples, low double knot and three
 * tresses lying on the dress and upper arm. In the plane of the face
 * the fingers stop just beyond the upper rim of the right ear. */
import { bell, curve, oval, place, spot, sweep, turn } from './carve.js';
import type { Node } from './carve.js';
import { polish } from './nydia-polish.js';
import type { Out } from './out.js';
import { visage } from './portrait.js';
import { add, mix, mul, smooth, X } from './vec.js';
import type { V3 } from './vec.js';

const edge = [[61], [63], [58], [47], [32], [14], [-2], [-8], [-12], [-20], [-34], [-46], [-55], [-58]];

// The part runs down to a shallow cleft on the forehead. Near each temple
// the rows follow the S of the locks, so the flutes can remain fine even
// where the hair changes direction several times just above the ear.
function comb(h: number, angle: number): readonly [number, number] {
  const a = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
  const temple = smooth(.59, 1.13, a) * smooth(2.68, 1.67, a);
  const base = curve(edge, a * 4, 0) - 2 * bell(a / .071) + 1.2 * Math.sin(4 * angle);
  const wave = temple * smooth(73, 33, h) * smooth(-71, -46, h);
  const part = bell(a / .044);
  const bend = wave * (3.91 * Math.sin(9.2 * a - 6.4 + h * .032)
    + 1.38 * Math.sin(11.83 * a - 10.2 + h * .026));
  const fade = smooth(base - 4, base + 5, h);
  const level = h + bend * smooth(base - 22, base, h);
  if (fade === 0) return [level, 0];
  const phase = .352 * h - 4.65 * a + .54 * Math.sin(a * 6.3 + h * .039) - .00086 * h * h;
  const crest = 1.84 * Math.cos(phase) - .77 * Math.cos(2 * phase + .62) + .54 * Math.sin(3 * phase);
  const fine = .66 * Math.sin(phase * 3.37 + .56 * Math.cos(a * 8)) + .41 * Math.cos(phase * 2.46);
  const crown = smooth(49, 96, h);
  const behindEar = 4.4 * spot((a - 1.86) / .3, (h + 11) / 19);
  const mass = 3.4 + 8.4 * crown + behindEar
    + (5.6 * smooth(.4, 1.18, a) + 4.8 * smooth(1.92, 2.6, a)) * smooth(108, 63, h);
  const ridge = 1.47 * bell((h - base - 3.6) / 3.7) - 1.52 * bell((h - base - 9) / 2.35);
  return [level, fade * (mass + ridge + wave * crest - 1.98 * part * smooth(108, 98, h) + fine * smooth(106, 94, h))];
}

/** Fluted sections of a ribbon of hair. The phase stays with the
 * material during the bend, so the grooves twist with each curl. */
function lock(o: Out, rows: Node[], depth: number, rear = false): void {
  const path = o.far ? rows.filter((_, i) => i % 2 === 0 || i === rows.length - 1) : rows;
  sweep(o, path, {
    depth, sides: [6, 22], steps: 3, front: rear ? X : [0, 0, 1],
    warp: (p, a, t) => {
      if (o.far) return p;
      const u = t * (rows.length - 1);
      const wobble = 1.1 * Math.sin(13 * t) + t * 3;
      const v = .14 * Math.sin(4 * a + wobble) + .096 * Math.sin(7 * a + t * 4);
      return add(mul(p, 1 + v), mul([curve(rows, u, 0), curve(rows, u, 1), curve(rows, u, 2)], -v));
    },
  });
}

function knot(o: Out): void {
  oval(o, [2, -10, -113], [56, 45, 24], turn(-12, 0, 14), [8, 16]);
  lock(o, [
    [-37, 6, -82, 8], [-34, 15, -106, 16], [-24, 20, -129, 21], [-8, 13, -145, 20],
    [8, -3, -146, 16], [23, -17, -129, 18], [35, -22, -106, 14], [40, -22, -88, 8],
  ], .84, true);
  lock(o, [
    [43, 5, -84, 9], [41, 18, -105, 16], [31, 20, -126, 21], [17, 9, -135, 16],
    [-3, -17, -135, 16], [-17, -27, -142, 15], [-29, -24, -134, 14], [-37, -14, -117, 14], [-41, 0, -90, 9],
  ], .92, true);
  lock(o, [
    [-44, -4, -74, 10], [-38, -24, -102, 15], [-22, -37, -118, 14], [2, -46, -120, 13],
    [26, -41, -109, 14], [43, -24, -99, 15], [52, -19, -78, 8],
  ], .87, true);
}

// The plait unwinds beyond the neck. Each path has its own changes of
// thickness and direction. The inner two cross and end at different heights.
function curls(o: Out): void {
  lock(o, [
    [-48, 1217, 360, 15], [-17, 1210, 360, 21], [5, 1216, 376, 18], [29, 1212, 387, 18],
    [38, 1194, 398, 13], [50, 1180, 402, 15], [52, 1162, 418, 17], [63, 1149, 425, 17],
    [61, 1134, 435, 15], [48, 1113, 442, 13], [52, 1101, 454, 14], [68, 1090, 460, 12],
    [72, 1078, 477, 10], [65, 1068, 483, 7], [64, 1059, 490, 5], [73, 1052, 497, 2.3],
  ], .87);
  lock(o, [
    [-34, 1214, 345, 10], [-5, 1215, 363, 20], [25, 1208, 375, 23], [49, 1198, 389, 19],
    [67, 1195, 404, 16], [78, 1185, 411, 11], [76, 1173, 419, 14], [69, 1158, 432, 17],
    [75, 1143, 449, 18], [90, 1125, 451, 16], [85, 1108, 461, 13], [83, 1099, 468, 11],
    [92, 1085, 480, 8], [103, 1075, 482, 5], [105, 1068, 485, 3], [103, 1061, 483, 1.75],
  ], .77);
  lock(o, [
    [-41, 1202, 344, 11], [-12, 1196, 353, 17], [20, 1201, 361, 21], [54, 1198, 376, 18],
    [77, 1185, 389, 14], [91, 1183, 394, 11], [100, 1173, 405, 10], [98, 1161, 414, 12],
    [109, 1152, 422, 11], [120, 1143, 422, 9], [123, 1133, 429, 8], [116, 1123, 436, 6],
    [117, 1114, 442, 4], [124, 1105, 444, 2.2],
  ], .74);
}

// The smooth plane below the brow and the fine rim of the lid are clear in
// the close view by Proimos. The high points of the two brows are near the
// bridge. The lips are parted at the centre and meet at the outer corners.
function model([x, y, z]: V3): V3 {
  const m = Math.abs(x), fade = smooth(24, 57, z);
  if (!fade || y > 58) return [x, y, z];
  const brow = spot((m - 16) / 18.6, (y - 16) / 12.5);
  const cheek = spot((m - 38) / 22, (y + 21) / 18);
  const round = 5.6 * spot((m - 42) / 21, (y + 46) / 22) + 3.8 * spot(m / 25, (y + 82) / 12);
  const forehead = spot((m - 9) / 7.7, (y - 27) / 15) - .74 * spot(m / 6.8, (y - 26) / 12);
  let depth = z + 1.84 * brow + round - 2.6 * cheek + .95 * forehead;
  const orbit = smooth(4, 15, m) * smooth(57, 41, m) * smooth(-22, -10, y) * smooth(23, 12, y);
  if (orbit) {
    const u = (m - 29.8) / 16.9;
    const v = y + 5.46 - .46 * u - 1.84 * u * u;
    const lid = smooth(1.21, .71, Math.abs(u));
    const globe = 8.09 * spot(u * 1.06, (y - .11) / 9.83);
    const cut = 1.27 * bell((v - .63) / 1.88) - .72 * bell((v + 1.04) / 1.03);
    const inner = spot((m - 13.65) / 7.84, (y - .8) / 9.42);
    const rim = spot((m - 25) / 29, (y - 16.5 - 1.85 * bell((m - 16) / 9)) / 10.23);
    const low = spot((m - 26) / 18.9, (y + 14.8) / 8.5);
    depth = mix(depth, 71.54 - .0051 * m * m - 5.53 * inner + globe
      + 6.33 * rim + lid * cut + 4.12 * low, orbit);
  }
  const nose = smooth(-53, -40, y) * smooth(18, -3, y) * smooth(30, 16, m);
  if (nose) {
    const tip = bell((y + 29.7) / 8.21);
    const blade = (11 + 8.3 * smooth(6, -29, y) + 2.46 * tip)
      * Math.exp(-Math.pow(m / (8.95 + 1.4 * tip), 2.2)) * smooth(-40, -27, y);
    const wing = spot((m - 12.01) / 5.3, (y + 33.71) / 5.43);
    const nostril = spot((m - 8.72) / 3.54, (y + 36.06 - .18 * (m - 9)) / 1.84);
    const sill = spot(m / 3.83, (y + 37.41) / 5.28);
    const philtrum = 1.9 * spot((m - 4.82) / 2.74, (y + 44.5) / 5.7);
    depth = mix(depth, 76.8 - .0026 * m * m + blade + 10.35 * wing
      - 4.91 * nostril + 6.34 * sill + philtrum, nose);
  }
  const lip = smooth(-78, -67, y) * smooth(-39, -48, y) * smooth(29, 17, m);
  if (lip) {
    const v = y + 54.18 - .85 * bell((m - 6) / 4.5) + 3.5 * (m / 18.41) ** 2;
    const width = smooth(20.7, 11.9, m), open = bell(m / 13.8);
    const crest = (3.8 + 1.29 * bell((m - 6) / 3.53)) * bell((v - 3.77) / 3.86);
    const lower = 4.31 * bell((y + 60.18 + .001 * m * m) / 5.44) * bell(m / 13.4);
    const line = (2.73 + 2.03 * open) * bell(v / (1.29 + 1.38 * open));
    const corner = 1.55 * spot((m - 17.6) / 3.9, v / 3.26);
    const chin = 1.11 * spot(m / 16.9, (y + 68.9) / 5.4);
    depth = mix(depth, 74.45 - .00524 * m * m + 3.47 * spot(m / 15, (y + 52) / 15.3)
      + width * (crest + lower - line) - corner - chin, lip);
  }
  const lift = 4.61 * brow - 2.74 * spot((m - 42) / 14, (y - 12) / 10.6);
  const alae = -1.4 * spot(m / 6.8, (y + 35.7) / 6) + .97 * spot((m - 14) / 6.8, (y + 32) / 7.2);
  return [x, y + fade * (lift + alae), mix(z, depth, fade)];
}

function portrait(o: Out): void {
  const first = o.vertexCount, index = o.idx.length;
  visage(o, {
    polished: true, closed: true, sampling: .833, distant: .79, comb,
    width: 1.031, jaw: .014, young: .23, brow: .1, smile: -.28, bridge: 1.17, bow: .8, parted: 1.34,
    planes: model,
  });
  // Only the slit below the upper lip has a strong occlusion in the marble.
  for (let i = first; i < o.vertexCount; i++) {
    const h = o.pos[3 * i + 1] ?? 0;
    if ((o.pos[3 * i + 2] ?? 0) < 23) continue;
    const closedLid = smooth(-35, -12, h);
    const shade = o.shade[i] ?? 1;
    if (o.far) {
      // The single row through the closed lids spans both margins in the
      // distant carving. Carry the shadow of the rolled edge onto this row.
      const x = Math.abs(o.pos[i * 3] ?? 0);
      const lid = spot((x - 30) / 15.8, (h + 7.16) / 3.3);
      const brow = spot((x - 17) / 17.6, (h - 9.72) / 10.4);
      const lip = spot(x / 17.53, (h + 54) / 4.37);
      o.shade[i] = shade * (1 - .41 * lid - .17 * brow - .23 * lip);
    } else {
      o.shade[i] = mix(shade, 1, .54 * closedLid);
    }
  }
  polish(o, first, index, (x, y, z) => {
    const m = Math.abs(x);
    const cut = spot((m - 29) / 20, (y + 5.18) / 3.4) + spot(m / 24, (y + 55) / 4.2);
    return .228 + smooth(28, 65, z) * smooth(54, 36, y) * (.46 - .36 * cut);
  });
  knot(o);
}

export function head(o: Out): void {
  o.part('head', () => { place(o, [-86, 1249, 465], turn(11, 6.5, 18.9), 1.026, () => { portrait(o); }); });
  o.part('curls', () => { curls(o); });
}
