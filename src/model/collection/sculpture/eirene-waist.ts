import { bell, curve, spot } from './carve.js';
import type { Out } from './out.js';
import { mix, noise, smooth } from './vec.js';
import { cloth, grit } from './eirene-cloth.js';

// The second layer is doubled back into little pockets under the overfold.
const hems = [
  [161, 260, 283, 37], [166, 251, 286, 42], [169, 248, 282, 38],
  [174, 241, 278, 40], [178, 239, 275, 47], [182, 236, 277, 50],
  [187, 239, 273, 53], [191, 243, 272, 47], [194, 244, 269, 52],
  [198, 242, 262, 51], [201, 238, 257, 52], [204, 236, 258, 58],
  [207, 233, 259, 61], [209, 230, 256, 49], [213, 228, 252, 56],
  [218, 225, 246, 57], [220, 226, 248, 48], [223, 226, 253, 61],
  [226, 225, 252, 56], [231, 226, 251, 64], [236, 224, 251, 60],
  [240, 222, 247, 52], [243, 219, 244, 58], [247, 220, 241, 62],
  [249, 218, 246, 47], [254, 219, 249, 60], [259, 217, 246, 57],
  [264, 215, 242, 51], [266, 216, 245, 55], [271, 217, 241, 58],
  [274, 218, 239, 43], [278, 219, 238, 54], [281, 220, 237, 49],
  [287, 220, 246, 46], [291, 221, 248, 44], [294, 226, 253, 38],
  [297, 228, 255, 43], [301, 227, 257, 29], [305, 231, 260, 26],
];

export function waist(o: Out): void {
  const nx = (hems.length - 1) * (o.far ? 1 : 4), ny = o.far ? 5 : 21;
  const cols = Array.from({ length: nx + 1 }, (_, i) => {
    const at = (c: number): number => curve(hems, (hems.length - 1) * i / nx, c);
    return { s: at(0), upper: at(1), lower: at(2), knot: at(3) };
  });
  o.part('gathers', () => {
    cloth(o, nx, ny, (i, j) => {
      const c = cols[i];
      if (!c) throw Error('No gather');
      const t = j / ny, s = c.s;
      const v = mix(c.upper, c.lower, t);
      const x = s + Math.sin(s * .125) * (t - .35) * 3.7;
      const y = v + 1.02 * grit(s, 16 * t);
      const angle = s * .35 + v * .87;
      const tuck = Math.cos(angle) * 2.54 * spot((s - 186) / 18, (v - 266) / 11);
      const z = c.knot - 13 * bell((t - .05) / .32) - 6 * smooth(.88, 1, t)
        + 2.1 * noise(x / 2, v / 7) + .85 * grit(x, y) + tuck
        + 4 * spot((x - 198) / 13, (y - 251) / 4.7);
      return { x, y, front: z, back: Math.min(z - 3, 14),
        shade: .981 + .089 * grit(s, 22) - .115 * smooth(.75, 1, t), rearShade: .86 };
    });
  });
}
