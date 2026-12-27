/**
 * The faces of slabs whose records come without a picture free to sample: a relief in stone, stucco or bronze, an inscription, a tapestry, a figured silk, tiles.
 * Each is made up on the easel (./easel.ts) from the record's own words: a relief is a height map of masses and cuts under a lamp, a weave its pattern.
 */
import { DAY, drift, eased, held, mixed, rgb, SIDE, times } from './easel.js';
import type { Easel, Lamp, Mass, Rgb, V2 } from './easel.js';
import type { Brief } from './read.js';
import { bouquet, land } from './scenes.js';
import { room, sitter } from './sitters.js';

type Face = (e: Easel, r: Brief) => void;
/** A height map of the whole face, and how to cut it. */
class Block {
  readonly z = new Float32Array(SIDE * SIDE);
  constructor(readonly e: Easel) {}
  /** Raises or lowers every place by what `by` gives there. */
  each(by: (x: number, y: number, z: number) => number): this {
    for (let j = 0, i = 0; j < SIDE; j += 1) for (let k = 0; k < SIDE; k += 1, i += 1) this.z[i] = by(((k + 0.5) * this.e.a) / SIDE, (j + 0.5) / SIDE, this.z[i] ?? 0);
    return this;
  }
  add(masses: readonly Mass[], join = 0.012): this {
    this.e.carve(this.z, masses, join);
    return this;
  }
  /** A groove along points. */
  cut(points: readonly V2[], wide: number, deep: number): this {
    const { e, z } = this, n = points.length - 1, sx = e.a / SIDE, sy = 1 / SIDE, r = Math.max(wide / 2, e.soft * 0.8), out = r + e.soft;
    for (let i = 0; i < n; i += 1) {
      const p = points[i] ?? [0, 0], q = points[i + 1] ?? p, dx = q[0] - p[0], dy = q[1] - p[1], l = dx * dx + dy * dy || 1e-9;
      for (let j = Math.max(0, Math.floor((Math.min(p[1], q[1]) - out) / sy)); j <= Math.min(SIDE - 1, (Math.max(p[1], q[1]) + out) / sy); j += 1) {
        for (let k = Math.max(0, Math.floor((Math.min(p[0], q[0]) - out) / sx)); k <= Math.min(SIDE - 1, (Math.max(p[0], q[0]) + out) / sx); k += 1) {
          const x = (k + 0.5) * sx, y = (j + 0.5) * sy, t = held(((x - p[0]) * dx + (y - p[1]) * dy) / l), d = Math.hypot(x - p[0] - dx * t, y - p[1] - dy * t);
          if (d < out) z[j * SIDE + k] = (z[j * SIDE + k] ?? 0) - deep * held((out - d) / out) * 0.5;
        }
      }
    }
    return this;
  }
}

const STONE: Rgb = [0.8, 0.76, 0.7];
/** The colour a face is made of: the record's sampled mean, brought into its material's range. */
function stoneOf(r: Brief): { readonly colour: Rgb; readonly dirt: Rgb; readonly shine: number } {
  const c = rgb(r.colour), l = 0.3 * c[0] + 0.58 * c[1] + 0.12 * c[2], m = r.medium;
  const to = (hex: string, keep = 0.35): Rgb => { const t = rgb(hex), k = held(l / 0.62, 0.86, 1.12); return mixed(times(t, k), c, keep * 0.5); };
  if (/gilt|gold/i.test(m) && !/marble|terracotta|wood/i.test(m)) return { colour: to('#c79d52'), dirt: rgb('#4a3418'), shine: 0.3 };
  if (/bronze|brass|copper/i.test(m)) return { colour: to(/brass/i.test(m) ? '#94754a' : '#7a6144'), dirt: rgb('#2c2a20'), shine: 0.22 };
  if (/iron|steel/i.test(m)) return { colour: to('#5a5a5c'), dirt: rgb('#1d1c1c'), shine: 0.15 };
  if (/ivory/i.test(m)) return { colour: to('#dcc79c'), dirt: rgb('#7d5c34'), shine: 0.1 };
  if (/terracotta|earthenware/i.test(m) && !/glaz/i.test(m)) return { colour: to('#b07a56'), dirt: rgb('#6a4532'), shine: 0 };
  if (/wood/i.test(m)) return { colour: to('#7a5a3c'), dirt: rgb('#33241a'), shine: 0.05 };
  if (/red sandstone/i.test(m)) return { colour: to('#ad7a62'), dirt: rgb('#5c3a30'), shine: 0 };
  if (/sandstone|stucco|plaster/i.test(m)) return { colour: to('#c9b491'), dirt: rgb('#7d6847'), shine: 0 };
  if (/honestone|limestone/i.test(m)) return { colour: to('#c6b692'), dirt: rgb('#7a6a4c'), shine: 0 };
  if (/marble/i.test(m)) return { colour: to('#dcd4c4', 0.25), dirt: rgb('#8d7a5c'), shine: 0.03 };
  return { colour: to('#a99f8c'), dirt: rgb('#57503f'), shine: 0 };
}
function show(b: Block, r: Brief, lamp: Lamp = DAY): void {
  const { colour, dirt, shine } = stoneOf(r), o = r.id % 17;
  b.e.relief(b.z, (x, y) => { const d = drift(x + o, y - o, 1.7), g = drift(x * 3 + o, y * 3, 3.1); return mixed(times(colour, 1 + 0.08 * d + 0.05 * g), dirt, held(0.28 * d - 0.05)); }, dirt, lamp, shine);
}

