/** The chiton hangs from the right shoulder alone. It flares into a fan
 * over the belt and gathers in a second, deeper loop at the left hip. */
import { bell, curve, shell, sweep, TAU } from './carve.js';
import { drape } from './cloth.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';

function shoulder(o: Out): void {
  drape(o, [
    [-13, 1245, -99, -271, 1258, -29, 0, 0, -1, 0, 27],
    [-23, 1299, -105, -252, 1314, -35, 0, 0, -1, 36, 23],
    [-45, 1386, -118, -242, 1372, -46, 0, 0, -1, 33, 17],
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

// Independent rims show between the fan and the wound. The upper one
// rises under the pin, the lowest disappears into the loop by the belt.
function rims(o: Out): void {
  const sites = [[-133, 1408, -122], [-201, 1395, -97], [-251, 1385, -56],
    [-270, 1378, 8], [-267, 1377, 61], [-243, 1386, 99], [-213, 1404, 126],
    [-183, 1436, 158], [-161, 1476, 178], [-151, 1517, 176], [-151, 1556, 150]] as const;
  for (let i = 0; i < 5; i++) {
    const cut = 1 - i / 6;
    sweep(o, sites.slice(0, 11 - Math.floor(i * .6)).map(([x, y, z], j) => {
      const end = smooth(5, 9, j), swell = bell((j - 3) / 2.2);
      const r = 16.64 + 2.8 * Math.cos(i * 2.68 - j * .46);
      const toe = smooth(7, 10 - Math.floor(i * .6), j);
      return [x - i * (1.83 * swell + 3.2 * end) + end * 4, y - i * (19 + end * 16)
        + 6.2 * Math.sin(1.8 * i + j * .64), z + 3.2 * i * (1 - 1.1 * end) - 12 * toe,
      r * (.59 + .41 * smooth(0, 2, j)) * (1 - end * cut * .61 - .19 * toe)];
    }), { sides: [7, 17], depth: .63, front: [0, 0, -1], steps: 5, warp: ([x, y, z], a, t) => {
      const v = 1.73 * Math.sin(101 * t - a * 2 - 2 * i) * smooth(.93, .55, t);
      return [x + .67 * v, y + v - .38 * Math.sin(a * 3), z + 1.14 * v];
    } });
  }
}

function gathering(o: Out): void {
  const row = [[.056, 155, 111], [.004, 204, 159], [.064, 221, 181],
    [.23, 228, 187], [.57, 222, 184], [.89, 193, 168], [1, 163, 151], [1.07, 141, 119]];
  shell(o, o.far ? 72 : 206, o.far ? 9 : 25, (a, t) => {
    const k = t * 7, s = Math.sin(a), c = Math.cos(a);
    const front = smooth(.26, 1, c);
    const knot = front * bell((s - .12) / .35);
    const upper = 1283 - 34 * s + 7 * Math.cos(a * 4 + .6);
    const low = 1112 - 42 * s + 91 * knot + 21 * Math.cos(a * 3) * front;
    const lower = low + 8 * Math.cos(14 * a + .56) - 41 * bell((a - 1.06) / .57);
    const y = lower + (upper - lower) * curve(row, k, 0);
    const path = a + .23 * c * (1 - t) * (1 - .56 * knot) + .079 * Math.sin(5 * a + 2.68 * t);
    const pleat = 29 * path + 1.04 * Math.cos(8 * a - 3 * t);
    const d = Math.cos(pleat);
    const m = 14 * (d - .47 * d * d + .21 * Math.sin(pleat * 2 + 1.8));
    const r = (o.far ? .68 : 1) * m * smooth(.084, .35, t) * smooth(1, .72, t)
      + 1.4 * noise(s * 27, y / 11, c * 27);
    return [-137 + (curve(row, k, 1) + r) * s + 16 * t, y,
      38 + (curve(row, k, 2) + r + 16 * knot) * c];
  }, (a, t) => .945 - .13 * bell((t - .17) / .09) + .053 * Math.cos(26 * a + Math.sin(4 * a)));
}

export function amazonChiton(o: Out): void {
  o.part('pin', () => { shoulder(o); });
  o.part('lap', () => { looseEdge(o); });
  o.part('swags', () => { rims(o); });
  o.part('gathering', () => { gathering(o); });
}
