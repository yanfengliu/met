/**
 * Furniture of the Ming joiners, after the museum's own pictures of 42734, 39614, 42735, 42742, 42743, 42745 and 42746, and the deep pots of Jōmon Japan (44905,
 * 53154): what the general makers of tables, chairs and pots would give a European shape. Metres. Worker-safe.
 */
import { I3, mix, noise, rotX, rotY, smooth } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import type { Cast, Paint, V2 } from './cast.js';
import { board, curve, rounded } from './joint.js';
import { lit, painted, paintOf } from './palette.js';
import { dims } from './seats.js';
import { paintsOf } from './work.js';
import type { Maker } from './work.js';

const TAU = 2 * Math.PI, SIDES = [-1, 1] as const;
const darker = (p: Paint, k = 0.7): Paint => ({ ...p, hex: lit(p.hex, k) });
/** A square bar, its sides to the front: `r` is half its width. */
const beam = (cast: Cast, line: readonly V3[], r: readonly number[] | number): void => { cast.bar(line, line.map((_, i) => (typeof r === 'number' ? r : (r[i] ?? 0.01)) * 1.414), 4, { front: [0.7071, 0, 0.7071] }); };
/** A round bar. */
const pole = (cast: Cast, line: readonly V3[], r: number, sides = 9): void => { cast.bar(line, line.map(() => r), sides); };
/** A framed panel seen from above: the frame's four members mitred round a sunk board or a woven mat. */
function top(cast: Cast, x: number, z: number, y0: number, y1: number, rail: number, field: Paint, mat = false): void {
  const h = y1 - y0;
  board(cast, [-x, y0, -z], [x, y1 - h * 0.12, z], Math.min(0.008, h * 0.28), 0.3);
  // The frame stands a hair over the panel; its mitres are drawn as fine dark joints.
  for (const [a, b] of [[[-x, -z], [x, -z + rail]], [[-x, z - rail], [x, z]], [[-x, -z + rail], [-x + rail, z - rail]], [[x - rail, -z + rail], [x, z - rail]]] as const) board(cast, [a[0] + 0.002, y1 - h * 0.14, a[1] + 0.002], [b[0] - 0.002, y1, b[1] - 0.002], 0.002, 0.4);
  cast.as(field, () => { const n = mat ? 21 : 7, m = mat ? 13 : 4; cast.grid(m, n, (i, j) => [mix(-x + rail, x - rail, j / (n - 1)), y1 - h * 0.05, mix(z - rail, -z + rail, i / (m - 1))], mat ? { shade: (i, j) => ((i + j) % 2 ? 1 : 0.86) } : {}); });
}
/** An apron under a seat or a top: straight between, dropping in a cusped curve at both ends; seen from both sides. */
function apron(cast: Cast, a: V3, b: V3, drop: number, deep: number, thick = 0.014): void {
  const n = 23, long = Math.hypot(b[0] - a[0], b[2] - a[2]), dx = (b[0] - a[0]) / long, dz = (b[2] - a[2]) / long, low = (s: number): number => { const e = Math.min(s, 1 - s) * long; return deep + (drop - deep) * (1 - smooth(0.012, 0.075, e)) + 0.012 * Math.exp(-(((e - 0.085) / 0.016) ** 2)); };
  for (const f of SIDES) cast.grid(2, n, (i, j) => { const s = j / (n - 1); return [a[0] + dx * long * s - dz * f * thick * -0.5, a[1] - (1 - i) * low(s), a[2] + dz * long * s + dx * f * thick * 0.5 * -1]; }, { flip: f > 0 });
  cast.grid(2, n, (i, j) => { const s = j / (n - 1), f = i * 2 - 1; return [a[0] + dx * long * s + dz * f * thick * 0.5, a[1] - low(s), a[2] + dz * long * s - dx * f * thick * 0.5]; });
}