interface Carved {
  readonly side?: number;
  readonly pose?: 'stand' | 'sit' | 'lotus' | 'stride';
  readonly veil?: boolean;
  readonly bare?: boolean;
  readonly halo?: boolean;
  readonly crown?: boolean;
  readonly high?: number;
  readonly arm?: number;
}
/** A figure in relief: `side` −1 looks left, 1 right, 0 out at us. */
export function carvedFigure(x: number, foot: number, tall: number, o: Carved = {}): Mass[] {
  const H = tall / (o.pose === 'lotus' ? 4 : 7.2), s = o.side ?? 0, k = o.high ?? 1, out: Mass[] = [], c = STONE, pose = o.pose ?? 'stand';
  const push = (ax: number, ay: number, bx: number, by: number, ra: number, rb: number, z = 0, folds?: Mass['folds'], hem?: number): void => {
    out.push({ a: [x + ax * H, foot - ay * H], b: [x + bx * H, foot - by * H], ra: ra * H, rb: rb * H, z: z * H * k, round: 0.62 * k, colour: c, ...(folds ? { folds } : {}), ...(hem !== undefined ? { hem } : {}) });
  };
  const f = s === 0 ? 1 : s, head = (hx: number, hy: number): void => {
    if (o.halo === true) out.push({ a: [x + hx * H, foot - hy * H], ra: 0.95 * H, z: 0.02 * H, round: 0.05, colour: c });
    push(hx - 0.04 * s, hy + 0.08, hx + 0.02 * s, hy - 0.18, 0.4, 0.29, 0.28);
    if (s !== 0) push(hx + 0.36 * s, hy - 0.06, hx + 0.41 * s, hy - 0.1, 0.07, 0.07, 0.24);
    push(hx - 0.1 * s, hy + 0.2, hx - 0.14 * s, hy + 0.16, 0.43, 0.4, 0.2, [7, 0.1, 0.5]);
    if (o.veil === true) push(hx - 0.2 * s, hy + 0.1, hx - 0.34 * s, hy - 1.1, 0.5, 0.42, 0.06, [5, 0.1, 0.1]);
    if (o.crown === true) push(hx, hy + 0.45, hx, hy + 0.85, 0.36, 0.2, 0.25, [6, 0.12, 0]);
  };
  if (pose === 'lotus') {
    push(-0.95, 0.42, 0.95, 0.42, 0.42, 0.42, 0.24, [3, 0.12, 0.9]);
    push(-0.5, 0.36, 0.5, 0.3, 0.3, 0.3, 0.46, [3, 0.1, 0.6]);
    push(0, 0.7, 0, 1.95, 0.66, 0.72, 0.06, [5, 0.05, 0.4]);
    for (const q of [-1, 1]) { push(q * 0.8, 2.0, q * 1.0, 1.15, 0.27, 0.23, 0.12); push(q * 1.0, 1.1, q * 0.16, 0.72, 0.21, 0.16, 0.4); }
    push(0, 2.4, 0, 2.7, 0.22, 0.2, 0.2);
    head(0, 3.05);
    if (o.crown !== true) push(0, 3.55, 0, 3.6, 0.2, 0.17, 0.25);
    return out;
  }
  const up = pose === 'sit' ? 2.35 : 3.6;
  if (pose === 'sit') {
    push(-0.1 * f, up, 1.15 * f, up - 0.1, 0.52, 0.42, 0.2, [3, 0.1, 0.5]);
    push(1.15 * f, up - 0.1, 1.35 * f, 0.2, 0.42, 0.34, 0.2, [5, 0.12, 0.1], foot);
    push(-0.55 * f, up - 0.55, 0.5 * f, up - 0.55, 0.16, 0.16, 0.05);
    for (const q of [-0.5, 0.45]) push(q * f, up - 0.6, q * f, 0.05, 0.11, 0.1, 0.03);
    push(-0.62 * f, up - 0.5, -0.8 * f, up + 2.2, 0.12, 0.1, 0.02);
  } else if (o.bare === true || pose === 'stride') {
    const q = pose === 'stride' ? 0.55 : 0.24;
    push(-0.2, up, -q - 0.1, 0.25, 0.36, 0.15, 0.1);
    push(0.2, up, q + 0.1, 0.25, 0.38, 0.15, 0.2);
    push(-q - 0.1, 0.12, -q - 0.1 + 0.35 * f, 0.08, 0.13, 0.1, 0.15);
    push(q + 0.1, 0.12, q + 0.1 + 0.35 * f, 0.08, 0.13, 0.1, 0.2);
  } else push(0, up + 0.3, 0.04, 0, 0.6, 0.72, 0.1, [7, 0.14, 0.03], foot);
  push(0, up, 0.05 * f, up + 1.6, 0.58, 0.64, 0.12, o.bare === true ? undefined : [4, 0.09, 0.7]);
  push(-0.45, up + 1.75, 0.45, up + 1.75, 0.3, 0.3, 0.14);
  const lift = o.arm ?? 0.6;
  push(0.55 * f, up + 1.7, 0.75 * f, up + 0.7 + lift * 0.4, 0.23, 0.19, 0.3);
  push(0.75 * f, up + 0.7 + lift * 0.4, 1.45 * f, up + 0.7 + lift, 0.18, 0.12, 0.36);
  push(-0.6 * f, up + 1.65, -0.72 * f, up + 0.55, 0.23, 0.18, 0.1);
  push(-0.72 * f, up + 0.55, -0.25 * f, up + 0.15, 0.17, 0.13, 0.26);
  push(0, up + 2.0, 0.05 * f, up + 2.35, 0.2, 0.19, 0.2);
  head(0.06 * f, up + 2.72);
  return out;
}

/** A frame round the face, `w` wide, standing `h` proud. */
const frame = (b: Block, w: number, h = 0.02): Block => b.each((x, y, z) => { const d = Math.min(x, y, b.e.a - x, 1 - y); return Math.max(z, h * eased(w + 0.012, w, d) * (1 + 0.25 * Math.sin((d / w) * 9))); });
/** Rows of small cut signs, as an inscription looks from a few steps. */
function letters(b: Block, x0: number, y0: number, x1: number, y1: number, rows: number, deep = 0.012): Block {
  const { e } = b, h = (y1 - y0) / rows;
  for (let j = 0; j < rows; j += 1) for (let x = x0 + h * 0.3; x < (j === rows - 1 ? x0 + (x1 - x0) * 0.6 : x1); x += h * (0.55 + 0.25 * e.r())) {
    const y = y0 + h * (j + 0.2), t = h * 0.56, k = Math.floor(e.r() * 5), w = h * 0.34;
    b.cut([[x, y], [x, y + t]], h * 0.12, deep);
    if (k < 2) b.cut([[x, y], [x + w, y + (k ? t : 0)]], h * 0.1, deep);
    if (k === 2 || k === 4) b.cut([[x, y + t / 2], [x + w, y + t / 2]], h * 0.1, deep);
    if (k > 2) b.cut([[x + w, y], [x + w, y + t]], h * 0.12, deep);
  }
  return b;
}
/** A scrolling stem with leaves and flowers in each turn. */
function scroll(b: Block, x0: number, y: number, x1: number, r: number, flower = true): Block {
  const n = Math.max(1, Math.round((x1 - x0) / (2 * r))), w = (x1 - x0) / n, out: Mass[] = [];
  for (let i = 0; i < n; i += 1) {
    const cx = x0 + w * (i + 0.5), up = i % 2 ? 1 : -1;
    for (let q = 0; q < 13; q += 1) { const t = 0.4 + q * 0.42, s = r * (0.92 - 0.055 * q); out.push({ a: [cx + Math.cos(t) * s, y + up * Math.sin(t) * s], b: [cx + Math.cos(t + 0.42) * (s - 0.055 * r), y + up * Math.sin(t + 0.42) * (s - 0.055 * r)], ra: r * 0.09, colour: STONE, round: 0.9 }); }
    for (let q = 0; q < 7; q += 1) { const t = q * 0.9 + 0.7; out.push({ a: [cx + Math.cos(t) * r * 0.78, y + up * Math.sin(t) * r * 0.78], b: [cx + Math.cos(t + 0.5) * r * 1.12, y + up * Math.sin(t + 0.5) * r * 1.12], ra: r * 0.13, rb: r * 0.05, colour: STONE, round: 0.7 }); }
    if (flower) for (let q = 0; q < 6; q += 1) out.push({ a: [cx + Math.cos(q * 1.047) * r * 0.24, y + Math.sin(q * 1.047) * r * 0.24], ra: r * 0.15, colour: STONE, round: 0.9 });
  }
  return b.add(out);
}
const rosette = (x: number, y: number, r: number, n = 8): Mass[] => [
  ...Array.from({ length: n }, (_, i): Mass => { const t = (i / n) * 6.283; return { a: [x + Math.cos(t) * r * 0.3, y + Math.sin(t) * r * 0.3], b: [x + Math.cos(t) * r * 0.78, y + Math.sin(t) * r * 0.78], ra: r * 0.13, rb: r * 0.2, colour: STONE, round: 0.7 }; }),
  { a: [x, y], ra: r * 0.22, z: 0.01, colour: STONE },
];
/** The face of glory that swallows the garlands on a lintel. */
const kala = (x: number, y: number, r: number): Mass[] => [
  { a: [x - 0.35 * r, y], b: [x + 0.35 * r, y], ra: r * 0.72, colour: STONE, round: 0.4 },
  ...[-1, 1].flatMap((s): Mass[] => [
    { a: [x + s * 0.38 * r, y - 0.2 * r], ra: r * 0.24, z: 0.32 * r, colour: STONE }, { a: [x + s * 0.2 * r, y - 0.62 * r], b: [x + s * 0.85 * r, y - 0.52 * r], ra: r * 0.12, rb: r * 0.2, z: 0.3 * r, colour: STONE },
    { a: [x + s * 0.8 * r, y - 0.7 * r], b: [x + s * 1.15 * r, y - 1.2 * r], ra: r * 0.2, rb: r * 0.06, z: 0.1 * r, colour: STONE }, { a: [x + s * 0.55 * r, y + 0.42 * r], ra: r * 0.26, z: 0.2 * r, colour: STONE },
  ]),
  { a: [x, y - 0.1 * r], b: [x, y + 0.14 * r], ra: r * 0.16, rb: r * 0.25, z: 0.34 * r, colour: STONE }, { a: [x - 0.45 * r, y + 0.5 * r], b: [x + 0.45 * r, y + 0.5 * r], ra: r * 0.12, z: 0.32 * r, colour: STONE, folds: [9, 0.3, 0] },
];
const beast = (x: number, foot: number, l: number, s = 1): Mass[] => {
  const m = (ax: number, ay: number, bx: number, by: number, ra: number, rb: number, z = 0): Mass => ({ a: [x + s * ax * l, foot - ay * l], b: [x + s * bx * l, foot - by * l], ra: ra * l, rb: rb * l, z: z * l, round: 0.6, colour: STONE });
  return [m(-0.36, 0.42, 0.24, 0.46, 0.14, 0.16), m(0.26, 0.5, 0.42, 0.68, 0.13, 0.12, 0.04), m(0.42, 0.7, 0.54, 0.64, 0.12, 0.08, 0.06), m(-0.4, 0.36, -0.36, 0.03, 0.08, 0.035), m(-0.24, 0.34, -0.2, 0.03, 0.07, 0.035, 0.05), m(0.2, 0.36, 0.2, 0.03, 0.07, 0.035), m(0.3, 0.38, 0.36, 0.03, 0.07, 0.035, 0.05), m(-0.48, 0.44, -0.66, 0.2, 0.03, 0.025)];
};

