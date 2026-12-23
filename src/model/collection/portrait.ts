/**
 * The galleries' shared portrait bust (kinds.ts `bust`): a head turned a little aside on its neck, a chest cut round under a draped cloak, and a turned socle, as
 * one closed skin of ten points a ring. The proportions are those of a life-size marble bust of the seventeenth or eighteenth century (E: head 0.24 m from the
 * chin to the crown, shoulders 0.51 m across, 0.69 m in all, as Pajou's in gallery 633 by its record). It takes the size, colour and finish of each record.
 */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { MeshBuilder, type V2 } from '../lib/index.js';

/** A ring: its height, then its points from the middle of the front round one side to the middle of the back, x across and z forward, millimetres. */
type Ring = readonly [y: number, front: number, V2, V2, V2, V2, back: number];

const HEAD: readonly Ring[] = [
  [440, 58, [24, 52], [44, 32], [52, 0], [44, -46], -62],
  [455, 109, [21, 98], [43, 60], [56, 10], [56, -50], -76],
  [477, 115, [24, 101], [54, 68], [68, 14], [70, -60], -96],
  [497, 113, [23, 102], [59, 74], [74, 14], [82, -66], -106],
  [518, 134, [16, 101], [62, 80], [76, 8], [88, -70], -114],
  [554, 115, [29, 77], [65, 78], [84, 4], [90, -74], -118],
  [577, 114, [30, 111], [69, 84], [90, -2], [92, -76], -118],
  [616, 106, [34, 103], [74, 74], [94, -8], [92, -76], -116],
  [662, 90, [35, 86], [66, 52], [79, -10], [75, -62], -92],
  [697, 14, [12, 11], [23, 1], [26, -16], [21, -32], -40],
];
/** The chest and the neck, and how far a fold of the cloak stands out over the five foremost points of a ring, from the one side to the other. */
const BODY: readonly (readonly [Ring, readonly number[]])[] = [
  [[98, 66, [36, 62], [66, 42], [78, 2], [54, -36], -42], [0, 0, 0, 0, 0]],
  [[126, 100, [58, 98], [126, 68], [156, 6], [104, -52], -58], [-10, -8, 0, 24, 6]],
  [[194, 112, [78, 120], [180, 80], [232, 0], [152, -76], -78], [-10, -4, 32, 10, -16]],
  [[268, 100, [86, 122], [198, 72], [254, -8], [178, -86], -88], [4, 36, 2, -18, 4]],
  [[326, 74, [80, 100], [172, 56], [224, -16], [152, -84], -90], [32, 4, -18, -4, 18]],
  [[360, 54, [58, 74], [110, 38], [130, -20], [90, -72], -84], [14, 4, -10, 4, 14]],
  [[392, 45, [31, 44], [56, 23], [64, -11], [51, -51], -66], [0, 0, 0, 0, 0]],
];
/** The socle's radii by height, a round block under a hollow. */
const SOCLE: readonly V2[] = [[84, 0], [84, 20], [47, 52]];
/** The angles its ten points stand at, near those of the rings over it. */
const AROUND = [0, 38, 75, 105, 142, 180];
/** How far the head looks to its side, radians. */
const TURN = 0.24;

function ring([y, front, a, b, c, d, back]: Ring, turn: number, folds: readonly number[] = []): Vector3[] {
  const half: readonly V2[] = [[0, front], a, b, c, d, [0, back]];
  const all: readonly V2[] = [...half, ...half.slice(1, -1).reverse().map(([x, z]): V2 => [-x, z])];
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return all.map(([x, z], k) => {
    // The five foremost points: two before the first, itself, and two after it.
    const out = z + (folds[k < 3 ? 2 + k : k - all.length + 2] ?? 0);
    return new Vector3(x * cos + out * sin, y, out * cos - x * sin);
  });
}

/** The bust in the unit box: X and Z -0.5 to 0.5, Y 0 to 1, its front toward +Z. */
export function portraitBust(): BufferGeometry {
  const rows = [
    ...SOCLE.map(([r, y]) => {
      const at = (k: number): V2 => {
        const angle = ((AROUND[k] ?? 0) * Math.PI) / 180;
        return [r * Math.sin(angle), r * Math.cos(angle)];
      };
      return ring([y, r, at(1), at(2), at(3), at(4), -r], 0);
    }),
    ...BODY.map(([row, folds], k) => ring(row, k > 5 ? TURN / 2 : 0, folds)),
    ...HEAD.map((row) => ring(row, TURN)),
  ];
  const b = new MeshBuilder();
  b.grid(rows, { wrapU: true, flattest: true });
  b.polygon([...(rows[0] ?? [])].reverse());
  b.polygon(rows.at(-1) ?? []);
  const skin = b.build();
  const box = skin.boundingBox;
  if (box === null) throw new Error('A bust without bounds.');
  const size = box.getSize(new Vector3());
  const middle = box.getCenter(new Vector3());
  return skin.applyMatrix4(new Matrix4().makeScale(1 / size.x, 1 / size.y, 1 / size.z).multiply(new Matrix4().makeTranslation(-middle.x, -box.min.y, -middle.z)));
}
