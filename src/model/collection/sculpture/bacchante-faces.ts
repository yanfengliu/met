/** The Bacchante's grin and low lids face the gallery. The child's profile
 * turns up past her hair. The cranial orientations use three Met photographs. */
import { bell, oval, place, sweep, turn } from './carve.js';
import type { Node } from './carve.js';
import type { Out } from './out.js';
import { visage } from './portrait.js';
import { noise, smooth, Z } from './vec.js';
import type { V3 } from './vec.js';
import { childHead } from './bacchante-child-head.js';

function hairline(x: number, y: number, z: number): number {
  const temple = smooth(48, 64, Math.abs(x)) * 19;
  const edge = 57 - temple - 27 * smooth(74, 17, z) - 61 * smooth(32, -47, z);
  const fringe = smooth(edge - 8, edge + 12, y);
  const comb = Math.sin(x * .29 - y * .19 + z * .1);
  return fringe * (11 + 2.2 * comb + 4.4 * noise(x / 18, y / 15, z / 16));
}

function ringlet(out: Out, path: readonly Node[], side: number, slender = false): void {
  const lines = path.map(([x, y, z, r]): Node => [x * side, y, z + (side < 0 ? -6 : 0), r]);
  sweep(out, lines, {
    steps: 2, sides: [5, slender ? 9 : 13], depth: .86, front: Z,
    warp: ([x, y, z], a, t) => {
      const amplitude = (slender ? .96 : 2.1) * smooth(0, .2, t) * smooth(1, .85, t);
      const flute = out.far ? 0 : amplitude * (Math.sin(3 * a + 6 * t) + .36 * Math.sin(6 * a - 12 * t));
      return [x + flute * Math.sin(a), y + .32 * flute, z + flute * Math.cos(a)];
    },
    shade: (a, t) => .82 + .18 * Math.sin(3 * a + 6 * t),
  });
}

/** Layers of the two ear curls, loose nape and a high knot twisted forward.
 * Each tail narrows and buries its end in the lock below. */
