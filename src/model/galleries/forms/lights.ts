/** What gives light and warmth: chandeliers, sconces, candlesticks, candelabra, lamps, lanterns, andirons, fire screens and stoves. Metres. Worker-safe. */
import { I3, mix, rotX, rotY } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { Brush, flat, vine } from './brush.js';
import { round3 } from './cases.js';
import type { Cast, Paint } from './cast.js';
import { board, leg, scroll, turned } from './joint.js';
import { lit, painted, paintOf } from './palette.js';
import { dims } from './seats.js';
import { paintsOf } from './work.js';
import type { Maker } from './work.js';

const WAX = painted('#efe6cf', '#cbbb94', 0.5), GLASS = painted('#dfe9ea', '#a9bcc0', 0.06), WICK = painted('#2a2420', '#1a1512', 0.9);
/** A candle in its cup and pan. */
const candle = (cast: Cast, o: V3, r: number, metal: Paint, lit = true): void => {
  cast.put(o, I3, 1, () => {
    cast.as(metal, () => { cast.turn([[r * 0.5, 0], [r * 2.3, r * 0.5], [r * 2.4, r * 0.9, 1], [r * 0.9, r * 0.9], [r * 1.2, r * 1.6], [r * 1.35, r * 3, 1], [r * 0.8, r * 3]], 10); });
    if (lit) { cast.as(WAX, () => { cast.turn([[r * 0.8, r * 2.6], [r * 0.76, r * 13, 1], [0, r * 13.3]], 8); }); cast.as(WICK, () => { cast.bar([[0, r * 13.2, 0], [0, r * 14.2, 0]], [r * 0.12, r * 0.08], 4); }); }
  });
};
const drops = (cast: Cast, a: V3, b: V3, sag: number, n: number, r: number, glass: Paint): void => { cast.as(glass, () => { for (let i = 0; i <= n; i += 1) { const t = i / n; cast.ball([mix(a[0], b[0], t), mix(a[1], b[1], t) - sag * 4 * t * (1 - t), mix(a[2], b[2], t)], [r, r * 1.25, r], 5, 4); } }); };

/** A chandelier hangs from its own top, `h` below the ceiling's hook. */
const chandelier: Maker = (cast, w, told) => {
  const [W, H] = dims(told, 0.95, 0.95, 1.1), p = paintsOf(w, told, 'gilt'), glass = w.has('glass'), n = w.number('arms', 8), R = W / 2, r = Math.min(0.022, 0.018 * W + 0.004), low = 0.12 * H;
  cast.use(glass ? (p.cloth ?? GLASS) : p.skin);
  // The stem with its balls and dishes, then the chain or rod.
  turned(cast, [0, 0, 0], [[0, 0], [0.018 * W, 0.02 * H], [0.03 * W, 0.045 * H], [0.012 * W, 0.075 * H], [0.07 * W, 0.12 * H], [0.09 * W, 0.17 * H], [0.03 * W, 0.24 * H, 1], [0.02 * W, 0.3 * H], [0.06 * W, 0.37 * H], [0.055 * W, 0.42 * H], [0.018 * W, 0.47 * H, 1], [0.018 * W, 0.6 * H], [0.04 * W, 0.66 * H], [0.03 * W, 0.7 * H], [0.01 * W, 0.74 * H], [0.008 * W, H]], 14);
  for (let i = 0; i < n; i += 1) cast.put([0, 0, 0], rotY((i / n) * 360 + 180 / n), 1, () => {
    const k = n > 12 && i % 2 ? 0.72 : 1, up = k < 1 ? 0.2 * H : 0, z = R * 0.92 * k;
    cast.stem([[0, low + up + 0.06 * H, 0.05 * W], [0, low + up - 0.03 * H, z * 0.45], [0, low + up - 0.02 * H, z * 0.82], [0, low + up + 0.09 * H, z], [0, low + up + 0.13 * H, z * 0.98]], [r, r * 1.1, r, r * 0.9, r], 6, { front: [1, 0, 0] }, 3);
    if (!glass) scroll(cast, [0, low + up + 0.18 * H, 0.03 * W], [0, low + up, z * 0.5], r * 0.6, -0.2, [1, 0, 0]);
    candle(cast, [0, low + up + 0.13 * H, z * 0.98], r * 0.75, glass ? GLASS : p.skin);
    if (glass) { drops(cast, [0, 0.64 * H, 0.03 * W], [0, low + up + 0.13 * H, z * 0.95], 0.06 * H, 9, r * 0.62, GLASS); cast.as(GLASS, () => { cast.stem([[0, low + up + 0.11 * H, z * 0.98], [0, low + up + 0.06 * H, z], [0, low + up + 0.02 * H, z]], [r * 0.2, r * 0.7, r * 0.1], 5); }); }
  });
  if (glass) for (let i = 0; i < n; i += 1) { const at = (q: number): V3 => { const a = ((q + 0.5) / n) * 2 * Math.PI; return [R * 0.86 * Math.sin(a), low + 0.13 * H, R * 0.86 * Math.cos(a)]; }; drops(cast, at(i), at(i + 1), 0.07 * H, 6, r * 0.55, GLASS); }
};

