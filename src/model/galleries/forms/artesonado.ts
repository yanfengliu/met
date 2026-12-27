/** Panel from a Ceiling, 1977.93. Proportions from The Met's DP235331. Four octagonal
 * muqarnas lanterns set in a single lattice of mitred timber. Depths and traces of paint are estimates. */
import type { V3 } from '../../collection/sculpture/vec.js';
import type { Cast, Paint, V2 } from './cast.js';
import { painted, paintOf } from './palette.js';

const wood = (hex: string, under = '#372016'): Paint => ({ ...paintOf('wood'), hex, under });
const back = wood('#44372f'), dark = wood('#513426'), walnut = wood('#79523b'), oak = wood('#976e4c');
const worn = wood('#b78a60'), edge = wood('#9b7756'), honey = wood('#c18358'), recess = wood('#47261a');
const infill = [wood('#8c6042'), wood('#a47550'), wood('#684633'), wood('#936d54'), wood('#795238')];
const red = painted('#954332', '#542d1e'), gilt = painted('#dba75e', '#744725', 0.48);
const step = Math.PI / 8;

/** Flat cuts. The reflected quarters have opposite winding. */
function face(cast: Cast, paint: Paint, a: V3, b: V3, c: V3, d?: V3): void {
  const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2];
  const u = c[0] - a[0], v = c[1] - a[1], w = c[2] - a[2];
  const nx = y * w - z * v, ny = z * u - x * w, nz = x * v - y * u;
  const s = nz < 0 ? -1 : 1;
  cast.use(paint);
  const add = (p: V3): number => cast.vertex(...p, nx * s, ny * s, nz * s);
  if (d) cast.quad(add(a), add(s > 0 ? b : d), add(c), add(s > 0 ? d : b));
  else cast.tri(add(a), add(s > 0 ? b : c), add(s > 0 ? c : b));
}

type Loop = readonly V3[];
function band(cast: Cast, paint: Paint, outer: Loop, inner: Loop): void {
  outer.forEach((a, i) => {
    const j = (i + 1) % outer.length;
    const b = outer[j], c = inner[j], d = inner[i];
    if (b && c && d) face(cast, paint, a, b, c, d);
  });
}

function fill(cast: Cast, paint: Paint, loop: Loop, centre: V3): void {
  loop.forEach((a, i) => { face(cast, paint, a, loop[(i + 1) % loop.length] ?? a, centre); });
}

/** A recessed board, each mitre shared by the beads either side of it. */
function board(cast: Cast, corners: readonly V2[], paint: Paint): void {
  const x = corners.reduce((t, p) => t + p[0], 0) / corners.length;
  const y = corners.reduce((t, p) => t + p[1], 0) / corners.length;
  const ring = (s: number, z: number): Loop => corners.map(([a, b]) => [x + (a - x) * s, y + (b - y) * s, z]);
  let last = ring(1, 40);
  for (const [scale, z, tone] of [
    [0.96, 55, dark], [0.87, 58, edge], [0.84, 55, walnut], [0.81, 58, worn],
    [0.73, 57, oak], [0.7, 54, dark], [0.66, 55, edge], [0.61, 43, walnut],
  ] as const) {
    const next = ring(scale, z);
    band(cast, tone, last, next);
    last = next;
  }
  const centre: V3 = [x, y, 43];
  if (x > -365 && !(x < -75 && y < -305)) {
    fill(cast, paint, last, centre);
    return;
  }
  // The surviving flecks of gilding at the left and foot are part of the board itself.
  last.forEach((a, i) => {
    const b = last[(i + 1) % last.length] ?? a;
    const chip = (p: number, q: number): V3 => [x + p * (a[0] - x) + q * (b[0] - x), y + p * (a[1] - y) + q * (b[1] - y), 43];
    const v = 0.3 + 0.15 * Math.cos(x + y + 5 * i), u = 0.24 + 0.11 * Math.sin(y - 3 * i);
    const size = 0.13 + 0.06 * Math.cos(2 * i + y);
    const spot: readonly [V3, V3, V3] = [chip(v + size, u), chip(v, u + size), chip(v, u)];
    band(cast, paint, [a, b, centre], spot);
    face(cast, i % 3 === 1 ? red : gilt, ...spot);
  });
}

const radial = (x: number, y: number, r: number, a: number, z: number): V3 => [x + r * Math.cos(a), y + r * Math.sin(a), z];

