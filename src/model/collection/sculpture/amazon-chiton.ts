/** The chiton hangs from the right shoulder alone. It flares into a fan
 * over the belt and gathers in a second, deeper loop at the left hip. */
import { bell, curve, shell, TAU } from './carve.js';
import { drape } from './cloth.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';

function shoulder(o: Out): void {
  drape(o, [
    [-39, 1240, -25, -238, 1258, 8, 0, 0, -1, 0, 27],
    [-29, 1290, -78, -242, 1314, 7, 0, 0, -1, 36, 23],
    [-45, 1386, -114, -232, 1372, -37, 0, 0, -1, 33, 17],
    [-69, 1445, -132, -229, 1419, -55, 0, 0, -1, 27, 21],
    [-99, 1508, -138, -194, 1461, -106, 0, 0, -1, 9, 17],
    [-126, 1561, -115, -170, 1537, -118, 0, 0, -1, 5, 14],
    [-144, 1611, -90, -169, 1608, -84, 0, .45, -1, 3, 11],
    [-160, 1658, -40, -175, 1653, -37, 0, .82, -.37, 1, 12],
    [-161, 1670, 12, -176, 1661, 9, 0, 1, .24, 1, 11],
    [-156, 1653, 66, -169, 1652, 68, 0, .67, 1, 1, 9],
    [-148, 1611, 106, -165, 1610, 106, 0, .48, 1, 1, 10],
    [-127, 1562, 142, -159, 1569, 141, 0, .26, 1, 4, 13],
    [-114, 1507, 166, -158, 1510, 177, 0, .12, 1, 7, 13],
    [-101, 1447, 162, -173, 1450, 164, 0, .06, 1, 9, 14],
    [-90, 1391, 156, -211, 1390, 135, 0, 0, 1, 15, 17],
    [-78, 1341, 157, -252, 1341, 86, -.15, 0, 1, 31, 22],
    [-75, 1314, 170, -279, 1309, 67, -.12, 0, 1, 34, 22],
    [-77, 1285, 166, -285, 1273, 47, -.12, 0, 1, 38, 23],
    [-90, 1254, 154, -283, 1243, 48, 0, 0, 1, 0, 26],
  ], {
    sides: [34, 88], density: 3,
    fold: (u, k) => {
      const scale = smooth(5.9, 2, k) + smooth(11.4, 15.7, k);
      const x = 6.31 * u + .11 * Math.cos(.811 * k + 6.1 * u) + .098 * Math.sin(13 * u + k * .42);
      const v = Math.cos(TAU * x);
      const edge = smooth(0, .129, Math.min(u, 1 - u));
      return (o.far ? .57 : 1) * (.46 + .54 * edge) * (.21 + scale * 8.3)
        * (v - .39 * v * v + .26 * Math.sin(3.12 * x + .35 * k));
    },
  });
}

function looseEdge(o: Out): void {
  // The outer edge goes across the gathering and hangs free over the
  // wrist-side thigh. The short end is tucked into the stone bridge.
  drape(o, [
    [-154, 1631, 82, -168, 1639, 82, 0, .5, 1, 1, 8],
    [-125, 1551, 137, -149, 1559, 163, 0, .47, 1, 3, 11],
    [-101, 1493, 149, -133, 1509, 181, 0, .12, 1, 4, 12],
    [-71, 1428, 148, -107, 1441, 172, .26, .08, 1, 2, 14],
    [-32, 1361, 154, -98, 1379, 171, .27, 0, 1, 3, 16],
    [15, 1311, 143, -88, 1319, 187, .42, 0, 1, 7, 17],
    [48, 1274, 111, -78, 1263, 212, .42, 0, 1, 17, 21],
    [69, 1233, 85, -65, 1216, 216, .42, 0, 1, 22, 20],
    [84, 1188, 61, -37, 1167, 211, .46, 0, 1, 17, 21],
    [92, 1138, 46, 24, 1115, 171, .72, 0, 1, 14, 17],
    [94, 1101, 38, 79, 1111, 124, .88, 0, .51, 5, 14],
    [75, 1098, 37, 75, 1088, 115, .89, 0, .5, 0, 9],
  ], {
    sides: [28, 74], density: 3,
    fold: (u, k) => {
      const f = TAU * (u * 6.3 + .143 * Math.cos(1.2 * k + u * 4.3) + .18 * Math.sin(u * 8 - k * .32));
      return (o.far ? .47 : 1) * (.4 + 3.6 * smooth(1, 5, k)) * (.35 + .65 * smooth(0, .21, Math.min(u, 1 - u)))
        * (Math.cos(f) - .26 * Math.sin(1.93 * f + k * .084));
    },
  });
}

