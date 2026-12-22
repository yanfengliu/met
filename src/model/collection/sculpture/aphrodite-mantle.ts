/** The fabric bends over the lip of the loutrophoros. The broad sheet
 * at the back has a winding left edge, a set of deep U turns and a border
 * that dissolves into narrow ridges at the floor. */
import { bell, curve, loft, shell, spot } from './carve.js';
import type { Out } from './out.js';
import { mix, noise, smooth } from './vec.js';

// Height, centre, breadth, back, front. Front depth recedes to expose
// the moulded foot and the fluted lower part of the vase.
const profile = [
  [7, 177, 126, -188, 7], [17, 177, 125, -190, 8],
  [47, 177, 123, -189, 5], [72, 177, 121, -187, 1],
  [85, 178, 119, -187, -1], [91, 178, 119, -188, -3],
  [109, 178, 117, -186, -5], [174, 178, 112, -181, -13],
  [245, 180, 106, -181, -6], [314, 183, 102, -184, 14],
  [365, 185, 100, -190, 37], [412, 188, 97, -191, 77],
  [492, 191, 91, -190, 90], [566, 199, 97, -186, 99],
  [633, 204, 104, -180, 98], [710, 206, 107, -168, 110],
  [763, 204, 98, -151, 122], [791, 199, 86, -132, 113],
  [820, 188, 66, -117, 93], [834, 179, 42, -89, 74],
  [844, 172, 14, -61, 46],
] as const;

function drape(x: number, h: number, s: number): number {
  const far = smooth(1, .5, Math.abs(s));
  // A spreading fan under the anchor at the top, above the two
  // free-hanging lips. The cut gets deeper towards the hip.
  const t = (830 - h) / 700;
  const r = x - 151 - 9 * Math.sin(.011 * h);
  const l = x - 192 - 8 * t + 16 * Math.sin(.006 * h);
  const gather = smooth(290, 667, h);
  const flow = 13 * bell((r + 38 * t) / 13)
    - 13 * bell((r + 71 * t) / 12)
    + 15 * bell((r + 101 * t + 12) / 16)
    - 12 * bell((r + 157 * t + 17) / 11)
    + 12 * bell((r + 247 * t + 7) / 19)
    - 13 * bell((r + 367 * t + 9) / 11);
  const central = 21 * bell((x - 144 - 31 * t) / 14)
    - 15 * bell((x - 162 - 32 * t) / 12)
    + 12 * bell((x - 208 + 54 * t) / 16)
    - 18 * bell((x - 229 + 53 * t) / 11);
  const v = h - 397 - .049 * (l - 28) ** 2;
  const lip = 25 * spot(v / 42, (h - 476) / 159)
    - 25 * spot((v - 56) / 34, (h - 496) / 143);
  const valley = h - 155 - .037 * (x - 185 + 22 * t) ** 2;
  const tail = 15 * spot(valley / 32, (h - 268) / 139)
    - 13 * spot((valley - 36) / 28, (h - 266) / 171)
    + 12 * bell((x - 130 + .044 * h) / 13)
    - 13 * bell((x - 112 + .049 * h) / 11)
    + 13 * bell((x - 240 - 12 * t) / 16);
  const wool = smooth(260, 580, h);
  return far * (gather * flow + .78 * central + lip + (1 - wool) * tail);
}

export function mantle(o: Out): void {
  const n = o.far ? 38 : 92;
  const span = (profile.length - 1) * (o.far ? 1 : 3);
  shell(o, n, span, (a, t) => {
    const i = t * (profile.length - 1);
    const y = curve(profile, i, 0), cx = curve(profile, i, 1), w = curve(profile, i, 2);
    const back = curve(profile, i, 3), front = curve(profile, i, 4);
    const s = Math.sin(a), c = Math.cos(a), centre = (back + front) * .5;
    const radius = w * s, x = cx + radius;
    const fall = smooth(848, 780, y);
    const edge = 84 + 13 * Math.sin(3 * a + .8) + 14 * Math.sin(2 * a - .21);
    const h = y + (edge - 84) * bell((y - 84) / 47) * smooth(9, 44, y);
    const fringe = smooth(edge + 1, edge - 13, h);
    const threads = Math.cos(19 * a + .059 * h + 1.9 * Math.sin(6 * a - .04 * h))
      + .57 * Math.cos(31 * a - .064 * h + .94 * Math.cos(4 * a + .15 * h));
    const trim = (4.65 * threads + 2 * noise(x / 8, h / 12)) * fringe;
    const border = 2.4 * bell((y - 90) / 5) - 3.7 * bell((y - 84) / 4);
    const grooves = c < 0 ? drape(x, y, s) : -6 * bell((x - 206) / 12);
    const along = x - 201 - 19 * Math.sin(.004 * y + .4);
    const side = 7.6 * Math.cos(12 * a + 1.6 * Math.cos(3.83 * a + .005 * y))
      - 6.3 * bell((along - 22) / 12) + 5.3 * Math.cos(17 * a - .007 * y);
    const f = smooth(.45, .93, Math.abs(s));
    const span = front - centre;
    const depth = 1 + fall * (mix(grooves / span, side / w, f) + (trim + border) / span);
    return [cx + radius * depth, h, centre + c * span * depth];
  });
}

const folds = [
  // Hem along the lifted thigh, ending against the marble ground.
  [[90, 9, 52, 37, 66], [92, 34, 57, 37, 69], [93, 86, 48, 30, 66],
    [99, 188, 44, 25, 66], [108, 340, 41, 22, 70], [118, 441, 41, 23, 77],
    [134, 553, 47, 27, 82], [148, 676, 56, 28, 81],
    [158, 762, 50, 31, 82], [171, 808, 24, 24, 68], [187, 829, 9, 14, 36]],
  // Shorter return winding behind the bowl.
  [[265, 9, 51, 42, 72], [267, 34, 45, 42, 73], [271, 79, 37, 32, 67],
    [275, 150, 32, 23, 60], [272, 287, 35, 23, 64], [267, 356, 36, 24, 70],
    [266, 490, 38, 24, 75], [264, 589, 35, 25, 88],
    [267, 690, 36, 28, 84], [273, 748, 42, 26, 71], [273, 772, 43, 12, 33]],
] as const;

export function borders(o: Out): void {
  for (const [j, rings] of folds.entries()) {
    loft(o, rings, [13, 32], ([x, y, z], a, t) => {
      const end = smooth(1, .75, t);
      const tail = smooth(115, 68, y);
      const level = Math.sin(a * 4 + .008 * y + 1.7 * Math.sin(.0063 * y + j));
      const tassel = 3.6 * Math.cos(a * 7 + .072 * y + 2 * Math.sin(.089 * y - 2 * a));
      const edge = 5.5 * bell((y - 92 + 12 * Math.cos(2 * a)) / 17);
      const crease = mix(4.6 * level, tassel, tail) + edge;
      return [x + Math.sin(a) * crease * end, y, z + Math.cos(a) * (1.7 * crease - 4 * level) * end];
    });
  }
}