/** A table. `flush`: legs level with the top's corners, a frame on the floor and stepped brackets; `trestle`: a long one, its ends turned up, on panelled supports; else round legs set in, with cloud-ended aprons. */
const mingtable: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 1.6, 0.5, 0.86), p = paintsOf(w, told, 'wood'), x = W / 2, z = D / 2, inner = p.cloth ?? darker(p.skin, 1.12);
  cast.use(p.skin);
  if (w.has('flush')) {
    const r = 0.027, t = 0.082; top(cast, x, z, H - t, H, 0.075, inner);
    for (const s of SIDES) for (const f of SIDES) { cast.put([s * (x - r), 0, f * (z - r)], I3, 1, () => { board(cast, [-r, 0, -r], [r, H - t + 0.004, r], 0.011, 0.3); });
      // Brackets that step up the leg and out along the floor.
      for (const [long, high, thick] of [[0.13, 0.02, 0.02], [0.075, 0.034, 0.018], [0.022, 0.24, 0.018], [0.016, 0.3, 0.016]] as const) { board(cast, [s > 0 ? x - 2 * r - long : -x + 2 * r, 0.034, f * (z - r) - thick / 2], [s > 0 ? x - 2 * r : -x + 2 * r + long, 0.034 + high, f * (z - r) + thick / 2], 0.006, 0.3); board(cast, [s * (x - r) - thick / 2, 0.034, f > 0 ? z - 2 * r - long : -z + 2 * r], [s * (x - r) + thick / 2, 0.034 + high, f > 0 ? z - 2 * r : -z + 2 * r + long], 0.006, 0.3); }
    }
    for (const f of SIDES) board(cast, [-x + 2 * r, 0, f * (z - r) - 0.019], [x - 2 * r, 0.036, f * (z - r) + 0.019], 0.006, 0.3);
    for (const s of SIDES) board(cast, [s * (x - r) - 0.019, 0, -z + 2 * r], [s * (x - r) + 0.019, 0.036, z - 2 * r], 0.006, 0.3);
    return;
  }
  const t = 0.052; top(cast, x, z, H - t, H, Math.min(0.11, 0.2 * D), inner);
  if (w.has('trestle')) {
    for (const s of SIDES) { cast.stem([[s * (x - 0.012), H - 0.01, -z * 0.98], [s * (x - 0.006), H + 0.0, -z * 0.5], [s * (x - 0.006), H + 0.0, z * 0.5], [s * (x - 0.012), H - 0.01, z * 0.98]], [0.03, 0.034, 0.034, 0.03], 8, {}, 2); const q = s * x * 0.72; for (const f of SIDES) board(cast, [q - 0.032, 0.05, f * z * 0.78 - 0.024], [q + 0.032, H - t, f * z * 0.78 + 0.024], 0.008, 0.3); board(cast, [q - 0.04, 0, -z * 0.92], [q + 0.04, 0.055, z * 0.92], 0.012, 0.3); board(cast, [q - 0.011, 0.055, -z * 0.74], [q + 0.011, H - t, z * 0.74], 0.003, 0.3); cast.as(darker(p.skin, 0.72), () => { for (const f of SIDES) cast.stem([[q + f * 0.013, H * 0.3, -z * 0.4], [q + f * 0.014, H * 0.5, 0], [q + f * 0.013, H * 0.7, z * 0.4]], [0.012, 0.02, 0.012], 6, { flat: 0.4 }, 3); }); }
    for (const f of SIDES) apron(cast, [f > 0 ? -x * 0.93 : x * 0.93, H - t, f * z * 0.8], [f > 0 ? x * 0.93 : -x * 0.93, H - t, f * z * 0.8], 0.09, 0.06);
    return;
  }
  const lx = x - Math.min(0.19, 0.14 * W), lz = z - 0.07;
  for (const s of SIDES) {
    for (const f of SIDES) { pole(cast, [[s * (lx + 0.022), 0, f * (lz + 0.012)], [s * lx, H - t, f * lz]], 0.0275, 14); cast.stem([[s * (lx - 0.03), H - t - 0.13, f * lz], [s * (lx - 0.05), H - t - 0.09, f * lz], [s * (lx - 0.036), H - t - 0.05, f * lz]], [0.006, 0.018, 0.03], 7, { flat: 0.4 }, 3); cast.stem([[s * (lx + 0.03), H - t - 0.13, f * lz], [s * (lx + 0.05), H - t - 0.09, f * lz], [s * (lx + 0.036), H - t - 0.05, f * lz]], [0.006, 0.018, 0.03], 7, { flat: 0.4 }, 3); }
    for (const y of [0.34, 0.5]) pole(cast, [[s * lx * 1.012, H * y, -lz], [s * lx * 1.012, H * y, lz]], 0.0145);
    apron(cast, [s * lx, H - t, -s * lz], [s * lx, H - t, s * lz], 0.05, 0.046);
  }
  for (const f of SIDES) board(cast, [-x + 0.09, H - t - 0.052, f * lz - 0.009], [x - 0.09, H - t, f * lz + 0.009], 0.004, 0.3);
};

