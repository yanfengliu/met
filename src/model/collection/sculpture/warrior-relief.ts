/** A little more resolution around the cut in the armpit and the details
 * of the chest. Shared edges split together, including the edge where a
 * region meets the original subdivision surface. */
import { spot } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';

function refine(o: Out): void {
  const n = o.vertexCount, active = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const x = o.pos[3 * i] ?? 0, y = o.pos[3 * i + 1] ?? 0, z = o.pos[3 * i + 2] ?? 0;
    if ((Math.abs(y - 1777) < 24 && Math.abs(x + 469) < 32 && Math.abs(z + 82) < 34) ||
        (Math.abs(y - 1702) < 18 && Math.abs(x + 380) < 18 && Math.abs(z + 26) < 31) ||
        (Math.abs(y - 1417) < 21 && Math.abs(x + 218) < 17 && z > 0)) active[i] = 1;
  }
  const splits = new Map<number, number>();
  const edge = (a: number, b: number): number => {
    if (!(active[a] || active[b])) return -1;
    const key = Math.min(a, b) * n + Math.max(a, b);
    const e = splits.get(key);
    if (e !== undefined) return e;
    const mid = (p: number[], j: number): number => ((p[3 * a + j] ?? 0) + (p[3 * b + j] ?? 0)) * .5;
    const i = o.vertex(mid(o.pos, 0), mid(o.pos, 1), mid(o.pos, 2), mid(o.nor, 0), mid(o.nor, 1), mid(o.nor, 2));
    splits.set(key, i);
    return i;
  };
  const end = o.idx.length;
  for (let j = 0; j < end; j += 3) {
    const a = o.idx[j] ?? 0, b = o.idx[j + 1] ?? 0, c = o.idx[j + 2] ?? 0;
    if (!(active[a] || active[b] || active[c])) continue;
    const u = edge(a, b), v = edge(b, c), w = edge(c, a);
    if (u >= 0 && v >= 0 && w >= 0) {
      o.idx[j] = u;
      o.idx[j + 1] = v;
      o.idx[j + 2] = w;
      o.tri(a, u, w);
      o.tri(b, v, u);
      o.tri(c, w, v);
    } else {
      const [p, q, r, l, m] = v < 0 ? [a, b, c, u, w] as const : w < 0 ? [b, c, a, v, u] as const : [c, a, b, w, v] as const;
      o.idx[j] = p;
      o.idx[j + 1] = l;
      o.idx[j + 2] = m;
      o.tri(l, q, r);
      o.tri(r, m, l);
    }
  }
}

type Mark = readonly [x: number, y: number, z: number, w: number, h: number, d: number,
  height: number, slope?: number, shade?: number];

