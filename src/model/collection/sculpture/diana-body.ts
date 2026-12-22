/** Saint-Gaudens, Diana, 28.101. The long counter-curve of the body from the
 * standing foot to the nape turns towards the bow. All measurements in mm,
 * relative to the centre of the cut globe, +Z out of the catalogue plate. */
import { figure } from './bacchante-body.js';
import { Cage } from './cage.js';
import { bell, spot, TAU, turn } from './carve.js';
import { aim, draw, pressure } from './diana-arms.js';
import { bearing, free, nails } from './diana-legs.js';
import type { Out } from './out.js';
import { add, rot, smooth } from './vec.js';
import type { V3 } from './vec.js';

// x, height above the base, depth, two radii, axial turn, lateral rise
const stations = [
  [31, 1133, 47, 166, 122, 5, 9],
  [34, 1164, 44, 162, 127, 5, 10],
  [37, 1196, 46, 156, 128, 5, 11],
  [43, 1224, 54, 153, 126, 7, 13],
  [49, 1253, 61, 146, 124, 8, 14],
  [55, 1283, 68, 140, 120, 9, 14],
  [66, 1321, 73, 128, 111, 9, 12],
  [72, 1355, 76, 119, 107, 10, 10],
  [74, 1390, 75, 119, 108, 10, 9],
  [71, 1425, 70, 126, 112, 10, 10],
  [68, 1459, 66, 135, 114, 10, 10],
  [66, 1491, 62, 140, 111, 10, 11],
  [65, 1510, 60, 142, 106, 10, 11],
  [64, 1532, 58, 143, 104, 10, 12],
  [63, 1553, 57, 145, 102, 10, 12],
  [62, 1582, 56, 153, 100, 9, 12],
  [62, 1613, 57, 152, 94, 8, 12],
  [62, 1643, 58, 149, 87, 7, 12],
  [63, 1673, 59, 144, 79, 6, 12],
  [64, 1694, 60, 133, 72, 6, 10],
  [64, 1702, 60, 91, 62, 7, 6],
  [61, 1719, 60, 63, 55, 9, 3],
  [60, 1740, 60, 51, 54, 14, 1],
  [59, 1768, 59, 49, 56, 18, 0],
  [56, 1795, 58, 55, 59, 22, -2],
  [56, 1821, 58, 54, 57, 24, -3],
  [60, 1852, 57, 42, 42, 24, -3],
] as const;

function trunk(cage: Cage): number[][] {
  return stations.map(([cx, h, cz, width, depth, twist, rise], j) => {
    const basis = turn(twist);
    return cage.row(Array.from({ length: 24 }, (_, i): V3 => {
      const a = TAU * i / 24, s = Math.sin(a), c = Math.cos(a);
      const x = s * width, u = Math.abs(x);
      let y = h + rise * s;
      let z = c * depth;
      if (j < 3) {
        const f = (3 - j) / 3;
        // The far thigh departs almost vertically. The trailing thigh sweeps
        // across the light, raising the line of the opposite iliac crest.
        y += f * (21 * Math.max(0, c) * s + 12 * s * s - 18 * Math.max(0, -c));
        z += f * (15 * Math.max(0, s) - 8 * Math.max(0, -s));
      }
      if (c > 0) {
        const full = smooth(.02, .42, c);
        const ribs = 1445 - .235 * u;
        const chest = 1540 + (x < 0 ? -5 : 5);
        const clavicle = 1650 + .19 * u + .0002 * u * u;
        const tendon = 15 + .27 * (h - 1681);
        z += full * (
          11 * spot(u / 78, (h - 1193) / 69)
          + 7 * spot((u - 36) / 42, (h - 1349) / 126)
          - 5 * spot(x / 16, (h - 1371) / 104)
          + 6 * bell((h - ribs) / 18)
          - 5 * spot((u - 94) / 25, (h - 1353) / 51)
          + 62 * spot((u - 79) / 62, (h - chest) / 59)
          - 11 * spot((u - 77) / 50, (h - chest + 54) / 17)
          - 7 * spot(x / 24, (h - 1543) / 54)
          + 7 * bell((h - clavicle) / 13)
          - 8 * spot(x / 23, (h - 1668) / 24)
          + 10 * spot((u - tendon) / 12, (h - 1735) / 66));
      } else {
        const blade = spot((u - 88) / 58, (h - 1570 + .16 * x) / 85);
        const seat = spot((u - 75) / 74, (h - 1153) / 92);
        z += (8 + 18 * bell((h - 1150) / 82)) * bell(x / 17) - 18 * blade - 31 * seat;
      }
      return add([cx, y, cz], rot(basis, [x, 0, z]));
    }));
  });
}