/** A cupboard with a hat chest on it: plain panelled doors, and plates of pale brass for hinges and locks. */
const wardrobe: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 1.42, 0.63, 2.63), p = paintsOf(w, told, 'wood'), brass = p.gilt ?? paintOf('brass'), x = W / 2, z = D / 2, foot = 0.1, split = H * 0.705, stile = 0.05;
  cast.use(p.skin);
  const box = (y0: number, y1: number, skirt: number): void => {
    board(cast, [-x + 0.012, y0 + 0.02, -z + 0.012], [x - 0.012, y1 - 0.02, z - 0.022], 0.003, 0.4);
    for (const s of SIDES) for (const f of SIDES) board(cast, [s > 0 ? x - stile : -x, y0 - (skirt > 0 ? foot : 0), f > 0 ? z - stile : -z], [s > 0 ? x : -x + stile, y1, f > 0 ? z : -z + stile], 0.006, 0.4);
    for (const f of SIDES) for (const [a, b] of [[y1 - 0.05, y1], [y0 + skirt, y0 + skirt + 0.045]] as const) board(cast, [-x + stile, a, f > 0 ? z - stile : -z], [x - stile, b, f > 0 ? z - 0.002 : -z + stile], 0.004, 0.4);
    if (skirt > 0) board(cast, [-x + stile, y0, z - 0.03], [x - stile, y0 + skirt, z - 0.012], 0.003, 0.4);
    // Two doors, each a frame round one board.
    const a = y0 + skirt + 0.048, b = y1 - 0.053, d = x - stile - 0.004;
    for (const s of SIDES) {
      const x0 = s > 0 ? 0.003 : -d, x1 = s > 0 ? d : -0.003; board(cast, [x0, a, z - 0.026], [x1, b, z - 0.01], 0.003, 0.4);
      for (const [q, r] of [[[x0, a], [x0 + 0.062, b]], [[x1 - 0.062, a], [x1, b]], [[x0 + 0.062, a], [x1 - 0.062, a + 0.066]], [[x0 + 0.062, b - 0.066], [x1 - 0.062, b]]] as const) board(cast, [q[0], q[1], z - 0.012], [r[0], r[1], z - 0.002], 0.004, 0.4);
      cast.as(brass, () => { for (const y of [mix(a, b, b - a > 1 ? 0.14 : 0.2), mix(a, b, b - a > 1 ? 0.86 : 0.8)]) { board(cast, [s > 0 ? x - 0.108 : -x + 0.006, y - 0.058, z - 0.003], [s > 0 ? x - 0.006 : -x + 0.108, y + 0.058, z + 0.002], 0.002, 0.2); pole(cast, [[s * (x - stile - 0.004), y - 0.058, z + 0.004], [s * (x - stile - 0.004), y + 0.058, z + 0.004]], 0.0055, 8); for (const q of SIDES) for (const v of SIDES) cast.ball([s * (x - 0.057) + q * 0.036, y + v * 0.04, z + 0.002], [0.005, 0.005, 0.002], 6, 4); } });
    }
    const m = mix(a, b, 0.52), h = Math.min(0.12, 0.16 * (b - a) + 0.02); cast.as(brass, () => { board(cast, [-0.075, m - h, z - 0.002], [0.075, m + h, z + 0.0025], 0.002, 0.2); for (const q of [-0.05, 0, 0.05]) pole(cast, [[q, m - h * 0.86, z + 0.008], [q, m + h * 0.86, z + 0.008]], 0.0085, 8); pole(cast, [[-0.1, m + h * 0.1, z + 0.02], [0.1, m + h * 0.1, z + 0.02]], 0.007, 8); for (const q of SIDES) cast.stem([[q * 0.05, m - h * 0.25, z + 0.018], [q * 0.05 + 0.012, m - h * 0.5, z + 0.02], [q * 0.05, m - h * 0.74, z + 0.018], [q * 0.05 - 0.012, m - h * 0.5, z + 0.02], [q * 0.05, m - h * 0.25, z + 0.018]], [0.004, 0.004, 0.004, 0.004, 0.004], 6, {}, 2); });
  };
  box(foot, split, 0.13); box(split + 0.004, H, 0);
  cast.as(brass, () => { for (const s of SIDES) for (const f of SIDES) board(cast, [s > 0 ? x - stile - 0.002 : -x - 0.002, 0, f > 0 ? z - stile - 0.002 : -z - 0.002], [s > 0 ? x + 0.002 : -x + stile + 0.002, 0.06, f > 0 ? z + 0.002 : -z + stile + 0.002], 0.003, 0.2); });
};