const stele: Face = (e, r) => {
  const b = new Block(e), girl = /girl/i.test(r.title) && !/youth/i.test(r.title), family = /family|enthroned|woman and servant|seated/i.test(r.title), peak = 0.14 / Math.max(1, 1 / e.a);
  // The gable, the sunk field between its two pilasters, and the moulding that parts them: edges a few cells wide, or they would show as steps.
  b.each((x, y) => {
    const over = Math.abs(x - e.a / 2) - (e.a / 2 - 0.02) * held((y - 0.02) / peak), sunk = Math.min(x - 0.055, e.a - 0.055 - x, y - 0.115 - peak, 0.905 - y);
    return -0.07 * eased(-0.012, 0.024, over) * (y < 0.06 + peak ? 1 : 0) - 0.04 * eased(0, 0.022, sunk) + 0.016 * eased(0.026, 0.008, Math.abs(y - 0.08 - peak));
  });
  const foot = 0.89, tall = 0.89 - 0.17 - peak;
  if (girl) b.add(carvedFigure(e.a * 0.5, foot, tall, { side: 1, arm: 0.9, high: 0.8 }));
  else if (family) b.add([...carvedFigure(e.a * 0.3, foot, tall * 0.94, { side: 1, pose: 'sit', veil: true, high: 0.8 }), ...carvedFigure(e.a * 0.74, foot, tall * 0.96, { side: -1, arm: 0.5, high: 0.8 }), ...(/family/i.test(r.title) ? carvedFigure(e.a * 0.52, foot, tall * 0.9, { high: 0.45, veil: true }) : [])]);
  else b.add([...carvedFigure(e.a * 0.42, foot, tall, { side: 1, bare: /hoplite|youth/i.test(r.title), high: 0.8, pose: /hoplite/i.test(r.title) ? 'stride' : 'stand' }), ...(/youth and/i.test(r.title) ? carvedFigure(e.a * 0.76, foot, tall * 0.55, { side: 1, high: 0.6 }) : [])]);
  show(b, r);
};
const inscribed: Face = (e, r) => { const b = frame(new Block(e), 0.04); letters(b, 0.09, 0.1, e.a - 0.08, 0.92, Math.max(4, Math.min(11, Math.round(9 / Math.max(0.6, e.a))))); show(b, r); };
/** Figures side by side in a long band. */
const frieze: Face = (e, r) => {
  const b = frame(new Block(e), 0.06), n = Math.max(2, Math.round(e.a / 0.34)), out: Mass[] = [];
  for (let i = 0; i < n; i += 1) out.push(...carvedFigure((e.a * (i + 0.5)) / n, 0.9, 0.72 + 0.06 * e.r(), { side: i % 2 ? -1 : 1, pose: e.r() < 0.25 ? 'sit' : e.r() < 0.4 ? 'stride' : 'stand', arm: 0.4 + 0.9 * e.r(), halo: i === Math.floor(n / 2) && /buddha|nanda|christ|saint/i.test(r.title), high: 0.85 }));
  show(b.add(out), r);
};
const enthroned: Face = (e, r) => {
  const b = new Block(e), cx = e.a / 2, crown = /durga|bodhisattva|manjushri/i.test(r.title), out: Mass[] = [];
  b.each((x, y) => { const d = Math.hypot((x - cx) / (0.44 * e.a), (y - 0.46) / 0.42); return y > 0.8 ? 0.02 : 0.02 * eased(0.9, 1, d) * eased(1.13, 1.05, d); });
  out.push({ a: [cx - 0.24 * e.a, 0.8], b: [cx + 0.24 * e.a, 0.8], ra: 0.05, colour: STONE, folds: [11, 0.25, 0] }, ...carvedFigure(cx, 0.78, 0.5, { pose: 'lotus', halo: true, crown }));
  for (const s of [-1, 1]) if (e.a > 0.7) out.push(...carvedFigure(cx + s * 0.36 * e.a, 0.86, 0.52, { side: -s, halo: true, crown: true, high: 0.8, arm: 1 }));
  if (/eight great/i.test(r.title)) for (let i = 0; i < 7; i += 1) { const t = Math.PI * (0.02 + 0.16 * i); out.push(...carvedFigure(cx - Math.cos(t) * 0.38 * e.a, 0.62 - Math.sin(t) * 0.44, 0.17, { pose: i % 2 ? 'stand' : 'lotus', halo: true })); }
  if (/lion/i.test(r.title)) out.push(...beast(cx, 0.99, 0.32));
  show(b.add(out), r);
};
const stupa: Face = (e, r) => {
  const b = frame(new Block(e), 0.05), cx = e.a / 2;
  b.each((x, y, z) => { const d = Math.hypot((x - cx) / (0.3 * e.a), (y - 0.62) / 0.24); return y < 0.62 && d < 1 ? Math.max(z, 0.05 * Math.sqrt(1 - d * d) + 0.01) : y >= 0.62 && y < 0.92 && Math.abs(x - cx) < 0.33 * e.a ? Math.max(z, 0.022 + 0.006 * Math.sin(y * 130)) : z; });
  const out: Mass[] = [{ a: [cx, 0.36], b: [cx, 0.16], ra: 0.015, colour: STONE }, { a: [cx, 0.72], ra: 0.05, colour: STONE }, ...carvedFigure(cx, 0.86, 0.26, { halo: true })];
  for (let i = 0; i < 3; i += 1) out.push({ a: [cx - 0.07 + 0.016 * i, 0.3 - 0.06 * i], b: [cx + 0.07 - 0.016 * i, 0.3 - 0.06 * i], ra: 0.014, colour: STONE });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i += 1) out.push(...carvedFigure(cx + s * (0.24 + 0.1 * i) * e.a, 0.32 + 0.22 * i, 0.22, { side: -s, arm: 1.4, pose: 'stride' }));
  show(b.add(out), r);
};
const ornament: Face = (e, r) => {
  const b = frame(new Block(e), 0.05), geometric = r.department === 'Islamic Art';
  if (geometric) {
    // Bevelled palmettes and vine leaves in a lattice of eight-sided cells.
    const n = Math.max(2, Math.round(e.a * 3)), w = e.a / n;
    b.each((x, y, z) => { const u = ((x / w) % 1) - 0.5, v = ((y / w + (Math.floor(x / w) % 2) * 0.5) % 1) - 0.5, q = Math.hypot(u, v), t = Math.atan2(v, u); return Math.max(z, 0.028 * eased(0.02, 0.13, Math.abs(q - 0.3 - 0.1 * Math.cos(4 * t))) * (0.55 + 0.45 * Math.cos(8 * t + 14 * q))); });
  } else for (let i = 0; i < Math.round(1 / Math.min(0.5, e.a * 0.5)); i += 1) { const h = 1 / Math.round(1 / Math.min(0.5, e.a * 0.5)); scroll(b, 0.07, h * (i + 0.5), e.a - 0.07, h * 0.36); }
  show(b, r);
};
const lintel: Face = (e, r) => {
  const b = new Block(e), two = /two kala/i.test(r.title), cx = e.a / 2, out: Mass[] = [];
  b.each((_, y) => (y < 0.07 || y > 0.93 ? 0.02 + 0.006 * Math.sin(y * 260) : 0));
  if (two) out.push(...kala(cx, 0.3, 0.17), ...kala(cx, 0.72, 0.17));
  else {
    out.push(...kala(cx, 0.55, 0.23));
    for (const s of [-1, 1]) for (let i = 0; i < 16; i += 1) { const t = i / 15, x = cx + s * (0.26 + (cx - 0.3) * t), y = 0.3 + 0.22 * Math.sin(t * 3.1); out.push({ a: [x, y], b: [x + s * (cx - 0.3) / 15, 0.3 + 0.22 * Math.sin((t + 0.066) * 3.1)], ra: 0.035, colour: STONE }); if (i % 2) out.push({ a: [x, y + 0.03], b: [x + s * 0.03, y + 0.26 - 0.1 * t], ra: 0.05, rb: 0.012, colour: STONE, folds: [3, 0.2, 1] }, { a: [x, y - 0.03], b: [x - s * 0.02, y - 0.17], ra: 0.04, rb: 0.01, colour: STONE }); }
  }
  show(b.add(out), r);
};
const lotuses: Face = (e, r) => { const b = frame(new Block(e), 0.05); show(b.add([...rosette(e.a * 0.28, 0.5, 0.36, 12), ...rosette(e.a * 0.73, 0.5, 0.36, 12)]), r); };
const virgin: Face = (e, r) => {
  const cx = e.a / 2;
  e.wash(rgb('#3f6fa8'), rgb('#365f98'), 0.06);
  const white: Rgb = [0.95, 0.94, 0.9], glaze = (m: Mass[]): Mass[] => m.map((q) => ({ ...q, colour: white, shine: 0.35 }));
  e.oval(cx, 0.3, 0.19, 0.19, rgb('#d9b65a'), 0.6);
  e.model(glaze(carvedFigure(cx - 0.02, 1.02, 1.02, { side: 1, pose: /adoring/i.test(r.title) ? 'stand' : 'sit', veil: true, arm: 0.7 })), DAY, 0.02);
  e.model(glaze(carvedFigure(cx + 0.18 * e.a, /adoring/i.test(r.title) ? 0.98 : 0.72, 0.36, { bare: true, side: -1 })), DAY, 0.012);
  for (let i = 0; i < 12; i += 1) for (const s of [0, 1]) e.oval(s ? e.a - 0.035 : 0.035, (i + 0.5) / 12, 0.028, 0.03, e.of([rgb('#e2c04a'), rgb('#f2efe4'), rgb('#6f9a4c')]), 0.95);
};
const scene: Face = (e, r) => {
  const b = frame(new Block(e), 0.05), cx = e.a / 2, out: Mass[] = [];
  if (/mithras|krishna|horse|lion|gladiator|animals|rider/i.test(r.title)) {
    if (/gladiator/i.test(r.title)) out.push(...carvedFigure(e.a * 0.3, 0.92, 0.78, { side: 1, pose: 'stride', bare: true, arm: 1.2 }), ...carvedFigure(e.a * 0.7, 0.92, 0.76, { side: -1, pose: 'stride', bare: true, arm: 0.9 }), { a: [e.a * 0.52, 0.55], ra: 0.13, z: 0.03, round: 0.3, colour: STONE });
    else out.push(...beast(cx, 0.92, 0.66 * Math.min(1, e.a), 1), ...carvedFigure(cx - 0.04, 0.82, 0.68, { side: 1, pose: 'stride', arm: 0.5 }));
  } else if (/entomb|dead christ|anoint/i.test(r.title)) out.push({ a: [e.a * 0.24, 0.62], b: [e.a * 0.76, 0.6], ra: 0.075, colour: STONE, round: 0.8, z: 0.02 }, ...[0.16, 0.34, 0.52, 0.7, 0.86].flatMap((x, i) => carvedFigure(e.a * x, i % 2 ? 0.6 : 0.94, 0.52, { side: x < 0.5 ? 1 : -1, veil: i % 2 === 0, arm: 0.2, high: 0.7 })));
  else if (/adoration|magi|saints|allegory|court|virtues|warrior|portuguese|attendants/i.test(r.title)) for (let i = 0; i < 5; i += 1) out.push(...carvedFigure(e.a * (0.14 + 0.18 * i), 0.9 - 0.05 * (i % 2), i === 2 ? 0.8 : 0.6, { side: i < 2 ? 1 : i > 2 ? -1 : 0, veil: i === 2, pose: i === 2 && /adoration/i.test(r.title) ? 'sit' : 'stand', arm: 0.7, high: 0.75 }));
  else out.push(...carvedFigure(cx, 0.93, 0.8, { side: r.id % 2 ? 1 : -1, bare: /nude/i.test(r.title), arm: 0.8 }));
  show(b.add(out), r);
};
/** A black-figured plaque from the wall of an Athenian tomb: the dead laid out, and those who mourn. */
const mourners: Face = (e) => {
  const black = rgb('#241a18'), clay = rgb('#c9804e');
  e.wash(clay, times(clay, 0.94), 0.05);
  const flat = (m: readonly Mass[]): void => { e.model(m.map((q) => ({ ...q, colour: black, shine: 0.12 })), { from: [0, -0.4, 0.92], shade: [0.8, 0.8, 0.8], warm: [1, 1, 1] }, 0.008); };
  flat([{ a: [e.a * 0.27, 0.56], b: [e.a * 0.73, 0.54], ra: 0.05, colour: black }, { a: [e.a * 0.24, 0.64], b: [e.a * 0.76, 0.64], ra: 0.024, colour: black }, { a: [e.a * 0.27, 0.64], b: [e.a * 0.27, 0.9], ra: 0.016, colour: black }, { a: [e.a * 0.73, 0.64], b: [e.a * 0.73, 0.9], ra: 0.016, colour: black }]);
  for (const [x, s, tall] of [[0.1, 1, 0.74], [0.38, 1, 0.42], [0.6, -1, 0.42], [0.9, -1, 0.74]] as const) flat(carvedFigure(e.a * x, tall < 0.5 ? 0.52 : 0.92, tall, { side: s, veil: s > 0, arm: 1.7 }));
  for (const y of [0.06, 0.95]) for (let x = 0.04; x < e.a; x += 0.09) e.line([[x, y - 0.02], [x + 0.045, y - 0.02], [x + 0.045, y + 0.02], [x + 0.09, y + 0.02]], 0.011, black);
};
/** A brass plaque of the palace at Benin: a warrior in his regalia between two smaller men, on a ground of pricked leaves. */
const benin: Face = (e, r) => {
  const b = new Block(e), cx = e.a / 2;
  b.each((x, y) => { const u = (x * 7) % 1 - 0.5, v = (y * 7) % 1 - 0.5, t = Math.atan2(v, u), q = Math.hypot(u, v); return -0.008 * eased(0.05, 0, Math.abs(q - 0.32 * Math.abs(Math.cos(2 * t)))) - (Math.sin(x * 260) * Math.sin(y * 260) > 0.6 ? 0.004 : 0); });
  const man = (x: number, tall: number, high: number): Mass[] => {
    const H = tall / 5.2, f = 0.93, m = (ax: number, ay: number, bx: number, by: number, ra: number, rb: number, z = 0, folds?: Mass['folds']): Mass => ({ a: [x + ax * H, f - ay * H], b: [x + bx * H, f - by * H], ra: ra * H, rb: rb * H, z: z * H * high, round: high, colour: STONE, ...(folds ? { folds } : {}) });
    return [m(-0.36, 0.2, -0.32, 1.3, 0.26, 0.3), m(0.36, 0.2, 0.32, 1.3, 0.26, 0.3), m(0, 1.15, 0, 2.1, 0.85, 0.56, 0.1, [5, 0.1, 0.5]), m(0, 2.2, 0, 3.0, 0.56, 0.62, 0.1), m(-0.75, 2.95, -1.05, 1.9, 0.24, 0.2, 0.2), m(0.75, 2.95, 1.1, 2.4, 0.24, 0.2, 0.2), m(1.1, 2.4, 1.15, 3.4, 0.18, 0.16, 0.2),
      m(0, 3.2, 0, 3.6, 0.46, 0.42, 0.25, [1, 0.02, 9]), m(0, 4.0, 0, 4.2, 0.5, 0.5, 0.3), m(0, 4.5, 0, 5.0, 0.55, 0.34, 0.24, [7, 0.09, 0]), m(-0.17, 4.1, -0.19, 4.1, 0.1, 0.1, 0.72), m(0.17, 4.1, 0.19, 4.1, 0.1, 0.1, 0.72), m(-0.14, 3.86, 0.14, 3.86, 0.1, 0.1, 0.72)];
  };
  const out = [...man(cx, 0.86, 0.9)];
  if (e.a > 0.55) for (const s of [-1, 1]) out.push(...man(cx + s * 0.34 * e.a, 0.6, 0.7));
  out.push({ a: [cx + 0.2 * 0.86, 0.9], b: [cx + 0.2 * 0.86, 0.12], ra: 0.012, z: 0.05, colour: STONE });
  show(b.add(out), r);
};
const arms: Face = (e, r) => {
  const b = new Block(e), cx = e.a / 2;
  b.each((x, y) => { const w = (0.34 * e.a) * (y < 0.72 ? 1 : Math.sqrt(Math.max(0, 1 - ((y - 0.72) / 0.22) ** 2))); return y > 0.36 && Math.abs(x - cx) < w ? 0.035 - (Math.abs(x - cx) > w - 0.03 ? 0 : 0.012) : 0; });
  const out: Mass[] = [{ a: [cx, 0.22], b: [cx, 0.3], ra: 0.09, z: 0.02, colour: STONE }, ...beast(cx, 0.8, 0.3 * Math.min(1, e.a * 1.4))];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i += 1) out.push({ a: [cx + s * 0.08, 0.2 + 0.02 * i], b: [cx + s * (0.2 + 0.14 * Math.sin(i * 1.3)) * Math.min(1, e.a * 1.5), 0.08 + 0.13 * i], ra: 0.03, rb: 0.012, colour: STONE, folds: [2, 0.2, 1.4] });
  show(b.add(out), r);
};
const capital: Face = (e, r) => {
  const b = new Block(e), cx = e.a / 2;
  if (/disk|crescent/i.test(r.title)) b.add([{ a: [cx, 0.42], ra: 0.2, round: 0.3, colour: STONE }]).each((x, y, z) => { const d = Math.hypot(x - cx, y - 0.52); return y > 0.5 && d > 0.27 && d < 0.35 ? 0.03 : z; });
  else if (/lion/i.test(r.title)) b.add(beast(cx, 0.86, 0.62 * Math.min(1.2, e.a)));
  else if (/pediment/i.test(r.title)) b.each((x, y) => (y > 0.86 || y < 0.14 + 0.74 * (Math.abs(x - cx) / cx) ? -0.05 : 0)).add(rosette(cx, 0.62, 0.14));
  else for (const s of [-1, 1]) for (let i = 0; i < 2; i += 1) scroll(b, cx - (s < 0 ? 0.42 : 0) * e.a, 0.35 + 0.34 * i, cx + (s > 0 ? 0.42 : 0) * e.a, 0.2 * Math.min(1, e.a), false);
  show(b, r);
};

