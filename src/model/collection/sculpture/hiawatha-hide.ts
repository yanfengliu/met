/** Short overfold across the thighs, rising at the front and turning under
 * the seated figure. The fringe follows the torn lip on both thighs. */
import { bell, curve, shell, spow, sweep } from './carve.js';
import type { Out } from './out.js';
import { add, mul, noise, smooth } from './vec.js';
import type { V3 } from './vec.js';

const profiles = [
  // transverse and vertical centre, depth, half axes
  [94, 689, -395, 15, 9], [96, 686, -376, 106, 59],
  [89, 682, -337, 152, 91], [88, 686, -274, 173, 108],
  [82, 691, -199, 179, 103], [78, 690, -126, 186, 108],
  [74, 690, -62, 184, 108], [73, 691, -12, 179, 106],
  [73, 692, 26, 175, 104], [73, 692, 39, 174, 100],
  [73, 691, 48, 171, 92], [73, 690, 49, 147, 72],
] as const;

function lip(a: number, t: number): V3 {
  const r = (i: number) => curve(profiles, t * (profiles.length - 1), i);
  const s = -spow(Math.sin(a), .86), v = spow(Math.cos(a), .83);
  const edge = smooth(-375, -42, r(2));
  const u = r(0) + s * r(3);
  const tuck = Math.sin(11 * a + 3 * t) * 2.1 + Math.sin(5 * a - 7 * t) * 2.7;
  const seam = 4 * bell((t - .81) / .048) + edge * 1.5 * Math.sin(23 * a);
  const pelt = smooth(0, .08, t) * (tuck + seam + 3.8 * noise(u / 42, v * 4, t * 11));
  const h = r(1) + v * (r(4) + pelt) - 13 * s * smooth(0, .17, t) + 5 * Math.cos(3 * a) * edge;
  const jut = -65 + 96 * bell((s - .25) / .63) - 14 * Math.sin(4 * a + .5) - 71 * smooth(.48, 1, Math.abs(s));
  return [u + s * pelt, h, r(2) + edge * jut - 54 * edge * smooth(.3, -.9, v)];
}

function hide(out: Out): void {
  shell(out, out.far ? 19 : 56, out.far ? 11 : 34, lip, (_, t) => 1 - .23 * smooth(.8, .98, t));
  const count = out.far ? 13 : 29;
  for (let i = 0; i < count; i++) {
    const a = -1.42 + (i + .24 * Math.sin(3.65 * i)) * 2.87 / (count - 1);
    const width = (out.far ? 16 : 8) * (1 + .33 * Math.sin(i * 2.7));
    const p = lip(a, .85);
    const n: V3 = [-Math.sin(a), Math.cos(a), 0];
    const along = (u: number, v: number, w: number): V3 =>
      add(add(p, mul(n, v)), [u, -.35 * w - .22 * u, w]);
    const d = 23 + 10 * Math.sin(i * 1.7);
    const side = 6 * Math.cos(i * 2.2);
    sweep(out, [[...along(1, -8, -14), width * .9],
      [...along(-1, 2, 2), width], [...along(2 + side, 2, d * .47), width * 1.1],
      [...along(3 + side * 1.5, -3, d * .87), width * .82],
      [...along(side * 2, -15 + side, d * 1.07), width * .35]],
    { sides: [4, 8], steps: 2, depth: .63, front: n });
  }
  // Rounded outer roll, folded down against the sides and the seat.
  const border = Array.from({ length: 17 }, (_, i) => {
    const a = -1.85 + i * .23, p = lip(a, .76);
    return [...p, 6.3 + 1.2 * Math.sin(4 * a)] as const;
  });
  sweep(out, border, { sides: [5, 9], steps: 2, front: [0, 0, 1] });
}

export function hiawathaHide(out: Out): void {
  out.as('hide', () => { out.part('pelt', () => { hide(out); }); });
}