/** An armchair whose top rail bends like an ox's yoke: round members, a curved splat, arms that turn down before the seat, stretchers that step up from the front. */
const yokechair: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.56, 0.46, 1.02), p = paintsOf(w, told, 'dark wood'), mat = p.cloth ?? painted('#b79a68', '#7d6640', 0.92), x = W / 2 - 0.028, z = D / 2 - 0.028, s0 = Math.min(0.5, H * 0.475), r = 0.0165;
  cast.use(p.skin); top(cast, W / 2, D / 2, s0 - 0.034, s0, 0.066, mat, true);
  for (const s of SIDES) {
    pole(cast, [[s * (x + 0.008), 0, z + 0.006], [s * x, s0 - 0.03, z]], r * 1.12, 11);
    cast.stem([[s * (x + 0.008), 0, -z - 0.006], [s * x, s0, -z], [s * x * 0.985, mix(s0, H, 0.45), -z - 0.004], [s * x * 0.96, H - 0.05, -z - 0.05]], [r * 1.12, r * 1.1, r, r * 0.95], 11, {}, 4);
    // The arm: from the back post forward, down through the seat's front corner.
    const y = mix(s0, H, 0.43); cast.stem([[s * x * 0.985, y + 0.012, -z - 0.002], [s * (x + 0.006), y, -z * 0.3], [s * (x + 0.01), y - 0.006, z * 0.5], [s * (x + 0.006), y - 0.03, z * 0.93], [s * x, y - 0.09, z + 0.004], [s * x, s0, z]], [r * 0.95, r, r, r, r, r], 10, {}, 5);
    cast.stem([[s * (x - 0.004), s0, 0.01], [s * (x + 0.014), mix(s0, y, 0.45), 0.02], [s * (x + 0.007), y - 0.004, 0.006]], [r * 0.85, r * 0.66, r * 0.6], 8, {}, 4);
    pole(cast, [[s * (x + 0.006), 0.15, -z], [s * (x + 0.006), 0.15, z]], r * 0.75);
    apron(cast, [s * x, s0 - 0.034, -s * z], [s * x, s0 - 0.034, s * z], 0.07, 0.036);
  }
  const yoke = curve([[0, 0], [0.12, 0.002], [0.3, 0.03], [0.5, 0.046], [0.7, 0.03], [0.88, 0.002], [1, 0]], 25); cast.bar(yoke.map(([u, v], i): V3 => [(u * 2 - 1) * (x + 0.016), H - 0.062 + v, -z - 0.052 - 0.012 * Math.sin((i / 24) * Math.PI)]), yoke.map((_, i) => r * (0.95 + 0.4 * Math.sin((i / 24) * Math.PI))), 11);
  // The splat leans with the sitter's back.
  const splat = curve([[0, 0], [0.012, 0.18], [0.034, 0.5], [0.002, 0.82], [-0.03, 1]], 15), at = (v: number): number => { const q = Math.max(0, Math.min(1, v)) * 14, n = Math.min(13, Math.floor(q)); return mix(splat[n]?.[0] ?? 0, splat[n + 1]?.[0] ?? 0, q - n); }, lean = (v: number): number => { const t = Math.max(0, v); return -z - 0.004 + (t < 0.5 ? -0.024 * Math.sin(Math.PI * t) : -0.024 + 0.0 * at(t)) - 0.046 * smooth(0.55, 1, t); };
  for (const f of SIDES) cast.lattice(11, 5, (i, j) => { const v = i / 10; return [(j / 2 - 1) * mix(0.078, 0.07, Math.sin(Math.PI * Math.max(0, Math.min(1, v)))), mix(s0 - 0.004, H - 0.034, v), lean(v) + f * 0.0055]; }, { flip: f < 0 }); for (const s of SIDES) cast.lattice(11, 2, (i, j) => { const v = i / 10; return [s * mix(0.078, 0.07, Math.sin(Math.PI * Math.max(0, Math.min(1, v)))), mix(s0 - 0.004, H - 0.034, v), lean(v) + s * (0.5 - j) * 0.011]; });
  cast.as(darker(p.skin, 1.35), () => { cast.put([0, mix(s0, H, 0.72), lean(0.72) + 0.006], rotX(90), 1, () => { cast.turn([[0.03, 0], [0.026, 0.003], [0.018, 0.0015], [0, 0.003]], 18); }); });
  apron(cast, [-x, s0 - 0.034, z], [x, s0 - 0.034, z], 0.115, 0.036); pole(cast, [[-x, 0.1, z + 0.004], [x, 0.1, z + 0.004]], r * 1.15); pole(cast, [[-x, 0.2, -z - 0.004], [x, 0.2, -z - 0.004]], r * 0.75);
};