function hair(o: Out): void {
  for (const side of [-1, 1]) {
    ringlet(o, [[24, 91, 41, 11], [52, 70, 51, 15], [66, 48, 45, 14],
      [66, 33, 42, 14], [77, 18, 32, 16], [88, 3, 30, 18], [88, -12, 35, 14],
      [80, -20, 38, 10], [65, -23, 29, 5]], side);
    ringlet(o, [[67, 34, 13, 15], [85, 20, 7, 18], [92, 3, 3, 23],
      [96, -16, 12, 21], [91, -34, 20, 17], [80, -44, 9, 13], [72, -38, -3, 8]], side);
    ringlet(o, [[61, 41, -57, 13], [74, 17, -47, 22], [76, -15, -34, 24],
      [79, -37, -18, 23], [76, -53, -4, 17], [62, -60, -8, 10]], side);
    if (!o.far) {
      ringlet(o, [[21, 102, -14, 5], [47, 91, 13, 9], [63, 73, 28, 10],
        [71, 52, 21, 9], [74, 38, 21, 8], [83, 26, 32, 6], [89, 14, 38, 3]], side, true);
      ringlet(o, [[57, 29, 43, 5], [68, 17, 49, 6], [77, 6, 45, 8], [95, -10, 40, 5],
        [101, -24, 30, 7], [94, -36, 25, 5], [80, -37, 25, 2]], side, true);
      ringlet(o, [[50, 67, -70, 8], [68, 42, -68, 12], [79, 18, -59, 12],
        [82, -11, -50, 9], [82, -25, -33, 6], [88, -34, -18, 7]], side, true);
      ringlet(o, [[64, 33, 21, 8], [83, 31, 28, 9], [92, 35, 21, 9],
        [88, 42, 15, 8], [76, 41, 19, 4]], side, true);
    }
  }
  ringlet(o, [[71, 8, -22, 14], [88, -21, -24, 20], [101, -45, -15, 26],
    [108, -66, -5, 24], [104, -87, -2, 19], [92, -99, -9, 13], [78, -92, -20, 8]], 1);
  // The child's fist closes round the end of the trailing lock.
  ringlet(o, [[97, -88, -19, 13], [113, -103, -18, 14], [119, -127, -29, 8]], 1, true);
  ringlet(o, [[28, 1, -81, 18], [43, -30, -85, 26], [62, -58, -66, 24],
    [72, -76, -49, 21], [77, -86, -21, 16], [86, -81, -17, 8]], 1);
  const knot: V3 = [21, 113, -29];
  oval(o, knot, [45, 31, 39], turn(23, -16, 6), [9, 20], ([x, y, z], a, t) => {
    const ridge = (1 + Math.sin(a * 7 + t * 6)) * 1.7;
    return [x + ridge * Math.sin(a), y, z + ridge * Math.cos(a)];
  });
  ringlet(o, [[-14, 88, 11, 8], [-9, 112, 1, 13], [8, 123, 9, 14],
    [26, 124, 18, 13], [48, 125, 5, 13], [56, 119, -16, 13], [41, 106, -25, 7]], 1);
  if (o.far) return;
  ringlet(o, [[111, -86, -10, 10], [120, -96, -14, 9], [127, -108, -25, 7.5],
    [124, -118, -31, 6], [116, -124, -30, 3]], 1, true);
  ringlet(o, [[85, -31, 13, 9], [99, -43, 4, 11], [107, -56, 10, 10],
    [105, -72, 13, 9], [100, -87, 11, 8], [95, -96, 1, 7], [89, -99, -9, 4]], 1);
  ringlet(o, [[78, -45, -41, 11], [82, -70, -39, 9], [79, -81, -28, 9],
    [84, -86, -15, 8], [94, -89, -12, 5]], 1, true);
  ringlet(o, [[82, -1, 36, 7], [84, -18, 41, 9], [76, -26, 37, 7],
    [67, -26, 28, 6], [62, -20, 24, 4]], 1, true);
  ringlet(o, [[-7, 96, -39, 8], [-13, 121, -26, 11], [3, 139, -21, 13],
    [25, 145, -24, 10], [42, 136, -28, 11], [46, 120, -26, 6]], 1);
  ringlet(o, [[14, 96, 0, 6], [29, 114, 12, 8], [48, 113, 14, 9],
    [61, 115, 1, 7], [65, 112, -17, 5], [56, 102, -12, 2]], 1, true);
  ringlet(o, [[13, 83, 55, 4], [32, 79, 68, 6], [45, 65, 67, 7],
    [48, 53, 66, 5], [35, 47, 69, 4], [29, 52, 69, 3], [34, 59, 68, 1]], 1, true);
}

function smile(o: Out): void {
  // A narrow glint on the upper teeth follows the concavity of the mouth.
  const teeth: Node[] = [];
  for (let i = -9; i <= 9; i++) {
    const x = i * 2.3, width = bell(x / 17);
    teeth.push([x, -54.9 + 8 * (x / 24) ** 2 + .18 * Math.cos(x * .7), 75.7 - .0048 * x * x,
      .94 + width * (2.07 + .24 * Math.cos(x * .89))]);
  }
  o.as('wear', () => { sweep(o, teeth, { sides: [5, 8], steps: 1, front: Z, depth: 1.2 }); });
}

export function faces(o: Out): void {
  place(o, [141, 1739, 124], turn(-11, -6, -33), 1.024, () => {
    o.part('bacchanteFace', () => {
      visage(o, { smile: 1.77, parted: 4.6, closed: true, width: 1.02, jaw: .064, brow: .56, polished: true,
        sampling: .54, distant: .43, hair: hairline });
      if (!o.far) smile(o);
    });
    o.part('locks', () => { hair(o); });
  });
  o.part('faunFace', () => { childHead(o); });
}
