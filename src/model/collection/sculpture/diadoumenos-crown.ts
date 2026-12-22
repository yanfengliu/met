/** The curls above the fillet. Guide coordinates on the dome run around
 * the head from the centre of the brow, then up from the fillet. Lengths
 * are in the local portrait frame. See the temple and crown in DT11982. */
import { bell, curve, shell, TAU } from './carve.js';
import type { Out } from './out.js';
import { mix, noise, smooth } from './vec.js';
import type { V3 } from './vec.js';

export const droop = (a: number): number =>
  13.6 + 21.3 * Math.cos(a) + 1.04 * Math.sin(2 * a) - 1.8 * Math.cos(3 * a) + 1.5 * Math.cos(2 * a);

// The outer contour turns under the waves just where the cloth covers
// the brow, broadening over the ears. The top has a slight depression.
function dome(a: number, v: number, relief: number): V3 {
  const t = v / 121;
  const p = t * (Math.PI / 2 - .021), k = Math.cos(p), h = Math.sin(p);
  const s = Math.sin(a), c = Math.cos(a);
  const broad = smooth(0, .157, t);
  const undercut = bell((t - .168) / .127);
  const width = 72.1 + 14.1 * broad + 1.82 * undercut;
  const start = droop(a) + 17.2;
  const y = mix(start, 118.2, h ** 1.064) - undercut * 2.12 + 1.63 * s * c * k * h;
  const radial = (width + relief) * k;
  return [radial * s, y + h * (.84 * relief - 1.45 * bell((t - .932) / .06)),
    radial * (1.245 - .077 * c) * c - 11.53];
}

function ridge(a: number, t: number): number {
  const u = 2.17 * Math.sin(9.24 * t + 3 * a) + 1.42 * Math.sin(15.1 * t - 2 * a + .4)
    + .72 * Math.cos(4 * a + 7.39 * t);
  const main = 19 * a + 2.4 * t + u, fine = 2 * main - .69 * Math.cos(11 * a + 3 * t);
  const wave = Math.cos(main), flank = Math.cos(fine);
  return (1.61 * wave + .67 * flank - .97 * bell((wave + .98) / .49)) *
    smooth(.04, .147, t) * smooth(.962, .609, t) + .76 * noise(8 * Math.sin(a), t * 13, 7 * Math.cos(a));
}