/** A day bed: a broad seat of matting on low legs that curve in to a horse's hoof, a plain board along the back and at each end. */
const daybed: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 2.05, 1.14, 0.667), p = paintsOf(w, told, 'wood'), mat = p.cloth ?? painted('#c2a672', '#8a7146', 0.92), x = W / 2, z = D / 2, y = H * 0.7;
  cast.use(p.skin); top(cast, x, z, y - 0.055, y, 0.09, mat, true); board(cast, [-x + 0.03, y - 0.085, -z + 0.03], [x - 0.03, y - 0.053, z - 0.03], 0.004, 0.4); board(cast, [-x + 0.008, y - 0.1, -z + 0.008], [x - 0.008, y - 0.083, z - 0.008], 0.005, 0.4);
  for (const s of SIDES) for (const f of SIDES) { const px = s * (x - 0.055), pz = f * (z - 0.055); beam(cast, [[px - s * 0.014, 0, pz - f * 0.014], [px - s * 0.012, 0.028, pz - f * 0.012], [px + s * 0.004, 0.075, pz + f * 0.004], [px, y * 0.5, pz], [px, y - 0.09, pz]], [0.05, 0.052, 0.036, 0.042, 0.05]); }
  for (const f of SIDES) apron(cast, [f > 0 ? -x + 0.09 : x - 0.09, y - 0.095, f * (z - 0.03)], [f > 0 ? x - 0.09 : -x + 0.09, y - 0.095, f * (z - 0.03)], 0.15, 0.075, 0.024);
  for (const s of SIDES) apron(cast, [s * (x - 0.03), y - 0.095, -s * (z - 0.09)], [s * (x - 0.03), y - 0.095, s * (z - 0.09)], 0.15, 0.075, 0.024);
  board(cast, [-x + 0.012, y, -z + 0.012], [x - 0.012, H, -z + 0.036], 0.006, 0.2); for (const s of SIDES) board(cast, [s > 0 ? x - 0.036 : -x + 0.012, y, -z + 0.036], [s > 0 ? x - 0.012 : -x + 0.036, H - 0.018, z - 0.05], 0.006, 0.2);
};

