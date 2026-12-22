/** Two different bearings. The leading foot takes the weight, the other
 * touches on its toes at the far edge of the circular bed. */
import { Cage } from './cage.js';
import { bell, place, shell, spot, TAU } from './carve.js';
import type { Ring } from './carve.js';
import { foot } from './foot.js';
import { branch } from './limb.js';
import { stickBottom, stickTop } from './nydia-body.js';
import { nail } from './nydia-nails.js';
import type { Out } from './out.js';
import { basisFrom, cross, dist, dot, mad, norm, smooth, sub, X, Y, Z } from './vec.js';
import type { V3 } from './vec.js';

const right: Ring[] = [
  [-49, 328, 106, 45, 46], [-37, 269, 102, 44, 45], [-28, 222, 99, 39, 40],
  [-22, 188, 97, 33, 36], [-21, 165, 96, 31, 32], [-20, 153, 96, 34, 32],
];
const left: Ring[] = [
  [92, 484, -161, 64, 67], [89, 396, -188, 60, 57], [86, 334, -207, 52, 54],
  [86, 292, -214, 46, 48], [86, 258, -220, 39, 41], [87, 246, -222, 36, 37], [87, 232, -223, 35, 34],
];

function leg(o: Out, raised: boolean): void {
  const net = new Cage();
  const [first, ...rows] = raised ? left : right;
  if (!first) return;
  const [x, y, z, w, d] = first;
  const base = net.row(Array.from({ length: 16 }, (_, i) => {
    const a = i * TAU / 16;
    return [x - w * Math.sin(a), y, z + d * Math.cos(a)];
  }));
  net.cap(base, true);
  const forward: V3 = raised ? [.799, -.56, .152] : [-.314, 0, .95];
  const heel: V3 = raised ? [49, 163, -236] : [-19, 70, 84];
  branch(net, base, {
    rows, start: [0, -1, 0], end: raised ? [-.18, -.98, -.06] : [.087, -1, -.075],
    forward: Z,
    sculpt: ([u, v, r], a, j) => {
      const bone = spot((j - rows.length + 1.8) / 1.7, (Math.abs(Math.sin(a)) - .99) / .15);
      return [u - 3.7 * bone * Math.sin(a), v + 3 * bone * Math.sin(a), r];
    },
    finish: foot(raised, heel, forward, Y, raised ? 1.66 : 1.63, raised ? 2.4 : .28, true),
  });
  net.draw(o, o.far ? 0 : raised ? 1 : 2, o.far ? undefined : sole(raised, forward, heel));
}

// The three central rays meet under the ball of the forward foot. The
// ankle narrows above it. On the lifted foot the heel remains high above
// the bed while the inner toes flatten at their point of contact.
function sole(raised: boolean, direction: V3, heel: V3): (p: V3) => V3 {
  const along = norm(direction), side = norm(cross(Y, along)), up = cross(along, side);
  const s = raised ? 1 : -1;
  const tips = [[-22, 9.65, 101.7, 4.9], [-8, 8.51, 100.3, 3.82], [3.6, 8.1, 96.72, 3.62],
    [14.3, 7.54, 92.91, 3.22], [23.6, 7.32, 86.72, 2.69]] as const;
  const k = raised ? 1.66 : 1.63;
  const detail = tips.map(([x, y, z, r]) => {
    const p = mad(mad(mad(heel, side, s * x * k), up, (y + (raised ? 1.68 : .17)) * k), along, z * k);
    return nail(p, along, up, k * r, k * r * .84);
  });
  return p => {
    const delta = sub(p, heel);
    const x = dot(side, delta), z = dot(along, delta), y = dot(up, delta);
    if (z > 127) for (const tip of detail) p = tip(p);
    const join = 5.92 * bell((z - 138 + s * x * .148) / 18.1) * smooth(35, 13, y);
    const bone = spot((z - 2.74 * s * Math.sign(x)) / 17.2, (y - 71) / 13);
    const instep = spot((z - 97) / 31.5, (y - 44) / 19);
    const bridge = 1.1 * Math.cos((x + 6) * .282) * smooth(29, 15, Math.abs(x)) * instep;
    p = mad(mad(p, side, Math.sign(x) * bone * smooth(12, 30, Math.abs(x)) * 3.48), along, join);
    return mad(p, up, bridge - .92 * smooth(116, 154, z) * smooth(16, 7, y));
  };
}

function staff(o: Out): void {
  const l = dist(stickTop, stickBottom), axis = norm(sub(stickTop, stickBottom));
  const points = [
    [0, 11.9], [l * .48, 12.4], [l - 229, 12.82], [l - 174, 12.9], [l - 172, 12.5], [l - 171, 13.2],
    [l - 32, 13.5], [l - 30, 13], [l - 29, 13.7], [l - 2, 13.7], [l, 12.9], [l - 1, 10.4],
    [l - 3, 9.6], [l - 15, 8.7], [l - 17, 7.4],
  ] as const;
  const cut = o.far ? points.filter((_, i) => [0, 2, 4, 9, 10, 11, 14].includes(i)) : points;
  place(o, stickBottom, basisFrom(axis, X), 1, () => {
    const last = cut.length - 1;
    shell(o, o.far ? 9 : 27, last, (a, t) => {
      const [h, r] = cut[Math.round(t * last)] ?? [0, 0];
      const cutEnd = Math.max(0, (h - l + 18) / 18) * (2.8 * Math.sin(a + 1) + 1.2 * Math.cos(4 * a));
      const radius = r * (1 + .012 * Math.sin(5 * a));
      return [radius * Math.sin(a), h + cutEnd, radius * Math.cos(a)];
    }, (_, t) => t === 1 ? .38 : 1, [[0, 0, 0], [0, l - 17, 0]]);
  });
}

export function feet(o: Out): void {
  o.part('right', () => { leg(o, false); });
  o.part('left', () => { leg(o, true); });
  o.part('staff', () => { staff(o); });
}