const sconce: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.55, 0.3, 0.5), p = paintsOf(w, told, 'gilt'), n = w.number('arms', 2), z = -D / 2, r = 0.022 * W + 0.003;
  cast.use(p.skin);
  // A leafy back plate, a mask or a bow at its top.
  cast.stem([[0, 0, z + 0.01], [0, H * 0.22, z + 0.02], [0, H * 0.5, z + 0.03], [0, H * 0.78, z + 0.02], [0, H, z + 0.01]], [W * 0.03, W * 0.11, W * 0.08, W * 0.12, W * 0.02], 9, { flat: 0.24 }, 3);
  for (const s of [-1, 1]) { scroll(cast, [s * W * 0.05, H * 0.1, z + 0.03], [s * W * 0.13, H * 0.48, z + 0.03], r * 0.9, 0.24 * s); scroll(cast, [s * W * 0.05, H * 0.55, z + 0.03], [s * W * 0.12, H * 0.94, z + 0.03], r * 0.9, -0.24 * s); }
  cast.ball([0, H * 0.8, z + 0.045], [W * 0.05, W * 0.06, 0.02], 10, 6);
  for (let i = 0; i < n; i += 1) { const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, x = u * W * 0.4, f = z + D * (0.7 + 0.24 * (1 - Math.abs(u))); cast.stem([[0, H * 0.3, z + 0.03], [x * 0.5, H * 0.14, mix(z, f, 0.6)], [x, H * 0.24, f], [x, H * 0.38, f]], [r, r * 1.15, r, r], 7, {}, 4); candle(cast, [x, H * 0.38, f], r * 0.9, p.skin); }
};

