/** Two edges of the lifted mantle. The outer panel of each fold
 * turns under and back into the main length of drapery. */
import { bell, curve, shell, spot } from './carve.js';
import { drape } from './cloth.js';
import type { Out } from './out.js';
import { smooth } from './vec.js';
import type { V3 } from './vec.js';

// Two points, half thickness and centre of the bow between them.
type Station = readonly [number, number, number, number, number, number, number];
type Cut = (y: number, u: number, v: number, t: number) => readonly [number, number];

function panel(o: Out, rows: Station[], n: number, sides: number, div: number, cut: Cut, pleats = false): void {
  const count = rows.length - 1, steps = o.far ? count : div;
  shell(o, o.far ? n : sides, steps, (a, t): V3 => {
    // Carry each row down the diagonal crest as it goes round the knee.
    // Following the crest keeps a cut crisp even where it curves sharply.
    const u = .5 + .5 * Math.sin(a), v = Math.cos(a);
    const bow = pleats ? (.44 * u + 1.28 * u * u) * smooth(.17, .69, t) * smooth(1, .84, t) : 0;
    const station = count * (o.far ? t : t * (.73 + .27 * t ** 4)) - bow;
    const r = (k: number): number => curve(rows, station, k);
    const h = r(0), x = r(1), z = r(2), dx = r(3) - x, dz = r(4) - z;
    const len = Math.hypot(dx, dz);
    const [ridge, edge] = cut(h, u, v, t);
    const arch = r(6) * 4 * u * (1 - u);
    const lift = r(5) * v + (ridge + arch) * smooth(0, 1.4, station) * smooth(count, count - 1.3, station);
    return [x + u * dx - dz * lift / len, h + edge, z + u * dz + dx * lift / len];
  });
}

function gather(o: Out): void {
  // The high scallop lies around the lower cane. Immediately above the
  // capital the same fabric has a large loose roll opening on the left.
  panel(o, [
    [286, -221,42, -144,141, 17,0], [320, -226,28, -107,167, 39,15],
    [361, -251,26, -112,181, 49,19], [399, -227,38, -106,210, 52,23],
    [442, -225,45, -92,241, 56,18], [485, -222,48, -93,273, 61,18],
    [512, -228,58, -78,308, 65,18], [534, -232,55, -57,331, 64,19],
    [553, -234,54, -77,310, 67,21], [581, -228,64, -101,282, 69,21],
    [622, -224,87, -144,269, 60,28], [662, -229,113, -178,247, 51,32],
    [685, -237,143, -198,240, 50,30], [699, -251,174, -219,237, 34,16],
    [709, -244,181, -231,224, 24,6], [715, -246,184, -237,208, 10,0],
  ], 29, 62, 72, (y, u, v, t) => {
    // The tops of the pleats are drawn round the staff. The lower ends
    // turn towards the knee and break into two separate rolled folds.
    const phase = 2 * Math.PI * (10.37 * (t - .921) + .14 * Math.sin(8 * t));
    const w = Math.cos(phase);
    const pleats = smooth(386, 493, y) * smooth(724, 673, y);
    const curl = spot((u - .39) / .18, (y - 376) / 52);
    const fold = spot((u - .91) / .086, (y - 534) / 36);
    const lip = spot((u - .84) / .144, (y - 518) / 33);
    const reach = smooth(-.41, .62, v);
    const relief = pleats * (w - .23 * w * w) * (o.far ? 3.5 : 9.3) * reach
      + 36 * curl + 23 * fold - 16 * lip + 19 * Math.sin(16 * u + t * 6) * smooth(542, 389, y)
      + 13 * spot((u - .24) / .33, (y - 352) / 52) * Math.sin(u * 23 + t * 18);
    const edge = smooth(431, 310, y) * t * (74 * bell((u - .57) / .31) + 29 * Math.sin(7 * u));
    return [relief + reach * 5 * bell((y - 679) / 16), edge];
  }, true);
  // The second edge returns behind the reed. Its upper lip turns upward
  // to meet the hip, leaving a small opening against the planted leg.
  panel(o, [
    [514, -196,122, -169,147, 9,0], [618, -232,158, -166,142, 23,11],
    [652, -241,171, -158,136, 20,12], [672, -246,178, -155,138, 19,11],
    [686, -250,186, -154,141, 18,10], [700, -251,193, -156,146, 14,10],
    [710, -252,202, -161,151, 13,9], [718, -250,205, -164,153, 9,8],
    [721, -247,204, -165,153, 5,0],
  ], 15, 51, 26, (y, u, v, t) => [
    (6 * Math.cos(t * 21 - u * 1.88) + v * 2.1) * smooth(598, 660, y),
    t * (-14 * Math.sin(Math.PI * u) + 118 * u ** 4),
  ]);
}

// At the inner knee a turned edge rolls back to form a small open bell.
// Its front edge travels round the opening and dives into the heavy pleat.
function bellFold(o: Out): void {
  drape(o, [
    [93,445,151, 84,429,108, .7,.7,0, 1,6],
    [76,439,207, 72,429,157, .41,.91,0, 4,7],
    [56,428,229, 52,411,155, -.39,.92,0, 6,7],
    [39,413,227, 41,401,149, -.76,.65,0, 4,6],
    [36,404,217, 35,389,135, -.99,.13,0, 6,5],
    [46,386,205, 38,371,128, -.91,-.42,0, 6,6],
    [53,361,174, 52,356,119, -.61,-.79,0, 3,7],
    [70,346,185, 68,349,118, -.19,-.97,0, 5,7],
    [95,350,192, 85,355,116, .48,-.88,0, 4,7],
    [114,372,193, 101,369,117, .75,-.65,0, 5,6],
    [140,396,167, 123,387,117, .69,-.72,0, 2,6],
  ], {
    sides: [7, 18], density: 3,
    fold: (u, k) => 4.2 * Math.sin(7 * u - .32 * k) * smooth(.99, .6, u),
    shift: ([x, y, z]) => {
      const roll = smooth(393, 432, y);
      return [x - .52 * (x - 41) * roll, y, z - 9 * roll];
    },
  });
}

export function folds(o: Out): void {
  o.part('gather', () => { gather(o); });
  if (!o.far) o.part('shift', () => { bellFold(o); });
}
