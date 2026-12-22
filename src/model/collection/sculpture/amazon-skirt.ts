/** Deep hanging pleats divide two different rhythms of curved folds.
 * The lower edge turns higher above the supporting knee than on the
 * trailing side, where a second cut of cloth crosses the first. */
import { bell, curve, shell, spot, TAU } from './carve.js';
import { drape } from './cloth.js';
import type { Out } from './out.js';
import { clamp, mix, noise, smooth } from './vec.js';

// X, Z, lateral and sagittal radii. Both meet inside the carved core.
const right = [
  [-266, 27, 113, 140], [-265, 29, 119, 150], [-260, 30, 127, 154], [-251, 33, 132, 159],
  [-244, 32, 132, 160], [-236, 32, 132, 161], [-203, 28, 113, 142], [-178, 24, 69, 108],
];
const left = [
  [-61, 58, 83, 139], [-61, 58, 90, 148], [-61, 44, 99, 151], [-63, 42, 111, 152],
  [-65, 38, 119, 152], [-66, 38, 127, 155], [-68, 32, 124, 151], [-92, 33, 74, 90],
];

/** An ogee in section. The short hollow just under the ridge throws a
 * shadow. The broad side dies away into the plane of the thigh. */
function undercut(d: number, w: number): number {
  return bell(d / w) - .76 * bell((d + .93 * w) / (.63 * w));
}