const candlestick: Maker = (cast, w, told) => {
  const [W, H] = dims(told, 0.45, 0.45, 0.3), p = paintsOf(w, told, 'silver'), n = w.number('arms', 0), R = Math.min(W, H * 0.8) * (n ? 0.26 : 0.5), top = n ? H * 0.72 : w.has('bare') ? H : H * 0.72, r = Math.max(0.006, 0.03 * H);
  cast.use(p.skin);
  if (w.has('drum')) {
    // The wide hollow foot of an inlaid candlestick, its socket gone: writing and roundels in silver between plaited bands.
    const x = W / 2, silver = painted('#c9c8bd', '#77756a', 0.4), black = painted('#2f2a20', '#1b1811', 0.6), r = (v: number): number => x * mix(0.93, 0.6, v ** 0.8);
    turned(cast, [0, 0, 0], [[x * 0.97, 0], [x, H * 0.04, 1], [x * 0.99, H * 0.09, 1], [x * 0.95, H * 0.12], ...[0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => [r(v), H * mix(0.13, 0.7, v)] as const), [x * 0.66, H * 0.73, 1], [x * 0.68, H * 0.78, 1], [x * 0.64, H * 0.81], [x * 0.68, H * 0.86], [x * 0.68, H * 0.96, 1], [x * 0.62, H, 1], [x * 0.4, H * 0.93], [x * 0.3, H * 0.95, 1], [x * 0.27, H * 0.95, 1], [x * 0.26, H * 0.8], [0, H * 0.8]], 48);
    const wall = new Brush(cast, { at: (u, v, lift) => { const a = (u - 0.5) * 2 * Math.PI, q = r(v) + lift; return [q * Math.sin(a), H * mix(0.13, 0.7, v), q * Math.cos(a)]; }, round: (v) => (2 * Math.PI * r(v)) / (0.57 * H) }, 0.0009);
    wall.ring(silver, 0.03, 0.05, 48).ring(silver, 0.95, 0.97, 48).row(silver, 'leaf', 0.06, 0.13, 40).row(silver, 'leaf', 0.87, 0.94, 40);
    for (let i = 0; i < 4; i += 1) { const u = i / 4 + 0.0001, k = wall.wall.round(0.5); wall.bare().blot(black, u, 0.5, () => 0.33, 28).over().blot(silver, u, 0.5, () => 0.31, 28).over().blot(black, u, 0.5, () => 0.285, 28).over(); for (let q = 0; q < 12; q += 1) { const a = (q / 12) * 2 * Math.PI; wall.leaf(silver, u + (0.16 * Math.cos(a)) / k, 0.5 + 0.16 * Math.sin(a), Math.PI / 2 - a, 0.13, 0.05); } wall.blot(p.skin, u, 0.5, (a) => 0.09 * (1 + 0.2 * Math.cos(6 * a)), 24); }
    // Tall letters: uprights with their feet joined, some with a stroke across.
    for (let i = 0; i < 4; i += 1) for (let q = 0; q < 9; q += 1) { const u = i / 4 + 0.075 + q * 0.0125, tall = [0.8, 0.8, 0.45, 0.8, 0.34, 0.8, 0.8, 0.5, 0.8][q] ?? 0.8; wall.bare().stroke(silver, [[u, 0.2], [u + 0.0012, tall]], [0.05, 0.035]); if (q % 3 === 1) wall.curve(silver, [[u - 0.006, 0.36], [u + 0.012, 0.44], [u + 0.016, 0.26]], 0.03, 3); if (q < 8) wall.stroke(silver, [[u, 0.21], [u + 0.0125, 0.21]], 0.035); }
    return;
  }
  if (w.has('square')) board(cast, [-R * 0.8, 0, -R * 0.8], [R * 0.8, H * 0.05, R * 0.8], 0.004, 0.2);
  const foot = w.has('tripod');
  if (foot) for (const a of [0, 120, 240]) cast.put([0, 0, 0], rotY(a), 1, () => { leg(cast, 'ball', 0, R * 0.55, H * 0.16, R * 0.16, 0); });
  turned(cast, [0, foot ? H * 0.12 : w.has('square') ? H * 0.05 : 0, 0], [[R, 0], [R * 0.98, H * 0.02, 1], [R * 0.6, H * 0.05], [R * 0.34, H * 0.09, 1], [R * 0.44, H * 0.13], [R * 0.2, H * 0.19], [R * 0.42, H * 0.3], [R * 0.3, H * 0.42], [R * 0.17, H * 0.52, 1], [R * 0.36, H * 0.56], [R * 0.2, H * 0.6], [R * 0.3, top - (foot ? H * 0.12 : 0) - 0.02 * H, 1], [R * 0.3, top - (foot ? H * 0.12 : 0), 1], [0, top - (foot ? H * 0.12 : 0) + 0.001]], 18);
  if (n) { for (let i = 0; i < n; i += 1) cast.put([0, 0, 0], rotY((i / n) * 360 + 90), 1, () => { const z = W * 0.44; cast.stem([[0, H * 0.6, 0], [0, H * 0.52, z * 0.5], [0, H * 0.56, z * 0.92], [0, H * 0.68, z]], [r * 0.6, r * 0.75, r * 0.6, r * 0.6], 7, { front: [1, 0, 0] }, 4); candle(cast, [0, H * 0.68, z], r * 0.55, p.skin); }); candle(cast, [0, top, 0], r * 0.55, p.skin); } else if (!w.has('bare')) candle(cast, [0, top, 0], (H - top) / 14.4, p.skin);
};