/** Three courses of angular cells, each tucked under the shoulders of the next. */
function lantern(cast: Cast, x: number, y: number): void {
  const at = (i: number, r: number, z: number): V3 => radial(x, y, r, i * step, z);
  const octagon = (r: number, z: number): Loop => Array.from({ length: 8 }, (_, i) => at(i * 2, r, z));
  let last: Loop = [[176, 0], [176, 174], [0, 174], [-176, 174], [-176, 0], [-176, -174], [0, -174], [176, -174]].map(([a, b]) => [x + (a ?? 0), y + (b ?? 0), 40]);
  for (const [r, z, tone] of [
    [104, 40, oak], [101, 53, dark], [94, 56, edge], [91, 52, walnut], [87, 57, worn],
    [79, 58, edge], [76, 55, walnut], [72, 59, worn], [67, 57, oak], [65, 50, dark],
  ] as const) {
    const next = octagon(r, z);
    band(cast, tone, last, next);
    last = next;
  }
  for (let i = 0; i < 8; i++) {
    const k = i * 2;
    for (const [a, outer, high, inner, low] of [[k, 65, 50, 47, 33], [k + 1, 47, 33, 29, 20], [k, 29, 20, 14, 9]] as const) {
      const crown = at(a + 1, inner, low);
      const lip = at(a + 1, outer * Math.cos(step), high);
      const fold = at(a + 1, (outer + inner) / 2, (2 * high + low) / 3);
      for (const side of [-1, 1]) {
        const tip = at(a + 1 + side, outer, high);
        const foot = at(a + 1 + side, inner * Math.cos(step), low);
        face(cast, high < 30 ? walnut : honey, tip, lip, fold);
        face(cast, high < 30 ? dark : side < 0 ? oak : honey, tip, fold, crown);
        face(cast, high < 30 ? recess : side < 0 ? honey : walnut, tip, crown, foot);
      }
    }
  }
  fill(cast, recess, Array.from({ length: 8 }, (_, i) => at(2 * i + 1, 14, 9)), [x, y, 5]);
}

/** Star-shaped joints joining each lantern to the cross rails. */
function star(cast: Cast, x: number, y: number, side: number, across: boolean): void {
  const points: readonly V2[] = across
    ? [[0, 197], [13, 173], [93, 173], [55, 118], [73, 76], [0, 106], [-73, 76], [-55, 118], [-93, 173], [-13, 173]]
    : [[0, 197], [13, 172], [78, 172], [31, 126], [50, 85], [0, 106], [-50, 85], [-31, 126], [-78, 172], [-13, 172]];
  const point = (a: number, b: number, z: number): V3 => across ? [x + side * b, y + a, z] : [x + a, y + side * b, z];
  const loop = (s: number, z: number): Loop => points.map(([u, v]) => point(u * s, 135 + (v - 135) * s, z));
  const outer = loop(1, 40), rim = loop(0.93, 51), inner = loop(0.85, 53);
  band(cast, walnut, outer, rim);
  band(cast, edge, rim, inner);
  fill(cast, oak, inner, point(0, 135, 53));
}

/** The carved flowers on the nine square joints, with a second small whorl at the heart. */
function flower(cast: Cast, x: number, y: number, faded: boolean): void {
  const rim = (r: number, z: number): Loop => Array.from({ length: 16 }, (_, i) =>
    radial(x, y, i % 2 ? r * 0.766 : (x > 0 && i === 0) || (x < 0 && i === 8) ? r * 0.75 : r, i * step, z));
  const square = rim(52, 40), outside = rim(49, 49), inside = rim(45, 47);
  band(cast, dark, square, outside);
  band(cast, faded ? red : edge, outside, inside);
  fill(cast, faded ? dark : walnut, inside, [x, y, 47]);
  for (let i = 0; i < 8; i++) {
    const a = (i * 2 + 1) * step;
    const tip = radial(x, y, 34, a, 47), foot = radial(x, y, 8, a, 47);
    const crest = radial(x, y, 22, a + 0.08, 64);
    for (const s of [-1, 1]) {
      const side = radial(x, y, 23, a + s * 0.38, 47);
      const end = radial(x, y, 30, a + s * 0.24, 47);
      face(cast, s < 0 ? oak : walnut, foot, side, crest);
      face(cast, s < 0 ? worn : edge, side, end, crest);
      face(cast, faded && i % 3 === 0 ? gilt : oak, end, tip, crest);
      const heart = radial(x, y, 6, a + s * step, 53);
      face(cast, s > 0 ? edge : walnut, [x, y, 61], foot, heart);
      face(cast, dark, foot, heart, radial(x, y, 7, a + s * step, 47));
    }
  }
}

