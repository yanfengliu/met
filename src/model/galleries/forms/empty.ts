/**
 * Carved French frames shown with nothing in them, each on two small feet (461351, 460701, 461066, 461358), and a marble coat of arms in a cartouche held by
 * a lion (199013): after the museum's own pictures of them. Metres. Worker-safe.
 */
import { I3, mix, rotX, rotZ, smooth } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import type { Cast, V2 } from './cast.js';
import { board } from './joint.js';
import { lit, painted } from './palette.js';
import { dims } from './seats.js';
import { paintsOf } from './work.js';
import type { Maker } from './work.js';

const TAU = 2 * Math.PI, SIDES = [-1, 1] as const;

/** Sections of a frame's rail from the opening outward: `[across, toward the front]` in shares of its width. An ogee swells beside its back edge, an ovolo beside its opening, a swept rail is hollow. */
const RAILS: Readonly<Record<'ogee' | 'swept' | 'ovolo', readonly V2[]>> = {
  ogee: [[0, 0.02], [0.05, 0.1], [0.11, 0.07], [0.3, 0.1], [0.52, 0.24], [0.72, 0.42], [0.86, 0.47], [0.95, 0.36], [1, 0.2]],
  swept: [[0, 0.02], [0.06, 0.12], [0.12, 0.08], [0.32, 0.1], [0.56, 0.2], [0.76, 0.38], [0.88, 0.5], [0.96, 0.42], [1, 0.24]],
  ovolo: [[0, 0.04], [0.06, 0.16], [0.12, 0.12], [0.24, 0.32], [0.42, 0.43], [0.62, 0.4], [0.82, 0.24], [0.93, 0.18], [1, 0.1]],
};
const along = (line: readonly V2[], t: number): V2 => { const x = Math.max(0, Math.min(1, t)) * (line.length - 1), n = Math.min(line.length - 2, Math.floor(x)), a = line[n] ?? [0, 0], b = line[n + 1] ?? a; return [mix(a[0], b[0], x - n), mix(a[1], b[1], x - n)]; };