/** A pair of fire dogs reads by the front one: a gilt upright on arched feet, its iron bar behind. */
const andiron: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.55, 0.9, 0.5), p = paintsOf(w, told, 'brass');
  cast.use(p.skin);
  for (const s of [-1, 1]) cast.stem([[0, H * 0.26, D * 0.4], [s * W * 0.2, H * 0.2, D * 0.41], [s * W * 0.36, H * 0.06, D * 0.44], [s * W * 0.44, 0.012, D * 0.47]], [W * 0.06, W * 0.075, W * 0.05, W * 0.065], 8);
  if (w.has('figure')) { cast.stem([[0, H * 0.24, D * 0.4], [0, H * 0.4, D * 0.4], [0, H * 0.7, D * 0.4], [0, H * 0.8, D * 0.4]], [W * 0.1, W * 0.13, W * 0.15, W * 0.06], 10); cast.ball([0, H * 0.88, D * 0.4], [W * 0.1, H * 0.08, W * 0.1], 12, 8); for (const s of [-1, 1]) cast.stem([[s * W * 0.14, H * 0.73, D * 0.4], [s * W * 0.24, H * 0.6, D * 0.42], [s * W * 0.13, H * 0.5, D * 0.48]], [W * 0.05, W * 0.045, W * 0.035], 7); }
  else turned(cast, [0, H * 0.22, D * 0.4], [[W * 0.12, 0], [W * 0.12, H * 0.03, 1], [W * 0.05, H * 0.06], [W * 0.13, H * 0.14], [W * 0.14, H * 0.2], [W * 0.05, H * 0.28, 1], [W * 0.06, H * 0.42], [W * 0.05, H * 0.5], [W * 0.11, H * 0.53, 1], [W * 0.04, H * 0.56], [W * 0.13, H * 0.64], [W * 0.11, H * 0.7], [W * 0.03, H * 0.74], [0, H * 0.78]], 14);
  cast.as(paintOf('iron', undefined, told.seed), () => { board(cast, [-0.012, H * 0.2, -D / 2], [0.012, H * 0.25, D * 0.38], 0.002, 0.3); board(cast, [-0.012, 0, -D / 2], [0.012, H * 0.22, -D / 2 + 0.024], 0.002, 0.3); });
};

