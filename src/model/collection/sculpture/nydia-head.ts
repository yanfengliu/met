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

// Undulations grow from the parting line into the deep S of the outer wave.
// The crest at the ear turns down towards the nape, behind the pinna.
function hair(x: number, h: number, z: number): number {
  const u = Math.abs(x), a = Math.atan2(u, z + 12.6);
  const arc = a * 4, crown = smooth(49, 96, h);
  const wave = smooth(21, 59, u) * smooth(-91, -67, z) * smooth(77, 41, h);
  const bend = wave * (5.5 * Math.sin(.117 * z - .53) + .81 * Math.sin(.197 * z - 1.23));
  const level = h - bend;
  const base = curve(edge, arc, 0) - 2.1 * bell(u / 4) + 1.8 * Math.sin(arc + Math.sign(x));
  const fade = smooth(base - 7, base + 9, level);
  if (fade === 0) return 0;
  const phase = (level + z * .4 - .0011 * x * x) * .256;
  const mass = 3.4 + 8.4 * crown + 6.5 * smooth(27, 69, u) + 4.8 * smooth(-39, -86, z);
  const part = smooth(-74, 3, z) * bell(x / 2.9);
  const lip = bell((level - base - 4) / 4);
  const ridge = 3.6 * Math.sin(phase) - .63 * Math.sin(2 * phase + 1.7)
    + .65 * Math.sin(3 * phase + 2.7) + .32 * Math.sin(4 * phase);
  const wavelet = .71 * Math.sin((h + u * .25 + z * .26 + .04 * bend) * .81) * smooth(108, 86, h);
  return fade * (mass + .84 * lip - 1.74 * part + wave * ridge + wavelet);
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

// Read from Postdlf 02 and Proimos. The upper lid falls towards the
// cheek, turning under the open end of the brow. Fine uninterrupted
// lines are cut into the face itself, including the parted lips.
function model([x, y, z]: V3): V3 {
  const m = Math.abs(x), fade = smooth(24, 57, z);
  if (!fade || y > 58) return [x, y, z];
  const brow = spot((m - 18) / 17.9, (y - 16) / 13.8);
  const cheek = spot((m - 38) / 21, (y + 21) / 18);
  const round = 4.9 * spot((m - 42) / 21, (y + 46) / 18) + 2.8 * spot(m / 25, (y + 86) / 12);
  const forehead = spot((m - 9) / 6.7, (y - 27) / 15) - .7 * spot(m / 6.8, (y - 26) / 12);
  let depth = z + 1.8 * brow + round - 3.2 * cheek + .94 * forehead;
  const orbit = smooth(6, 19, m) * smooth(52, 37, m) * smooth(-18, -9, y) * smooth(17, 2, y);
  if (orbit) {
    const u = (m - 29) / 16.3;
    const v = y + 5.1 - .71 * u;
    const lid = smooth(1.16, .62, Math.abs(u));
    const globe = 7.86 * spot(u * 1.1, (y - 1.68) / 8.91);
    const cut = 1.82 * bell((v - .92) / 2.23) - 1.12 * bell((v + .72) / 1.33);
    const inner = spot((m - 14.2) / 8, (y - 1.2) / 7.4);
    const low = spot((m - 27) / 19, (y + 13) / 8.2);
    depth = mix(depth, 69.3 - .0051 * m * m - 5.9 * inner + globe + lid * cut + 4.18 * low, orbit);
  }
  const nose = smooth(-47, -39, y) * smooth(16, -20, y) * smooth(27, 13, m);
  if (nose) {
    const tip = bell((y + 29) / 8.25);
    const blade = (15.3 + 4.84 * tip) * Math.exp(-Math.pow(m / (9.96 + 1.25 * tip), 2.49)) * smooth(-42, -28, y);
    const wing = spot((m - 11.39) / 5.5, (y + 33) / 6.44);
    const nostril = spot((m - 9.4) / 3.14, (y + 36.3 - .24 * (m - 9)) / 1.92);
    const sill = spot(m / 3.86, (y + 37) / 5.38);
    depth = mix(depth, 76.5 + blade + 7.91 * wing - 3.16 * nostril + 4.05 * sill, nose);
  }
  const lip = smooth(-75, -62, y) * smooth(-39, -48, y) * smooth(29, 16, m);
  if (lip) {
    const v = y + 53.95 - .84 * bell((m - 6) / 4.5) + 1.92 * (m / 19.3) ** 2;
    const u = bell(m / 15);
    const crest = 6.78 * bell((v - 3.65) / 3.67) * bell((m - 6) / 10);
    const lower = 5.21 * bell((y + 59.47) / 4.21) * u;
    const line = 5.62 * smooth(20, 11, m) * bell(v / (1.52 + 1.12 * u));
    const corner = 1.47 * spot((m - 20) / 4.5, v / 4);
    depth = mix(depth, 71.2 + crest + lower - line + 5.68 * u - corner, lip);
  }
  const browLift = 4.12 * brow - .91 * spot((m - 40) / 18, (y - 12) / 14);
  const sweep = 1.27 * spot((m - 46) / 9.4, (y + 4.7) / 10)
    - 1.23 * spot((m - 26) / 8.9, (y + 5) / 8.1);
  const stretch = .89 * spot((m - 9.8) / 8, (y + 51) / 7.5) - .8 * spot((m - 19.5) / 6.9, (y + 55) / 6);
  const roundNose = -1.9 * spot(m / 6.8, (y + 35.7) / 6) + 1.35 * spot((m - 14) / 6.8, (y + 32) / 7.2);
  return [x, y + fade * (browLift + sweep + stretch + roundNose), mix(z, depth, fade)];
}

function portrait(o: Out): void {
  const first = o.vertexCount, index = o.idx.length;
  visage(o, {
    polished: true, closed: true, sampling: .833, distant: .79, hair,
    width: 1.031, jaw: .014, young: .23, brow: .1, smile: -.28, bridge: 1.17, bow: .8, parted: 1.34,
    planes: model,
  });
  polish(o, first, index, (x, y, z) => {
    const m = Math.abs(x);
    const cut = spot((m - 29) / 20, (y + 5.18) / 3.4) + spot(m / 24, (y + 55) / 4.2);
    return .42 + smooth(28, 65, z) * (.31 - .39 * cut);
  });
  knot(o);
}

export function head(o: Out): void {
  o.part('head', () => { place(o, [-86, 1249, 465], turn(11, 6.5, 18.9), 1.026, () => { portrait(o); }); });
  o.part('curls', () => { curls(o); });
}
