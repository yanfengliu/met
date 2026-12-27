/** Single pieces that share their making with nothing else: a carved shopfront, obelisks, a weathervane in the shape of an aeroplane, a sledge, a sundial. Metres. Worker-safe. */
import { I3, mix, rotX, rotY } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { Brush, flat, vine } from './brush.js';
import type { Cast, Paint, V2 } from './cast.js';
import { board, moulding } from './joint.js';
import { lit, painted, paintOf } from './palette.js';
import { dims } from './seats.js';
import { paintsOf } from './work.js';
import type { Maker } from './work.js';

const CORNICE: readonly V2[] = [[0, 0], [0.01, 0], [0.014, 0.03], [0.04, 0.04], [0.05, 0.07], [0.09, 0.11], [0.105, 0.12], [0.105, 0.15], [0, 0.15]];
const shade = (p: Paint, k: number): Paint => ({ ...p, hex: lit(p.hex, k) }), GLOW = painted('#f2d296', '#d8a860', 0.9), DIM = painted('#2b1f16', '#1a130d', 0.8), SILK = painted('#8d9aa6', '#5d6a78', 0.7), SILVER = paintOf('silver');
/** Glazing bars, `nx` panes wide and `ny` high, in a frame. */
function sash(cast: Cast, p: Paint, x0: number, x1: number, y0: number, y1: number, z: number, nx: number, ny: number): void {
  cast.as(p, () => { for (let i = 0; i <= nx; i += 1) { const x = mix(x0, x1, i / nx), r = i === 0 || i === nx ? 0.03 : 0.012; cast.box([x - r, y0, z - 0.02], [x + r, y1, z + (r > 0.02 ? 0.016 : 0.004)], 'btd'); } for (let i = 0; i <= ny; i += 1) { const y = mix(y0, y1, i / ny), r = i === 0 || i === ny ? 0.032 : 0.012; cast.box([x0, y - r, z - 0.02], [x1, y + r, z + (r > 0.02 ? 0.016 : 0.004)], 'lrd'); } });
}
/** Silk drawn up in rows of swags, `n` wide. */
function swags(cast: Cast, x0: number, x1: number, y0: number, y1: number, z: number, n: number, rows: number): void {
  for (let r = 0; r < rows; r += 1) for (let i = 0; i < n; i += 1) {
    const h = ((y1 - y0) / rows) * 1.35, top = y1 - (r * (y1 - y0)) / rows, a = mix(x0, x1, i / n), b = mix(x0, x1, (i + 1) / n);
    cast.as(shade(SILK, 1.12 - 0.09 * ((i + r) % 3)), () => { cast.lattice(6, 8, (k, j) => { const v = Math.min(1, k / 5), u = Math.min(1, j / 7), sag = 4 * u * (1 - u); return [mix(a, b, u), top - h * v * (0.3 + 0.7 * sag), z + 0.012 * r + 0.07 * sag * Math.sin(v * Math.PI * 0.8) + 0.012 * Math.sin(v * 21) * sag]; }, { down: true, shade: (k) => 0.78 + 0.22 * Math.cos(k * 2.4) }); });
  }
}
/** The things on a shop's shelf: plates on edge, ewers, cups, boxes. */
function wares(cast: Cast, x0: number, x1: number, y: number, z: number, seed: number): void {
  for (let i = 0; i < 4; i += 1) {
    const x = mix(x0, x1, (i + 0.5) / 4) + 0.02 * Math.sin(seed + i * 5), k = (seed * 3 + i * 7) % 4, s = 0.1 + 0.02 * ((i + seed) % 3);
    cast.as(k === 3 ? painted('#8c2f27') : SILVER, () => {
      if (k === 0) cast.put([x, y + s * 1.05, z - 0.06], rotX(78), 1, () => { cast.turn([[s * 0.5, 0], [s, 0.018], [s * 1.02, 0.026, 1], [s * 0.6, 0.012], [0, 0.01]], 16); });
      else if (k === 3) cast.box([x - s * 0.9, y, z - 0.06], [x + s * 0.9, y + s * 0.8, z + 0.03]);
      else cast.put([x, y, z], I3, s, () => { cast.turn(k === 1 ? [[0.6, 0], [0.55, 0.1, 1], [0.2, 0.3], [0.7, 0.9], [0.78, 1.4], [0.36, 2], [0.44, 2.3, 1], [0, 2.2]] : [[0.5, 0], [0.45, 0.1, 1], [0.8, 0.5], [0.95, 1], [0.8, 1.3, 1], [0.3, 1.5], [0.1, 1.7], [0, 1.75]], 14); cast.bar([[0.6, 0.8, 0], [1.2, 1.1, 0], [1.05, 1.7, 0], [0.4, 1.9, 0]], [0.09, 0.09, 0.08, 0.07], 5); });
    });
  }
}
/** A front of four bays between three pilasters: a recessed door, a shop window, the double door under its arch and a second window, silk blinds drawn up behind the panes and lamps on the shelves; a frieze and a deep cornice over all. */
const shopfront: Maker = (cast, w, told) => {
  const [W, H] = dims(told, 1.56, 0.12, 4), p = paintsOf(w, told, 'wood'), dark = shade(p.skin, 0.6), light = shade(p.skin, 1.2), at = (u: number): number => (u - 0.5) * W, top = H * 0.83, sill = H * 0.19, z = 0.1;
  cast.use(p.skin);
  board(cast, [at(0), 0, -0.3], [at(1), H * 0.035, z + 0.06], 0.01, 0.4);
  cast.as(DIM, () => { cast.box([at(0), H * 0.035, -0.32], [at(1), top, -0.3]); });
  for (const [a, b] of [[0, 0.09], [0.25, 0.335], [0.915, 1]] as const) {
    const x0 = at(a), x1 = at(b), m = (x0 + x1) / 2, r = (x1 - x0) / 2, cap = top - 0.085 * H;
    board(cast, [x0, H * 0.035, -0.28], [x1, H * 0.185, z + 0.1], 0.014, 0.25); board(cast, [m - r * 0.62, H * 0.065, z + 0.08], [m + r * 0.62, H * 0.16, z + 0.112], 0.012, 0.2);
    board(cast, [x0 + 0.02, H * 0.185, -0.28], [x1 - 0.02, cap, z + 0.05], 0.012, 0.25); board(cast, [m - r * 0.58, H * 0.215, z + 0.03], [m + r * 0.58, cap - 0.02 * H, z + 0.066], 0.012, 0.25);
    // A trophy of leaves low on the shaft, a ribbon at its head.
    for (let k = 0; k < 5; k += 1) for (const s of [-1, 1]) cast.as(k % 2 ? light : p.skin, () => { cast.stem([[m, H * (0.27 + 0.022 * k), z + 0.066], [m + s * r * 0.26, H * (0.285 + 0.022 * k), z + 0.09], [m + s * r * 0.42, H * (0.275 + 0.022 * k), z + 0.07]], [0.012, 0.03, 0.006], 5, { front: [0, 0, 1], flat: 0.5 }, 2); });
    cast.ball([m, H * 0.4, z + 0.075], [r * 0.3, r * 0.42, 0.03], 10, 7); for (const s of [-1, 1]) cast.stem([[m, H * 0.44, z + 0.07], [m + s * r * 0.36, H * 0.455, z + 0.085], [m + s * r * 0.2, H * 0.43, z + 0.07]], [0.012, 0.022, 0.008], 5, { flat: 0.6 }, 2);
    // The capital: two rows of leaves that turn over, and the scrolls above them.
    cast.box([x0 + 0.01, cap, z - 0.02], [x1 - 0.01, top, z + 0.05]);
    for (let q = 0; q < 2; q += 1) for (let k = 0; k < 4 - q; k += 1) { const x = mix(x0 + 0.05, x1 - 0.05, (k + 0.5 * q + 0.1) / 3.2), y = cap + q * 0.026 * H; cast.as(k % 2 ? light : p.skin, () => { cast.stem([[x, y, z + 0.05], [x, y + 0.026 * H, z + 0.07], [x, y + 0.042 * H, z + 0.12], [x, y + 0.036 * H, z + 0.15]], [0.04, 0.055, 0.045, 0.012], 6, { front: [0, 0, 1], flat: 0.4 }, 2); }); }
    for (const s of [-1, 1]) cast.put([m + s * r * 0.82, top - 0.02 * H, z + 0.08], rotX(90), 1, () => { cast.turn([[0, -0.03], [0.055, -0.03], [0.06, 0.03, 1], [0.03, 0.034], [0.022, 0.05], [0, 0.052]], 12); });
    board(cast, [x0 - 0.02, top - 0.012 * H, -0.28], [x1 + 0.02, top, z + 0.13], 0.006, 0.3);
  }
  // The shop windows: lit within, two shelves of silver, the blinds above.
  for (const [i, [a, b]] of ([[0.335, 0.515], [0.718, 0.915]] as const).entries()) {
    const x0 = at(a), x1 = at(b), m = (x0 + x1) / 2, r = (x1 - x0) / 2, low = sill + 0.03 * H;
    board(cast, [x0, H * 0.035, -0.28], [x1, sill, z], 0.008, 0.3); for (const s of [-1, 1]) board(cast, [m + s * r * 0.5 - r * 0.41, H * 0.055, z - 0.01], [m + s * r * 0.5 + r * 0.41, sill * 0.9, z + 0.024], 0.014, 0.3);
    board(cast, [x0 - 0.01, sill, -0.28], [x1 + 0.01, low, z + 0.05], 0.01, 0.3);
    cast.as(GLOW, () => { cast.lattice(5, 2, (k, j) => [Math.min(1, j) * (x1 - x0) + x0, mix(low, top, k / 4), -0.27], { shade: (k) => 0.62 + 0.38 * Math.sin((k / 4) * Math.PI * 1.6 + 0.4) ** 2 }); for (const s of [-1, 1]) cast.lattice(2, 2, (k, j) => [m + s * r, mix(low, top, Math.min(1, k)), mix(-0.27, z - 0.02, Math.min(1, j))], { flip: s < 0, shade: () => 0.6 }); });
    for (const k of [0, 1, 2]) { const y = k === 0 ? low : mix(low, top, 0.27 * k); if (k > 0) cast.as(shade(GLOW, 0.8), () => { cast.box([x0, y - 0.012, -0.26], [x1, y, -0.02]); }); wares(cast, x0 + 0.05, x1 - 0.05, y, -0.13, told.seed + 3 * i + k); }
    swags(cast, x0 + 0.03, x1 - 0.03, mix(low, top, 0.78), top - 0.01, -0.005, 2, 2);
    sash(cast, p.skin, x0, x1, low, top, z - 0.02, 2, 4);
  }
  // The double door: panels below, curtained panes, an arch, a swag in the light over it.
  {
    const x0 = at(0.515), x1 = at(0.718), m = (x0 + x1) / 2, r = (x1 - x0) / 2, y0 = H * 0.035, spring = H * 0.6, bar = H * 0.66;
    for (const s of [-1, 1]) {
      const a = s < 0 ? x0 + 0.05 : m + 0.006, b = s < 0 ? m - 0.006 : x1 - 0.05;
      board(cast, [a, y0, -0.14], [b, H * 0.2, z - 0.03], 0.008, 0.25); board(cast, [a + 0.07, H * 0.06, z - 0.04], [b - 0.07, H * 0.175, z - 0.01], 0.014, 0.25);
      cast.as(painted('#5a4530', '#3a2a1c', 0.9), () => { cast.lattice(2, 25, (k, j) => [mix(a, b, j / 24), mix(H * 0.2, bar, Math.min(1, k)), z - 0.1 + 0.018 * Math.cos(j * 2.1)], { shade: (_, j) => 0.7 + 0.3 * Math.cos(j * 2.1) }); });
      sash(cast, p.skin, a, b, H * 0.2, spring, z - 0.04, 1, 3);
      cast.as(paintOf('brass'), () => { cast.ball([m + s * 0.06, H * 0.24, z + 0.01], [0.024, 0.024, 0.024], 9, 6); });
      board(cast, [s < 0 ? x0 : x1 - 0.05, y0, -0.28], [s < 0 ? x0 + 0.05 : x1, top, z + 0.02], 0.008, 0.25);
    }
    cast.lattice(2, 17, (k, j) => { const u = j / 16, x = mix(x0 + 0.05, x1 - 0.05, u); return [x, mix(spring + 0.055 * H * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)), bar + 0.02 * H, Math.min(1, k)), z - 0.01]; });
    board(cast, [x0, bar, -0.2], [x1, bar + 0.028 * H, z + 0.04], 0.01, 0.25);
    cast.as(shade(GLOW, 0.75), () => { cast.box([x0, bar, -0.24], [x1, top, -0.22], 'blrtd'); }); swags(cast, x0 + 0.06, x1 - 0.06, bar + 0.05 * H, top - 0.01, -0.02, 3, 2); sash(cast, p.skin, x0 + 0.03, x1 - 0.03, bar + 0.028 * H, top, z - 0.02, 3, 1); cast.ball([m, bar - 0.012 * H, z + 0.03], [r * 0.16, 0.05, 0.04], 10, 6);
  }
  // The side door, set back in its case, a knocker on it.
  {
    const x0 = at(0.09), x1 = at(0.25), m = (x0 + x1) / 2, bar = H * 0.56;
    board(cast, [x0, H * 0.035, -0.28], [x1, bar, -0.18], 0.008, 0.3); board(cast, [x0 + 0.12, H * 0.09, -0.19], [x1 - 0.12, bar - 0.06 * H, -0.15], 0.02, 0.25); cast.as(paintOf('iron'), () => { cast.ball([m, H * 0.4, -0.13], [0.045, 0.06, 0.03], 9, 6); });
    for (const s of [-1, 1]) board(cast, [s < 0 ? x0 : x1 - 0.05, H * 0.035, -0.28], [s < 0 ? x0 + 0.05 : x1, bar, z + 0.01], 0.008, 0.25);
    board(cast, [x0, bar, -0.28], [x1, bar + 0.045 * H, z + 0.04], 0.01, 0.25); cast.as(shade(GLOW, 0.5), () => { cast.box([x0, bar, -0.24], [x1, top, -0.22], 'blrtd'); }); swags(cast, x0 + 0.04, x1 - 0.04, bar + 0.09 * H, top - 0.01, -0.02, 2, 2); sash(cast, p.skin, x0, x1, bar + 0.045 * H, top, z - 0.02, 2, 2);
  }
  board(cast, [at(0) - 0.01, top, -0.28], [at(1) + 0.01, H * 0.865, z + 0.09], 0.01, 0.5); board(cast, [at(0), H * 0.865, -0.28], [at(1), H * 0.92, z + 0.06], 0.006, 0.5);
  for (const [a, b] of [[0, 0.09], [0.25, 0.335], [0.915, 1]] as const) board(cast, [at(a) - 0.02, top, -0.28], [at(b) + 0.02, H * 0.93, z + 0.14], 0.01, 0.3);
  cast.as(light, () => { for (let i = 0; i < 64; i += 1) { const u = (i + 0.5) / 64; cast.box([at(u) - W * 0.0045, H * 0.905, z + 0.05], [at(u) + W * 0.0045, H * 0.925, z + 0.115], 'bt'); } });
  vine(new Brush(cast, flat(W * 0.3, H * 0.045, H * 0.87, z + 0.062), 0.004), dark, light, 0.12, 0.88, 5, told.seed);
  moulding(cast, CORNICE, [[at(1), H - 0.15, -0.28], [at(1), H - 0.15, z + 0.09], [at(0), H - 0.15, z + 0.09], [at(0), H - 0.15, -0.28]]);
  cast.box([at(0), H - 0.32, -0.28], [at(1), H - 0.002, z + 0.088], 'd');
};
const obelisk: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.34, 0.24, 0.5), p = paintsOf(w, told, 'dark stone'), gilt = p.gilt ?? paintOf('gilt'), r = Math.min(W, D) * 0.32, sq = (y0: number, y1: number, a: number, b: number): void => { cast.put([0, 0, 0], [[Math.SQRT1_2, 0, Math.SQRT1_2], [0, 1, 0], [-Math.SQRT1_2, 0, Math.SQRT1_2]], 1, () => { cast.bar([[0, y0, 0], [0, y1, 0]], [a, b], 4, { flat: 1 }); }); };
  cast.use(p.skin);
  board(cast, [-W / 2, 0, -D / 2], [W / 2, H * 0.07, D / 2], 0.004, 0.1); board(cast, [-W * 0.42, H * 0.07, -D * 0.42], [W * 0.42, H * 0.24, D * 0.42], 0.004, 0.1); board(cast, [-W * 0.47, H * 0.24, -D * 0.47], [W * 0.47, H * 0.27, D * 0.47], 0.004, 0.1);
  sq(H * 0.31, H * 0.95, r * 1.3, r * 0.76); sq(H * 0.95, H, r * 0.76, 0.0005);
  cast.as(gilt, () => { for (const s of [-1, 1]) for (const q of [-1, 1]) cast.ball([s * r * 0.8, H * 0.29, q * r * 0.8], [r * 0.2, H * 0.022, r * 0.2], 8, 5); const b = new Brush(cast, flat(W * 0.6, H * 0.16, H * 0.075, D * 0.42), 0.002); vine(b, gilt, gilt, 0.2, 0.8, 2, told.seed); for (let i = 0; i < 6; i += 1) for (const s of [-1, 1]) cast.box([s * r * 0.3 - r * 0.12, H * (0.4 + 0.075 * i), r * (0.93 - 0.045 * i)], [s * r * 0.3 + r * 0.12, H * (0.43 + 0.075 * i), r * (0.95 - 0.045 * i)], 'd'); });
};
/** A Blériot in sheet copper on its pole: one wing, an open lattice for a body, the propeller in front. */
const plane: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 1, 0.9, 1.4), p = paintsOf(w, told, 'bronze'), y = H * 0.72, L = Math.max(D, W * 0.8) * 0.5, r = 0.007 * W;
  cast.use(p.skin);
  cast.lattice(5, 17, (i, j) => { const u = (j / 16) * 2 - 1, t = i / 4, c = L * 0.44 * (1 - 0.12 * Math.abs(u) ** 4); return [u * (W / 2), y + 0.06 * W * Math.abs(u) + c * 0.12 * Math.sin(Math.PI * t), L * 0.52 - c * (1 - t)]; }, { flip: true });
  cast.lattice(5, 17, (i, j) => { const u = (j / 16) * 2 - 1, t = i / 4, c = L * 0.44 * (1 - 0.12 * Math.abs(u) ** 4); return [u * (W / 2), y + 0.06 * W * Math.abs(u) + c * 0.12 * Math.sin(Math.PI * t) - 0.004, L * 0.52 - c * (1 - t)]; });
  const long: readonly V3[] = [[-0.05 * W, y - 0.02 * W, L * 0.7], [0.05 * W, y - 0.02 * W, L * 0.7], [-0.05 * W, y - 0.12 * W, L * 0.7], [0.05 * W, y - 0.12 * W, L * 0.7]];
  for (const a of long) cast.bar([a, [a[0] * 0.2, y - 0.06 * W, -L]], [r, r * 0.7], 6);
  for (let i = 0; i < 7; i += 1) { const t = i / 7, q = long.map((a): V3 => [mix(a[0], a[0] * 0.2, t), mix(a[1], y - 0.06 * W, t), mix(a[2], -L, t)]); for (const [a, b] of [[0, 1], [1, 3], [3, 2], [2, 0]] as const) cast.bar([q[a] ?? [0, 0, 0], q[b] ?? [0, 0, 0]], [r * 0.7, r * 0.7], 5); }
  cast.box([-0.18 * W, y - 0.065 * W, -L * 0.92], [0.18 * W, y - 0.055 * W, -L * 0.66]); cast.box([-0.004, y - 0.06 * W, -L], [0.004, y + 0.1 * W, -L * 0.8]);
  cast.ball([0, y - 0.05 * W, L * 0.72], [0.045 * W, 0.045 * W, 0.03 * W], 12, 7); for (const s of [-1, 1]) { cast.stem([[0, y - 0.05 * W, L * 0.76], [s * 0.09 * W, y - 0.02 * W, L * 0.77], [s * 0.2 * W, y + 0.02 * W, L * 0.76]], [0.01 * W, 0.022 * W, 0.008 * W], 7, { flat: 0.25 }); const o: V3 = [s * 0.14 * W, y - 0.27 * W, L * 0.5]; const ring = Array.from({ length: 21 }, (_, i): V3 => [o[0], o[1] + 0.075 * W * Math.sin((i / 20) * 2 * Math.PI), o[2] + 0.075 * W * Math.cos((i / 20) * 2 * Math.PI)]); cast.bar(ring, ring.map(() => r), 6); for (let i = 0; i < 4; i += 1) { const a = (i / 4) * Math.PI; cast.bar([[o[0], o[1] - 0.075 * W * Math.sin(a), o[2] - 0.075 * W * Math.cos(a)], [o[0], o[1] + 0.075 * W * Math.sin(a), o[2] + 0.075 * W * Math.cos(a)]], [r * 0.4, r * 0.4], 4); } cast.bar([[s * 0.05 * W, y - 0.12 * W, L * 0.62], o], [r, r], 6); }
  cast.as(paintOf('iron'), () => { cast.bar([[0, 0.02, 0], [0, y - 0.05 * W, 0]], [0.012 * W, 0.01 * W], 10); board(cast, [-0.14 * W, 0, -0.14 * W], [0.14 * W, 0.022, 0.14 * W], 0.004, 0.2); });
};
/** A sledge of two runners with their cross-pieces; a shadow clock with its steps. */
const sledge: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 8, 3.5, 0.22), p = paintsOf(w, told, 'dark wood');
  cast.use(p.skin);
  for (const s of [-1, 1]) { const z = s * (D / 2 - 0.05); cast.lattice(9, 27, (i, j) => { const u = Math.max(0, Math.min(1, (j - 1) / 24)), k = Math.max(0, Math.min(1, j, 26 - j)), x = mix(-W / 2, W / 2, u), lift = H * 0.75 * Math.max(0, (u - 0.72) / 0.28) ** 2, low = lift, high = lift * 0.55 + H * 0.45 * (1 - 0.4 * Math.max(0, (u - 0.9) / 0.1)), a = (i / 8) * 2 * Math.PI; return [x, mix(low, Math.max(low + 0.02, high), 0.5 + 0.5 * k * Math.max(-1, Math.min(1, 1.35 * Math.cos(a)))), z + 0.05 * k * Math.max(-1, Math.min(1, 1.35 * Math.sin(a)))]; }, { flip: true }); }
  for (let i = 0; i < 4; i += 1) { const x = mix(-W * 0.42, W * 0.3, i / 3); board(cast, [x - 0.045, H * 0.3, -D / 2], [x + 0.045, H * 0.56, D / 2], 0.006, 0.12); }
};
const sundial: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 1.6, 0.6, 0.1), p = paintsOf(w, told, 'marble'), x = W / 2, z = D / 2, n = 6;
  cast.use(p.skin);
  board(cast, [-x, 0, -z], [x, H * 0.3, z], 0.001, 0.05); board(cast, [-x * 0.16, H * 0.3, -z], [x * 0.16, H, z], 0.001, 0.05);
  for (const s of [-1, 1]) for (let i = 0; i < n; i += 1) board(cast, [Math.min(s * x * 0.16, s * mix(x, x * 0.2, (i + 1) / (n + 1))), mix(H * 0.3, H * 0.94, i / n), -z], [Math.max(s * x * 0.16, s * mix(x, x * 0.2, (i + 1) / (n + 1))), mix(H * 0.3, H * 0.94, (i + 1) / n), z], 0.0006, 0.05);
};
/** A pagoda of many storeys, each roof turned up at its corners. */
const pagoda: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.36, 0.36, 1.2), p = paintsOf(w, told, 'ivory'), dark = shade(p.skin, 0.5), n = 7, foot = H * 0.09, rise = (H * 0.8) / n, a = Math.PI / 8, k = D / W;
  cast.use(p.skin);
  for (const [r, y] of [[0.5, 0], [0.44, 0.5]] as const) cast.put([0, foot * y, 0], [[1, 0, 0], [0, 1, 0], [0, 0, k]], 1, () => { cast.turn([[W * r, 0], [W * r, foot * 0.5, 1], [0, foot * 0.5]], 8, { from: a, to: a + 2 * Math.PI }); });
  for (let i = 0; i < n; i += 1) {
    const y = foot + rise * i, r = W * (0.3 - 0.021 * i), out = r * 1.5;
    cast.put([0, y, 0], [[1, 0, 0], [0, 1, 0], [0, 0, k]], 1, () => {
      cast.turn([[r, 0], [r, rise * 0.62, 1]], 8, { from: a, to: a + 2 * Math.PI });
      cast.turn([[out, 0.02 * rise, 1], [out, 0.06 * rise, 1], [r * 1.02, 0.06 * rise]], 8, { from: a, to: a + 2 * Math.PI });
      cast.lattice(4, 32, (s, j) => { const t = (j / 32) * 2 * Math.PI, corner = Math.max(0, Math.cos(4 * (t - a))) ** 3, e = s / 3, q = mix(out * (1.02 + 0.1 * corner), r * 0.86, e); return [q * Math.sin(t), rise * (0.62 + 0.38 * e ** 1.7 + 0.16 * corner * (1 - e) ** 2), q * Math.cos(t)]; }, { wrap: true });
      cast.as(dark, () => { for (let j = 0; j < 8; j += 2) { const t = (j / 8) * 2 * Math.PI; cast.put([r * 0.925 * Math.sin(t), rise * 0.08, r * 0.925 * Math.cos(t)], rotY((t * 180) / Math.PI), 1, () => { cast.box([-r * 0.13, 0, 0], [r * 0.13, rise * 0.42, r * 0.012], 'bd'); }); } });
    });
  }
  cast.turn([[W * 0.09, H * 0.89], [W * 0.05, H * 0.9], [W * 0.055, H * 0.925], [W * 0.02, H * 0.935], [W * 0.04, H * 0.955], [W * 0.012, H * 0.965], [0, H]], 12);
};
export const EXTRAS: Readonly<Record<string, Maker>> = { shopfront, pagoda, obelisk, plane, sledge, sundial };