/** Lamps of clay and bronze, mosque lamps' bodies are vessels; hanging lanterns; a table lamp with a leaded shade. */
const lamp: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, w.has('leaded') ? 0.62 : 1.1, w.has('leaded') ? 0.62 : 1.6, 0.3), p = paintsOf(w, told, 'bronze');
  cast.use(p.skin);
  if (w.has('leaded')) {
    turned(cast, [0, 0, 0], [[W * 0.24, 0], [W * 0.22, H * 0.03], [W * 0.09, H * 0.07], [W * 0.05, H * 0.2], [W * 0.075, H * 0.34], [W * 0.035, H * 0.44], [W * 0.03, H * 0.62]], 16);
    const hues = ['#d8a04a', '#c8583a', '#7fa05a', '#e2c878', '#5f8f78'], n = 28, m = 7, at = (i: number, j: number): V3 => { const t = i / m, r = W * 0.5 * Math.sqrt(1 - t * t * 0.97), a = (j / n) * 2 * Math.PI; return [r * Math.sin(a), H * (0.55 + 0.4 * t), r * Math.cos(a)]; };
    cast.as(painted('#4a4030', '#2a2418', 0.5), () => { cast.lattice(m + 1, n, at, { wrap: true }); cast.lattice(m + 1, n, at, { wrap: true, flip: true }); });
    for (let i = 0; i < m; i += 1) for (let j = 0; j < n; j += 1) { const e = 0.08, q = (a: number, b: number): V3 => { const [x, y, z] = at(i + a, j + b); return [x * 1.006, y, z * 1.006]; }; cast.as(painted(hues[i < 1 ? 4 : (i * 2 + Math.round(j / 3.5) + (j % 7 < 3 ? 1 : 0) + told.seed) % 5] ?? '#d8a04a', '#8a5a2a', 0.2), () => { cast.grid(2, 2, (a, b) => q(mix(e, 1 - e, a), mix(e, 1 - e, b))); }); }
    cast.as(p.skin, () => { turned(cast, [0, H * 0.94, 0], [[W * 0.09, 0], [W * 0.08, H * 0.02], [W * 0.02, H * 0.03], [0, H * 0.06]], 12); });
    return;
  }
  if (w.has('lantern')) {
    const n = w.has('round') ? 12 : 6, R = Math.min(W, D) / 2;
    turned(cast, [0, 0, 0], [[R * 0.7, 0], [R, H * 0.05, 1], [R, H * 0.1, 1], [R * 0.86, H * 0.1]], n); turned(cast, [0, H * 0.68, 0], [[R * 0.86, 0], [R, 0, 1], [R * 1.04, H * 0.03, 1], [R * 0.5, H * 0.16], [R * 0.16, H * 0.2, 1], [R * 0.2, H * 0.24], [0, H * 0.28]], n);
    for (let i = 0; i < n; i += 1) { const a = ((i + 0.5) / n) * 2 * Math.PI; cast.bar([[R * 0.93 * Math.sin(a), H * 0.1, R * 0.93 * Math.cos(a)], [R * 0.93 * Math.sin(a), H * 0.69, R * 0.93 * Math.cos(a)]], [R * 0.05, R * 0.05], 5); }
    cast.as(p.cloth ?? painted('#e9d9ae', '#b8a070', 0.3), () => { cast.turn([[R * 0.88, H * 0.1], [R * 0.88, H * 0.68]], n); });
    cast.stem([[0, H * 0.95, 0], [R * 0.16, H * 0.97, 0], [0, H, 0], [-R * 0.16, H * 0.97, 0], [0, H * 0.95, 0]], [0.004, 0.004, 0.004, 0.004, 0.004], 5);
    return;
  }
  // An oil lamp: a flat body, its nozzle to the front, a loop behind.
  cast.put([0, 0, -D * 0.08], I3, [W * 0.5, H, D * 0.38], () => { cast.turn([[0.5, 0], [0.55, 0.08, 1], [0.95, 0.4], [1, 0.55], [0.82, 0.74], [0.5, 0.8, 1], [0.46, 0.7], [0.14, 0.7, 1], [0.12, 0.6], [0, 0.6]], 24); });
  cast.stem([[0, H * 0.42, D * 0.2], [0, H * 0.46, D * 0.4], [0, H * 0.6, D * 0.5]], [W * 0.26, W * 0.19, W * 0.17], 10, { flat: 0.7 });
  cast.as(WICK, () => { cast.put([0, H * 0.72, D * 0.45], I3, [W * 0.1, 0.004, W * 0.1], () => { cast.turn([[1, 0], [0.8, 1], [0, 1]], 9); }); });
  cast.stem([[0, H * 0.4, -D * 0.4], [0, H * 0.7, -D * 0.52], [0, H * 0.98, -D * 0.44], [0, H * 0.8, -D * 0.3]], [W * 0.06, W * 0.06, W * 0.055, W * 0.05], 7, { front: [1, 0, 0] });
};