function thigh(o: Out, raised: boolean): void {
  const profile = raised ? left : right;
  const side = raised ? -1 : 1;
  // Prescribe the level and the two ends of each arc separately. The
  // deeper hanging loops belong to the weight-bearing side.
  const loops = raised ? [
    [767, 10, 45, -.47, 7], [815, 41, 95, -.53, 12.4], [874, 62, 111, -.53, 11.9],
    [925, 58, 130, -.57, 6], [988, 51, 132, -.52, 10.6], [1064, 47, 105, -.53, 9],
  ] : [
    [810, 59, 125, -.37, 4.4], [852, 81, 160, -.38, 9], [921, 119, 184, -.34, 8.5],
    [979, 104, 175, -.32, 8.9], [1049, 74, 135, -.48, 6.4], [1108, 47, 126, -.58, 8.6],
  ];
  // Distribute the rows along the crests. A level grid cuts steps into
  // the inner lip of each arc as it rises into the fan. Keep the stations
  // ordered out to the point at which these arcs turn into hanging flutes.
  function height(t: number, bottom: number, top: number, u: number, a: number, front: number): number {
    const rate = o.far ? 19 : 63;
    const steps = o.far ? [1, 3, 6, 8, 11, 14] : [5, 12, 22, 30, 41, 51];
    let y = bottom, start = 0;
    const mixIn = front * smooth(-.99, -.77, u) * smooth(.94, .58, u);
    for (const [j, [at = 0, lo = 0, hi = 0, low = 0]] of loops.entries()) {
      const stop = (steps[j] ?? rate) / rate;
      const q = u - low;
      const arc = q < 0 ? lo * (q / (.99 + low)) ** 2 : hi * (q / (1 - low)) ** 1.62;
      const next = clamp(at + arc - 4 * Math.sin(j * 2.71 + 5 * a) - 7 * q, y + 18, top - (6 - j) * 18);
      if (t <= stop) return mix(mix(bottom, top, t), mix(y, next, (t - start) / (stop - start)), mixIn);
      start = stop;
      y = next;
    }
    return mix(mix(bottom, top, t), mix(y, top, (t - start) / (1 - start)), mixIn);
  }

  const details = (azimuth: number, row: number) => {
    const a = azimuth - (o.far ? .12 : .31) * Math.sin(azimuth);
    const s = Math.sin(a), c = Math.cos(a), u = s * side;
    const into = smooth(.35, .99, u);
    const f = smooth(.13, .65, c), outer = smooth(-.59, -1, u);
    const top = raised ? 1247 : 1266;
    const base = (raised ? 736 : 767) + 114 * into + 36 * smooth(.06, -.52, c)
      + 22 * Math.sin(a * 3 + (raised ? 1.24 : .12)) * outer + 9.6 * Math.cos(2 * a + .49 * Math.sin(3 * a));
    const h = height(row, base, top, u, a, f);
    const t = (h - base) / (top - base), spread = smooth(0, .324, t);
    const k = t * 7;
    const v = (j: number): number => curve(profile, k, j);
    let swags = 0;
    for (const [j, [y = 0, lo = 0, hi = 0, bottom = 0, weight = 0]] of loops.entries()) {
      const q = u - bottom;
      const arc = q < 0 ? lo * (q / (.99 + bottom)) ** 2 : hi * (q / (1 - bottom)) ** 1.62;
      const d = h - y - arc + 4 * Math.sin(j * 2.71 + 5 * a) + 7 * q;
      const radius = 11.3 + 5.6 * Math.abs(q) + 1.1 * (j % 3);
      swags += weight * undercut(d, radius);
    }
    // Deep, uneven organ folds at the side and behind the moving leg.
    const phase = 18 * a + 1.75 * Math.sin(4 * a - side * t)
      + (raised ? 2.2 * t - .81 : -1.5 * t + .64) + .41 * Math.sin(6 * t + 4 * a);
    const back = smooth(.24, -.43, c);
    const hanging = (7 + 4.5 * spread) * (Math.cos(phase) - .34 * Math.cos(2 * phase + 1.3));
    const seam = spot((u + .91) / .15, (c - .3) / .94);
    const stripe = Math.pow(Math.max(0, -Math.cos(phase + .36)), 5);
    const hangingWeight = Math.max(back, outer * .83, .51 * seam);
    const bowed = f * (1 - .84 * outer) * (.48 + .52 * smooth(-.94, -.62, u));
    const wind = (5.2 - 1.21 * f) * s * Math.sin(9.8 * t - 3.6 * u) + 1.6 * Math.cos(8.3 * a + 4.8 * t);
    const rasp = (.98 - .61 * f) * (1.03 * noise(s * 12, h / 12, c * 12 + side)
      + 1.47 * noise(s * 9, c * 6, h / 33));
    const relief = smooth(-.034, .032, t) * (o.far ? .62 : 1) * (swags * bowed + hanging * hangingWeight)
      + 3.6 * bell((t - .024) / .02) + smooth(-.01, .062, t) * (wind + rasp);
    const hem = smooth(.074, .008, t);
    const y = h + hem * (1.65 * rasp + 3 * Math.sin(11 * a));
    const x = v(0) + (v(2) + relief) * s;
    const backCut = smooth(.92, -.48, c) * (raised ? 29 : 90) + (raised ? 12 : 29);
    const innerEdge = x + 207 - .132 * (y - 990);
    const under = raised ? 0 : 17 * smooth(-21, 6, innerEdge) * f * smooth(837, 939, y) * smooth(1198, 1091, y);
    const z = v(1) + (v(3) + relief) * c - under + backCut * (1 - .45 * smooth(.56, 1, t) - .26 * smooth(.82, 1, t));
    return { x, y, z, shadow: clamp(.971 + .019 * swags * bowed - .185 * stripe * hangingWeight, .69, 1) };
  };
  shell(o, o.far ? 38 : 88, o.far ? 19 : 63, (a, t) => {
    const { x, y, z } = details(a, t);
    return [x, y, z];
  }, (a, t) => details(a, t).shadow);
}

/** The long central fan. The sharp change in drop on the left is visible
 * against the shadow between the knees. */
