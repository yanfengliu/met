/** The right knee and thigh project and the heel lifts. The nearly straight
 * standing leg goes back as it crosses the plumb line of the pelvis. */
import { bell, spot } from './carve.js';
import { foot } from './foot.js';
import type { Limb } from './limb.js';
import { add, cross, dot, mul, norm, smooth, sub } from './vec.js';
import type { V3 } from './vec.js';

const feet = [
  { left: true, heel: [-22, 8, -26], direction: [.055, -.025, 1], up: [0, 1, .025], scale: 2.12, curl: -1.9 },
  { left: false, heel: [-101, 70, -113], direction: [-.532, -.28, .81], up: [0, 1, .346], scale: 2.09, curl: -.8 },
] as const;

const soles = feet.map(({ left, heel, direction, up, scale, curl }) => {
  const fw = norm(direction), side = norm(cross(up, fw)), sky = cross(fw, side);
  const s = left ? 1 : -1;
  // Centres of the exposed nail plates in the ankle's frame.
  const tips = [[23.6, 4.2, 14], [14.3, 4.9, 18], [3.6, 5.5, 21.2],
    [-8, 6.1, 23.3], [-22.5, 7.6, 24.3]] as const;
  const nails = tips.map(([x, r, d]) => ({ x: s * x, r, h: 4.1 + .73 * r + curl,
    z: 79.5 - x * .155 - x * x * .003 + d - .29 * r }));
  return { heel, side, sky, fw, scale, nails };
});

/** Broader, blunted ends and narrow recesses at the dorsal edges. The
 * right great toe and inner edge of the left foot have been made up. */
export function toes(p: V3): V3 {
  const foot = soles[p[0] < -108 ? 1 : 0];
  if (!foot) return p;
  const { heel, side, sky, fw, scale, nails } = foot;
  const d = mul(sub(p, heel), 1 / scale);
  const x = dot(d, side), y = dot(d, sky), z = dot(d, fw);
  if (z < 79) return p;
  let across = 0, relief = 0;
  for (const nail of nails) {
    const r = nail.r, u = (x - nail.x) / r, v = (z - nail.z) / r;
    if (Math.abs(u) > 1.5) continue;
    const h = (y - nail.h) / r;
    const edge = Math.hypot(u / .67, v / .7);
    const early = smooth(83, 90, z);
    across += .103 * r * early * u * smooth(1.47, .91, Math.abs(u));
    const cut = -.162 * bell((edge - 1) / .187) * smooth(.85, .25, v);
    const face = .071 * smooth(1, .66, edge) - .088 * bell((v + 1.3) / .26) * bell(u);
    relief += r * smooth(.27, .72, h) * early * (cut + face);
  }
  return add(p, add(mul(side, scale * across), mul(sky, scale * relief)));
}

function sole(i: 0 | 1): NonNullable<Limb['finish']> {
  const { left, heel, direction, up, scale, curl } = feet[i];
  return foot(left, heel, direction, up, scale, curl, true);
}

export const supporting: Limb = {
  start: [-.11, -.99, .08], forward: [0, .11, 1], end: [-.08, -1, .08],
  rows: [
    [93, 871, -46, 100, 140], [84, 826, -40, 99, 140],
    [76, 773, -30, 94, 123], [66, 723, -19, 86, 112],
    [56, 674, -6, 80, 101], [48, 631, 2, 73, 88],
    [43, 595, 10, 67, 78], [40, 558, 15, 61, 70],
    [39, 533, 15, 56, 66], [36, 509, 12, 53, 65],
    [35, 484, 6, 50, 60], [33, 459, -2, 52, 60],
    [31, 418, -11, 58, 65], [28, 383, -19, 62, 68],
    [22, 347, -26, 62, 67], [12, 308, -30, 58, 62],
    [2, 260, -31, 47, 56], [-9, 217, -31, 39, 50],
    [-16, 176, -30, 35, 47], [-20, 145, -29, 34, 45],
    [-22, 117, -28, 37, 46],
  ],
  sculpt: ([x, y, z], a, i) => {
    const s = Math.sin(a), c = Math.cos(a), front = Math.max(0, c);
    const knee = front ** 7 * bell((i - 8.02) / 1.2);
    const muscle = Math.max(0, .73 * c - .67 * s) ** 4 * bell((i - 3.4) / 3.1);
    const shin = Math.max(0, .976 * c + .206 * s) ** 8 * bell((i - 13) / 3.7);
    const crease = Math.max(0, -c) ** 2 * bell((i - 9) / .8);
    const bone = spot((c + .22 * s) / .46, (i - 19.3 + .36 * s) / .74);
    const lift = Math.max(0, -c) * bell((i - .96) / .68);
    return [x + ([18, 14, 7, 2][i] ?? 0) * Math.max(0, s) ** 2
      + 7 * muscle - 6 * s * bone - 2.6 * shin, y - 9 * lift + 3 * s * bone,
    z + 13 * knee + 7 * muscle + 8 * shin + 9 * crease + 19 * lift];
  },
  finish: sole(0),
};

export const bent: Limb = {
  start: [-.04, -.97, .26], forward: [-.24, .26, .96], end: [-.07, -.85, -.53],
  rows: [
    [-89, 858, 2, 94, 132], [-94, 815, 17, 93, 130],
    [-96, 770, 37, 90, 123], [-98, 722, 57, 84, 112],
    [-99, 679, 79, 78, 98], [-98, 638, 95, 72, 88],
    [-95, 598, 111, 66, 79], [-92, 565, 118, 62, 70],
    [-90, 534, 120, 59, 67], [-89, 506, 111, 58, 64],
    [-89, 476, 91, 56, 59], [-91, 447, 71, 58, 60],
    [-94, 412, 43, 61, 64], [-98, 370, 15, 62, 66],
    [-100, 326, -8, 58, 63], [-102, 283, -32, 50, 58],
    [-103, 243, -54, 41, 52], [-103, 210, -71, 35, 49],
    [-104, 178, -94, 36, 44],
  ],
  sculpt: ([x, y, z], a, i) => {
    const c = Math.cos(a), s = Math.sin(a);
    const inner = Math.max(0, .67 * c - .73 * s) ** 5 * bell((i - 5.86) / 1.9);
    const outer = Math.max(0, .64 * c + .77 * s) ** 5 * bell((i - 3.4) / 3.1);
    const knee = Math.max(0, c) ** 7 * bell((i - 8) / 1.06);
    const shin = Math.max(0, c * .98 + s * .18) ** 7 * bell((i - 12.45) / 3.27);
    const fold = Math.max(0, -c) * bell((i - 9.1 + s * .31) / .88);
    const heel = spot((c - .13 * s) / .5, (i - 17.8 - .39 * s) / .91);
    const crease = Math.max(0, -c) * bell((i - 1.13) / .61);
    return [x - ([23, 18, 14, 8, 4][i] ?? 0) * Math.max(0, -s) ** 2
      + 7 * inner - 8 * outer - 4 * knee - 6 * s * heel, y + 6 * inner - 5 * s * heel,
    z + 10 * outer + 11 * inner + 15 * knee + 8 * shin + 14 * fold + 18 * crease];
  },
  finish: sole(1),
};
