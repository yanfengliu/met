/** Torso and both arms in one subdivision net. From the front the right
 * arm rises across the left of the image. The other arm ends abruptly at
 * the capital. Coordinates in mm from the middle of the rectangular base. */
import { Cage } from './cage.js';
import { bell, spot, TAU, turn } from './carve.js';
import type { Node } from './carve.js';
import { hand, handPoint } from './hand.js';
import { shoulders } from './limb.js';
import type { Limb } from './limb.js';
import type { Out } from './out.js';
import { add, noise, norm, rot, smooth, sub } from './vec.js';
import type { V3 } from './vec.js';

// Height, centre, transverse and sagittal radii, yaw and slope. The waist
// moves out over the straight right leg. The neck inclines the other way.
const trunk = [
  [1110, -139, 29, 174, 126, 5, -3],
  [1190, -130, 27, 164, 125, -1, -11],
  [1269, -112, 17, 145, 114, -5, -19],
  [1314, -99, 13, 151, 119, -7, -21],
  [1363, -91, 10, 166, 128, -9, -24],
  [1388, -86, 9, 173, 129, -9, -24],
  [1404, -84, 7, 178, 129, -7, -23],
  [1429, -81, 5, 183, 127, -6, -24],
  [1456, -78, 2, 187, 126, -5, -26],
  [1484, -75, -2, 189, 124, -3, -27],
  [1516, -73, -4, 185, 122, 0, -30],
  [1555, -70, -7, 177, 114, 2, -33],
  [1586, -68, -9, 162, 106, 4, -36],
  [1610, -68, -10, 142, 98, 5, -36],
  [1630, -68, -10, 114, 88, 5, -34],
  [1647, -70, -9, 94, 77, -4, -28],
  [1667, -77, -8, 77, 71, -11, -18],
  [1697, -86, -6, 71, 69, -13, -6],
  [1742, -102, -2, 69, 77, -15, 7],
  [1772, -114, 1, 76, 81, -16, 12],
  [1803, -123, 10, 70, 68, -16, 14],
  [1835, -132, 21, 50, 45, -16, 11],
] as const;

function chest(cage: Cage): number[][] {
  return trunk.map(([h, cx, cz, w, d, yaw, slope]) => {
    const basis = turn(yaw);
    return cage.row(Array.from({ length: 28 }, (_, i) => {
      const a = TAU * i / 28, s = Math.sin(a), c = Math.cos(a);
      const side = Math.max(0, s);
      const socket = 40 * side ** 5 * bell((h - 1493) / 69) + 24 * s ** 6 * bell((h - 1557) / 56);
      const x = s * (w - socket) + 10 * side ** 3 * bell((h - 1630) / 47);
      const y = h + slope * s + 28 * side ** 3 * bell((h - 1615) / 41);
      const u = Math.abs(x), high = x > 0 ? -19 : 18;
      let depth = c * d;
      if (c > 0) {
        const mass = spot((u - (x > 0 ? 133 : 105)) / 77, (y - 1486 - high) / 77);
        const flank = spot((u - 128) / 54, (y - 1518 - high) / 112);
        const hollow = spot((u - 115) / 52, (y - 1414 - high) / 19);
        const sternum = spot(x / 18, (y - 1518) / 75);
        const line = 1610 + .078 * u - .21 * x + 7 * Math.sin(.032 * u);
        const collar = bell((y - line) / 12) * smooth(4, 33, u);
        const throat = spot((u - 24 - .42 * (y - 1648)) / 16, (y - 1690) / 64);
        const dent = spot((x + 10) / 22, (y - 1611) / 19);
        depth += smooth(0, .35, c) * (81 * mass + 18 * flank - 9 * hollow - 5 * sternum
          + 9 * collar + 7 * throat - 10 * dent - 4 * bell((y - 1302) / 23));
      } else {
        const scapula = spot((u - 95) / 70, (y - 1529 + x * .18) / 82);
        depth += 9 * bell(x / 24) - 13 * scapula;
      }
      const axilla = spot((h - 1495) / 90, (i - 6.2) / 1.42);
      return add([cx + 7.3 * axilla, y + 12 * axilla, cz - 33 * axilla], rot(basis, [x, 0, depth]));
    }));
  });
}