// The large returning curls are not in rows. Two deep hooks over the
// left temple catch the light above finer waves which touch the band.
const paths: readonly (readonly V3[])[] = [
  [[52, 68, 2], [53, 54, 6.9], [54, 45, 7.6], [64, 37, 7.2], [76, 38, 6.2], [81, 47, 4.2], [75, 54, 1.9]],
  [[31, 61, 1.6], [47, 52, 4.4], [54, 37, 4.9], [63, 29, 5.3], [76, 29, 5.3], [85, 37, 4], [84, 43, 1.3]],
  [[44, 68, 1.6], [57, 64, 6.3], [69, 61, 5.7], [75, 52, 5.8], [73, 45, 4.1], [67, 44, 2.3], [65, 48, 1]],
  [[36, 63, 2], [30, 53, 5.2], [38, 43, 5.5], [42, 33, 6.3], [42, 23, 5.2], [46, 18, 3.7], [42, 12, 1.4]],
  [[29, 54, 2], [25, 45, 5], [33, 35, 6], [33, 26, 5.1], [36, 20, 4.3], [42, 15, 1.5]],
  [[46, 47, 2], [50, 35, 4.6], [53, 26, 4.9], [49, 17, 2.7], [53, 11, 1]],
  [[72, 62, 2], [85, 55, 6], [92, 44, 6.9], [90, 33, 6.5], [82, 23, 5.9], [82, 14, 5.4], [88, 8, 1.7]],
  [[83, 56, 2], [97, 49, 5.7], [102, 37, 5.9], [94, 25, 5.6], [88, 15, 4.3], [94, 8, 1.3]],
  [[101, 44, 1.9], [111, 33, 6.5], [113, 22, 6.1], [106, 14, 5.1], [96, 16, 3.3], [95, 21, 1.1]],
  [[109, 67, 1.7], [119, 51, 6.3], [123, 34, 6.5], [122, 22, 5.8], [128, 13, 5.3], [122, 7, 1.7]],
  [[124, 74, 1.7], [130, 52, 7.7], [140, 39, 6.2], [155, 39, 6.4], [161, 49, 4.7], [156, 54, 2]],
  [[133, 44, 2], [141, 31, 5], [152, 30, 6.1], [163, 37, 5.3], [169, 45, 2]],
  [[123, 38, 1.4], [132, 28, 5.4], [140, 22, 6.2], [148, 18, 6], [149, 11, 4], [145, 8, 2]],
  [[83, 94, 1.8], [99, 85, 6.2], [102, 71, 6.4], [114, 60, 7.2], [128, 62, 5.8], [138, 72, 3.6], [131, 78, 1.6]],
  [[51, 87, 1.8], [66, 80, 6.1], [76, 68, 5.8], [88, 65, 5.8], [96, 72, 4.5], [92, 81, 1.7]],
  [[7, 84, 2], [27, 76, 5.7], [37, 62, 6], [46, 59, 5], [51, 63, 1.6]],
  [[-17, 76, 1.5], [-1, 65, 6.7], [9, 53, 6.6], [9, 42, 6.4], [15, 34, 6], [25, 28, 2]],
  [[-9, 66, 2], [-5, 55, 5.3], [1, 44, 5.9], [6, 33, 5.4], [16, 25, 4.6], [19, 17, 1.7]],
  [[-19, 56, 2], [-12, 45, 5.8], [-13, 34, 6.2], [-23, 26, 5], [-26, 16, 4.8], [-20, 9, 1.6]],
  [[-62, 65, 2], [-48, 56, 6.2], [-48, 43, 6.9], [-56, 33, 6.7], [-68, 31, 6], [-74, 38, 4.2], [-70, 44, 2]],
  [[-41, 52, 2], [-37, 41, 5.4], [-43, 30, 5.7], [-53, 24, 5.5], [-68, 22, 5], [-73, 28, 2]],
  [[-77, 61, 2], [-84, 48, 6.1], [-83, 35, 6.4], [-92, 23, 6.8], [-87, 13, 5.8], [-78, 10, 1.7]],
  [[-111, 65, 2], [-102, 54, 6.4], [-106, 43, 7.1], [-117, 38, 6.4], [-129, 42, 5.7], [-131, 53, 1.7]],
];

interface Cut {
  readonly height: Float32Array;
  readonly shade: Float32Array;
}

// Express the lay of a chisel stroke in the chart of the dome. Each stroke
// runs continuously over the stone. On tight turns its two flanks meet
// inside the curl, leaving a small socket at the centre.
function grooves(path: readonly V3[], cols: Float64Array, rows: Float64Array, cut: Cut): void {
  const left = Math.min(...path.map(p => p[0] - 2 * p[2]));
  const right = Math.max(...path.map(p => p[0] + 2 * p[2]));
  const low = Math.min(...path.map(p => p[1] - 2 * p[2]));
  const high = Math.max(...path.map(p => p[1] + 2 * p[2]));
  const samples = (path.length - 1) * 5;
  const field: number[][] = [];
  const at = (i: number): V3 => path[Math.max(0, Math.min(i, path.length - 1))] ?? [0, 0, 0];
  for (let j = 0; j < samples; j++) {
    const f = j / 5, k = Math.floor(f), u = f - k;
    const before = at(k - 1), a = at(k), b = at(k + 1), next = at(k + 2);
    const value = (l: 0 | 1 | 2, t: number): number =>
      mix(a[l], b[l], t * t * (3 - 2 * t)) + .5 * t * (1 - t) *
        ((b[l] - before[l]) * (1 - t) - (next[l] - a[l]) * t);
    const x = value(0, u), y = value(1, u), r = value(2, u);
    const dx = value(0, u + .2) - x, dy = value(1, u + .2) - y;
    field.push([x, y, dx, dy, 1 / Math.max(.001, dx * dx + dy * dy), r, value(2, u + .2) - r]);
  }
  const variable = rows.length === cut.height.length;
  for (let i = 0; i < cols.length; i++) {
    const u = cols[i] ?? 0;
    if (u < left || u > right) continue;
    for (let j = 0; j * cols.length < cut.height.length; j++) {
      const v = rows[variable ? j * cols.length + i : j] ?? 0;
      if (v < low || v > high) continue;
      let best = 400, width = 0;
      for (const [x = 0, y = 0, dx = 0, dy = 0, inv = 0, r = 0, dr = 0] of field) {
        const a = u - x, b = v - y;
        if (a > 13 || a < -13 || b > 13 || b < -13) continue;
        const t = Math.max(0, Math.min(1, inv * (a * dx + b * dy)));
        const d = (a - t * dx) ** 2 + (b - t * dy) ** 2;
        if (d >= best) continue;
        best = d;
        width = r + dr * t;
      }
      if (width < .01) continue;
      const w = width * (variable ? 1.09 : 1.239);
      const d = Math.sqrt(best) / w;
      if (d >= 1.48) continue;
      const flank = bell((d - .842) / .155), incision = bell((d - .348) / .131);
      const h = width * (.741 * bell(d * 1.09) - .14 * incision - .17 * flank - .19 * d) * smooth(1.49, 1, d);
      const index = j * cols.length + i;
      const other = cut.height[index] ?? 0;
      const overlap = other < .01 && Math.abs(cut.shade[index] ?? 0) < .01 ? 1 : smooth(-1.41, 1.41, h - other);
      const tint = .126 * bell(d) - .281 * incision - .437 * flank;
      cut.height[index] = mix(other, h, overlap);
      cut.shade[index] = mix(cut.shade[index] ?? 0, tint, overlap);
    }
  }
}

