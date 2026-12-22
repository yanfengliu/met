/** The cast shows the little fingers turned in, the left thumb crossing
 * the index and the opposite thumb returning under the nock. The pose of
 * each knuckle is set in the same frame as the arrow and the bow. */
import { bell, spot } from './carve.js';
import { hand } from './hand.js';
import type { Limb } from './limb.js';
import { mix, smooth } from './vec.js';
import type { V3 } from './vec.js';

const wrist: V3 = [752, 1728, 82];
const grasp = hand({
  left: true, wrist, back: [-.18, .04, -1], knuckles: [826, 1755, 74], width: 40,
  fingers: [
    [[768, 1785, 99, 14.5], [779, 1788, 111, 16.5], [799, 1788, 119, 14.3],
      [811, 1784, 125, 14.8], [824, 1777, 128, 12.1], [832, 1774, 126, 10.8]],
    [[826, 1786, 76, 11.1], [840, 1785, 77, 15.2], [849, 1783, 87, 13.1],
      [850, 1782, 101, 10.3], [842, 1781, 114, 9.9], [833, 1780, 119, 9]],
    [[834, 1766, 74, 10.6], [849, 1767, 78, 13.75], [855, 1765, 90, 12.7],
      [855, 1763, 107, 11.9], [844, 1761, 121, 11.2], [829, 1760, 124, 10.8], [819, 1761, 123, 9.2]],
    [[838, 1746, 72, 9.81], [851, 1747, 79, 14], [854, 1745, 93, 12.7],
      [853, 1744, 108, 11.2], [843, 1743, 121, 10.1], [830, 1742, 124, 9.8], [819, 1743, 122, 8.9]],
    [[839, 1726, 73, 9.04], [847, 1727, 82, 12.36], [851, 1728, 94, 11.2],
      [852, 1727, 107, 9.9], [845, 1726, 117, 9.4], [834, 1725, 122, 8.4]],
  ],
});

export const aim: Limb = {
  start: [1, .08, .046], forward: [.12, 0, 1], end: [.94, .35, .01],
  rows: [
    [218, 1662, 59, 54, 66], [245, 1666, 60, 54, 63],
    [276, 1666, 60, 51, 56], [312, 1662, 67, 47, 52],
    [356, 1662, 76, 47, 49], [394, 1663, 82, 46, 46],
    [426, 1666, 86, 42, 43], [446, 1668, 88, 39, 43],
    [461, 1667, 89, 41, 44], [475, 1668, 89, 43, 42],
    [496, 1672, 87, 44, 43], [532, 1676, 84, 45, 45],
    [574, 1681, 81, 43, 43], [611, 1686, 78, 39, 40],
    [657, 1695, 76, 32, 35], [696, 1706, 77, 29, 32],
    [728, 1718, 79, 29, 31], [...wrist, 27, 27],
  ],
  sculpt: ([x, y, z], a, j) => {
    const b = Math.sin(a), c = Math.cos(a);
    const blade = spot((j - .8) / 1.7, (b + .61) / .41);
    const flex = bell((j - 4) / 2.1) * Math.max(0, c - .35 * b) ** 4;
    const bone = bell((j - 8) / .94) * Math.min(0, c + .59 * b) ** 4;
    const web = spot((j - 7.6) / 1.6, (b + .93) / .43);
    const ridge = bell((j - 13.5) / 2.4) * Math.max(0, .57 * c - .75 * b) ** 4;
    const wrist = bell((j - 16.2) / 1.3) * Math.cos(4 * a);
    return [x, y + 3 * blade - 2 * bone - 3 * web + 3 * ridge, z + 3.7 * flex - 4 * bone + 1.4 * wrist];
  },
  finish: grasp,
};

/** Broaden the webs at the heel of the grip and flatten the nails where
 * they press the shaft. Leave the thumb pad round behind the nock. */
export function pressure(p: V3): V3 {
  const [x, y, z] = p;
  if (x > 706 && y > 1670) {
    const root = spot((x - 811) / 34, (y - 1751) / 38);
    const palm = spot((x - 793) / 23, (y - 1754) / 36);
    const ridge = 1.92 * Math.cos(.28 * (y - 1730) + .53 * (x - 814) / 19);
    const web = smooth(91, 62, z) * root;
    const thumb = spot((x - 826) / 12, (y - 1779 + .31 * (x - 826)) / 7);
    const crease = smooth(121, 132, z) * (1.43 * thumb + 1.51 * bell((x - 819) / 4) * thumb);
    const rise = smooth(84, 110, z) * palm;
    const fold = spot((x - 803) / 24, (z - 81) / 24) * smooth(1752, 1782, y);
    const press = smooth(92, 117, z) * spot((x - 802) / 23, (y - 1784) / 19);
    const side = spot((x - 849) / 16, (y - 1757) / 39);
    const line = .31 * (y - 1734) + .061 * (z - 93);
    const joint = spot((x - 850) / 12, (z - 103) / 22) * Math.sin(line);
    const chisel = 1.5 * bell((x - 842) / 2.1) * smooth(120, 129, z) * smooth(1773, 1763, y);
    return [x + 3 * root + 1.75 * joint + 3.8 * press, y + .81 * web + 13.2 * fold - 2 * press - .03 * side * (y - 1757),
      z - (5.2 + ridge) * web + 9 * rise - crease - chisel - 7.8 * press];
  }
  if (x < -51 && x > -222 && y > 1708) {
    const below = smooth(137, 107, z) * spot((x + 140) / 41, (y - 1788) / 48);
    const hand = smooth(149, 167, z) * spot((x + 127) / 32, (y - 1775) / 46);
    const pull = 1.7 * Math.sin(.277 * (y - 1750) - .034 * (x + 117));
    return [x + 2.5 * below, y - 14.5 * below, z + 5.3 * below + hand * (2.41 + pull)];
  }
  return p;
}