/** A square stool with a seat of matting: round legs, a stretcher that humps under two short struts on each side, plain rails near the floor. */
const mingstool: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.53, 0.53, 0.41), p = paintsOf(w, told, 'dark wood'), mat = p.cloth ?? painted('#a98c5c', '#6f5a3a', 0.92), x = W / 2 - 0.045, z = D / 2 - 0.045, y = H - 0.042, r = 0.0165;
  cast.use(p.skin); top(cast, W / 2, D / 2, y, H, 0.062, mat, true);
  for (const s of SIDES) for (const f of SIDES) pole(cast, [[s * (x + 0.012), 0, f * (z + 0.012)], [s * x, y + 0.004, f * z]], r * 1.2, 12);
  const side = (long: number, off: number, turn: number, k: number): void => { cast.put([0, 0, 0], rotY(turn), 1, () => {
    pole(cast, [[-long * k, 0.075, off * k], [long * k, 0.075, off * k]], r * 0.86, 10);
    cast.bar(rounded([[-long, y - 0.11, off], [-long * 0.62, y - 0.11, off], [-long * 0.5, y - 0.062, off], [long * 0.5, y - 0.062, off], [long * 0.62, y - 0.11, off], [long, y - 0.11, off]], 2), Array.from({ length: 30 }, () => r * 0.72), 9);
    for (const q of [-0.8, -0.27, 0.27, 0.8]) pole(cast, [[q * long, q * q > 0.4 ? y - 0.108 : y - 0.06, off], [q * long, y + 0.002, off]], r * 0.62, 8);
  }); };
  const k = 1.03; side(x, z, 0, k); side(x, z, 180, k); side(z, x, 90, k); side(z, x, -90, k);
};