/** A woven border of fruit and flowers round a picture. */
function border(e: Easel, w: number, ground: Rgb): void {
  const inside = (x: number, y: number): number => Math.min(x, y, e.a - x, 1 - y);
  e.lay(0, 0, e.a, 1, (x, y) => (inside(x, y) < w ? 1 : 0), (x, y) => times(ground, 1 + 0.12 * drift(x, y, 3)));
  const c = ['#b8533f', '#d9b25a', '#5f7f6a', '#8d9ac0', '#e2d3a8', '#7a8f4c'].map(rgb);
  for (let i = 0; i < 330; i += 1) { const x = e.a * e.r(), y = e.r(), d = inside(x, y); if (d < w - 0.02 && d > 0.018) e.oval(x, y, 0.016, 0.016, e.about(e.of(c), 0.06), 0.9); }
  for (const d of [0.008, w]) e.line([[d, d], [e.a - d, d], [e.a - d, 1 - d], [d, 1 - d], [d, d]], 0.012, rgb('#d9c48f'));
}
const tapestry: Face = (e, r) => {
  land(e, { sky: 'gold', horizon: 0.34, trees: 'deep', many: 3, houses: 2, ground: ['#8f8f58', '#6d7a4c', '#a99a5c'], hills: '#7f93a4' });
  if (/months|april|october|hunt/i.test(r.title)) for (let i = 0; i < 3; i += 1) { const x = e.a * (0.24 + 0.27 * i), c = e.of([rgb('#8a5a3a'), rgb('#cdbb9c'), rgb('#5a4a40')]); e.model(beast(x, 0.72 + 0.09 * i, 0.32, i % 2 ? -1 : 1).map((m) => ({ ...m, colour: c }))); }
  const n = Math.max(2, Math.round(e.a * 2.6));
  for (let i = 0; i < n; i += 1) sitter(e, { x: e.a * (0.16 + (0.68 * (i + 0.5)) / n), foot: 0.88 + 0.02 * (i % 2), tall: 0.56 + 0.06 * e.r(), look: i % 2 ? -0.8 : 0.8, style: e.of(['cloth', 'bun', 'short', 'long'] as const), dress: { kind: i % 3 === 1 ? 'coat' : 'gown', colour: e.of(['#a4473a', '#3f5f86', '#c39a4a', '#5f7a5a', '#8a5a78']), trim: '#e0cf9f' }, hands: [[-0.9, 1.4 + 0.8 * e.r()], [0.7, 1.2 + e.r()]] });
  border(e, 0.11, rgb(/fire|water|alentours|boucher|neptune|venus/i.test(r.title) ? '#a8483f' : '#4b4034'));
  // The weave softens the colours and shows as fine ribs.
  e.lay(0, 0, e.a, 1, () => 1, (x, y) => mixed(e.seen(x, y), rgb('#b9a47c'), 0.22), 1);
  e.brush(500, 0.03, 0.009, 0.05, 0.4);
};
/** A repeating cloth: rows of flowers or leaves in a net of stems. */
function repeat(e: Easel, ground: string, motif: readonly string[], kind: 'net' | 'vine' | 'tiger' | 'people' | 'sprig' | 'damask' | 'zigzag' | 'knot'): void {
  const g = rgb(ground), c = motif.map(rgb), first = c[0] ?? g, n = Math.max(2, Math.round(e.a * 3.4)), w = e.a / n;
  e.wash(g, times(g, 0.95), 0.05, 2);
  const rows = Math.ceil(1 / (w * 1.4)) + 1;
  if (kind === 'tiger') { for (let j = 0; j < rows * 2; j += 1) for (let i = 0; i <= n; i += 1) { const x = (i + (j % 2) * 0.5) * w, y = j * w * 0.75; for (const s of [0, 0.17]) e.line([[x - 0.3 * w, y + s * w], [x - 0.08 * w, y + (s - 0.07) * w], [x + 0.1 * w, y + (s + 0.07) * w], [x + 0.3 * w, y + s * w]], [0.08 * w, 0.05 * w], first); for (const [u, v] of [[-0.12, 0.42], [0.12, 0.42], [0, 0.32]] as const) e.oval(x + u * w, y + v * w, 0.075 * w, 0.075 * w, c[1] ?? first); } return; }
  if (kind === 'zigzag' || kind === 'knot') {
    const t = kind === 'knot' ? 9 : 7;
    e.lay(0, 0, e.a, 1, () => 1, (x, y) => { const u = x * t, v = y * t, a = kind === 'knot' ? Math.abs(((u + v) % 2) - 1) : Math.abs(((v + 2 * Math.abs((u % 2) - 1)) % 2) - 1), b = Math.abs(((u - v + 40) % 2) - 1); return kind === 'knot' ? ((a > 0.78) !== (b > 0.78) ? first : a < 0.16 || b < 0.16 ? (c[1] ?? first) : g) : a > 0.55 ? first : g; });
    e.dabs(700, e.in(0, 0, e.a, 1), (x, y) => e.about(e.seen(x, y), 0.06), 0.02, 0.006, 0.8, 0.6);
    return;
  }
  for (let j = 0; j < rows; j += 1) for (let i = -1; i <= n; i += 1) {
    const x = (i + 0.5 + (j % 2) * 0.5) * w, y = (j + 0.4) * w * 1.4, col = c[(i + j + 8) % c.length] ?? first;
    if (kind === 'net' || kind === 'damask') for (const s of [-1, 1]) e.line(Array.from({ length: 7 }, (_, k): V2 => [x + s * 0.5 * w * Math.sin((k / 6) * 3.1416), y - 0.7 * w * 1.0 + 1.4 * w * (k / 6)]), 0.045 * w, c[1] ?? first);
    if (kind === 'vine') { e.line(Array.from({ length: 9 }, (_, k): V2 => [x + 0.24 * w * Math.sin((k / 8) * 6.283), y - 0.7 * w + 1.4 * w * (k / 8)]), 0.05 * w, c[1] ?? first); for (const s of [-1, 1]) for (let k = 0; k < 3; k += 1) e.dab(x + s * 0.26 * w, y + (k - 1) * 0.36 * w, s * 0.7, 0.3 * w, 0.1 * w, c[2] ?? first); }
    if (kind === 'people') { sitter(e, { x, foot: y + 0.62 * w, tall: 1.1 * w, look: i % 2 ? 0.8 : -0.8, style: 'cloth', hair: '#e9dcc0', dress: { kind: 'smock', colour: motif[(i + j + 8) % motif.length] ?? '#8a4a3a' } }); e.line([[x + 0.42 * w, y + 0.6 * w], [x + 0.38 * w, y - 0.4 * w]], 0.03 * w, c[1] ?? first); e.dabs(9, e.in(x + 0.2 * w, y - 0.6 * w, x + 0.6 * w, y - 0.1 * w), () => c[2] ?? first, 0.14 * w, 0.07 * w, 0.7); continue; }
    const petals = kind === 'sprig' ? 5 : 8;
    for (let k = 0; k < petals; k += 1) { const t = (k / petals) * 6.283 + 0.3; e.dab(x + Math.cos(t) * 0.17 * w, y + Math.sin(t) * 0.19 * w, t, 0.23 * w, 0.12 * w, e.about(col, 0.03)); }
    e.oval(x, y, 0.08 * w, 0.08 * w, c[(i + j + 9) % c.length] ?? first);
    if (kind === 'sprig') { e.line([[x, y + 0.16 * w], [x + 0.06 * w, y + 0.6 * w]], 0.035 * w, rgb('#5f7a4c')); for (const s of [-1, 1]) e.dab(x + s * 0.13 * w, y + 0.42 * w, s * -0.6, 0.24 * w, 0.09 * w, rgb('#6d8a56')); }
  }
}
const tiles: Face = (e, r) => {
  const grid = Math.max(2, Math.round(e.a * (r.h > 0.8 ? 4 : 2)));
  if (/garden|gathering/i.test(r.title)) { e.wash(rgb('#d9b84f'), rgb('#cfa83f'), 0.05); for (const x of [0.12, 0.5, 0.88]) { e.line([[e.a * x, 0.95], [e.a * x + 0.03, 0.3]], 0.03, rgb('#4a3a34')); e.dabs(70, () => { const t = e.r() * 6.28, q = Math.sqrt(e.r()) * 0.2; return [e.a * x + 0.03 + Math.cos(t) * q, 0.25 + Math.sin(t) * q]; }, () => e.of([rgb('#4f9a8a'), rgb('#e9efe6'), rgb('#3f6fa0')]), 0.05, 0.025, 0.5); } for (let i = 0; i < 5; i += 1) sitter(e, { x: e.a * (0.13 + 0.185 * i), foot: 0.95, tall: 0.72, pose: i === 2 ? 'sit' : 'stand', look: i < 2 ? 0.8 : -0.8, style: 'cloth', hair: '#ece6d6', dress: { kind: 'smock', colour: e.of(['#3f6fa0', '#5fa08f', '#7a5a8a', '#efe9da', '#c9853f']) }, hands: [[-0.3, 1.6], [0.9, 1.1]] }); }
  else if (/calligraph|inscription/i.test(r.title)) { e.wash(rgb('#2a4f86'), rgb('#264a80'), 0.05); const tall = e.a < 0.5; for (let i = 0; i < 9; i += 1) { const t = (i + 0.5) / 9, x = tall ? e.a * (0.32 + 0.36 * (i % 2)) : e.a * t, y = tall ? t : 0.5; e.line([[x, y + 0.03], [x + 0.005, y - 0.045]], 0.012, rgb('#f3f0e6')); e.line([[x - 0.05, y + 0.02], [x - 0.01, y + 0.04], [x + 0.05, y + 0.015]], [0.016, 0.006], rgb('#f3f0e6')); e.oval(x + 0.03, y - 0.03, 0.006, 0.006, rgb('#f3f0e6')); } e.dabs(110, e.in(0, 0, e.a, 1), () => rgb('#58a0a8'), 0.02, 0.008, 0.6, 0.7); }
  else { repeat(e, '#eef0ea', ['#2f5f9c', '#3f9a9a', '#b9483a'], 'vine'); border(e, 0.09, rgb('#2f5a94')); }
  for (let i = 1; i < grid; i += 1) e.line([[(e.a * i) / grid, 0], [(e.a * i) / grid, 1]], 0.004, rgb('#7d7a70'), 0.7);
  for (let j = 1; j < Math.round(grid / e.a); j += 1) e.line([[0, (j * e.a) / grid], [e.a, (j * e.a) / grid]], 0.004, rgb('#7d7a70'), 0.7);
};
const bust: Face = (e) => { room(e, '#8a93a4', '#8a93a4', 1); e.oval(e.a / 2, 0.5, 0.36, 0.44, rgb('#a9b1be')); sitter(e, { x: e.a / 2, foot: 0.92, tall: 1.9, pose: 'half', look: 0.6, style: 'bun', skin: '#ded8cc', hair: '#c9c3b7', dress: { kind: 'gown', colour: '#d3cdc1', low: true } }); e.lay(0, 0, e.a, 1, (x, y) => (Math.hypot((x - e.a / 2) / 0.36, (y - 0.5) / 0.44) > 1 ? 1 : 0), (x, y) => times(rgb('#8f9ab0'), 1 + 0.1 * drift(x, y, 1))); for (let i = 0; i < 90; i += 1) { const t = (i / 90) * 3.1416, x = e.a / 2 - Math.cos(t) * 0.5 * e.a * 0.9, y = 0.2 + 0.66 * Math.sin(t); e.oval(x + e.near(0, 0.02), y + e.near(0, 0.02), 0.026, 0.024, e.about(e.of([rgb('#e2b3a8'), rgb('#6f8a5a'), rgb('#efe3cc'), rgb('#c98a78')])), 0.95); } };
const enamel: Face = (e) => { e.wash(rgb('#1f3a78'), rgb('#1a2f66'), 0.04); sitter(e, { x: e.a / 2, foot: 1.03, tall: 2.3, pose: 'half', look: 0.6, beard: true, style: 'cap', hair: '#6d4a30', dress: { kind: 'coat', colour: '#1d1b20', trim: '#efe9da' } }); e.line([[0.02, 0.02], [e.a - 0.02, 0.02], [e.a - 0.02, 0.98], [0.02, 0.98], [0.02, 0.02]], 0.02, rgb('#c9a24a')); };