// DP278758 shows one deep lap. Four grooves part the lower face, with
// an oblique nick across the ridges. Follow the edge from behind the
// shoulder to the short fan under the fastening.
function rims(o: Out): void {
  drape(o, [
    [-126, 1465, -68, -123, 1287, -42, 0, 0, -1, 0, 12],
    [-164, 1452, -96, -168, 1284, -64, 0, 0, -1, 5, 18],
    [-203, 1431, -96, -209, 1280, -62, -.42, 0, -.94, 8, 18],
    [-249, 1403, -63, -244, 1276, -41, -.72, 0, -.68, 7, 19],
    [-276, 1385, -27, -263, 1277, -7, -.94, 0, -.35, 10, 20],
    [-286, 1381, 23, -288, 1264, 34, -1, 0, 0, 9, 17],
    [-284, 1384, 64, -284, 1265, 76, -.96, 0, .28, 9, 17],
    [-256, 1395, 99, -254, 1280, 105, -.62, 0, .81, 7, 15],
    [-212, 1411, 132, -218, 1284, 133, -.53, 0, .91, 5, 14],
    [-181, 1448, 155, -187, 1291, 144, -.52, 0, .94, 4, 15],
    [-161, 1481, 171, -151, 1302, 142, -.21, 0, 1, 2, 12],
    [-150, 1526, 162, -123, 1346, 129, 0, 0, 1, 1, 9],
    [-149, 1555, 126, -116, 1419, 116, 0, 0, 1, 0, 6],
  ], {
    sides: [36, 98], density: 4,
    fold: (u, k) => {
      const fan = .51 * smooth(6, 10.5, k) * (1 - u);
      const line = 4.87 * u + .094 * Math.sin(k * 1.14 - 7.2 * u) + .11 * Math.cos(k * .38 + 10.4 * u);
      const phase = TAU * (line + fan);
      const v = Math.cos(phase - .91);
      const edge = smooth(0, .06, Math.min(u, 1 - u));
      const h = .84 * edge * (o.far ? .62 : 1) * (6.4 + 1.92 * Math.sin(.84 * k + 3.7 * u));
      const chisel = Math.sin(3.92 * k - 4.43 * u + .57 * Math.cos(k * 1.88 + 8.4 * u));
      const cut = 1.67 * bell(chisel / .41) * (.68 + .32 * Math.sin(18.6 * u + 2 * k));
      return h * (v - .52 * v * v + .21 * Math.sin(2 * phase + .36) - .26 * cut);
    },
  });
}

function gathering(o: Out): void {
  // Follow the returned lower rim, then rise towards the tighter belt.
  // The whole cross section turns about a point inside the waist. Keep the
  // angular stations in order even in the narrow space behind the knot.
  const row = [[.12, .59], [.01, .84], [.044, .968], [.21, 1], [.53, .977],
    [.85, .919], [.99, .83], [1.047, .761], [1.063, .62]];
  shell(o, o.far ? 70 : 220, o.far ? 10 : 29, (a, t) => {
    const k = t * 8, s = Math.sin(a), c = Math.cos(a);
    const front = smooth(.1, .89, c);
    const knot = smooth(.35, .91, c) * bell((s - .069) / .304);
    const draped = smooth(.15, .65, s) * smooth(.1, .42, c);
    const cut = smooth(.16, -.74, c) * smooth(.55, -.24, s);
    const left = smooth(.6, -.51, s);
    const upper = 1281 - 27 * s + 12 * knot + 6 * Math.cos(a * 4 + .6);
    const low = 1136 + 39 * left + 51 * knot - 50 * draped + 8 * Math.cos(5 * a);
    const wave = Math.cos(14 * a + .37) + .52 * Math.sin(11 * a - .52);
    const path = a + .166 * c * (1 - t) * (1 - .55 * knot) + .072 * Math.sin(4 * a + 3.68 * t);
    const q = 31 * path + .786 * Math.cos(8 * a - 2.62 * t) + .32 * Math.sin(a * 11 + 5.3 * t);
    const d = Math.cos(q);
    const folds = (o.far ? 8 : 11.9) * (.72 + .28 * front) * (d - .37 * d * d + .25 * Math.cos(q * 2 + .9));
    const y = low + (upper - low) * curve(row, k, 0)
      + (7.7 * wave - 3.2 * d) * smooth(.86, .2, t);
    const level = curve(row, k, 1);
    const relief = smooth(.043, .32, t) * smooth(.97, .62, t) * folds
      + 1.6 * noise(s * 25, y / 14, c * 25);
    const w = 228 - 65 * cut - 28 * smooth(.48, .97, s);
    const h = 172 - 44 * cut + 18 * front * left + 7 * knot;
    const loop = .96 - .21 * draped;
    const r = level * loop;
    return [-134 + (w * r + relief) * s + 13 * t, y, 63 + (h * r + relief) * c];
  }, (a, t) => .945 - .093 * bell((t - .15) / .09) + .037 * Math.cos(26 * a + Math.sin(4 * a)));
}

export function amazonChiton(o: Out): void {
  o.part('pin', () => { shoulder(o); });
  o.part('lap', () => { looseEdge(o); });
  o.part('swags', () => { rims(o); });
  o.part('gathering', () => { gathering(o); });
}