function rest(): NonNullable<Limb['finish']> {
  const wrist: V3 = [-142, 2009, 59], knuckles: V3 = [-53, 1964, 39];
  const back = norm([.43, .89, .03]);
  const f: Node[][] = [
    [[-53, 45, -5, 15], [-59, 62, -9, 14], [-56, 85, -21, 13], [-51, 100, -31, 11.7]],
    [[-33, 104, -2, 12], [-34, 119, -4, 11.4], [-33, 145, -12, 11], [-32, 157, -25, 9.6], [-30, 161, -37, 8]],
    [[-10, 110, -1, 12], [-10, 130, -6, 11.2], [-11, 153, -17, 11], [-10, 165, -31, 9.3], [-9, 169, -44, 8]],
    [[12, 110, -1, 11.8], [12, 125, -7, 11.3], [11, 146, -17, 10.2], [11, 157, -30, 9.1], [11, 160, -41, 8]],
    [[33, 102, -3, 10.8], [32, 115, -7, 10.2], [31, 127, -15, 9.5], [30, 135, -25, 8.7], [29, 139, -32, 7.3]],
  ];
  const fingers = f.map(row => row.map(n => handPoint(wrist, sub(knuckles, wrist), back, n)));
  return hand({ left: false, wrist, knuckles, back, width: 44, fingers });
}

const high: Limb = {
  start: [-.86, .43, .28], forward: [.17, -.06, 1], end: [.984, .03, -.15], finish: rest(),
  rows: [
    [-244, 1609, 20, 73, 77], [-265, 1641, 39, 74, 76], [-285, 1680, 60, 71, 72],
    [-311, 1730, 89, 67, 71], [-329, 1780, 116, 60, 67], [-339, 1822, 136, 56, 60],
    [-348, 1862, 149, 54, 55], [-346, 1896, 151, 55, 50], [-321, 1925, 142, 56, 51],
    [-288, 1947, 124, 55, 52], [-252, 1964, 103, 47, 48], [-213, 1981, 85, 38, 45],
    [-172, 1998, 68, 30, 41], [-152, 2007, 61, 27, 37], [-142, 2009, 59, 27, 37],
  ],
  sculpt: ([x, y, z], a, i) => {
    const low = smooth(1.4, 0, i), f = Math.sin(a);
    const peak = spot((x + 353) / 55, (y - 1915) / 38);
    return [x + 14 * f * low - 4 * peak, y - 12 * f * low + 4 * peak,
      z + 7 * Math.cos(a) * bell((i - 3) / 1.6)];
  },
};

const low: Limb = {
  start: [.97, -.24, -.08], forward: [.01, .1, 1], end: [-.13, -.12, 1],
  rows: [
    [120, 1548, -19, 67, 84], [143, 1529, -29, 64, 80], [149, 1501, -37, 62, 77],
    [154, 1462, -45, 58, 68], [161, 1405, -53, 55, 62], [170, 1357, -54, 49, 56],
    [179, 1312, -53, 47, 53], [182, 1282, -39, 48, 51], [181, 1270, -11, 53, 54],
    [177, 1271, 30, 55, 56], [169, 1273, 74, 50, 51], [162, 1271, 110, 43, 43],
    [158, 1269, 135, 37, 37], [157, 1268, 139, 36, 35], [156, 1267, 142, 32, 31],
    [156, 1267, 142.2, 23, 24],
  ],
  tip: [155, 1266, 142],
  sculpt: ([x, y, z], a, i) => {
    const k = Math.sin(a) * smooth(2, 0, i);
    const pit = Math.max(0, Math.sin(a + .16)) ** 2 * smooth(1, 0, i);
    const tool = smooth(11, 14, i) * noise(x / 15, y / 11, 12);
    const rear = Math.max(0, -Math.cos(a)), inside = Math.max(0, Math.sin(a - .1));
    const fold = rear * inside * smooth(1, 0, i);
    return [x - 14 * k - 11 * pit - 9 * fold + 11 * inside * bell((i - 1.5) / .96),
      y + 12 * k - 2 * pit - 13 * fold + 14 * Math.max(0, -k),
      z + 1.68 * tool + 4 * Math.max(0, Math.cos(a)) * smooth(2, 0, i)];
  },
};

export function amazonBody(o: Out): void {
  o.part('torso', () => {
    const net = new Cage();
    shoulders(net, chest(net), 9, low, high);
    net.draw(o);
  });
}