/** Gallery 302, from the titles in the Met records. The interlace, relief patterns and case mounts are interpretations. */
const tunic: Face = (e) => {
  const [w, x] = [e.a, e.a / 2], dark = rgb('#552f34'), flax = rgb('#d6bd90');
  e.wash(rgb('#645853'), rgb('#403a34'));
  e.shape([[0, 0.1], [x - 0.06, 0.07], [x, 0.17], [x + 0.06, 0.07], [w, 0.1], [w, 0.31], [w * 0.82, 0.29], [w * 0.88, 0.94], [w * 0.12, 0.94], [w * 0.18, 0.29], [0, 0.31]], (u, v) => times(flax, 1 + 0.08 * Math.sin(83 * u + v) + 0.05 * drift(u, v, 6)));
  for (const s of [-1, 1]) {
    const a = x + s * w * 0.18;
    e.line([[a, 0.09], [a, 0.75]], 0.042, dark);
    for (const p of [-1, 1]) e.line(Array.from({ length: 60 }, (_, i): V2 => [a + p * 0.012 * Math.sin(i * 0.43), 0.1 + 0.011 * i]), 0.006, flax);
    e.line([[x + s * w * 0.44, 0.11], [x + s * w * 0.44, 0.3]], 0.026, dark);
    e.oval(a, 0.77, 0.034, 0.034, dark).oval(a, 0.77, 0.022, 0.022, flax).oval(a, 0.77, 0.013, 0.013, dark);
  }
  for (const y of [0.89, 0.916]) e.line([[w * 0.14, y], [w * 0.86, y]], 0.01, dark);
};

