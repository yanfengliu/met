/** The himation bunches into a thick cord of cloth below the waist. On the
 * front a change of direction cuts across its furrows. At the side two deeper
 * clefts continue almost to the elbow. A closed tube follows the whole turn. */
import { bell, spot, sweep, TAU } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';
import { across, rough } from './draped-woman-cloth.js';

// X Y Z, half-depth and height. Start on the spine, returning over the elbow.
const loop = [
  [29,1377,-107,35,82], [-56,1316,-95,36,82], [-128,1265,-65,39,86],
  [-171,1228,-29,39,83], [-199,1191,28,40,79], [-206,1162,96,39,70],
  [-189,1145,158,40,72], [-154,1138,199,37,69], [-99,1148,224,41,83],
  [-44,1159,234,46,91], [26,1183,240,47,94], [91,1214,237,49,87],
  [156,1254,219,45,79], [229,1303,200,54,79], [281,1320,130,62,75],
  [276,1361,22,59,91], [222,1480,-73,62,113], [140,1437,-124,39,82],
];

function channel(d: number, low: number, width: number): number {
  const t = (d - low) / width;
  return .51 * bell(t + 1.46) - bell(t) + .31 * bell((t - 1.21) * .73);
}

function tuck(s: number, t: number): number {
  const j = s - 9, a = s > 14 ? s - 18 : s;
  const lower = t + .22 * j + .087 * Math.sin(s * 2.6);
  const overlap = smooth(-.63, -.31, lower);
  const high = t - .17 * j - .062 * Math.sin(j * 3.1 + .52);
  const under = channel(lower, -.54, .124) * 16 + channel(lower, -.09, .143) * 10;
  const pinch = channel(high,.448,.147) * 15 + channel(high,-.02,.113) * 17 + channel(high,-.41,.14) * 12;
  const twisted = under * smooth(.84,-.29,j) + overlap * pinch
    + 7 * channel(.81 * lower + .13 * j,.7,.157) - 23 * spot((j - 1.31) / .93, (t - .19 + .16 * j) / .16);
  const front = smooth(4.7,7.4,s) * smooth(14.2,12.5,s);
  const q = t + .09 * Math.cos(s * 1.37);
  const long = 16 * channel(q, -.41 + .135 * Math.sin(a * 1.42), .151)
    + 15 * channel(q,.23 + .221 * Math.cos(a * 1.31),.191)
    + 9 * channel(q,.62,.119);
  return smooth(14.7,16,s) * long + smooth(14.9,13.8,s) * (front * twisted + (1 - front) * long);
}

export function wrap(o: Out): void {
  const n = loop.length * (o.far ? 2 : 9), m = o.far ? 11 : 61;
  const cols = Array.from({ length: n }, (_, i) => {
    const s = i * loop.length / n;
    const nx = across(loop,s - .31,2) - across(loop,s + .31,2);
    const nz = across(loop,s + .31,0) - across(loop,s - .31,0);
    const k = Math.hypot(nx,nz);
    return {
      s, x: across(loop,s,0), y: across(loop,s,1), z: across(loop,s,2),
      w: across(loop,s,3), h: across(loop,s,4), nx: nx / k, nz: nz / k,
    };
  });
  o.part('bundle', () => {
    // The topmost band rolls forward across the lower three folds, changes
    // direction at the front and disappears beneath the ascending fold.
    sweep(o,[
      [-196,1230,-12,13],[-227,1224,32,21],[-240,1191,105,26],
      [-219,1156,169,27],[-177,1130,222,29],[-113,1112,265,27],
      [-49,1113,280,21],[24,1134,277,14],[68,1163,249,6],
    ],{ sides: [6,18], depth: .64, steps: 5, front: [-1,0,0], warp: ([x,y,z],a) => [
      x + rough(x,y,z) * 1.21, y + 1.7 * Math.sin(x / 31 + z / 19), z + 1.2 * Math.sin(a * 5),
    ] });
    const shades = new Float64Array(n * m);
    const start = o.grid(n, m, (i,j) => {
      const p = cols[i];
      if (!p) throw Error('Missing contour');
      const { s,x,y,z,w,h,nx,nz } = p;
      const theta = (j / m - .5) * TAU;
      const a = theta - .392 * Math.sin(theta);
      const t = Math.sin(a), c = Math.cos(a);
      const crease = smooth(-.1,.65,c) * tuck(s, t + .049 * noise(s * 2,t * 7));
      const f = rough(x + w * c * nx,y + t * h,z + w * c * nz);
      const profile = c * (c < 0 ? Math.min(44,w) : w + 10 * t * t) + crease + 1.58 * f + 1.68 * noise(s * 5,t * 3);
      const height = h * t + 2.28 * noise(s * 3,t * 2) + f * .29;
      shades[j * n + i] = 1 - .18 * smooth(-1,-22,crease) - .11 * smooth(-.63,-1,t);
      return [x + nx * profile, y + height, z + nz * profile];
    }, { wrap: true, shade: (i,j) => shades[j * n + i] ?? 1 });
    // The final row closes on the concealed inside of the bundle.
    for (let i = 0; i < n; i++) {
      const a = start + i, b = start + (i + 1) % n, last = n * (m - 1);
      o.quad(a + last,b + last,b,a);
    }
  });
}