function falling(o: Out): void {
  drape(o, [
    [-87, 1242, 188, -158, 1242, 163, 0, 0, 1, 0, 22],
    [-85, 1210, 201, -165, 1221, 192, 0, 0, 1, 9, 27],
    [-85, 1143, 207, -178, 1160, 183, 0, 0, 1, 22, 24],
    [-85, 1046, 201, -196, 1072, 174, 0, 0, 1, 24, 25],
    [-89, 986, 192, -206, 1010, 172, 0, 0, 1, 23, 27],
    [-94, 928, 190, -212, 960, 176, 0, 0, 1, 22, 25],
    [-94, 857, 193, -224, 934, 175, 0, 0, 1, 20, 26],
    [-92, 812, 194, -227, 901, 177, 0, 0, 1, 19, 25],
    [-92, 787, 191, -229, 900, 176, 0, 0, 1, 17, 20],
    [-94, 774, 192, -229, 887, 176, 0, 0, 1, 0, 16],
  ], {
    sides: [42, 110], density: 4, shapedHem: true,
    fold: (u, k) => {
      const f = 5.31 * u + .14 * Math.sin(4.18 * u + .56 * k) + .18 * Math.cos(12 * u + .31 * k);
      const q = Math.cos(TAU * f);
      return (o.far ? .62 : 1) * smooth(9, 6.5, k) * (6.5 + 3.3 * smooth(1, 6, k) + 2 * Math.sin(14 * u + .3 * k)) * smooth(0, .095, Math.min(u, 1 - u)) * (q - .28 * q * q + .16 * Math.cos(2 * TAU * f + .98));
    },
    shift: ([x, y, z], u, k) => {
      const split = 62 * (smooth(.215, .48, u) - u);
      const root = smooth(0, 3, k) * smooth(9, 6.1, k);
      return [x, y + smooth(4, 7.7, k) * (split + 9.3 * Math.sin(18 * u + .9)), z + root * (6 + 12 * u * u)];
    },
  });
}

/** Return the garment over both thighs. The turned knee draws one
 * group of folds round the flank, the other falls more nearly plumb.
 * At the hem the middle is lifted clear of the gap between the legs. */
function back(o: Out): void {
  drape(o, [
    [-210, 1352, 17, -51, 1354, -21, 0, 0, -1, 0, 13],
    [-256, 1310, 11, -7, 1317, -23, 0, 0, -1, 21, 27],
    [-274, 1279, 4, 3, 1289, -19, 0, 0, -1, 32, 37],
    [-290, 1205, 1, 12, 1193, -14, 0, 0, -1, 37, 41],
    [-313, 1112, 17, 20, 1095, -3, 0, 0, -1, 28, 42],
    [-331, 996, 27, 17, 1011, 8, 0, 0, -1, 16, 38],
    [-339, 925, 28, 8, 945, 16, 0, 0, -1, 12, 39],
    [-326, 839, 18, -21, 856, 18, 0, 0, -1, 9, 36],
    [-307, 797, 23, -40, 832, 21, 0, 0, -1, 5, 28],
    [-285, 777, 31, -62, 812, 29, 0, 0, -1, 1, 17],
  ], {
    sides: [28, 80], density: 3, shapedHem: true, rolledLip: .43,
    fold: (u, k) => {
      const q = TAU * (7.24 * u + .12 * Math.sin(9.63 * u - .52 * k) + .07 * k * (1 - .94 * u));
      const w = 1 + .26 * Math.sin(3.2 * u + k * .34) - .35 * Math.cos(24.3 * u + k * .763);
      return (o.far ? 5.4 : 9.2) * w * (Math.cos(q) - .43 * Math.sin(1.9 * q - .65))
        * smooth(0, .1, Math.min(u, 1 - u)) * smooth(0, 2.84, k);
    },
    shift: ([x, y, z], u, k) => {
      const knee = smooth(5, 9, k);
      const below = 66 * bell((u - .494) / .165) - 16 - 23 * u + 5 * Math.sin(u * 22);
      const lift = 4 * u * (1 - u) * (60 + 50 * u + 32 * knee) * smooth(0, 2.1, k);
      const tucked = 10.8 * bell((u - .74) / .081) * smooth(0, 3, k) * smooth(9, 7.1, k);
      return [x, y + below * knee, z - lift - tucked];
    },
  });
}

export function amazonSkirt(o: Out): void {
  o.part('long hem', () => { thigh(o, false); });
  o.part('short hem', () => { thigh(o, true); });
  o.part('pleats', () => { falling(o); });
  o.part('return', () => { back(o); });
}