/** A frame with nothing in it: `rail` is how wide its mouldings are, metres; leaves and strapwork run along them, a shell sits at each corner and, on a swept one, at each middle. */
const emptyframe: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 1.2, 0.26, 0.95), p = paintsOf(w, told, 'gilt'), kind = w.one(['ogee', 'swept', 'ovolo'] as const, 'ogee'), wide = w.number('rail', 0.14), sect = RAILS[kind], plain = w.has('oak'), low = 0.035, foot = p.base ?? painted('#4a3a2c', '#2a2018', 0.6), swept = kind === 'swept' ? 0.2 * wide : 0;
  const lo = { ...p.skin, hex: lit(p.skin.hex, plain ? 0.62 : 0.72), under: plain ? p.skin.under : '#6e2a18' };
  cast.put([0, low, 0], rotX(-5), 1, () => {
    const cx = 0, cy = H / 2 - low / 2, hx = W / 2, hy = (H - low) / 2;
    for (let side = 0; side < 4; side += 1) {
      const long = side % 2 === 0, half = long ? hx : hy, out = long ? hy : hx, n = Math.max(41, Math.round((half * 2) / 0.0125) | 1), leafs = Math.max(3, Math.round((half - wide) / 0.075));
      cast.put([cx, cy, 0], rotZ(side * 90), 1, () => {
        // The rail below the middle, its opening above it: rows run from the back edge up to the opening.
        const place = (i: number, j: number): readonly [x: number, z: number, s: number, l: number] => { const x = 1 - Math.max(0, Math.min(1, i)), s = Math.max(-1, Math.min(1, j)); return [x, along(sect, x)[1], s, half - wide + x * wide]; };
        // Leaves that lean over the swell, away from the middle, each parted from the next by a sharp groove; pearls beside the opening.
        const groove = (x: number, s: number, l: number): number => Math.abs(Math.sin(Math.PI * ((Math.abs(s) * l) / (half - wide)) * leafs - 1.9 * (x - 0.55))), body = (x: number): number => smooth(0.16, 0.3, x) * (1 - smooth(0.88, 0.95, x));
        const at = (i: number, j: number): V3 => {
          const [x, z, s, l] = place(i, j), mid = Math.abs(s), corner = smooth(0.62, 0.95, mid), centre = 1 - smooth(0.05, 0.22, mid), g = groove(x, s, l);
          // Swept: the outer edge bows out at the corners and the middle, and draws in between.
          const wave = swept * (1 - Math.max(corner, centre)) * smooth(0.3, 1, x), pearl = smooth(0, 0.03, x) * (1 - smooth(0.09, 0.12, x)) * Math.abs(Math.sin((Math.PI * s * l) / 0.034));
          return [s * l, -(out - wide) - x * wide + wave, z * wide + (plain ? 0 : 0.075 * wide * body(x) * g ** 0.55 + 0.028 * wide * pearl)];
        };
        const rows = 11; cast.as(p.skin, () => { cast.lattice(rows, n, (i, j) => at(i / (rows - 1), (j / (n - 1)) * 2 - 1), plain ? {} : { shade: (i, j) => { const [x, , s, l] = place(i / (rows - 1), (j / (n - 1)) * 2 - 1); return 1 - 0.5 * body(x) * (1 - Math.min(1, 2.4 * groove(x, s, l))); } }); });
        // Its back edge and its rebate, down to the wall.
        cast.as(lo, () => { cast.grid(2, n, (i, j) => { const q = at(0, (j / (n - 1)) * 2 - 1); return [q[0], q[1], mix(-0.28 * wide, q[2], i)]; }); cast.grid(2, 9, (i, j) => { const q = at(1, (j / 8) * 2 - 1); return [q[0], q[1], mix(q[2], -0.28 * wide, i)]; }); cast.grid(2, 9, (i, j) => { const a = at(i > 0.5 ? 1 : 0, (j / 8) * 2 - 1); return [a[0], a[1], -0.28 * wide]; }, { flip: true }); });
      });
    }
    // Shells with a leaf to each side at the corners, and at the middles of a swept frame.
    const shell_ = (x: number, y: number, turn: number, k: number): void => { cast.put([x, y, 0.4 * wide], rotZ(turn), k, () => {
      cast.lattice(6, 29, (i, j) => { const t = i / 5, a = mix(-1.5, 1.5, j / 28), r = 0.12 + 0.88 * t, rib = 0.5 + 0.5 * Math.cos(a * 14); return [r * 0.5 * Math.sin(a) * (1 + 0.05 * rib * t), -0.18 + r * 0.5 * Math.cos(a) * (1 + 0.05 * rib * t), 0.17 * Math.sin(Math.PI * (0.18 + 0.72 * t)) + 0.045 * rib * t]; });
      for (const s of SIDES) { cast.stem([[s * 0.1, -0.2, 0.1], [s * 0.42, -0.34, 0.12], [s * 0.74, -0.24, 0.06], [s * 0.86, -0.04, 0.02]], [0.07, 0.1, 0.07, 0.015], 7, { flat: 0.5 }, 3); cast.stem([[s * 0.16, -0.1, 0.12], [s * 0.4, -0.08, 0.13], [s * 0.6, 0.06, 0.06]], [0.05, 0.06, 0.012], 6, { flat: 0.5 }, 3); }
      cast.ball([0, -0.2, 0.12], [0.11, 0.09, 0.08], 10, 6);
    }); };
    if (!plain) cast.as(p.skin, () => {
      const inX = hx - 0.42 * wide, inY = hy - 0.42 * wide;
      for (const s of SIDES) for (const f of SIDES) shell_(s * inX, cy + f * inY, s * f > 0 ? (s > 0 ? -45 : 135) : (s > 0 ? -135 : 45), wide * 1.05);
      if (kind === 'swept') { for (const f of SIDES) shell_(0, cy + f * inY, f > 0 ? 0 : 180, wide * 0.95); for (const s of SIDES) shell_(s * inX, cy, s > 0 ? -90 : 90, wide * 0.95); }
    });
  });
  // Two blocks notched to hold it, and a strut behind.
  cast.as(foot, () => { for (const s of SIDES) { board(cast, [s * W * 0.3 - 0.03, 0, -D / 2], [s * W * 0.3 + 0.03, low, D / 2], 0.005, 0.12); board(cast, [s * W * 0.3 - 0.03, low, 0.06 * D + 0.44 * wide], [s * W * 0.3 + 0.03, low + 0.03, 0.06 * D + 0.44 * wide + 0.02], 0.003, 0.12); board(cast, [s * W * 0.3 - 0.02, low, -D * 0.4], [s * W * 0.3 + 0.02, low + 0.72 * wide, -D * 0.4 + 0.02], 0.003, 0.12); } });
};