export function crown(o: Out): void {
  const n = o.far ? 59 : 302, m = o.far ? 10 : 53;
  const longitudes = Float64Array.from({ length: n }, (_, i) => {
    const a = TAU * i / n;
    return 86 * ((a > Math.PI ? a - TAU : a) - (o.far ? 0 : .452) * (Math.sin(a - .447) + .432));
  });
  const heights = Float64Array.from({ length: m + 1 }, (_, i) => {
    const u = i / m;
    return 121 * (u - (o.far ? 0 : .093) * Math.sin(Math.PI * u));
  });
  const length = n * (m + 1);
  const cut = { height: new Float32Array(length), shade: new Float32Array(length) };
  if (!o.far) for (const path of paths) grooves(path, longitudes, heights, cut);
  shell(o, n, m, (a, t) => {
    const i = Math.round(a * n / TAU), j = Math.round(t * m), index = j * n + i;
    const x = (longitudes[i] ?? 0) / 86, y = heights[j] ?? 0;
    const base = cut.height[index] ?? 0;
    const d = .54 * base + .115 * ((cut.height[index - 1] ?? base) + (cut.height[index + 1] ?? base)
      + (cut.height[index - n] ?? base) + (cut.height[index + n] ?? base));
    const r = ridge(x, y / 121);
    const fine = .39 * Math.cos(56 * x + 2.35 * Math.cos(9 * x + .15 * y));
    const taper = smooth(105, 54, y);
    const h = o.far ? r * taper + 1.66 : (d + (r + fine) * (1 - .71 * smooth(0, 3, d)) - .43) * taper;
    cut.shade[index] = .916 + .057 * r + .052 * fine * taper - .124 * bell((y - 9.7) / 7.4) +
      (cut.shade[index] ?? 0);
    return dome(x, y, h * smooth(0, 19, y));
  }, (a, t) => cut.shade[Math.round(t * m) * n + Math.round(a * n / TAU)] ?? 1);
}

// Guide strokes passing under the fillet. The short, almost circular
// return at the bottom hangs in front of the ear on the athlete’s left.
const lower: readonly (readonly V3[])[] = [
  [[46, 32, 1], [53, 31, 2.14], [59, 33, 2.6], [59, 37, 1.4]],
  [[55, 33, 1], [64, 29, 4.4], [73, 28, 4.8], [80, 32, 3.1], [82, 36, 1.5]],
  [[58, 29, 1], [69, 24, 4.5], [79, 24, 6.1], [87, 30, 5.1], [88, 35, 1]],
  [[84, 32, 1], [87, 23, 5.6], [81, 16, 6.2], [74, 11, 4.7], [74, 7, 1]],
  [[94, 32, 2], [90, 23, 6.2], [96, 16, 5.8], [104, 18, 4.8], [109, 25, 3.9], [116, 26, 1.4]],
  [[106, 24, 1.1], [103, 12, 5.8], [89, 8, 6.1], [81, .6, 5.7], [84, -8, 4.1], [91, -10, 1.1]],
  [[104, 15, 2], [105, 6, 4.2], [104, -2, 4.6], [99, -11, 4.2], [91, -12, 3.8], [88, -7, 2]],
  [[108, 21, 1], [116, 16, 5.8], [116, 9, 5.31], [111, 4, 4.1], [113, -3, 1.6]],
  [[123, 24, 1], [129, 15, 6.7], [141, 14, 7.3], [151, 9, 6.3], [155, 2, 1.6]],
  [[121, 15, 1.1], [128, 9, 4.4], [138, 8, 5.2], [149, 2, 4.1], [153, -8, 1.2]],
  [[145, 14, 1.6], [157, 10, 5.8], [164, 2, 7.63], [161, -6, 7.1], [157, -14, 5.1], [160, -24, 1.4]],
  [[170, 9, 1.7], [175, 1, 8.7], [172, -8, 7.9], [176, -19, 7.1], [170, -25, 3.1]],
  [[206, 1, 2.3], [196, -5, 8.1], [190, -14, 7.4], [190, -23, 5.9], [183, -30, 1.7]],
];

