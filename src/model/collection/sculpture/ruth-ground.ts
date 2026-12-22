/** The rough stubble field beneath Ruth's foot and skirt. A low turned
 * lip runs under the broken, tooled edge of the earth. */
import { bell, loft, place, plinth, sweep, turn } from './carve.js';
import { drape } from './cloth.js';
import type { Drapery } from './cloth.js';
import type { Out } from './out.js';
import { hash, noise, smooth } from './vec.js';

/** Leaves hanging over the left lip. Cut a midrib and serrate the lobes of
 * each blade, with a different rhythm and curl from leaf to leaf. */
function leaf(o: Out, yaw: number, width: number, bend: number, index: number): void {
  place(o, [0, 0, 0], turn(yaw), 1, () => {
    const path = [[164, 74, 0, .32], [194, 90, .03, .72], [221, 94, .13, 1],
      [247, 87, .22, .92], [263, 82, .56, 1.06], [276, 69, 1.41, .82], [281, 52, 4, .53], [275, 37, 6, .11]] as const;
    const rows = path.map(([z, y, slope, span], i): Drapery => {
      const x = i * bend * .14, w = span * width;
      return [x + w, y, z, x - w, y, z, 0, 1, slope, 3.4 * span, 3.2 * span + 1.36];
    });
    drape(o, rows, {
      sides: [10, 24], density: 2,
      fold: (u, s) => 2.1 * bell((u - .5) / .07) + 1.1 * Math.cos(4 * s + 5 * Math.abs(u - .5)),
      shift: ([x, y, z], u, s) => {
        const phase = s * (3.1 + .17 * index) + 1.91 * index + 1.07 * u;
        const cut = (1 + .7 * Math.sin(phase)) * .14 * Math.pow(2 * u - 1, 3) * width;
        return [x + cut * smooth(0, 2, s) * smooth(7, 5.5, s), y, z];
      },
    });
    if (!o.far) {
      sweep(o, [[0, 76, 170, 2.1], [bend * .13, 95, 194, 3.4], [bend * .28, 104, 220, 2.7],
        [bend * .42, 97, 246, 2.2], [bend * .58, 89, 265, 2.1], [bend * .73, 72, 282, 1.2]],
      { sides: [4, 6], steps: 2 });
    }
  });
}

function gleanings(o: Out): void {
  for (const [i, [yaw, width, curl]] of ([[ -45, 16, 6], [-58, 23, 11], [-67, 20, -4],
    [-80, 26, -2], [-91, 16, 2]] as const).entries()) leaf(o, yaw, width, curl, i);
  if (o.far) return;
  for (let i = 0; i < 20; i++) {
    const start = -117 + 307 * hash(i, 0), offset = 7 + hash(i, 2) * 39;
    if (start > 3 && start < 38) continue;
    const tilt = (i % 3 - 1) * 3;
    place(o, [0, 0, 0], turn(start), 1, () => {
      sweep(o, [[0, 71, 192, .7], [offset * .46, 87, 221, 2.4],
        [offset * .92, 81 + tilt, 246, 1.9], [offset, 73 + tilt, 267, 1.5],
        [offset * .88, 57, 271, .64]], { sides: [4, 5], depth: .69, steps: 2 });
    });
  }
}

export function ground(o: Out): void {
  o.part('base', () => {
    plinth(o, 279, 286, 28, 2.3, 1, 40);
  });
  o.part('gleanings', () => { gleanings(o); });
  o.part('stubble', () => {
    o.as('ground', () => {
      loft(o, [[0, 24, 0, 265, 270], [0, 26, 0, 277, 283], [0, 32, 0, 279, 284],
        [0, 48, 0, 277, 282], [0, 66, 0, 270, 274], [0, 75, 0, 262, 269],
        [0, 82, 0, 240, 249], [0, 85, 0, 207, 217], [0, 87, 0, 166, 176],
        [0, 91, 0, 116, 123], [0, 96, 0, 72, 79], [0, 99, 0, 32, 33]],
      [42, 120], ([x, y, z], a) => {
        const s = Math.sin(a), c = Math.cos(a);
        const fade = smooth(28, 55, y) * smooth(99, 91, y);
        const r = 3.5 * noise(x / 17, y / 11, z / 23) + 2.6 * noise(x / 7, y / 6, z / 6)
          + 2.1 * Math.cos(24 * a + y * .32) * Math.sin(7 * a - y * .106);
        const nearFoot = bell((x - 113) / 88) * smooth(91, 171, z);
        const ridge = 11 * noise(x / 48, y / 66, z / 45) + 9 * Math.cos(a * 3 - .47) * Math.min(0, c);
        const earth = (r + ridge) * (1 - .94 * nearFoot) + 1.8 * nearFoot;
        return [x + fade * s * (.7 * r + .32 * ridge), y + fade * earth, z + fade * c * r];
      }, undefined, 2);
    });
  });
}
