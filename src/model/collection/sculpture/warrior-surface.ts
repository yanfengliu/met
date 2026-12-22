/** Honey-coloured marble with intermittent grey deposits, dark abrasions
 * and a smoother supplied area in the right side of the abdomen. */
import { bell, loft, oval, spot, turn } from './carve.js';
import type { Built, Out } from './out.js';
import { noise, smooth } from './vec.js';

/** Fragments where the drapery crosses the damaged front of the hips. */
export function fragments(o: Out): void {
  o.as('cut', () => {
    o.part('fragments', () => {
      loft(o, [[-237, 1143, 54, 13, 7], [-237, 1146, 53, 35, 26],
        [-236, 1162, 43, 44, 42], [-235, 1182, 38, 45, 49], [-228, 1200, 28, 32, 46],
        [-223, 1224, 26, 31, 34], [-232, 1246, 10, 29, 32]], [10, 26],
      ([x, y, z], a, t) => [x, y + 2.6 * smooth(0, .24, t) * noise(x / 21, y / 17, z / 12),
        z + smooth(.07, .29, t) * (-5.1 * bell((x + 239) / 9) * Math.max(0, Math.cos(a)) + 1.2 * Math.sin(7 * a))]);
      oval(o, [-235, 1222, 54], [24, 31, 25], turn(-12, -14, 17), [8, 19],
        ([x, y, z]) => [x, y, z - 14 * smooth(2, 22, z) + 2 * noise(x / 4.9, y / 8, z / 11)]);
      // The upper break is shallow where it merges into the torso. A
      // few incised curls remain in that plane beside the mantle.
      loft(o, [[-235, 1212, 28, 18, 16], [-234, 1227, 34, 34, 26],
        [-232, 1241, 38, 38, 27], [-233, 1253, 39, 46, 24], [-235, 1264, 36, 51, 25],
        [-227, 1277, 29, 48, 25], [-222, 1289, 16, 43, 21], [-226, 1300, 9, 42, 16]], [13, 68],
      ([x, y, z], a, t) => {
        const q = Math.sin(a), c = Math.cos(a);
        const line = smooth(.11, .64, c) * Math.sin(t * Math.PI);
        const curl = .372 * x + .051 * y + .75 * Math.sin(.17 * y + x * .09);
        const worn = 3.1 * noise(x / 5.4, y / 5.8, z / 4.3) + 1.3 * Math.sin(.43 * y + q * 8);
        return [x, y, z + line * (worn + 1.51 * Math.cos(curl) - 4.3 * bell(Math.sin(curl) / .34))];
      }, (a, t) => .96 - .11 * bell((t - .52) / .28) * (1 + Math.cos(31 * a + 12 * t)));
    });
  });
}

/** Work on the material values after the role colours have been applied.
 * All frequencies are in object space so the patches survive changes of
 * sampling density. No texture coordinates or external images. */
export function stain(g: Built): Built {
  const p = g.mesh.position;
  for (let j = 0; j < p.length; j += 3) {
    const x = (p[j] ?? 0) * 1000, y = (p[j + 1] ?? 0) * 1000, z = (p[j + 2] ?? 0) * 1000;
    const marble = noise(x / 93, y / 118, z / 74);
    const clouds = noise(x / 35, y / 41, z / 31);
    const dark = noise(x / 12, y / 10, z / 9);
    const pits = noise(x / 3.8, y / 3.5, z / 3.2);
    const belly = smooth(1270, 1341, y) * smooth(1704, 1555, y) * smooth(-100, -7, z)
      * smooth(-90, -208, x) * smooth(-461, -369, x);
    const face = smooth(1835, 1990, y) * smooth(-415, -320, x) * smooth(2211, 2121, y);
    const mantle = smooth(-213, -141, x) * smooth(-2, -49, x) * smooth(900, 1040, y)
      * smooth(1990, 1860, y) * smooth(-84, -12, z);
    const wear = (.78 + .36 * smooth(1500, 851, y) + .34 * mantle) * (1 - .70 * belly - .47 * face);
    const sediment = wear * smooth(.19, 1.16, .94 * dark + .84 * pits + .57 * clouds);
    const rust = smooth(.14, 1.22, marble * .71 - .81 * clouds + .59 * pits);
    const joint = bell((y - 1582 - .29 * (x - 35) + 1.9 * dark) / 5.1) * smooth(-78, -6, x)
      + bell((y - 858 + .09 * (x + 358) + 3.5 * dark) / 5.6) * smooth(-238, -290, x)
      + .81 * bell((y - 1454 + .071 * (x + 255) - 2.3 * dark) / 4.6) * belly;
    const crust = spot((x + 263) / 76, (y - 1294 + .72 * (x + 263)) / 54) * smooth(-52, 17, z);
    const scar = smooth(-455, -333, x) * smooth(-115, 32, z)
      * spot((x + 271) / 92, (y - 1260 + .71 * (x + 271)) / 37);
    const split = smooth(47, 108, x) * smooth(-130, -89, z) * spot((x - 92) / 54, (y - 1447) / 51);
    const scale = 1.011 + .149 * marble + .121 * clouds + .179 * pits - .26 * joint
      - crust * (.11 + .49 * pits) - scar * (.09 + .47 * dark)
      - split * (.33 + .44 * pits) - .49 * wear * smooth(.48, .91, -pits);
    const factor = (k: number, match: number): number =>
      Math.max(0, Math.min(1, (g.colour[j + k] ?? 0) * (scale - match)));
    g.colour[j] = factor(0, .52 * sediment + .08 * rust);
    g.colour[j + 1] = factor(1, .51 * sediment + .23 * rust);
    g.colour[j + 2] = factor(2, .49 * sediment + .37 * rust);
    const i = (j / 3) * 2;
    g.finish[i] = Math.min(.92, (g.finish[i] ?? .63) + .16 * sediment + .11 * split);
  }
  return g;
}