const byzantine: Face = (e, r) => {
  const b = frame(new Block(e), 0.04), cx = e.a / 2;
  if (r.id === 456099) {
    for (const s of [-1, 1]) b.add(rosette(cx + s * e.a * 0.32, 0.5, 0.35));
    b.each((x, y, z) => Math.max(z, 0.065 * eased(0.065, 0.025, Math.abs(Math.hypot(x - cx, y - 0.5) - 0.4))));
    b.add([{ a: [cx, 0.19], b: [cx, 0.81], ra: 0.05, colour: STONE }, { a: [cx - 0.27, 0.44], b: [cx + 0.27, 0.44], ra: 0.05, colour: STONE }]);
    letters(b, cx - 0.86, 0.16, cx - 0.5, 0.85, 4);
    letters(b, cx + 0.5, 0.16, cx + 0.86, 0.85, 4);
  } else if (r.id === 454052) {
    for (const s of [-1, 1]) {
      const x = cx + s * 0.92;
      b.add([{ a: [x - s * 0.54, 0.5], b: [x + s * 0.38, 0.5], ra: 0.23, rb: 0.06, colour: STONE, folds: [8, 0.09] }]);
      for (const t of [-1, 1]) b.add([{ a: [x + s * 0.36, 0.5], b: [x + s * 0.61, 0.5 + t * 0.18], ra: 0.05, rb: 0.11, colour: STONE }]);
    }
    for (const y of [0.23, 0.5, 0.77]) b.add([{ a: [cx, y], ra: 0.12, colour: STONE }]);
  } else if (r.id === 445964 || r.id === 453603 || r.id === 446123) {
    const n = Math.round(1 / e.a);
    for (let i = 0; i < n; ++i) {
      const y = (i + 0.5) / n;
      b.add(rosette(cx, y, 0.65 * cx, 6));
      b.cut([[cx, i / n], [e.a - 0.03, y], [cx, (i + 1) / n], [0.03, y], [cx, i / n]], 0.015, 0.04);
    }
  } else {
    scroll(b, 0.09, 0.5, e.a - 0.09, 0.36);
    if (/arcades/i.test(r.title)) b.each((x, y, z) => Math.max(z, 0.06 * eased(0.07, 0.02, Math.abs(y - 0.42 + 0.28 * Math.abs(Math.sin(4.1 * x))))));
  }
  show(b, r);
};