const firescreen: Maker = (cast, w, told) => {
  const [W, H] = dims(told, 0.66, 0.35, 1.1), p = paintsOf(w, told, 'gilt'), field = p.cloth ?? painted('#b9a27a', '#7a6a4a', 0.9), e = 0.035;
  cast.use(p.skin);
  for (const s of [-1, 1]) { cast.stem([[s * W * 0.47, 0.08, 0], [s * W * 0.48, H * 0.5, 0], [s * W * 0.45, H * 0.92, 0]], [0.02, 0.018, 0.015], 8); for (const f of [-1, 1]) cast.stem([[s * W * 0.47, 0.12, 0], [s * W * 0.47, 0.08, f * 0.1], [s * W * 0.47, 0.012, f * 0.17]], [0.02, 0.016, 0.018], 7); }
  board(cast, [-W * 0.46, 0.12, -0.012], [W * 0.46, 0.17, 0.012], 0.006, 0.2);
  cast.stem([[-W * 0.45, H * 0.92, 0], [-W * 0.24, H * 0.96, 0], [0, H * 0.985, 0], [W * 0.24, H * 0.96, 0], [W * 0.45, H * 0.92, 0]], [0.015, 0.018, 0.026, 0.018, 0.015], 8);
  cast.as(field, () => { cast.grid(3, 3, (i, j) => [mix(-W * 0.45, W * 0.45, j / 2), mix(0.17, H * 0.93, i / 2), 0.005]); cast.grid(2, 2, (i, j) => [mix(W * 0.45, -W * 0.45, j), mix(0.17, H * 0.93, i), -0.005]); });
  const b = new Brush(cast, flat(W * 0.9 - 2 * e, H * 0.76 - 2 * e, 0.17 + e, 0.005), 0.0012); b.flower(painted('#b8483a'), painted('#e0b84a'), painted('#5a7a4a'), 0.5, 0.62, 0.11, 0.2).flower(painted('#d8a0a0'), painted('#e0b84a'), painted('#5a7a4a'), 0.32, 0.5, 0.08, -0.5).flower(painted('#7a6aa8'), painted('#e0b84a'), painted('#5a7a4a'), 0.68, 0.5, 0.08, 0.6); vine(b, painted('#5a7a4a'), painted('#5a7a4a'), 0.03, 0.14, 3, told.seed); vine(b, painted('#5a7a4a'), painted('#5a7a4a'), 0.86, 0.97, 3, told.seed + 1);
};

/** A tiled or iron stove in tiers. */
const stove: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.42, 0.34, 2.2), p = paintsOf(w, told, 'glaze'), tiers = w.has('iron') ? 1 : 2;
  cast.use(p.skin);
  for (const s of [-1, 1]) for (const f of [-1, 1]) leg(cast, 'ball', s * W * 0.4, f * D * 0.38, H * 0.09, 0.035, s * f * 45);
  let y = H * 0.08;
  for (let t = 0; t < tiers; t += 1) { const k = 1 - 0.16 * t, h = (H * 0.84) / tiers; board(cast, [-W * k / 2, y, -D * k / 2], [W * k / 2, y + h * 0.94, D * k / 2], 0.01, 0.2); round3(cast, [[0, 0], [0.03, 0.01], [0.035, 0.04], [0, 0.06]], W * k, D * k, y + h * 0.9); const nx = Math.max(2, Math.round((W * k) / 0.22)), ny = Math.max(2, Math.round(h / 0.22)); for (let i = 0; i < ny; i += 1) for (let j = 0; j < nx; j += 1) { const x0 = mix(-W * k / 2, W * k / 2, j / nx) + 0.008, x1 = mix(-W * k / 2, W * k / 2, (j + 1) / nx) - 0.008, y0 = y + (h * 0.88 * i) / ny + 0.008, y1 = y + (h * 0.88 * (i + 1)) / ny - 0.008; board(cast, [x0, y0, D * k / 2], [x1, y1, D * k / 2 + 0.01], 0.008, 0.2); const b = new Brush(cast, flat(x1 - x0, y1 - y0, y0, D * k / 2 + 0.01), 0.002), ink = p.cloth ?? { ...p.skin, hex: lit(p.skin.hex, 0.6) }; cast.put([(x0 + x1) / 2, 0, 0], I3, 1, () => { b.flower(ink, p.gilt ?? ink, ink, 0.5, 0.62, 0.17, (i + j) % 2 ? 0.4 : -0.4); }); } y += h; }
  turned(cast, [0, y, 0], [[W * 0.3, 0], [W * 0.28, H * 0.02], [W * 0.1, H * 0.035], [W * 0.13, H * 0.06], [W * 0.04, H * 0.075], [0, H * 0.09]], 14);
};

/** Censers that hang or stand with chains; bellows; warming pans fall to the vessels. */
export const LIGHTS: Readonly<Record<string, Maker>> = { chandelier, sconce, candlestick, andiron, lamp, firescreen, stove };
export const laid = (cast: Cast, o: V3, build: () => void): void => { cast.put(o, rotX(-90), 1, build); };