export function temples(o: Out): void {
  const n = o.far ? 52 : 254, m = o.far ? 8 : 24;
  // The temple has more fine cuts than the nape. Give it most of the
  // meridians, joining the two sides under the marble of the forehead.
  const angles = [[0], [.694], [1.011], [1.235], [1.472], [1.763], [2.117], [2.604], [Math.PI]];
  const cols = new Float64Array(n), rows = new Float64Array((m + 1) * n);
  const cut = { height: new Float32Array(rows.length), shade: new Float32Array(rows.length) };
  for (let i = 0; i < n; i++) {
    const a = curve(angles, 16 * Math.min(i, n - i) / n, 0);
    const back = smooth(1.49, 1.91, a);
    const top = droop(i > n / 2 ? -a : a) + 9.26;
    const tendril = 22 * smooth(.54, 1.021, a) + 23.6 * bell((a - 1.13) / .252) + 3.84 * bell((a - .899) / .115) + 6.7 * bell((a - 1.46) / .213);
    const base = mix(25 - tendril, -30 + 6.1 * Math.sin(19 * a) + 3.2 * Math.cos(11 * a), back);
    cols[i] = 86 * a;
    for (let j = 0; j <= m; j++) rows[j * n + i] = mix(base, top, j / m);
  }
  if (!o.far) for (const path of lower) grooves(path, cols, rows, cut);
  shell(o, n, m, (a, t) => {
    const i = Math.round(a * n / TAU), j = Math.round(t * m), index = j * n + i;
    const u = (cols[i] ?? 0) / 86, phi = i > n / 2 ? -u : u;
    const x = Math.sin(phi), c = Math.cos(phi), y = rows[index] ?? 0;
    const atEar = smooth(1.54, 1.99, u), taper = smooth(.52, .93, u);
    const upper = smooth(1, .81, t), lower = smooth(0, .208, t);
    const f = upper * lower * smooth(.381, .635, u);
    const flow = Math.cos(22 * phi + 1.94 * Math.cos(.15 * y + 1.79 * phi));
    const g = noise(14 * x, y / 4.9, 13 * c);
    const hole = bell((u - 1.093) / .05) * bell((y + 2) / 6.5);
    const projection = .961 + .61 * flow + .48 * g + atEar * (.98 + 1.77 * flow) - .81 * hole;
    const tip = bell((u - .704) / .127) * bell((y - 27) / 5.19);
    const d = cut.height[index] ?? 0;
    const side = 1.013 * bell((u - 1.119) / .117) * bell((y + 3.27) / 10.8);
    const r = -8.63 * (1 - f) - 2.61 * (1 - taper) + f * (projection + side + 1.48 * tip + d) * (o.far ? 1.59 : 1);
    const w = 72.4 - 6.44 * smooth(-12, -36, y) + r;
    const width = 90.14 - 11 * smooth(-6, -37, y) + r;
    const ca = mix(c, Math.max(0, c) ** .72, smooth(0, .43, c));
    cut.shade[index] = .91 + .093 * flow + .067 * g - .148 * (1 - f) - .617 * hole + (cut.shade[index] ?? 0);
    return [w * x, y + .34 * g * f + smooth(-.56, -.97, x) * 1.21 * Math.sin(u * 15), -13.023 + width * ca];
  }, (a, t) => cut.shade[Math.round(t * m) * n + Math.round(a * n / TAU)] ?? 1);
}
