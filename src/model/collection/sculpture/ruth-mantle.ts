/** Ruth's mantle draws a long diagonal from the knot at her right elbow
 * to the high shoulder. At the waist the free cloth falls into deep folds,
 * which flatten and spread out across the ribcage. */
import { bell, spot, sweep } from './carve.js';
import { drape } from './cloth.js';
import type { Drapery } from './cloth.js';
import type { Out } from './out.js';
import { smooth } from './vec.js';

const cloth: Drapery[] = [
  [-121, 642, -143, -138, 593, -158, -1, 0, .1, 0, 8],
  [-130, 628, -90, -142, 568, -113, -1, .04, .21, 6, 9],
  [-106, 602, -32, -116, 545, -57, -.82, .32, .78, 10, 12],
  [-73, 589, -6, -74, 534, 6, -.43, .14, 1, 9, 15],
  [-48, 631, 8, -15, 539, 27, -.29, .07, 1, 7, 17],
  [-32, 673, 31, 47, 543, 33, -.2, .02, 1, 11, 19],
  [-18, 716, 82, 100, 553, 19, -.19, .15, 1, 17, 18],
  [10, 759, 103, 135, 596, -8, -.19, .18, 1, 32, 19],
  [30, 808, 83, 142, 685, -3, -.13, .23, 1, 35, 16],
  [53, 849, 74, 127, 789, 64, -.09, .33, 1, 15, 12],
  [58, 885, 60, 131, 855, 82, .09, .72, 1, 7, 9],
  [44, 908, 27, 126, 886, 62, .21, 1, .4, 5, 10],
  [33, 912, -18, 112, 891, -5, .25, 1, -.19, 6, 11],
  [9, 894, -86, 107, 864, -78, .15, .84, -.8, 6, 10],
  [-20, 853, -143, 122, 800, -102, .38, .27, -1, 24, 14],
  [-57, 783, -186, 144, 693, -111, .41, .13, -1, 24, 16],
  [-82, 711, -186, 152, 655, -119, .29, -.16, -1, 20, 14],
  [-94, 659, -189, 157, 604, -135, .17, -.16, -1, 23, 16],
  [-99, 628, -176, 157, 555, -131, .1, -.25, -1, 26, 19],
  [-94, 607, -159, 149, 533, -113, .09, -.22, -1, 0, 12],
];

function gather(u: number, s: number): number {
  const slack = 1.05 * bell((s - 4) / 2.9) + .75 * bell((s - 16) / 3.4);
  const tension = 1 - .52 * bell((s - 7.8) / 1.6);
  const pull = u + .078 * Math.sin(s * 1.22 - 2 * u) * Math.sin(Math.PI * u)
    + .114 * spot((s - 6.6) / .99, (u - .6) / .33);
  const hem = 5.4 * bell((u - .055) / .054) - 2.6 * bell((u - .12) / .033);
  const valley = 6 * bell((pull - .29) / .094) - 3 * bell((pull - .37) / .067);
  const fall = 7.3 * bell((pull - .52) / .095) + 5.4 * bell((pull - .84) / .074);
  const pinch = -5.1 * spot((u - .72) / .045, (s - 5.23) / 2.3);
  const roll = 6.1 * spot((pull - .78 - .021 * (s - 8)) / .087, (s - 8) / 1.34);
  const drop = 10 * spot((s - 5.46 - u * .83) / .23, (u - .71) / .37)
    - 5.8 * spot((s - 6.39 + u * .29) / .135, (u - .68) / .33);
  const turn = s - .54 * Math.sin(3 * u + .47 * s);
  const ridge = smooth(.29, .71, u) * smooth(1, .93, u);
  const twist = 10 * bell((turn - 6.23) / .34) - 7 * bell((turn - 6.54) / .23)
    + 11 * bell((turn - 7.09) / .35);
  return hem + (valley + fall) * (.8 + 1.21 * slack) * tension + pinch + roll + drop + twist * ridge;
}

export function ruthMantle(o: Out): void {
  o.part('mantle', () => {
    drape(o, cloth, {
      fold: gather, sides: [32, 88], density: 4, ridgeNormals: true,
      shift: ([x, y, z], u, s) => {
        const crease = Math.sin((u + smooth(7, 1, s) * .12) * 19);
        return [x, y + 3.2 * crease * spot((s - 4) / 1.8, (u - .91) / .41), z];
      },
    });
    sweep(o, [[-111, 608, -137, 9], [-136, 622, -117, 11], [-147, 642, -101, 10],
      [-149, 658, -106, 7], [-142, 652, -114, 7], [-134, 628, -124, 6]], { depth: .74 });
  });
}
