/** The little carved bow beside the tree, a spill of broken fletchings,
 * and the slanting collar of the quiver. The hand-held arrow is lost. */
import { bell, loft, oval, shell, spow, sweep, turn } from './carve.js';
import type { Out } from './out.js';
import { mix, noise, smooth } from './vec.js';

function bow(out: Out): void {
  sweep(out, [[243, 472, 10, 15], [252, 566, -6, 15], [257, 625, -21, 12],
    [268, 698, -41, 11], [286, 774, -54, 8.6], [306, 851, -67, 7.1],
    [317, 920, -83, 5.6], [318, 947, -92, 5.3], [317, 959, -95, 4.1]],
  { sides: [6, 14], steps: 3, depth: 1.32 });
  sweep(out, [[265, 489, 25, 3.2], [284, 650, -16, 3],
    [309, 874, -72, 2.7], [317, 946, -92, 3]],
  { sides: [4, 7], steps: 2 });
  oval(out, [317, 956, -94], [8, 11, 9], turn(3, -12, 4), [5, 11]);
  if (!out.far) {
    for (let i = 0; i < 3; i++) {
      oval(out, [317, 941 + 4.5 * i, -90 - i], [7.6, 3.3, 9], turn(4, -16, 7), [4, 9]);
    }
  }
}

function shafts(out: Out): void {
  for (const [x, z, h, s, r] of [
    [207, 6, 623, -6, 12], [218, 51, 606, -4, 13], [241, 51, 603, 3, 12],
    [266, 51, 595, 8, 12], [282, 28, 578, 11, 11], [281, 1, 564, 11, 11],
    [235, 18, 609, -2, 14],
  ] as const) {
    const low = h - 123;
    shell(out, out.far ? 5 : 12, out.far ? 3 : 9, (a, t) => {
      const p = Math.sin(a), q = Math.cos(a);
      const k = r * (.72 + t * .28);
      const notch = t ** 9 * (4 * Math.sin(3 * a + x) + 6.3 * Math.cos(2 * a + z) - 7 * p);
      return [x + s * t + k * spow(p, .64), mix(low, h, t) + notch,
        z + k * (spow(q, .74) + .23 * bell(5 * p) * q)];
    }, (a, t) => 1 - .26 * bell(Math.sin(3 * a + z) * 4) - .18 * (1 - t));
    if (!out.far) {
      sweep(out, [[x, h - 72, z, 4], [x + s, h - 17, z, 5], [x + s + 1, h + 8, z, 4.5],
        [x + s, h + 13, z, 2.3]], { sides: [4, 7], steps: 2 });
    }
  }
}

function quiver(out: Out): void {
  // A continuous wall returning under the oblique rim. The overlap of
  // the fold runs down across the front towards the lower right corner.
  loft(out, [
    [265, 43, 67, 31, 47], [263, 74, 67, 47, 65], [262, 114, 68, 51, 69],
    [260, 157, 66, 54, 68], [256, 220, 57, 52, 69], [251, 312, 48, 52, 73],
    [248, 383, 42, 58, 76], [245, 468, 38, 64, 75], [244, 519, 33, 69, 77],
    [243, 535, 33, 72, 77], [243, 538, 33, 71, 77], [243, 538, 33, 67, 72],
    [243, 528, 33, 66, 71], [244, 511, 33, 61, 66], [244, 504, 33, 54, 60],
  ], [14, 36], ([x, y, z], a) => {
    const w = .96 * noise(x / 12, y / 9, z / 11) + 3.5 * noise(x / 34, y / 71, z / 18);
    const l = .39 * (x - 245) * smooth(336, 504, y);
    const wear = 4 * Math.sin(4 * a + y * .021) * smooth(205, 52, y);
    const fold = 10 * smooth(485, 507, y + (x - 203) * .95) * smooth(21, 71, z) * smooth(319, 288, x);
    return [x + (wear + w + fold * .48) * Math.sin(a), y - l + .5 * wear,
      z + (wear + w + fold) * Math.cos(a)];
  }, (_, t) => 1 - .66 * smooth(.78, .961, t), 2);
  sweep(out, [[126, 615, -22, 16], [161, 583, 20, 16], [164, 551, 44, 14],
    [145, 511, 64, 13], [166, 480, 90, 12], [202, 460, 104, 10],
    [228, 430, 117, 10], [261, 389, 120, 9], [290, 342, 108, 8],
    [304, 305, 93, 9], [299, 252, 83, 8], [294, 206, 76, 3]],
  { sides: [6, 11], steps: 3, front: [0, 0, 1], depth: .58 });
  for (let i = 0; i < (out.far ? 5 : 14); i++) {
    const t = i / (out.far ? 4 : 13);
    const x = 218 + 71 * t, y = 391 - 50 * t + 18 * Math.sin(i * 4);
    const z = 110 + 12 * Math.sin(Math.PI * t);
    const w = (out.far ? 11 : 6.4) * (1 + .24 * Math.cos(i * 3.1));
    const curl = 14 * Math.sin(i * 1.33);
    sweep(out, [[x, y, z - 10, w], [x - 4 + curl * .42, y - 15, z + 5, w * 1.25],
      [x - 16 + 8 * t + curl, y - 28, z + 7, w * 1.06],
      [x - 19 + 7 * t + curl, y - 41 + curl * .38, z + 8, w * .73], [x - 16 + curl * .7, y - 56 + curl * .52, z + 5, w * .24]],
    { sides: [4, 7], steps: 2, depth: .73 });
  }
}

export function hiawathaBow(out: Out): void {
  out.as('hide', () => {
    out.part('quiver', () => { quiver(out); });
    out.part('shafts', () => { shafts(out); });
    out.part('bow', () => { bow(out); });
  });
}