/** A pair of bevelled ends where the chevrons project past the top and foot of the panel. */
function ends(cast: Cast, x: number, side: number): void {
  for (const sign of [-1, 1]) {
    const point = (u: number, v: number, z: number): V3 => [x + sign * u, side * (424 + v), z];
    const a = point(0, 1, 40), b = point(2, 1, 40), c = point(17, 38, 40);
    const d = point(12, 64, 40), e = point(0, 45, 40);
    const f = point(2, 5, 55), g = point(12, 39, 58), h = point(11, 59, 56);
    face(cast, dark, a, b, f);
    face(cast, walnut, b, c, g);
    face(cast, edge, b, g, f);
    face(cast, worn, c, d, g);
    face(cast, walnut, d, h, g);
    face(cast, edge, a, f, e);
    face(cast, oak, f, g, e);
    face(cast, oak, g, h, e);
    face(cast, walnut, h, d, e);
    const path = [c, d, e];
    if (side !== sign) path.reverse();
    for (const [i, p] of path.entries()) {
      const q = path[i + 1];
      if (q) face(cast, dark, [p[0], p[1], 5], [q[0], q[1], 5], q, p);
    }
  }
}

/** Six rails each way with opposed chevrons. The backboard and the two long stiles support the lattice. */
export function artesonado(cast: Cast): void {
  cast.use(back).box([-570, -540, 0], [570, 540, 5]);
  cast.use(walnut).box([-472, -462, 5], [472, 462, 40], 'bf');
  for (const s of [-1, 1]) {
    let u = 473;
    for (const [v, z, paint] of [[488, 51, edge], [495, 55, worn], [502, 52, oak], [535, 50, walnut], [546, 47, edge]] as const) {
      cast.use(paint).box([Math.min(s * u, s * v), -492, 5], [Math.max(s * u, s * v), 492, z], 'b');
      u = v + 1;
    }
    for (const x of [-432, 0, 432]) {
      for (const t of [-1, 1]) {
        const a = x + 39 * t;
        face(cast, walnut, [x, s * 462, 40], [a, s * 462, 40], [a, s * 519, 40], [x, s * 480, 40]);
        const cap: readonly V2[] = [[a, s * 462], [a, s * 519], [x, s * 480]];
        for (const i of [0, 1]) {
          const p = cap[i], q = cap[i + 1];
          if (!p || !q) continue;
          const [l, r] = t === s ? [p, q] : [q, p];
          face(cast, dark, [...l, 5], [...r, 5], [...r, 40], [...l, 40]);
        }
      }
    }
    for (const x of [-216, 216]) ends(cast, x, s);
  }
  let n = 0;
  const tone = (): Paint => infill[n++ % infill.length] ?? oak;
  for (const x of [-216, 216]) for (const y of [-212, 212]) {
    lantern(cast, x, y);
    for (const side of [-1, 1]) for (const across of [false, true]) star(cast, x, y, side, across);
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      const poly: readonly V2[] = [[54, 85], [117, 59], [174, 104], [174, 172], [84, 172], [35, 126]];
      board(cast, poly.map(([a, b]) => [x + a * s, y + b * t]), tone());
    }
  }
  for (const i of [-1, 0, 1]) for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const arrow: readonly V2[] = [[2, 0], [18, -37], [111, -37], [151, 0], [111, 37], [18, 37]];
    board(cast, arrow.map(([a, b]) => [216 * s + t * a, 424 * i + b]), tone());
    board(cast, arrow.map(([a, b]) => [432 * i + b, 212 * s + t * a]), tone());
  }
  for (const x of [-432, 0, 432]) {
    cast.use(oak).box([x - 40, -462, 5], [x + 40, 462, 40], 'blrdt');
    for (const y of [-424, 0, 424]) flower(cast, x, y, x < 0 && y !== 0);
  }
  for (const x of [-216, 216]) for (const y of [-424, 0, 424]) cast.use(oak).box([x - 176, y - 38, 5], [x + 176, y + 38, 40], 'blrdt');
}