/** The face of the basket capital and the tiny silver-mounted hematite intaglio, both under glass. */
const caseStone: Face = (e, r) => {
  const cx = e.a / 2;
  if (r.id === 464456) {
    const silver = rgb('#cac8b9');
    e.wash(rgb('#807364'), rgb('#5e5446'));
    e.oval(cx, 0.14, 0.10, 0.12, silver).oval(cx, 0.14, 0.062, 0.075, rgb('#413d36'));
    e.oval(cx, 0.58, 0.33, 0.4, silver).oval(cx, 0.58, 0.29, 0.36, rgb('#312b29'));
    for (let i = 0; i < 8; i++) e.dab(cx, 0.58, i * 0.39, 0.38, 0.02, silver, 0.5);
    return;
  }
  const b = frame(new Block(e), 0.04);
  b.each((x, y, z) => Math.max(z, 0.035 * Math.max(Math.cos((x + y) * 50), Math.cos((x - y) * 50))));
  for (const s of [-1, 1]) {
    const x = cx + s * 0.19;
    b.add([{ a: [x, 0.2], b: [x, 0.4], ra: 0.115, rb: 0.06, colour: STONE }]);
    for (const t of [-1, 1]) b.add([{ a: [x + t * 0.078, 0.18], b: [x + t * 0.114, 0.27], ra: 0.046, colour: STONE, z: 0.06 }]);
  }
  show(b, r);
};

