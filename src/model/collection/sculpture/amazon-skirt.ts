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
  [-244, 32, 132, 160], [-236, 32, 132, 161], [-221, 29, 124, 153], [-206, 29, 109, 141],
];
const left = [
  [-61, 58, 83, 139], [-61, 58, 90, 148], [-61, 44, 99, 151], [-63, 42, 111, 152],
  [-65, 38, 119, 152], [-66, 38, 127, 155], [-67, 31, 128, 157], [-68, 30, 110, 150],
];

/** An ogee in section. The short hollow just under the ridge throws a
 * shadow. The broad side dies away into the plane of the thigh. */
function undercut(d: number, w: number): number {
  return bell(d / w) - .56 * bell((d + .98 * w) / (.59 * w));
}

function thigh(o: Out, raised: boolean): void {
  const profile = raised ? left : right;
  const side = raised ? -1 : 1;
  // Prescribe the level and the two ends of each arc separately. The
  // deeper hanging loops belong to the weight-bearing side.
  const loops = raised ? [
    [767, 10, 45, -.47, 5], [815, 41, 95, -.53, 9.3], [883, 71, 104, -.53, 9],
    [918, 59, 130, -.57, 4.2], [982, 64, 119, -.62, 7], [1066, 40, 95, -.66, 8],
  ] : [
    [810, 59, 125, -.37, 5], [847, 94, 160, -.38, 8], [921, 137, 184, -.34, 8.5],
    [979, 104, 175, -.32, 6.4], [1049, 61, 135, -.55, 4.5], [1108, 44, 126, -.7, 6],
  ];
  const details = (a: number, t: number) => {
    const s = Math.sin(a), c = Math.cos(a), u = s * side;
    const into = smooth(.35, .99, u);
    const f = smooth(.13, .65, c), outer = smooth(-.59, -1, u);
    const spread = smooth(0, .324, t);
    const base = (raised ? 736 : 767) + 114 * into + 36 * smooth(.06, -.52, c)
      + 22 * Math.sin(a * 3 + (raised ? 1.24 : .12)) * outer + 9.6 * Math.cos(2 * a + .49 * Math.sin(3 * a));
    const h = mix(base, raised ? 1247 : 1266, t);
    const k = t * 7;
    const v = (j: number): number => curve(profile, k, j);
    let swags = 0;
    for (const [j, [y = 0, lo = 0, hi = 0, bottom = 0, weight = 0]] of loops.entries()) {
      const q = u - bottom;
      const arc = q < 0 ? lo * (q / (.99 + bottom)) ** 2 : hi * (q / (1 - bottom)) ** 1.62;
      const d = h - y - arc + 4 * Math.sin(j * 2.71 + 5 * a) + 7 * q;
      const radius = 12.8 + 7 * Math.abs(q) + 1.7 * (j % 3);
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
    const bowed = f * (1 - .84 * outer) * (.27 + .73 * smooth(-.86, -.58, u));
    const wind = 5.2 * s * Math.sin(9.8 * t - 3.6 * u) + 1.6 * Math.cos(8.3 * a + 4.8 * t);
    const rasp = 1.03 * noise(s * 12, h / 12, c * 12 + side) + 1.47 * noise(s * 9, c * 6, h / 33);
    const relief = smooth(-.034, .032, t) * (o.far ? .62 : 1) * (swags * bowed + hanging * hangingWeight)
      + 3.6 * bell((t - .024) / .02) + smooth(-.01, .062, t) * (wind + rasp);
    const hem = smooth(.074, .008, t);
    const y = h + hem * (1.65 * rasp + 3 * Math.sin(11 * a));
    const x = v(0) + (v(2) + relief) * s, z = v(1) + (v(3) + relief) * c;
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
      return [x, y + smooth(4, 7.7, k) * (split + 9.3 * Math.sin(18 * u + .9)), z];
    },
  });
}

export function amazonSkirt(o: Out): void {
  o.part('long hem', () => { thigh(o, false); });
  o.part('short hem', () => { thigh(o, true); });
  o.part('pleats', () => { falling(o); });
}
