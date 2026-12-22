/** Narrow channels and worn edges are cut after subdivision, before normal
 * estimation. The navel and losses follow the points in DP-14287-141. */
import { bell, spot } from './carve.js';
import { smooth } from './vec.js';
import type { V3 } from './vec.js';

export function stone([x, y, z]: V3): V3 {
  let w = z;
  if (z > 30) {
    const q = Math.abs(x), front = smooth(30, 80, z);
    const ribs = y - 610 + .214 * q + .0024 * q * q;
    const pit = spot((x + 1.3) / 7, (y - 435 + .13 * x + .039 * x * x) / 3.9);
    const chip = spot((x - 106.3) / 5, (y - 681.1) / 5);
    const line = spot((x - 4) / 12, (y - 680) / 60);
    const hip = y - 303 - .59 * q - .0014 * q * q;
    const groove = spot((q - 95) / 65, hip / 12);
    w += front * (
      2.15 * bell(ribs / 17) - 2.5 * line - 3.6 * groove - 7.6 * pit + 2.7 * chip
      - 3.7 * spot((x - 2) / 18, (y - 544) / 58)
      + 2.1 * spot((q - 41) / 32, (y - 558) / 41)
      - 1.6 * spot((q - 54) / 41, (y - 514 - .042 * x) / 11)
      + 2.3 * spot((q - 95) / 43, (y - 552 - .29 * (q - 96)) / 15)
      + 1.9 * spot((q - 105) / 31, (y - 583 - .48 * (q - 93)) / 12)
      - .98 * spot((q - 107) / 35, (y - 596 - .49 * (q - 92)) / 12)
      + 2.4 * spot((q - 66) / 63, (y - 664 + .11 * x) / 21)
      - 3.2 * spot((q - 74) / 44, (y - 628 + .07 * x) / 16)
      - 2 * spot((x - 3) / 7, (y - 403) / 53)
    );
  }
  if (z < -28) {
    const rear = smooth(-31, -106, z);
    w += rear * (5.6 * spot((x - 3) / 15, (y - 576) / 166)
      + 8.1 * spot((x + 11) / 12, (y - 335) / 65));
  }
  if (y > 587) {
    const cap = smooth(137, 201, x), lower = smooth(-128, -196, x);
    const arm = smooth(585, 663, y) * smooth(848, 792, y);
    const exposed = smooth(604, 624, y) * smooth(786, 683, y);
    const ant = smooth(-45, 25, z);
    w += arm * (cap * (9 - 18 * ant) + lower * (-8 + 7 * ant));
    w += smooth(577, 687, y) * smooth(782, 701, y) * smooth(6, 73, z)
      * (-8 * spot((x - 90) / 67, (y - 656) / 61)
        - 4.6 * spot((x - 5) / 15, (y - 684) / 43)
        + 2 * spot((x + 74) / 77, (y - 648) / 58));
    w -= 8 * smooth(624, 680, y) * smooth(756, 676, y)
      * smooth(5, 47, z) * bell((Math.abs(x) - 148 - .16 * (y - 675)) / 13.4);
    w += smooth(777, 822, y) * smooth(25, 76, z) * 7;
    w += 16 * spot((x + 2) / 34, (y - 811) / 29) * smooth(39, 65, z);
    w -= 9 * smooth(819, 857, y) * smooth(37, 74, z);
    y += 12 * spot((x + 54) / 32, (y - 854) / 33);
    y += 6 * spot((x - 136) / 73, (y - 814) / 32);
    x -= 10 * spot((x - 8) / 31, (y - 889) / 26);
    // The high, rear edge of the neck is sheared forward and up.
    w += 35.5 * smooth(830, 902, y) * smooth(61, -21, z);
    y += 1.64 * smooth(852, 901, y);
    x -= 5 * spot((x + 209) / 34, (y - 727) / 58);
    x += (x > 0 ? -6.1 : 2.8) * arm * smooth(5, 59, z) * smooth(134, 164, Math.abs(x));
    x += cap * exposed * smooth(20, -15, z);
    y += 17 * cap * exposed * smooth(7, -73, z);
    // A deep, narrow undercut separates the raised left arm from
    // the chest. The corner of the fracture comes forward below it.
    w -= 17 * smooth(4, 57, w) * bell((x - 151 - .19 * (y - 650)) / 11)
      * smooth(615, 651, y) * smooth(767, 710, y);
    w -= 10 * spot((x - 219) / 24, (y - 689) / 28) * smooth(1, 41, z);
    const plane = y - 622 - .84 * (x - 164) - .2 * w;
    const facet = smooth(160, 192, x) * smooth(8, 29, w);
    y -= facet * 12 * smooth(56, 22, plane);
    y -= .52 * smooth(49, 13, plane) * smooth(-24, -6, plane)
      * (plane - 1.7) * smooth(144, 164, x) * smooth(-71, -10, w);
  }
  if (y < 520) {
    const slope = smooth(-54, 30, x);
    const arch = smooth(340, 243, y) * smooth(90, 177, y);
    const seam = smooth(-47, -9, x) * smooth(82, 26, x);
    y -= arch * (24 * slope + 16 * seam * smooth(112, 47, z));
    w += smooth(491, 257, y) * smooth(79, -120, z) * (6 + 41 * slope);
    x += 10 * smooth(234, 118, y) * smooth(-8, -48, x);
    x += 7 * smooth(236, 178, y) * smooth(-94, -2, x);
    x -= 6 * spot((x + 13) / 32, (y - 248) / 19) * smooth(56, 88, w);
    y += 2.8 * smooth(163, 98, y);
    y += 24 * smooth(-11, 46, x) * smooth(35, -47, z) * smooth(270, 189, y);
    // The wedge of stone between the thighs falls into the long leg.
    // Follow the fracture across to that leg, preserving the side wall.
    const web = smooth(-28, -5, x) * smooth(48, 11, x) * smooth(77, 22, w) * smooth(-89, -46, w);
    const cut = 158 + 1.09 * x + .0019 * w * w;
    y += web * .86 * smooth(88, 155, y) * smooth(268, 212, y) * (cut - y);
    y += 3.2 * smooth(13, 34, x) * smooth(76, 47, x) * smooth(77, 27, w) * smooth(270, 215, y);
    x += smooth(527, 410, y) * smooth(282, 373, y) * 6;
    w -= 4 * spot((x + 9) / 32, (y - 377) / 43) * smooth(73, 119, z);
    w += 4.8 * smooth(317, 275, y) * smooth(0, 97, z);
  }
  return [x, y, w];
}
