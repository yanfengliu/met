/** Two edges of the lifted mantle. The outer panel of each fold
 * turns under and back into the main length of drapery. */
import { bell, curve, shell, spot } from './carve.js';
import type { Out } from './out.js';
import { smooth } from './vec.js';
import type { V3 } from './vec.js';

// Two points, half thickness and centre of the bow between them.
type Station = readonly [number, number, number, number, number, number, number];
type Cut = (x: number, y: number, z: number, u: number, v: number, t: number) => readonly [number, number];

function panel(o: Out, rows: Station[], n: number, div: number, cut: Cut): void {
  const count = rows.length - 1, steps = count * (o.far ? 1 : div);
  const knots = Array.from({ length: steps + 1 }, (_, j) => {
    const r = (k: number): number => curve(rows, count * j / steps, k);
    const x = r(1), z = r(2), dx = r(3) - x, dz = r(4) - z;
    const len = Math.hypot(dx, dz);
    return { h: r(0), x, z, dx, dz, nx: -dz / len, nz: dx / len, thick: r(5), bow: r(6) };
  });
  shell(o, o.far ? n : n * 3, steps, (a, t): V3 => {
    const row = knots[Math.round(t * steps)];
    if (!row) throw new Error('Missing mantle row');
    const { h, x, z, dx, dz, nx, nz, thick, bow } = row;
    const u = .5 + .5 * Math.sin(a), v = Math.cos(a);
    const q = x + u * dx, r = z + u * dz;
    const [ridge, edge] = cut(q, h, r, u, v, t);
    const arch = bow * 4 * u * (1 - u);
    const lift = thick * v + (ridge + arch) * smooth(0, 1.4, t * count) * smooth(count, count - 1.3, t * count);
    return [q + nx * lift, h + edge, r + nz * lift];
  });
}

function gather(o: Out): void {
  // The high scallop lies around the lower cane. Immediately above the
  // capital the same fabric has a large loose roll opening on the left.
  panel(o, [
    [286, -221,42, -144,141, 17,0], [320, -226,28, -107,167, 39,15],
    [361, -252,23, -112,176, 55,20], [399, -226,38, -106,204, 54,23],
    [442, -225,45, -92,241, 57,18], [485, -222,48, -108,286, 59,19],
    [512, -231,58, -78,288, 71,19], [534, -232,55, -57,328, 66,21],
    [553, -234,54, -78,307, 76,21], [581, -228,64, -101,282, 72,21],
    [622, -224,87, -142,260, 64,29], [662, -229,113, -175,233, 62,31],
    [685, -237,143, -195,231, 52,27], [699, -247,169, -214,234, 36,12],
    [709, -246,174, -232,227, 22,4], [715, -246,184, -237,208, 10,0],
  ], 29, 3, (x, y, z, u, v, t) => {
    const phase = 2 * Math.PI * (y / 37 + .004 * x + z * .007 + .25 * Math.sin(7 * u + 2 * t));
    const w = Math.cos(phase);
    const pleats = smooth(392, 503, y) * smooth(711, 669, y);
    const curl = spot((u - .43) / .19, (y - 385) / 52);
    const fold = spot((u - .88) / .095, (y - 540) / 42);
    const relief = pleats * (w - .18 * w * w) * (o.far ? 4.3 : 8.4) * smooth(-.38, .83, v)
      + 43 * curl + 19 * fold + 18 * Math.sin(17 * u + t * 8) * smooth(550, 384, y)
      + 12 * spot((u - .19) / .34, (y - 352) / 51) * Math.sin(u * 23 + t * 21);
    const edge = smooth(420, 310, y) * t * (74 * bell((u - .57) / .31) + 29 * Math.sin(7 * u));
    return [relief, edge];
  });
  panel(o, [
    [508, -196,122, -167,165, 9,0], [624, -232,158, -166,142, 25,11],
    [663, -254,175, -161,141, 21,13], [679, -257,195, -160,123, 22,9],
    [694, -258,220, -158,128, 18,6], [710, -247,206, -162,123, 20,6],
    [721, -246,215, -165,134, 16,13], [728, -244,213, -159,136, 13,18],
    [745, -207,157, -164,122, 12,11], [783, -199,131, -154,102, 12,7],
    [818, -183,115, -150,87, 9,2], [849, -168,111, -138,78, 7,0],
  ], 15, 2, (_x, _y, _z, u, v, t) => [
    (5 * Math.cos(t * 26 + u * 3) + v * 3) * smooth(.86, .6, t),
    smooth(.84, .55, t) * t * (-11 * Math.sin(Math.PI * u) + 23 * smooth(.38, 1, u)),
  ]);
}

export function folds(o: Out): void {
  o.part('gather', () => { gather(o); });
}