/** Small changes of plane on the continuous subdivided skin. In particular
 * preserve the narrow line of the axilla and the hollow below the sternum
 * against much larger, almost planar areas of light on the abdomen. */
function planes([x, y, z]: V3): V3 {
  if (y < 223 || (x < -410 && y < 319)) return nails([x, y, z]);
  if (x > 700 || x < -51 && y > 1708) return pressure([x, y, z]);
  if (y < 980 || y > 1810 || x < -167 || x > 267) return [x, y, z];
  if (z > 80) {
    const front = smooth(80, 138, z);
    const yoke = x < 52 ? 1569 + .47 * (-x - 27) : 1610 + .31 * (x - 153);
    const band = x < 52 ? smooth(-4, -72, x) : .61 * smooth(153, 201, x);
    const lower = 1087 + .0042 * (x - 34) ** 2;
    const breast = x < 83 ? spot((x - 11) / 7, (y - 1551) / 6) : spot((x - 178) / 7, (y - 1567) / 6);
    const relief =
      -4.1 * bell((y - yoke) / 12) * band
      + 3.2 * bell((y - yoke - 20) / 19) * band
      + 3.9 * breast
      - 3.8 * spot((x - 91) / 16, (y - 1618) / 55)
      + 5.3 * spot((x - 89) / 19, (y - 1710) / 78)
      - 6.6 * spot((x - 86) / 12, (y - 1660) / 16)
      + 3.6 * spot((x - 138) / 51, (y - 1663 - .27 * (x - 141)) / 10)
      + 4.1 * spot((x - 16) / 51, (y - 1658 + .14 * (x - 16)) / 11)
      - 7.1 * spot((x - 82) / 8.2, (y - 1268 - .24 * (x - 82)) / 14)
      + 2.3 * spot((x - 76) / 12, (y - 1254) / 12)
      - 3.4 * bell((y - lower) / 15) * smooth(32, 95, Math.abs(x - 34))
      + 5.3 * spot((x - 60) / 42, (y - 1196) / 48);
    return [x + .14 * relief * front, y, z + relief * front];
  }
  const line = 17 + 44 * smooth(1202, 1435, y);
  const hollow = spot((x - line) / 10, (y - 1145) / 85);
  const behind = smooth(17, -15, z);
  const waist = spot((x - line) / 15, (y - 1310) / 105);
  const back = spot((x - line) / 14, (y - 1584) / 128);
  const dimples = spot((Math.abs(x - 30) - 53) / 16, (y - 1268) / 15);
  const fold = spot((Math.abs(x - 13) - 61) / 53, (y - 1071 - .1 * x) / 13);
  return [x, y, z + behind * (14 * hollow + 4.2 * waist + 4.5 * back + 5.8 * dimples + 4.9 * fold)];
}

export function body(o: Out): void {
  o.part('archer', () => {
    const cage = new Cage();
    figure(cage, trunk(cage), [[18, 1091, 114], [13, 1075, 54], [10, 1083, -7]],
      15, aim, draw, bearing, free);
    cage.draw(o, o.far ? 0 : 2, planes);
  });
}