const right: V3 = [-186, 1757, 144];
const returnHand = hand({
  left: false, wrist: right, knuckles: [-125, 1777, 155], back: [-.22, .54, .84], width: 38,
  fingers: [
    [[-160, 1796, 113, 12.5], [-141, 1801, 104, 13.1], [-123, 1790, 99, 12.6],
      [-103, 1775, 101, 11.6], [-94, 1766, 111, 10.5], [-82, 1765, 122, 9.3]],
    [[-111, 1803, 136, 9.65], [-95, 1801, 129, 13.7], [-83, 1806, 116, 11.3],
      [-79, 1792, 114, 10.6], [-78, 1781, 121, 10.1], [-84, 1776, 129, 9.3]],
    [[-112, 1786, 151, 9.8], [-91, 1788, 147, 13.5], [-77, 1787, 144, 11.5],
      [-72, 1777, 139, 11.2], [-77, 1767, 137, 10.7], [-87, 1764, 136, 9.9]],
    [[-107, 1770, 163, 9.9], [-91, 1771, 161, 12.7], [-87, 1757, 155, 10.9],
      [-98, 1753, 144, 10.6], [-111, 1754, 142, 9.7], [-119, 1761, 145, 8.7]],
    [[-113, 1753, 173, 9.7], [-107, 1743, 166, 11.1], [-112, 1737, 155, 9.8],
      [-124, 1741, 144, 9.1], [-132, 1753, 142, 8.1]],
  ],
});

// The elbow nearly doubles back on itself. Lay out the inside and outside
// edges of the turn explicitly. In the crook the spacing narrows to 4 mm
// while the opposite edge sweeps around the point of the elbow.
const elbow = [
  [-88, 1692, -121, 1577, 82, 65],
  [-116, 1694, -148, 1578, 84, 61],
  [-148, 1680, -183, 1577, 81, 54],
  [-187, 1668, -229, 1574, 85, 50],
  [-229, 1660, -276, 1566, 90, 47],
  [-259, 1658, -324, 1563, 93, 45],
  [-283, 1657, -361, 1562, 96, 44],
  [-298, 1656, -391, 1569, 100, 43],
  [-303, 1658, -417, 1586, 104, 43],
  [-300, 1662, -425, 1607, 109, 42],
  [-291, 1666, -413, 1627, 115, 41],
  [-276, 1676, -392, 1654, 121, 40],
  [-256, 1690, -362, 1683, 128, 38],
  [-233, 1706, -324, 1712, 133, 36],
  [-208, 1722, -279, 1737, 137, 33],
  [-194, 1730, -241, 1759, 141, 31],
  [-182, 1736, -208, 1774, 143, 28],
  [-174, 1738, -198, 1776, 144, 25],
] as const;

export const draw: Limb = {
  start: [-1, -.16, .02], forward: [.09, 0, 1], end: [.89, .45, .11],
  rows: elbow.map(([x1, y1, x2, y2, z, r]) => [(x1 + x2) / 2, (y1 + y2) / 2, z, r, r]),
  sculpt: (p, a, j) => {
    const row = elbow[j];
    if (!row) return p;
    const [x1, y1, x2, y2, z, r] = row;
    const s = Math.sin(a), c = Math.cos(a);
    const inner = Math.max(0, s);
    const hook = bell((j - 8.7) / 2.4);
    const point = hook * Math.max(0, -s) ** 6;
    const hollow = hook * inner ** 4;
    const sinew = bell((j - 5) / 1.8) * Math.max(0, c) ** 2;
    const dorsum = bell((j - 13) / 2.4) * Math.max(0, c - .18 * s) ** 4;
    const t = .5 + .5 * s;
    // Slight forward roll keeps the lower contour of the forearm clear.
    const back = smooth(6, 12, j) * smooth(17, 14, j);
    return [mix(x2, x1, t) - 4 * point - 3 * back * c, mix(y2, y1, t) + 2 * sinew + 3 * dorsum,
      z + r * c + 8 * back * s - 5 * hollow + 3.5 * sinew + 5 * dorsum];
  },
  finish: returnHand,
};
