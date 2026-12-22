/** Hamilton Aphrodite, L.2023.5. Coordinates in mm, +z facing the north
 * threshold of the Jaharis Gallery. Collar, torso, arms, palms, legs and
 * feet share an uninterrupted surface, including the raised heel. */
import { figure } from './bacchante-body.js';
import { Cage } from './cage.js';
import { bell, spot, TAU, turn } from './carve.js';
import type { Out } from './out.js';
import { add, rot, smooth } from './vec.js';
import type { V3 } from './vec.js';
import { joins } from './aphrodite-joins.js';
import { highArm, lowArm, nail } from './aphrodite-hands.js';
import { bent, supporting, toes } from './aphrodite-legs.js';

// The hip rises to the left, but the shoulders fall the other way.
// Axes of transverse sections, half-width, half-depth, turn and lift.
const trunk = [
  [7, 930, -31, 189, 134, 11, 18],
  [10, 961, -36, 187, 143, 10, 18],
  [9, 988, -42, 185, 148, 8, 18],
  [7, 1013, -45, 181, 148, 7, 17],
  [4, 1040, -47, 175, 145, 5, 16],
  [1, 1063, -47, 173, 138, 3, 14],
  [-3, 1085, -48, 166, 132, 2, 10],
  [-6, 1119, -49, 146, 124, 0, 7],
  [-8, 1140, -47, 135, 117, -1, 5],
  [-9, 1162, -45, 134, 115, -2, 4],
  [-10, 1194, -42, 134, 111, -3, 2],
  [-12, 1225, -37, 136, 108, -5, 1],
  [-13, 1252, -33, 140, 109, -6, 0],
  [-14, 1280, -25, 144, 110, -7, -2],
  [-16, 1304, -19, 148, 113, -9, -3],
  [-16, 1326, -15, 151, 112, -10, -3],
  [-16, 1355, -11, 156, 109, -11, -4],
  [-16, 1380, -8, 160, 108, -11, -5],
  [-15, 1410, -4, 163, 104, -10, -6],
  [-15, 1440, 1, 179, 101, -9, -7],
  [-15, 1474, 6, 194, 98, -8, -7],
  [-15, 1502, 10, 190, 91, -6, -7],
  [-17, 1526, 14, 152, 83, -4, -7],
  [-18, 1545, 21, 98, 76, -1, -8],
  [-18, 1558, 29, 68, 68, 4, -7],
  [-18, 1581, 40, 62, 66, 11, -6],
  [-14, 1610, 53, 63, 66, 19, -4],
  [-11, 1645, 62, 61, 64, 25, -2],
  [-10, 1682, 73, 63, 64, 29, 0],
  [-10, 1711, 87, 54, 55, 29, 0],
] as const;

function body(cage: Cage): number[][] {
  return trunk.map(([cx, h, cz, w, d, yaw, rise], j) => {
    const basis = turn(yaw);
    return cage.row(Array.from({ length: 24 }, (_, i): V3 => {
      const a = i * TAU / 24, s = Math.sin(a), c = Math.cos(a);
      const hollow = bell((h - 1407) / 73);
      const u = w * s - (s < 0 ? 44 : 31) * s ** 7 * hollow;
      const q = Math.abs(u), hip = [1, .70, .40, .19, .04][j] ?? 0;
      const y = h + rise * s + hip * (41 * Math.max(0, c) - 33 * Math.max(0, -c))
        + 16 * smooth(116, 180, q) * bell((h - 1512) / 36);
      let z = c * d, x = u;
      if (c > 0) {
        const shoulder = h - 1496 - .36 * q + .0022 * q * q;
        const chest = h - 1361 + Math.sin(1.6 * s) * 2;
        const side = spot((q - 83) / 71, chest / 70);
        x += 32 * smooth(0, .47, c) * spot((u - 123) / 49, (h - 1344) / 71);
        const arch = h - 1236 + .20 * q, thigh = h - 956 - .39 * q;
        z += smooth(0, .42, c) * (
          60 * side + 25 * spot((q - 109) / 48, (chest + 17) / 54)
          + 15 * spot((u - 115) / 52, (h - 1323) / 47)
          - 11 * spot((q - 85) / 70, (chest + 67) / 18)
          - 6 * spot(u / 18, (h - 1395) / 74)
          - 11 * spot((q - 138) / 21, (h - 1418) / 40)
          + 7 * spot((q - 80) / 69, shoulder / 16)
          - 8 * spot(u / 19, (h - 1501) / 14)
          + 6 * spot((q - 27 - .33 * (h - 1550)) / 12, (h - 1560) / 59)
          + 5 * spot((q - 83) / 60, arch / 28)
          - 8 * spot((u + 3) / 18, (h - 1137) / 14)
          + 17 * spot(u / 102, (h - 1071) / 74)
          - 5 * spot((q - 91) / 58, thigh / 16)
          + 7 * spot(u / 41, (h - 980) / 43)
        );
      } else {
        z += 9 * bell(u / 20) - 14 * spot((q - 80) / 70, (h - 1422) / 80)
          - 6 * spot((q - 39) / 53, (h - 1174) / 181)
          + 6 * spot((q - 66) / 13, (h - 1079) / 20)
          + 28 * spot(u / 20, (h - 932) / 86)
          - 44 * spot((q - 92) / 83, (h - 947) / 103);
      }
      return add([cx, y, cz], rot(basis, [x, 0, z]));
    }));
  });
}

function planes(p: V3): V3 {
  const [x, y, z] = p;
  if (y < 75 && z > -10) return toes(p);
  if ((y > 1226 && y < 1390 && z > 75 && x > 0) || (y > 804 && y < 1000 && z > 109 && x < -8)) {
    const tip = nail(p);
    if (tip !== p) return tip;
  }
  if (z > 30 && y > 1030 && y < 1460) {
    const dx = x + 12;
    const navel = spot(dx / 11.5, (y - 1133 + .11 * dx) / 6.7);
    const nipple = Math.hypot(x - (x < 0 ? -124 : 96), y - (x < 0 ? 1365 : 1355));
    const tip = 4.8 * bell(nipple / 7) + 2.9 * bell(nipple / 16);
    return [x, y, z + (tip - 7 * navel) * smooth(180, 162, z)];
  }
  return p;
}

export function aphroditeBody(o: Out): void {
  const cage = new Cage();
  figure(cage, body(cage), [[-4, 899, 44], [3, 881, -16], [18, 870, -94]],
    17, lowArm, highArm, supporting, bent);
  o.part('body', () => {
    cage.draw(o, o.far ? 0 : 2, planes);
    joins(o);
  });
}