/** A lion's mask in relief, `r` from its nose to the edge of its face: heavy brows, a broad nose, an open mouth, locks of mane in two rows about it. */
function lionmask(cast: Cast, r: number): void {
  const g = (x: number, y: number, cx: number, cy: number, sx: number, sy = sx): number => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
  const high = (x: number, y: number): number => { const e = Math.abs(x); return 0.5 * Math.sqrt(Math.max(0, 1 - 0.9 * (x * x + y * y))) + 0.36 * g(x, y, 0, -0.3, 0.34, 0.27) + 0.1 * g(e, y, 0.17, -0.3, 0.15, 0.13) + 0.17 * g(x, y, 0, -0.1, 0.15, 0.1) + 0.13 * g(x, y, 0, 0.16, 0.13, 0.3) + 0.15 * g(e, y, 0.33, 0.4, 0.2, 0.12) - 0.09 * g(x, y, 0, 0.5, 0.07, 0.2) - 0.16 * g(e, y, 0.36, 0.2, 0.15, 0.09) + 0.1 * g(e, y, 0.55, -0.14, 0.2) - 0.3 * g(x, y, 0, -0.56, 0.3, 0.075) + 0.12 * g(x, y, 0, -0.76, 0.2, 0.13); };
  cast.lattice(19, 44, (i, j) => { const t = i / 18, a = (j / 44) * TAU, x = t * Math.sin(a), y = t * Math.cos(a); return [r * x, r * y, r * high(x, y)]; }, { wrap: true });
  for (const s of SIDES) { cast.ball([s * 0.35 * r, 0.2 * r, r * (high(0.35, 0.2) + 0.02)], [0.1 * r, 0.075 * r, 0.07 * r], 9, 6); cast.stem([[s * 0.24 * r, 0.33 * r, r * (high(0.24, 0.33) + 0.01)], [s * 0.38 * r, 0.33 * r, r * (high(0.38, 0.33) + 0.02)], [s * 0.54 * r, 0.22 * r, r * (high(0.54, 0.22) + 0.01)]], [0.035 * r, 0.05 * r, 0.03 * r], 6, {}, 3); cast.ball([s * 0.74 * r, 0.74 * r, 0.3 * r], [0.2 * r, 0.24 * r, 0.12 * r], 10, 6); cast.stem([[s * 0.09 * r, -0.66 * r, r * 0.62], [s * 0.09 * r, -0.54 * r, r * 0.66]], [0.012 * r, 0.05 * r], 6); }
  for (const [n, from, to, z] of [[15, 0.86, 1.3, 0.24], [17, 1.1, 1.62, 0.08]] as const) for (let i = 0; i < n; i += 1) {
    const a = ((i + 0.5 * (n % 4 === 1 ? 1 : 0)) / n) * TAU, bend = 0.2 * (Math.sin(a) >= 0 ? 1 : -1) * (Math.cos(a) > -0.2 ? 1 : 0.5), at = (q: number, k: number, h: number): V3 => [r * q * Math.sin(a + bend * k), r * q * Math.cos(a + bend * k), r * h];
    cast.stem([at(from, 0, z + 0.06), at(mix(from, to, 0.4), 0.35, z + 0.2), at(mix(from, to, 0.75), 1, z + 0.12), at(to * 0.98, 1.7, z - 0.02)], [0.11 * r, 0.145 * r, 0.1 * r, 0.02 * r], 7, { flat: 0.75 }, 3);
  }
}