const abdomen: readonly Mark[] = [
  [-220, 1418, 23, 6.2, 6, 18, -4.8, 0, .27], [-219, 1411, 25, 9, 4.3, 21, 2.8],
  [-215, 1510, -1, 12.5, 125, 51, -6.2], [-250, 1491, 2, 26, 25, 43, 5.1],
  [-278, 1450, 13, 61, 11, 38, -3.4, -.056], [-299, 1475, -7, 33, 31, 54, 6.4],
  [-328, 1493, -30, 17, 52, 35, -8.1, -.35], [-324, 1424, -7, 32, 28, 34, 8.1],
  [-335, 1362, -5, 43, 19, 46, 11.2, -.46], [-330, 1338, -6, 53, 11, 48, -6.3, -.45],
  [-301, 1319, 15, 45, 13, 44, -4.2, -.46], [-291, 1240, 28, 18, 45, 51, -6.3, -1.1],
];
const body: readonly Mark[] = [
  // The thin diagonal cut just below the raised arm, its upper lip
  // and the short creases where the pectoral meets the upper arm.
  [-468, 1774, -78, 11.8, 3.15, 28, -6.3, .77, .46],
  [-470, 1778, -77, 13.6, 3.7, 27, 2.1, .77],
  [-469, 1769, -88, 11.8, 3.4, 27, 2.3, .74],
  [-445, 1794, -68, 13, 42, 42, -9.1, -1.7],
  [-380, 1702, -24, 6.3, 7.7, 27, 8.8, 0, .13],
  [-380, 1696, -21, 8.6, 4.4, 25, -3, .17, .21],
  [-365, 1650, -42, 41, 15, 43, 7.9, -.66], [-352, 1628, -39, 52, 16, 43, -7.3, -.57],
  [-294, 1615, -15, 54, 18, 33, -7.9, .06], [-305, 1642, -5, 68, 39, 46, 12.7, -.01],
  [-317, 1581, -24, 83, 17, 32, 5.1, -.42], [-357, 1553, -49, 44, 13, 41, -5.4, -.61],
  [-376, 1602, -63, 40, 16, 38, 5.1, -.48], [-346, 1523, -44, 44, 24, 33, 7.3, -.75],
  [-223, 1695, -18, 16, 91, 38, -9.4], [-223, 1610, -18, 15, 26, 35, -7.1],
  [-397, 1821, -53, 25, 89, 46, -9, -1.19], [-401, 1863, -72, 37, 57, 38, 6.2, .25],
  [-333, 1861, -45, 73, 17, 38, 7.7, -.22], [-238, 1857, -45, 18, 19, 37, -9.1],
  [-175, 1842, -54, 44, 16, 31, 6.7, .34], [-245, 1921, -47, 19, 50, 39, 3.7, .78],
  [-451, 1875, -57, 26, 32, 45, 6.1, -.73], [-518, 1798, -60, 32, 22, 29, 6.5, .53],
  [-560, 1860, -46, 49, 29, 46, 5.7, .19], [-653, 1833, -26, 22, 46, 42, -6.2, .96],
  [-512, 1845, -48, 17, 64, 55, -8.1, -.61], [-617, 1812, -55, 87, 14, 42, -6.4, -.082],
  [-691, 1889, -3, 19, 72, 54, -4.8, -.71], [-715, 1998, 59, 11, 67, 45, 5.1, 1.1],
  [9, 1697, -147, 17, 68, 39, 6.4], [35, 1567, -155, 36, 10, 39, -4.6, .32],
];
const legs: readonly Mark[] = [
  [-105, 765, 161, 36, 42, 34, 8.4, .31], [-103, 735, 148, 29, 12, 54, -6, .24],
  [-137, 799, 143, 19, 31, 36, -6.2, 1.3], [-70, 798, 151, 13, 28, 43, -4.8, -1],
  [-109, 635, 153, 14, 107, 43, 7.1, 3.4], [-67, 562, 151, 16, 83, 42, 5.8, 1.8],
  [-334, 776, 35, 29, 33, 41, 9.1], [-326, 735, 12, 39, 14, 44, -6.3, -.54],
  [-365, 784, 33, 14, 29, 43, -6.7, .74], [-373, 899, 33, 23, 85, 52, 7.9, 1.16],
  [-345, 959, 39, 33, 116, 42, 4.2, -.67],
];

export function relief(o: Out): void {
  if (!o.far) {
    refine(o);
    refine(o);
  }
  for (let i = 0; i < o.pos.length; i += 3) {
    const x = o.pos[i] ?? 0, y = o.pos[i + 1] ?? 0, z = o.pos[i + 2] ?? 0;
    if (y < 399 || z < -248) continue;
    let k = 0, a = 0, b = 0, c = 0, shade = 1;
    for (const m of y < 1170 ? legs : y < 1535 ? abdomen : body) {
      const u = (x - m[0]) / m[3];
      if (Math.abs(u) > 3.3) continue;
      const slope = m[7] ?? 0;
      const v = (y - m[1] - slope * (x - m[0])) / m[4], w = (z - m[2]) / m[5];
      const dd = u * u + v * v + w * w;
      if (dd > 10) continue;
      const f = Math.exp(-dd), d = m[6] * f * (o.far ? .57 : 1);
      k += d;
      a -= 2 * d * (u / m[3] - slope * v / m[4]);
      b -= 2 * d * v / m[4];
      c -= 2 * d * w / m[5];
      shade *= 1 - (m[8] ?? 0) * f;
    }
    // The old break just above the hip has a rougher, darker floor.
    const rough = spot((x + 300) / 46, (y - 1305 + .67 * (x + 300)) / 41) * smooth(-62, 6, z);
    const tool = noise(x / 14, y / 9);
    k -= rough * (4.1 + 4.8 * tool);
    shade *= 1 - rough * (.32 + .25 * tool);
    const nz = o.nor[i + 2] ?? 0;
    const nx = (o.nor[i] ?? 0) * (1 + c) - a * nz;
    const ny = (o.nor[i + 1] ?? 0) * (1 + c) - b * nz;
    const d = Math.hypot(nx, ny, nz);
    o.pos[i + 2] = z + k;
    o.nor[i] = nx / d;
    o.nor[i + 1] = ny / d;
    o.nor[i + 2] = nz / d;
    o.shade[i / 3] = shade * (1 + .017 * Math.min(0, k * nz));
  }
}