/** Which face a slab gets: the first line whose words fit its name, title and medium. */
const FACES: readonly (readonly [RegExp, Face])[] = [
  [/tapestry(?! panels?)|bed hangings/i, tapestry],
  [/tapestry panels?|upholstery/i, (e) => { e.wash(rgb('#c9a3a0'), rgb('#c09890'), 0.05, 2); bouquet(e, ['#ead9c2', '#e2cfb4'], '#e0ccb0', '#c9a24a', ['#d98a94', '#efe3d2', '#8f9ac0', '#c85a56'], { size: 0.05, many: 22, spread: 0.26 }); border(e, 0.08, rgb('#b0605a')); }],
  [/wallpaper/i, (e, r) => { repeat(e, '#cfc6ac', r.id % 2 ? ['#7f8f8a', '#5f6f6a', '#a99a78'] : ['#6d7f84', '#8d7a5c', '#4f5f5c'], r.id % 2 ? 'damask' : 'net'); }],
  [/tile panel|tiles/i, tiles],
  [/husu|rank/i, (e) => { e.wash(rgb('#7a2f2f'), rgb('#6d2a2c'), 0.05); repeat(e, '#7d3030', ['#e2c06a', '#4f8f8a', '#e9e2d0'], 'sprig'); for (let i = 0; i < 6; i += 1) e.line([[0, 0.8 + 0.03 * i], [e.a, 0.84 + 0.03 * i]], 0.016, rgb(['#3f6fa0', '#e9e2d0', '#c9503f', '#5f9a7a', '#e2c06a', '#3f6fa0'][i] ?? '#3f6fa0')); }],
  [/tent/i, (e) => { e.wash(rgb('#b0453a'), rgb('#a63f36'), 0.04, 2); e.shape([[0.08, 0.96], [0.08, 0.3], [e.a * 0.3, 0.12], [e.a / 2, 0.06], [e.a * 0.7, 0.12], [e.a - 0.08, 0.3], [e.a - 0.08, 0.96]], rgb('#efe4cc')); for (let i = 0; i < 9; i += 1) { const t = (i - 4) / 4, x = e.a / 2 + t * 0.26 * e.a, y = 0.34 + 0.1 * t * t; e.line([[e.a / 2, 0.88], [e.a / 2 + t * 0.1, 0.62], [x, y]], 0.01, rgb('#5f7f55')); for (let k = 0; k < 6; k += 1) { const u = k * 1.047; e.dab(x + Math.cos(u) * 0.022, y + Math.sin(u) * 0.022, u, 0.032, 0.017, rgb('#b8404a')); } e.dab(e.a / 2 + t * 0.14, 0.6, t, 0.07, 0.02, rgb('#7a9a62')); } }],
  [/floorspread|floor spread/i, (e) => { repeat(e, '#e6d8bd', ['#b0483f', '#54708f', '#c98a5a', '#7a8f5a'], 'sprig'); border(e, 0.12, rgb('#a4433c')); }],
  [/tiger/i, (e) => { repeat(e, '#7a2a30', ['#d9b86a', '#e6d6a4'], 'tiger'); }],
  [/figural|ghiyath/i, (e) => { repeat(e, '#cfb06a', ['#8a3a34', '#3f6a5a', '#33507f'], 'people'); }],
  [/wavy-vine|vine/i, (e) => { repeat(e, '#8a3038', ['#e2c67a', '#d9cda4', '#4f7f8a'], 'vine'); }],
  [/textile|velvet|silk|loom|cotton/i, (e, r) => { repeat(e, ['#8d3438', '#efe2c8', '#7a4a30', '#a86a62'][r.id % 4] ?? '#8d3438', ['#dcbc6c', '#4f7a72', '#e9dfc4', '#5a6f9c'], r.id % 2 ? 'net' : 'sprig'); }],
  [/prestige panel|raffia/i, (e) => { repeat(e, '#c49a5a', ['#4a3020', '#8a5a34'], 'knot'); }],
  [/woven grass|reed/i, (e) => { repeat(e, '#d9bd84', ['#2c2320'], 'zigzag'); }],
  [/overdoor|oval medallion/i, bust], [/enamel, painted|limosin|navarre/i, enamel],
  [/della robbia|glazed terracotta/i, virgin],
  [/volkmar|palissy/i, (e) => { land(e, { sky: 'gold', horizon: 0.45, trees: 'summer', many: 2, water: '#8aa09a', people: 1 }); }],
  [/bruce child/i, (e) => { e.wash(rgb('#d9e0e4'), rgb('#efe9e0'), 0.03); sitter(e, { x: e.a / 2, foot: 1.2, tall: 1.75, pose: 'half', child: true, look: 0.4, style: 'long', hair: '#b98a50', dress: { kind: 'gown', colour: '#f3efe8' } }); e.lay(0, 0, e.a, 1, (x, y) => (Math.hypot(x - e.a / 2, y - 0.5) > 0.49 ? 1 : 0), rgb('#ded6c6')); }],
  [/floral still life|inlaid with/i, (e) => { bouquet(e, ['#1c1b20', '#17161b'], '#1b1a1f', '#8a8a80', ['#e9e2d0', '#d9a28a', '#c9b06a'], { size: 0.05, many: 18, spread: 0.3, leaf: '#8fa07a' }); }],
  [/ìgùn|benin|plaque with (?:warrior|portuguese)/i, benin], [/armorial/i, arms], [/lintel|kala/i, lintel], [/two lotuses/i, lotuses], [/drum panel|stupa/i, stupa],
  [/nanda|vimalakirti|banquet/i, frieze], [/buddha|bodhisattva|durga|great events/i, enthroned], [/funerary plaque/i, mourners],
  [/capital|finial|pediment|crescent/i, capital], [/stele|stela|grave|funerary monument/i, stele], [/calligraph|inscri/i, inscribed],
  [/dado|box|scroll|sullivan|rothschild|ebony|arabesque/i, ornament],
];

/** The face of a slab, for its record. */
export function face(e: Easel, r: Brief): void {
  if (r.id === 444376) { tunic(e, r); return; }
  if (r.id === 464456 || r.id === 456100) { caseStone(e, r); return; }
  if ([456099, 445964, 445965, 454052, 456082, 445015, 446145, 446123, 453603].includes(r.id)) { byzantine(e, r); return; }
  const words = [r.name, r.title, r.maker, r.medium].join(' ');
  (FACES.find(([word]) => word.test(words))?.[1] ?? scene)(e, r);
}