/** A coat of arms in white marble: a cartouche of rolled straps with a lion's mask and paws over it; a lily above, bends to the left below and a lion rampant to the right. */
const escutcheon: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.737, 0.149, 1.245), p = paintsOf(w, told, 'marble'), seed = told.seed;
  cast.use(p.skin);
  cast.put([0, 0, -D / 2], I3, [W / 0.737, H / 1.245, D / 0.149], () => {
    // The strapwork behind: an oval board with a scalloped, rolled edge.
    const rim = (a: number): number => 1 - 0.055 * Math.cos(4 * a) - 0.035 * Math.cos(8 * a + 0.4) + 0.02 * Math.cos(12 * a), back = (t: number, a: number): V3 => { const k = t * rim(a), roll = 0.034 * Math.exp(-(((t - 0.9) / 0.075) ** 2)); return [0.335 * k * Math.sin(a), 0.575 + 0.52 * k * Math.cos(a), 0.052 - 0.014 * t * t + roll + 0.006 * Math.sin(a * 9 + seed) * t * t]; };
    cast.lattice(11, 72, (i, j) => back(i / 10, (j / 72) * TAU), { wrap: true });
    cast.lattice(2, 72, (i, j) => { const q = back(1, (j / 72) * TAU); return [q[0], q[1], mix(q[2], 0, i)]; }, { wrap: true });
    // The shield: eared above, drawn to a point below, swelling toward the visitor.
    const edge = (a: number): V2 => { const s = Math.sin(a), c = Math.cos(a), x = 0.228 * Math.sign(s) * Math.abs(s) ** 0.72 * (c < 0 ? 1 - 0.34 * Math.abs(c) ** 2.2 : 1 + 0.06 * Math.exp(-(((c - 0.72) / 0.16) ** 2))), y = c > 0 ? 0.255 * c ** 0.62 * (1 - 0.06 * Math.exp(-((s / 0.3) ** 2))) : -0.375 * Math.abs(c) ** 0.95; return [x, 0.575 + y]; };
    const shield = (t: number, a: number, off = 0): V3 => { const [x, y] = edge(a); return [x * t, 0.56 + (y - 0.56) * t, 0.082 + 0.042 * (1 - t * t) + off]; };
    cast.lattice(9, 64, (i, j) => shield(i / 8, (j / 64) * TAU), { wrap: true }); cast.lattice(2, 64, (i, j) => { const q = shield(1, (j / 64) * TAU); return [q[0] * (1 + 0.02 * i), q[1], mix(q[2], 0.04, i)]; }, { wrap: true });
    cast.stem(Array.from({ length: 49 }, (_, i) => shield(0.985, (i / 48) * TAU, 0.004)), Array.from({ length: 49 }, () => 0.0095), 7, {}, 1);
    const on = (x: number, y: number, off = 0): V3 => { const r2 = (x / 0.23) ** 2 + ((y - 0.56) / 0.36) ** 2; return [x, y, 0.082 + 0.042 * Math.max(0, 1 - r2) + off]; };
    // The parting lines.
    for (const line of [[[-0.222, 0.645], [0, 0.645], [0.222, 0.645]], [[0, 0.645], [0, 0.42], [0, 0.215]]] as const) cast.stem(line.map(([x, y]) => on(x, y, 0.002)), line.map(() => 0.0065), 6, {}, 4);
    // The lily.
    const f = 0.73; cast.stem([on(0, f - 0.035, 0.004), on(0, f + 0.015, 0.008), on(0, f + 0.07, 0.004)], [0.009, 0.0235, 0.003], 9, { flat: 0.5 }, 4); for (const s of SIDES) cast.stem([on(s * 0.008, f - 0.02, 0.004), on(s * 0.026, f + 0.03, 0.006), on(s * 0.055, f + 0.032, 0.006), on(s * 0.063, f + 0.0, 0.003)], [0.008, 0.013, 0.0125, 0.004], 8, { flat: 0.55 }, 4); for (const s of SIDES) cast.stem([on(s * 0.004, f - 0.026, 0.003), on(s * 0.018, f - 0.05, 0.004), on(s * 0.036, f - 0.056, 0.002)], [0.007, 0.009, 0.003], 7, { flat: 0.55 }, 3);
    cast.bar([on(-0.026, f - 0.023, 0.008), on(0.026, f - 0.023, 0.008)], [0.007, 0.007], 7);
    // Bends across the left field.
    for (let i = 0; i < 4; i += 1) { const y = 0.33 + 0.092 * i, x0 = -0.2 + 0.055 * Math.max(0, 1 - i), a: V2 = [Math.max(x0, -0.212 + 0.03 * Math.max(0, 2 - i)), y + 0.05], b: V2 = [-0.014, y - 0.065 + 0.03 * Math.max(0, i - 2)]; if (a[1] < 0.63) cast.stem([on(a[0], a[1], 0.002), on((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.002), on(b[0], b[1], 0.002)], [0.0155, 0.0165, 0.0155], 6, { flat: 0.42 }, 3); }
    // The lion rears toward the left.
    cast.put(on(0.104, 0.445, 0.002), I3, [1, 1, 0.5], () => {
      const limb = (line: readonly V2[], r: readonly number[]): void => { cast.stem(line.map(([x, y]): V3 => [x, y, 0]), r, 9, {}, 4); };
      limb([[0.05, -0.1], [0.046, -0.05], [0.022, 0.01], [-0.004, 0.07], [-0.012, 0.11]], [0.034, 0.045, 0.034, 0.045, 0.036]);
      cast.ball([-0.012, 0.122, 0.004], [0.044, 0.05, 0.04], 13, 8); cast.ball([-0.034, 0.142, 0.018], [0.029, 0.026, 0.034], 12, 8); limb([[-0.045, 0.138], [-0.069, 0.128]], [0.02, 0.0135]); cast.ball([-0.024, 0.175, 0.016], [0.01, 0.012, 0.01], 7, 5);
      for (let i = 0; i < 8; i += 1) { const a = mix(0.35, 3.5, i / 7); cast.stem([[-0.01 + 0.036 * Math.sin(a), 0.122 + 0.042 * Math.cos(a), 0.024], [-0.008 + 0.062 * Math.sin(a), 0.112 + 0.06 * Math.cos(a), 0.008]], [0.0145, 0.004], 6); }
      limb([[-0.018, 0.092], [-0.058, 0.1], [-0.08, 0.128], [-0.092, 0.152]], [0.023, 0.0165, 0.0125, 0.0145]); limb([[-0.012, 0.052], [-0.058, 0.04], [-0.086, 0.056], [-0.1, 0.08]], [0.024, 0.0165, 0.0125, 0.0145]);
      limb([[0.036, -0.075], [-0.012, -0.088], [-0.018, -0.13], [-0.05, -0.142]], [0.036, 0.024, 0.0135, 0.0125]); limb([[0.056, -0.095], [0.062, -0.14], [0.036, -0.172], [0.0, -0.19]], [0.034, 0.022, 0.0135, 0.0125]);
      for (const [x, y] of [[-0.094, 0.156], [-0.103, 0.084], [-0.054, -0.142], [-0.004, -0.191]] as const) for (const q of [-1, 0, 1]) cast.stem([[x, y, 0.004], [x - 0.017, y + 0.01 * q, 0]], [0.0075, 0.002], 5);
      limb([[0.076, -0.08], [0.1, -0.05], [0.084, 0.0], [0.104, 0.05], [0.082, 0.092]], [0.011, 0.0095, 0.009, 0.01, 0.017]);
    });
    // Straps that roll forward at the four corners and at the foot.
    const roll = (x: number, y: number, r: number, turn: number, k: 1 | -1): void => { cast.put([x, y, 0.074], rotZ(turn), 1, () => { cast.stem(Array.from({ length: 17 }, (_, i): V3 => { const t = i / 16, a = k * t * 7.6, q = r * (1 - 0.74 * t); return [q * Math.sin(a), q * Math.cos(a), 0.012 * t]; }), Array.from({ length: 17 }, (_, i) => mix(0.018, 0.012, i / 16)), 7, { flat: 1.5 }, 1); cast.ball([0, 0, 0.014], [r * 0.3, r * 0.3, 0.02], 9, 6); }); };
    for (const s of SIDES) { roll(s * 0.285, 0.965, 0.058, s * 40, s > 0 ? 1 : -1); roll(s * 0.31, 0.72, 0.05, s * 100, s > 0 ? -1 : 1); roll(s * 0.285, 0.39, 0.058, s * 130, s > 0 ? 1 : -1); roll(s * 0.12, 0.12, 0.062, s * 170, s > 0 ? -1 : 1); }
    // The lion's skin over it: the mask at the top in its mane, a paw hanging at each side.
    cast.put([0, 1.095, 0.05], I3, 1, () => { lionmask(cast, 0.108); });
    for (const s of SIDES) { cast.stem([[s * 0.09, 1.075, 0.06], [s * 0.18, 1.07, 0.078], [s * 0.262, 1.085, 0.072], [s * 0.318, 1.02, 0.07], [s * 0.325, 0.93, 0.07], [s * 0.318, 0.87, 0.075]], [0.026, 0.038, 0.034, 0.03, 0.026, 0.03], 9, { flat: 0.7 }, 4); for (const q of [-1, 0, 1]) cast.stem([[s * 0.318 + 0.016 * q, 0.87, 0.08], [s * 0.318 + 0.02 * q, 0.84, 0.095], [s * 0.318 + 0.021 * q, 0.822, 0.08]], [0.011, 0.012, 0.004], 7, {}, 3); }
  });
};

export const EMPTY: Readonly<Record<string, Maker>> = { emptyframe, escutcheon };