/** A deep pot of the Jōmon potters: cords rolled over its wall, coils laid on its shoulder in swirls, handles of looped clay that rise over the rim; `flame` sends up four tall crests. */
const jomon: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'clay'), flame = w.has('flame'), seed = told.seed, hi = darker(p.skin, 1.12), lo = darker(p.skin, 0.6), line: readonly V2[] = flame ? [[0.16, 0], [0.17, 0.02], [0.185, 0.2], [0.2, 0.4], [0.225, 0.52], [0.3, 0.6], [0.345, 0.68], [0.35, 0.75]] : [[0.125, 0], [0.135, 0.02], [0.2, 0.22], [0.275, 0.45], [0.315, 0.6], [0.33, 0.68], [0.345, 0.76], [0.35, 0.8]], rim = line[line.length - 1] ?? [0.35, 0.8], [rr, ry] = rim;
  const outline = curve(line, 61), r = (v: number): number => { const y = v * ry; for (let i = 1; i < outline.length; i += 1) { const a = outline[i - 1] ?? [0, 0], b = outline[i] ?? a; if (b[1] >= y) return mix(a[0], b[0], (y - a[1]) / Math.max(1e-6, b[1] - a[1])); } return rr; };
  const at = (u: number, v: number, off = 0): V3 => { const t = Math.max(0, Math.min(1, v)), a = u * TAU, q = r(t) + off + 0.004 * noise(u * 9 + seed, v * 5); return [q * Math.sin(a), t * ry, q * Math.cos(a)]; };
  cast.use(p.skin);
  // The wall, its lower part all fine slanting cords, and the inside.
  const cols = 64, rows = 40; cast.lattice(rows, cols, (i, j) => { const v = i / (rows - 1), u = j / cols, swirl = flame && v > 0.66 ? 0.006 * Math.cos(TAU * (6 * u + 3.2 * v)) : 0; return at(u, v, swirl + 0.0016 * Math.cos(Math.PI * (j * 2 + i))); }, { wrap: true, shade: (i, j) => ((i / (rows - 1) < (flame ? 0.68 : 0.72)) ? ((i + 2 * j) % 3 === 0 ? 0.74 : 1) : 1) });
  cast.as(lo, () => { cast.turn([[rr, ry], [rr - 0.012, ry + 0.008], [rr - 0.026, ry - 0.004], [r(0.7) - 0.028, ry * 0.7], [r(0.45) - 0.03, ry * 0.42], [0, ry * 0.36]], 36); cast.turn([[line[0]?.[0] ?? 0.1, 0.001], [0, 0.001]], 24); });
  const coil = (pts: readonly V3[], q: number, sides = 7): void => { cast.stem(pts, pts.map(() => q), sides, {}, 3); }, ring = (v: number, q: number, wave = 0, n = 4): void => { cast.bar(Array.from({ length: 61 }, (_, i) => { const u = i / 60, s = at(u, v + wave * Math.cos(TAU * n * u), q * 0.5); return s; }), Array.from({ length: 61 }, () => q), 6); };
  /** Clay rolled into a spiral on the wall at `(u, v)`. */
  const curl = (u: number, v: number, big: number, way: number, q = 0.011): void => { coil(Array.from({ length: 13 }, (_, i) => { const t = i / 12, a = way * t * 8.2, k = big * (1 - 0.78 * t), s = 1 / (TAU * r(v)); return at(u + k * Math.sin(a) * s, v + (k * Math.cos(a)) / ry, q * 0.55); }), q, 6); };
  if (!flame) {
    // Cut lines that run round and drop between, as on a basket.
    const cut = (pts: readonly (readonly [number, number])[]): void => { cast.as(lo, () => { cast.bar(pts.map(([u, v]) => at(u, v, 0.0012)), pts.map(() => 0.0028), 4); }); };
    for (let k = 0; k < 4; k += 1) for (let q = 0; q < 3; q += 1) { const u0 = k / 4 + 0.03 + 0.012 * q, u1 = (k + 1) / 4 - 0.03 - 0.012 * q, v0 = 0.5 + 0.022 * q, v1 = 0.7 - 0.012 * q, arc = (a: number, b: number, v: number): (readonly [number, number])[] => Array.from({ length: 9 }, (_, i) => [mix(a, b, i / 8), v] as const); cut([...arc(u0, u1, v0), ...arc(u1, u0, v1)]); cut([[u0, v0], [u0, v1]]); }
    for (const v of [0.735, 0.77]) cast.as(lo, () => { cast.bar(Array.from({ length: 61 }, (_, i) => at(i / 60, v, 0.001)), Array.from({ length: 61 }, () => 0.0032), 4); });
    ring(0.8, 0.0125); ring(0.985, 0.0165); ring(0.9, 0.008, 0.03, 8);
    // At each side a loop on a loop, a head like a beast's above the rim; at the front and the back a pair of hollow eyes.
    for (const s of SIDES) { const X = (x: number, y: number, z = 0): V3 => [s * x, y, z]; for (const f of SIDES) coil([X(0.31, 0.6, f * 0.05), X(0.4, 0.62, f * 0.045), X(0.44, 0.7, f * 0.03), X(0.41, 0.79, f * 0.03), X(0.345, 0.82, f * 0.04)], 0.0185, 8); coil([X(0.37, 0.8, 0), X(0.425, 0.84, 0.0), X(0.45, 0.905, 0.0), X(0.425, 0.965, 0), X(0.375, 0.965, 0), X(0.352, 0.905, 0), X(0.372, 0.845, 0)], 0.0195, 8); coil([X(0.36, 0.96, 0.03), X(0.33, 1.0, 0.0), X(0.36, 0.985, -0.035), X(0.42, 0.985, 0)], 0.014, 7); coil([X(0.34, 0.86, 0.05), X(0.4, 0.88, 0.052), X(0.37, 0.93, 0.045)], 0.011, 6); cast.ball(X(0.44, 0.66, 0), [0.03, 0.03, 0.045], 10, 6); }
    for (const f of SIDES) { for (const s of SIDES) cast.put([s * 0.075, 0.735, f * 0.352], rotX(f > 0 ? 82 : -82), 1, () => { cast.turn([[0.02, -0.02], [0.034, 0.0], [0.036, 0.034], [0.028, 0.046, 1], [0.017, 0.042], [0.014, 0.01], [0, 0.008]], 14); }); coil([[-0.05, 0.75, f * 0.37], [0, 0.765, f * 0.385], [0.05, 0.75, f * 0.37]], 0.017, 7); coil([[-0.09, 0.71, f * 0.36], [0, 0.66, f * 0.365], [0.09, 0.71, f * 0.36]], 0.013, 7); }
    for (let k = 0; k < 8; k += 1) if (k % 4 !== 0 || k === 0) curl((k + 0.5) / 8, 0.885, 0.034, k % 2 ? 1 : -1, 0.0085);
    return;
  }
  ring(0.655, 0.012, 0.006, 8); ring(0.99, 0.018, 0.012, 4);
  // Swirls crowd the flaring shoulder; hollows between them.
  for (let k = 0; k < 12; k += 1) { const u = (k + 0.5) / 12, big = k % 3 === 1 ? 0.075 : 0.052; curl(u, k % 2 ? 0.83 : 0.8, big, k % 2 ? 1 : -1, 0.0125); coil([at(u - 0.05, 0.69, 0.004), at(u - 0.015, 0.74, 0.008), at(u + 0.03, 0.9, 0.008), at(u + 0.045, 0.98, 0.004)], 0.0095, 6); cast.as(lo, () => { cast.ball(at(u, k % 2 ? 0.83 : 0.8, 0.0), [0.018, 0.022, 0.018], 8, 5); }); }
  for (let k = 0; k < 4; k += 1) cast.put([0, 0, 0], rotY(90 * k), 1, () => {
    // A crest: two strands that rise from the rim, cross, and leave three eyes open between them.
    const big = k % 2 === 0 ? 1.08 : 0.96, X = (x: number, y: number, out: number): V3 => [x * big, ry + (y - 0.75) * big, rr + out];
    for (const s of SIDES) coil([X(s * 0.105, 0.69, 0.0), X(s * 0.1, 0.77, 0.035), X(s * 0.03, 0.835, 0.045), X(-s * 0.045, 0.885, 0.03), X(-s * 0.05, 0.945, 0.015), X(-s * 0.005, 0.975, 0.0)], 0.0205, 8);
    coil([X(-0.02, 0.97, 0), X(-0.075, 0.995, 0), X(-0.105, 0.96, 0)], 0.0165, 7); coil([X(0.02, 0.97, 0), X(0.05, 1.0, 0), X(0.082, 0.985, 0)], 0.0155, 7);
    coil([X(-0.07, 0.7, 0.03), X(0, 0.665, 0.045), X(0.07, 0.7, 0.03), X(0.055, 0.765, 0.048), X(0, 0.79, 0.055), X(-0.055, 0.765, 0.048), X(-0.07, 0.7, 0.03)], 0.0155, 7);
    for (const s of SIDES) coil([X(s * 0.085, 0.76, 0.03), X(s * 0.135, 0.8, 0.015), X(s * 0.11, 0.85, 0.01), X(s * 0.06, 0.83, 0.03)], 0.0125, 6);
    cast.as(hi, () => { for (const s of SIDES) coil([X(s * 0.105, 0.7, 0.02), X(s * 0.095, 0.77, 0.053), X(s * 0.03, 0.83, 0.064)], 0.005, 5); });
  });
};

export const EASTERN: Readonly<Record<string, Maker>> = { mingtable, wardrobe, yokechair, daybed, mingstool, jomon };
