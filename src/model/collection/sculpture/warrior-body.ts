/** The deep backward lean, dropped left shoulder and narrow bridge across
 * the thighs in 25.116. All measurements are millimetres from the centre
 * of the underside of the sloping block. One skin from neck to toes. */
import { figure } from './bacchante-body.js';
import { Cage } from './cage.js';
import { bell, spot, TAU, turn } from './carve.js';
import type { Out } from './out.js';
import { add, rot, smooth } from './vec.js';
import type { V3 } from './vec.js';
import { raised, shield } from './warrior-arms.js';
import { relief } from './warrior-relief.js';
import { advance, trail } from './warrior-legs.js';

// Centre, transverse and sagittal radii, twist and rise on the left.
const trunk = [
  [-237, 1202, -98, 194, 133, -11, 15],
  [-236, 1241, -102, 191, 146, -9, 12],
  [-238, 1276, -102, 187, 151, -8, 10],
  [-238, 1303, -107, 182, 149, -6, 9],
  [-237, 1321, -110, 175, 143, -4, 6],
  [-235, 1343, -112, 177, 141, -1, 4],
  [-236, 1375, -117, 181, 142, 2, 1],
  [-235, 1415, -121, 172, 139, 4, 1],
  [-235, 1448, -127, 166, 136, 6, -4],
  [-236, 1487, -134, 165, 134, 7, -5],
  [-237, 1521, -142, 172, 135, 7, -9],
  [-238, 1559, -149, 179, 136, 8, -9],
  [-241, 1594, -156, 186, 139, 9, -12],
  [-243, 1623, -160, 194, 145, 10, -15],
  [-245, 1656, -164, 201, 148, 10, -18],
  [-244, 1693, -168, 212, 145, 11, -19],
  [-241, 1726, -171, 216, 146, 11, -21],
  [-239, 1763, -172, 224, 142, 11, -23],
  [-235, 1801, -175, 222, 132, 11, -24],
  [-231, 1835, -170, 218, 122, 11, -24],
  [-227, 1871, -163, 199, 108, 11, -23],
  [-222, 1894, -153, 162, 98, 12, -19],
  [-219, 1908, -145, 126, 85, 13, -15],
  [-217, 1922, -137, 94, 78, 14, -11],
  [-214, 1944, -122, 82, 77, 15, -8],
  [-212, 1963, -104, 87, 78, 16, -7],
  [-207, 1994, -84, 84, 72, 17, -5],
  [-205, 2010, -72, 71, 61, 18, 0],
] as const;

function torso(cage: Cage): number[][] {
  return trunk.map(([x, h, z, w, d, yaw, rise], j) => {
    const axes = turn(yaw);
    return cage.row(Array.from({ length: 24 }, (_, i): V3 => {
      const a = i * TAU / 24, s = Math.sin(a), c = Math.cos(a);
      const hollow = s ** 7 * (s < 0 ? 37 : 57) * bell((h - 1780) / 63);
      const side = 36 * Math.max(0, s) ** 5 * bell((h - 1696) / 114);
      const u = w * s - hollow - side, q = Math.abs(u);
      const hip = [1, .68, .29, .08][j] ?? 0;
      const y = h + rise * s + hip * (23 * Math.max(0, c) - 29 * Math.max(0, -c))
        + smooth(136, 202, q) * smooth(1816, 1870, h) * (s < 0 ? 25 : 40);
      let v = d * c + hip * s * 20;
      if (c > 0) {
        const pectoral = h - 1717 + .053 * u - 4 * Math.sin(q * .04);
        const collar = h - 1857 - .293 * q + .0016 * q * q;
        const waist = h - 1326 - 48 * smooth(22, 151, q);
        const belly = h - 1398;
        const rib = h - 1584 + q * .44;
        const tendon = q - 38 - .29 * (h - 1923);
        v += smooth(0, .44, c) * (
          46 * spot((q - 114) / 82, pectoral / 85)
          + 19 * spot((q - 147) / 56, (pectoral - 54) / 68)
          - 16 * spot((q - 90) / 75, (pectoral + 83) / 16)
          - 7 * spot(u / 17, (h - 1735) / 81)
          - 8 * spot((q - 157) / 16, (h - 1806) / 51)
          + 11 * spot((q - 74) / 79, collar / 17)
          - 9 * spot(u / 26, (h - 1863) / 16)
          + 8 * spot(tendon / 17, (h - 1938) / 57)
          - 5 * spot(u / 13, (h - 1938) / 55)
          + 5 * spot((q - 93) / 71, rib / 24)
          + 8 * spot((q - 44) / 46, (h - 1514) / 121)
          - 5 * spot(u / 16, (h - 1548) / 137)
          + 12 * spot(u / 105, belly / 67)
          - 9.7 * spot((u + 3) / 12, (h - 1416) / 14)
          - 9 * spot((q - 112) / 58, waist / 19)
          + 7 * spot((q - 114) / 48, (waist - 24) / 30)
          + 8 * spot((q - 46) / 59, (h - 1250) / 46)
        );
      } else {
        v += 9 * bell(u / 19) - 17 * spot((q - 98) / 76, (h - 1772 + .19 * u) / 91)
          - 11 * spot((q - 54) / 68, (h - 1527) / 167)
          + 13 * spot(u / 16, (h - 1219) / 109)
          - 32 * spot((q - 92) / 72, (h - 1227) / 87);
      }
      return add([x, y, z], rot(axes, [u, 0, v]));
    }));
  });
}

export function warriorBody(out: Out): void {
  const cage = new Cage();
  figure(cage, torso(cage), [[-236, 1166, -29], [-225, 1156, -91], [-221, 1151, -154]],
    16, shield, raised, advance, trail);
  out.part('body', () => { cage.draw(out); relief(out); });
}
