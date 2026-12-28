/**
 * Works that stand alone in a room's middle and are like nothing else on view: the gilt model of Solomon's temple, Todini's golden harpsichord on its tritons,
 * the round table of Bartolini, the cornice block with Thoth, a reed screen, a garland of flowers. Drawn after The Met's own pictures of them
 * (docs/research/interior-images.md #220). Metres. Worker-safe.
 */
import { I3, mix, noise, rotY } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { Brush, flat, vine } from './brush.js';
import { Cast, type Paint, type V2 } from './cast.js';
import { board, turned } from './joint.js';
import { lit, painted } from './palette.js';
import { dims } from './seats.js';
import { inner, paintsOf } from './work.js';
import type { Maker } from './work.js';

const TAU = 2 * Math.PI, toned = (p: Paint, k: number): Paint => ({ ...p, hex: lit(p.hex, k) });

/** The temple of the model of 1883: a hall under a dome between two rows of columns, and before it the court with the altar and its ramps. */
const temple: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 1.8, 1.75, 0.66), p = paintsOf(w, told, 'gilt'), x = W / 2, z = D / 2, floor = 0.1 * H, red = painted('#9a3f26', '#5c2417', 0.5), pale = painted('#efe4c0', '#b99d58', 0.4), dark = toned(p.skin, 0.42);
  cast.as(pale, () => { board(cast, [-x, 0, -z], [x, floor * 0.5, z], 0.004, 0.3); }); cast.as(red, () => { cast.box([-x * 0.965, floor * 0.5, -z * 0.965], [x * 0.965, floor * 0.72, z * 0.965], 'd'); });
  cast.use(p.skin); cast.as(pale, () => { cast.box([-x * 0.92, floor * 0.72, -z * 0.92], [x * 0.92, floor * 0.8, z * 0.92], 'd'); });
  // The wall round the court, with a gate on each side.
  for (const s of [-1, 1]) for (const [a, b] of [[-0.92, -0.1], [0.1, 0.92]] as const) cast.box([s > 0 ? x * 0.89 : -x * 0.92, floor * 0.8, z * a], [s > 0 ? x * 0.92 : -x * 0.89, floor * 1.25, z * b], 'd');
  for (const [a, b] of [[-0.92, -0.14], [0.14, 0.92]] as const) cast.box([x * a, floor * 0.8, z * 0.89], [x * b, floor * 1.25, z * 0.92], 'd');
  for (const [a, b] of [[-0.14, 0.92], [0.14, 0.92], [-0.92, 0.1], [-0.92, -0.1], [0.92, 0.1], [0.92, -0.1]] as const) cast.box([x * a - 0.012 * W, floor * 0.8, z * b - 0.012 * W], [x * a + 0.012 * W, floor * 1.6, z * b + 0.012 * W], 'd');
  const post = (px: number, pz: number, y0: number, y1: number, r: number): void => { const h = y1 - y0; turned(cast, [px, y0, pz], [[r * 1.4, 0], [r * 1.4, h * 0.06, 1], [r, h * 0.1], [r * 0.86, h * 0.84, 1], [r * 1.25, h * 0.92], [r * 1.5, h, 1]], 8); };
  // Two rows of columns a side, under their beams.
  const back = -z * 0.84, front = z * 0.04, high = floor * 0.8 + H * 0.24, r = 0.0125 * W;
  for (const s of [-1, 1]) {
    const n = 8; for (let i = 0; i < n; i += 1) post(s * x * 0.8, mix(back, front, i / (n - 1)), floor * 0.8, high, r);
    cast.box([Math.min(s * x * 0.5, s * x * 0.85), high, back - 0.02 * W], [Math.max(s * x * 0.5, s * x * 0.85), high + H * 0.05, front + 0.02 * W]); cast.box([Math.min(s * x * 0.5, s * x * 0.87), high + H * 0.05, back - 0.026 * W], [Math.max(s * x * 0.5, s * x * 0.87), high + H * 0.066, front + 0.026 * W]);
  }
  // The hall in two steps, its pilasters, the drum and the dome with a crown of ribs.
  const step = (k: number, y0: number, y1: number, za: number, zb: number): void => { board(cast, [-x * k, y0, za], [x * k, y1, zb], 0.004, 0.3); board(cast, [-x * k * 1.04, y1 - H * 0.03, za - 0.012 * W], [x * k * 1.04, y1, zb + 0.012 * W], 0.003, 0.3); const n = 6; for (let i = 0; i <= n; i += 1) { const q = mix(-x * k * 0.97, x * k * 0.97, i / n); cast.box([q - r, y0, zb], [q + r, y1 - H * 0.03, zb + r], 'bd'); } for (const s of [-1, 1]) for (let i = 0; i <= n; i += 1) { const q = mix(za, zb, i / n); cast.box([Math.min(s * x * k, s * (x * k + r)), y0, q - r], [Math.max(s * x * k, s * (x * k + r)), y1 - H * 0.03, q + r], 'd'); } };
  step(0.56, floor * 0.8, H * 0.46, back, front - 0.06 * D); step(0.44, H * 0.46, H * 0.6, back + 0.05 * D, front - 0.13 * D);
  const mid = (back + front) / 2 - 0.03 * D, R = Math.min(0.42 * x, 0.36 * (front - back));
  cast.put([0, 0, mid], I3, 1, () => { cast.turn([[R * 1.06, H * 0.6], [R * 1.06, H * 0.64, 1], [R, H * 0.65], [R, H * 0.7, 1], [R * 1.05, H * 0.71], [R * 1.05, H * 0.725, 1], ...Array.from({ length: 9 }, (_, i): V2 => { const a = (i / 8) * Math.PI * 0.5; return [R * Math.cos(a), H * 0.725 + H * 0.25 * Math.sin(a)]; })], 36); for (let i = 0; i < 16; i += 1) cast.put([0, H * 0.725, 0], rotY(i * 22.5), 1, () => { cast.bar(Array.from({ length: 7 }, (_, q): V3 => { const a = (q / 6) * 1.45; return [0, H * 0.25 * Math.sin(a) + 0.002, R * Math.cos(a)]; }), Array.from({ length: 7 }, () => 0.006 * W), 4); }); turned(cast, [0, H * 0.965, 0], [[0.02 * W, 0], [0.012 * W, 0.012 * H], [0.014 * W, 0.022 * H], [0, 0.035 * H]], 10); });
  // The porch: a half round of columns under a small dome, steps before it, the door.
  const pz = front - 0.06 * D, pr = 0.19 * W; for (let i = 0; i < 6; i += 1) { const a = mix(-1.25, 1.25, i / 5); post(pr * Math.sin(a), pz + pr * 0.62 * Math.cos(a), floor * 1.3, H * 0.36, r * 1.1); }
  cast.put([0, 0, pz], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [1, 1, 0.64], () => { cast.turn([[pr * 1.12, H * 0.36], [pr * 1.12, H * 0.41, 1], [pr * 0.9, H * 0.42], [pr * 0.84, H * 0.47], [pr * 0.6, H * 0.53], [0, H * 0.56]], 24, { from: -Math.PI / 2, to: Math.PI / 2 }); for (let i = 0; i < 3; i += 1) cast.turn([[pr * (1.5 - 0.14 * i), floor * (0.8 + 0.17 * i)], [pr * (1.5 - 0.14 * i), floor * (0.97 + 0.17 * i), 1], [0, floor * (0.97 + 0.17 * i)]], 24, { from: -Math.PI / 2, to: Math.PI / 2 }); });
  cast.as(dark, () => { cast.box([-0.045 * W, floor * 1.3, pz - 0.002], [0.045 * W, H * 0.31, pz + 0.006], 'bd'); for (const s of [-1, 1]) for (let i = 0; i < 3; i += 1) { const q = s * x * (0.26 + 0.1 * i); cast.box([q - 0.012 * W, H * 0.2, pz], [q + 0.012 * W, H * 0.34, pz + 0.004], 'bd'); } });
  // The altar between its two ramps, the great basin and the tables.
  const az = z * 0.52, ay = floor * 0.8; cast.box([-0.09 * W, ay, az - 0.07 * D], [0.09 * W, ay + H * 0.13, az + 0.07 * D], 'd'); cast.as(dark, () => { cast.box([-0.07 * W, ay + H * 0.13, az - 0.05 * D], [0.07 * W, ay + H * 0.134, az + 0.05 * D], 'd'); });
  for (const s of [-1, 1]) for (const f of [-1, 1]) cast.box([s * 0.085 * W - 0.008 * W, ay + H * 0.13, az + f * 0.06 * D - 0.008 * W], [s * 0.085 * W + 0.008 * W, ay + H * 0.165, az + f * 0.06 * D + 0.008 * W], 'd');
  for (const s of [-1, 1]) { const a: V3 = [s * 0.09 * W, 0, 0], end = s * 0.27 * W, lo = az - 0.055 * D, hi = az + 0.055 * D; cast.grid(2, 9, (i, j) => { const u = Math.min(1, j / 8), v = Math.min(1, i); return [mix(a[0], end, u), mix(ay + H * 0.125, ay + 0.003, u), mix(s > 0 ? hi : lo, s > 0 ? lo : hi, v)]; }); for (const f of [lo, hi]) cast.grid(2, 5, (i, j) => { const u = Math.min(1, j / 4); return [mix(a[0], end, u), mix(ay, mix(ay + H * 0.14, ay + 0.012, u), Math.min(1, i)), f]; }, { flip: (f === hi) !== (s > 0) }); }
  turned(cast, [-0.3 * W, ay, z * 0.24], [[0.02 * W, 0], [0.016 * W, 0.03 * H], [0.02 * W, 0.04 * H, 1], [0.05 * W, 0.075 * H], [0.056 * W, 0.1 * H, 1], [0.05 * W, 0.092 * H], [0, 0.07 * H]], 20);
  for (const q of [0.24, 0.32, 0.4]) board(cast, [q * W - 0.02 * W, ay, z * 0.22], [q * W + 0.02 * W, ay + 0.045 * H, z * 0.3], 0.002, 0.2);
};

/** Todini's golden harpsichord: a wing-shaped case under a carved frieze, borne on their shoulders by tritons, a shell with a child behind. */
const todini: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 2.6, 0.9, 0.9), p = paintsOf(w, told, 'gilt'), x = W / 2, foot = 0.14 * H, y0 = 0.64 * H, y1 = 0.95 * H, dark = painted('#24302a', '#121814', 0.35), hi = toned(p.skin, 1.16), lo = toned(p.skin, 0.6);
  cast.as(dark, () => { board(cast, [-x, foot * 0.42, -0.42 * D], [x, foot * 0.92, 0.42 * D], 0.006, 0.2); });
  cast.use(p.skin); for (const f of [-1, 1]) { board(cast, [-x * 1.0, foot * 0.8, f * 0.42 * D - 0.012], [x * 1.0, foot, f * 0.42 * D + 0.012], 0.004, 0.3); for (const q of [-0.94, -0.3, 0.34, 0.94]) { cast.ball([q * x, foot * 0.22, f * 0.36 * D], [0.05 * H, foot * 0.24, 0.06 * H], 9, 6); for (const t of [-1, 0, 1]) cast.ball([q * x + t * 0.024 * H, foot * 0.1, f * (0.36 * D + 0.04 * H)], [0.014 * H, foot * 0.12, 0.03 * H], 6, 4); } }
  // The case, seen from above a wing: straight along the bass, bent along the treble. Its long side faces the room.
  const l = -x * 0.98, tail = x * 0.62, deep = (u: number): number => D * (0.44 - 0.5 * Math.max(0, (u - 0.16) / 0.84) ** 0.62 * (1 - 0.36 * Math.max(0, (u - 0.5) / 0.5) ** 2)), at = (u: number): V2 => [mix(l, tail, u), Math.max(-0.2 * D, deep(u))], low = -0.42 * D;
  const wall = (h0: number, h1: number, out: number): void => { cast.lattice(2, 25, (i, j) => { const [px, pz] = at(Math.min(1, j / 24)); return [px, mix(h0, h1, Math.min(1, i)), pz + out]; }); cast.lattice(2, 9, (i, j) => [mix(tail, l, Math.min(1, j / 8)), mix(h0, h1, Math.min(1, i)), low - out]); for (const s of [0, 1]) { const [px, pz] = at(s); cast.lattice(2, 5, (i, j) => [px + (s ? out : -out), mix(h0, h1, Math.min(1, i)), s ? mix(pz + out, low - out, Math.min(1, j / 4)) : mix(low - out, pz + out, Math.min(1, j / 4))]); } };
  const lid = (y: number, out: number, up: boolean): void => { cast.grid(2, 25, (i, j) => { const [px, pz] = at(Math.min(1, j / 24)); return [px + (j < 0.5 ? -out : j > 23.5 ? out : 0), y, mix(pz + out, low - out, i)]; }, { flip: !up }); };
  wall(y0, y1, 0); for (const [a, b, o] of [[y0, y0 + 0.03 * H, 0.016 * H], [y1 - 0.04 * H, y1, 0.022 * H], [y1, y1 + 0.05 * H, 0.008 * H]] as const) { wall(a, b, o); lid(b, o, true); lid(a, o, false); }
  const b = new Brush(cast, { at: (u, v, lift) => { const [px, pz] = at(u); return [px, mix(y0 + 0.034 * H, y1 - 0.044 * H, v), pz + lift]; }, round: () => (tail - l) / (y1 - y0 - 0.08 * H) }, 0.004), folk = 6;
  vine(b, lo, lo, 0.02, 0.98, 4, told.seed, lo); for (let i = 0; i < folk; i += 1) b.over().person(hi, lo, (i + 0.5) / folk, 0.05, 0.84, told.seed + i * 3, hi);
  // The keys at the wide end.
  cast.as(painted('#e6dabb', '#b9a67c', 0.4), () => { cast.box([l - 0.05 * H, y0 + 0.13 * H, low + 0.05 * D], [l + 0.01, y0 + 0.15 * H, at(0)[1] - 0.05 * D], 'r'); }); cast.box([l - 0.07 * H, y0, low], [l, y0 + 0.13 * H, at(0)[1]], 'r');
  // Those who bear it: men to the waist, below it two coils of a fish's tail.
  const triton = (px: number, pz: number, turn: number, woman: boolean, k: number): void => {
    cast.put([px, foot, pz], rotY(turn), k, () => {
      cast.put([0, -0.5, 0], I3, 1, () => { inner(cast, woman ? 'contra cut.1 r:out l:up nude woman @greek ~locks' : 'contra cut.1 r:up l:up nude strong @greek ~locks beard45', { ...told, seed: told.seed + Math.round(px * 90) }); });
      for (const s of [-1, 1]) cast.stem([[s * 0.06, 0.46, 0], [s * 0.16, 0.26, 0.06], [s * 0.3, 0.1, 0.02], [s * 0.46, 0.09, -0.1], [s * 0.5, 0.26, -0.18], [s * 0.38, 0.4, -0.16], [s * 0.34, 0.5, -0.1]], [0.13, 0.13, 0.12, 0.1, 0.075, 0.05, 0.02], 6, {}, 1);
      for (const s of [-1, 1]) cast.stem([[s * 0.35, 0.44, -0.12], [s * 0.42, 0.56, -0.1], [s * 0.3, 0.66, -0.06]], [0.02, 0.09, 0.01], 6, { flat: 0.3 });
    });
  };
  const k = (y0 - foot) / 1.24; triton(-x * 0.72, 0.12 * D, 12, false, k); triton(x * 0.2, 0.06 * D, -16, false, k); triton(-x * 0.24, 0.2 * D, 8, true, k * 0.86);
  // The shell at the tail, a child in it, waves under it.
  const sx = x * 0.72, sy = foot + 0.02 * H; cast.lattice(9, 25, (i, j) => { const t = i / 8, a = mix(-1.35, 1.35, j / 24), rr = 0.36 * H * (0.12 + 0.88 * t) * (1 + 0.035 * Math.cos(a * 18)); return [sx - 0.3 * H + rr * Math.cos(a) * 1.35, sy + 0.1 * H + 0.26 * H * t ** 2 + 0.05 * H * Math.abs(a) ** 2 * t, rr * Math.sin(a) * 0.8]; }); cast.lattice(9, 25, (i, j) => { const t = i / 8, a = mix(-1.35, 1.35, j / 24), rr = 0.36 * H * (0.12 + 0.88 * t) * (1 + 0.035 * Math.cos(a * 18)); return [sx - 0.3 * H + rr * Math.cos(a) * 1.35, sy + 0.085 * H + 0.26 * H * t ** 2 + 0.05 * H * Math.abs(a) ** 2 * t, rr * Math.sin(a) * 0.8]; }, { flip: true });
  for (let i = 0; i < 9; i += 1) { const a = i * 2.4; cast.stem([[sx + 0.24 * H * Math.sin(a), foot, 0.2 * D * Math.cos(a)], [sx + 0.2 * H * Math.sin(a + 0.5), foot + 0.1 * H, 0.17 * D * Math.cos(a + 0.5)], [sx + 0.12 * H * Math.sin(a + 1.1), foot + (0.13 + 0.03 * Math.sin(i * 3)) * H, 0.1 * D * Math.cos(a + 1.1)]], [0.05 * H, 0.04 * H, 0.008 * H], 7); }
  cast.put([sx + 0.02 * H, sy + 0.24 * H, 0], rotY(20), 0.42 * H, () => { inner(cast, 'throne child r:up l:rest nude @greek ~curls', { ...told, seed: told.seed + 7 }); });
};

/** A round marble table on a drum hung with a garland; `at` says how high its top lies. */
const rounded: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 1.3, 1.26, 0.98), p = paintsOf(w, told, 'marble'), h = H * w.number('at', 0.6), r = W / 2;
  cast.use(p.skin);
  cast.put([0, 0, 0], I3, [1, 1, D / W], () => {
    cast.turn([[0.47 * r, 0], [0.47 * r, 0.05 * h, 1], [0.45 * r, 0.06 * h], [0.46 * r, 0.12 * h], [0.4 * r, 0.16 * h, 1], [0.37 * r, 0.17 * h], [0.36 * r, 0.21 * h], [0.31 * r, 0.24 * h, 1], [0.275 * r, 0.27 * h], [0.25 * r, 0.42 * h], [0.25 * r, 0.7 * h], [0.27 * r, 0.76 * h, 1], [0.31 * r, 0.78 * h], [0.3 * r, 0.81 * h, 1], [0.24 * r, 0.82 * h], [0.27 * r, 0.86 * h], [0.34 * r, 0.93 * h]], 40);
    cast.turn([[0, 0.93 * h], [0.93 * r, 0.93 * h, 1], [0.97 * r, 0.945 * h], [r, 0.96 * h], [r, 0.99 * h], [0.985 * r, h, 1], [0, h]], 56);
  });
  for (let i = 0; i < 6; i += 1) for (let q = 0; q < 9; q += 1) { const a = ((i + q / 9) / 6) * TAU, sag = 0.1 * h * Math.sin((q / 9) * Math.PI), rr = 0.27 * r + 0.012, s = 0.016 + 0.006 * Math.sin(q * 5 + i); cast.ball([rr * Math.sin(a), 0.62 * h - sag, rr * Math.cos(a) * (D / W)], [s, s, s], 7, 5); if (q === 0) cast.stem([[rr * Math.sin(a), 0.64 * h, rr * Math.cos(a)], [rr * 1.03 * Math.sin(a), 0.54 * h, rr * 1.03 * Math.cos(a)], [rr * Math.sin(a), 0.46 * h, rr * Math.cos(a)]], [0.012, 0.018, 0.005], 6); }
};

/** The cornice block with Thoth, who pours life over the king: a band of signs, his ibis head and raised arms, a chain of ankhs, the king's profile. */
const thoth: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.61, 0.13, 0.445), p = paintsOf(w, told, 'sandstone'), z = D / 2 - 0.02 * H, hi = toned(p.skin, 1.1), lo = toned(p.skin, 0.52), P = (u: number, v: number, l = 0): V3 => [(u - 0.5) * W, v * H, z + l * H];
  cast.use(p.skin);
  // Return the broken front edge to the back on all four sides. Reuse the face's
  // boundary samples, including the step at the cornice, so the raking view stays closed.
  const rows = 12, cols = 24;
  const stone = (u: number, v: number): V3 => {
    const chip = 0.035 * Math.max(0, noise(v * 23, 1.7) + 0.4) + (v > 0.84 ? 0 : 0.012);
    return P(u * (1 - chip), v, (v >= 0.83 ? 0.012 : 0) + 0.004 * noise(u * 14, v * 11));
  };
  const back = (u: number, v: number): V3 => [mix(-0.5, 0.465, u) * W, v * H, -D / 2];
  cast.lattice(rows + 1, cols + 1, (i, j) => stone(j / cols, i / rows), {
    shade: (i, j) => 0.91 + 0.11 * noise(i * 0.8, j * 0.6) + 0.09 * noise(j * 3.4, i * 1.7),
  });
  for (const end of [0, 1]) {
    cast.grid(2, cols + 1, (i, j) => {
      const a = stone(j / cols, end), b = back(j / cols, end), t = end ? i : 1 - i;
      return [mix(a[0], b[0], t), a[1], mix(a[2], b[2], t)];
    });
    cast.grid(rows + 1, 2, (i, j) => {
      const a = stone(end, i / rows), b = back(end, i / rows), t = end ? j : 1 - j;
      return [mix(a[0], b[0], t), a[1], mix(a[2], b[2], t)];
    });
  }
  cast.box(back(0, 0), [W * 0.465, H, z], 'flrtd');
  const b = new Brush(cast, flat(W, H, 0, z + 0.014 * H), 0.0012);
  for (const v of [0.845, 0.995]) b.stroke(hi, [[0.005, v], [0.95, v]], 0.014); for (const u of [0.006, 0.1, 0.2, 0.31, 0.42, 0.55, 0.67, 0.941]) b.stroke(lo, [[u + 0.004, 0.86], [u + 0.004, 0.985]], 0.012);
  // Signs: an ankh, water, a reed, a bird, a boat, a disc.
  const sign = (u: number, kind: number): void => { const v = 0.92; switch (kind) { case 0: b.stroke(lo, [[u, 0.87], [u, 0.925]], 0.016).stroke(lo, [[u - 0.018, 0.925], [u + 0.018, 0.925]], 0.014).curve(lo, [[u, 0.928], [u - 0.014, 0.955], [u, 0.975], [u + 0.014, 0.955], [u, 0.928]], 0.01, 3); break; case 1: for (const q of [-0.03, 0, 0.03]) b.stroke(lo, Array.from({ length: 9 }, (_, i): V2 => [u - 0.032 + 0.008 * i, v + q + (i % 2 ? 0.011 : -0.005)]), 0.01); break; case 2: b.leaf(lo, u - 0.012, 0.87, 0.05, 0.11, 0.03).stroke(lo, [[u + 0.018, 0.87], [u + 0.018, 0.965]], 0.014); break; case 3: b.blot(lo, u, v - 0.005, (a) => 0.028 * (1 + 0.5 * Math.max(0, Math.cos(a - 1.9))), 12).blot(lo, u - 0.02, v + 0.035, () => 0.016, 8).stroke(lo, [[u, 0.895], [u, 0.868]], 0.01); break; default: b.curve(lo, [[u - 0.05, v + 0.015], [u - 0.02, v - 0.022], [u + 0.03, v - 0.022], [u + 0.06, v + 0.018]], [0.008, 0.02, 0.008], 4).stroke(lo, [[u, v - 0.01], [u, v + 0.045]], 0.012); } };
  [[0.05, 0], [0.14, 2], [0.17, 0], [0.255, 1], [0.35, 3], [0.39, 2], [0.485, 3], [0.6, 1], [0.74, 4], [0.872, 4]].forEach(([u, k]) => { sign(u ?? 0, k ?? 0); });
  // Thoth: the striped wig, the bird's round head and its long bent bill.
  cast.stem([P(0.085, 0.092), P(0.082, 0.2), P(0.1, 0.4), P(0.16, 0.5)],
    [0.1 * H, 0.097 * H, 0.09 * H, 0.08 * H], 12, { flat: 0.29 }, 4);
  const wig = new Brush(cast, flat(W, H, 0, z + 0.029 * H), 0.0003);
  for (let i = 0; i < 7; i++) {
    const x = 0.044 + 0.013 * i;
    wig.curve(toned(p.skin, 0.79), [[x, 0.16], [x + 0.002, 0.314], [x + 0.046, 0.454]], 0.004, 4);
  }
  cast.ball(P(0.18, 0.535, 0.01), [0.09 * H, 0.062 * H, 0.022 * H], 16, 9);
  // A strip of flat stone remains visible between the curved bill and the raised arm.
  cast.stem([P(0.21, 0.545, 0.01), P(0.259, 0.53, 0.012), P(0.292, 0.475, 0.012), P(0.31, 0.408, 0.008)],
    [0.029 * H, 0.023 * H, 0.015 * H, 0.006 * H], 9, { flat: 0.75 }, 5);
  cast.as(lo, () => { cast.ball(P(0.185, 0.55, 0.029), [0.012 * H, 0.01 * H, 0.005 * H], 8, 5); });
  const lid = new Brush(cast, flat(W, H, 0, z + 0.032 * H), 0.0002);
  for (const sign of [-1, 1]) {
    lid.curve(toned(p.skin, 0.67), [[0.159, 0.547], [0.185, 0.55 + sign * 0.015], [0.206, 0.55]], 0.004, 2);
  }

  // Ease a sandstone carving into the block along a line in the face. Work in the
  // block's own axes and tilt its normals by the inverse transpose of the shear.
  const bed = (edge: V3, [dx, dy]: V2, span: number, depth: number, carve: (piece: Cast) => void): void => {
    const piece = new Cast(p.skin, cast.fine), first = cast.count;
    carve(piece);
    const { p: points, n, shade, idx } = piece;
    for (let k = 0; k < points.length; k += 3) {
      const x = points[k] ?? 0, y = points[k + 1] ?? 0, nz = n[k + 2] ?? 0;
      const t = Math.max(0, Math.min(1, ((x - edge[0]) * dx + (y - edge[1]) * dy) / span));
      const sink = depth * (1 - t) ** 2 * (1 + 2 * t), slope = 6 * depth * t * (1 - t) / span;
      cast.vertex(x, y, (points[k + 2] ?? 0) - sink,
        (n[k] ?? 0) - dx * slope * nz, (n[k + 1] ?? 0) - dy * slope * nz, nz, shade[k / 3]);
    }
    for (const i of idx) cast.idx.push(first + i);
  };
  const arm = (line: readonly V2[], r: readonly number[]): void => {
    bed(P(line[0]?.[0] ?? 0, 0), [1, 0], 0.085 * H, 0.021 * H, (piece) => {
      piece.stem(line.map(([u, v]) => P(u, v, 0.008)), r.map((q) => q * H), 11, { flat: 0.62 }, 5);
    });
  };
  cast.stem([P(0.06, 0.106), P(0.16, 0.13), P(0.253, 0.095)], [0.1 * H, 0.12 * H, 0.08 * H], 12, { flat: 0.3 }, 4);
  arm([[0.1, 0.16], [0.22, 0.13], [0.3, 0.19], [0.36, 0.4], [0.423, 0.64]], [0.06, 0.055, 0.052, 0.045, 0.032]);
  arm([[0.2, 0.1], [0.38, 0.12], [0.55, 0.2], [0.63, 0.4], [0.707, 0.65]], [0.06, 0.056, 0.056, 0.047, 0.032]);
  const cuff = new Brush(cast, flat(W, H, 0, z + 0.032 * H), 0.0003);
  for (const [u, v, slope] of [[0.397, 0.54, 0.27], [0.682, 0.56, 0.3]] as const) {
    for (const rise of [0, 0.026]) {
      const x = u + rise * slope, y = v + rise;
      cuff.stroke(toned(p.skin, 0.72), [[x - 0.018, y + 0.009], [x + 0.018, y - 0.009]], 0.005);
    }
  }
  // Bury the ends of both wrists in the palms. The open hand fans out, the other holds the tilted vessel.
  for (const [u, v, lean] of [[0.43, 0.66, 0.02], [0.715, 0.67, -0.02]] as const) {
    cast.ball(P(u, v, 0.008), [0.039 * H, 0.055 * H, 0.022 * H], 10, 6);
    for (let i = 0; i < 4; i++) {
      const offset = i - 1.5, tip = 0.131 - 0.009 * Math.abs(offset) - (i === 0 ? 0.007 : 0);
      cast.bar([P(u + 0.011 * offset, v + 0.03, 0.011), P(u + lean + 0.014 * offset, v + tip, 0.007)],
        [0.008 * H, 0.006 * H], 6);
    }
    cast.bar([P(u + 0.016, v, 0.01), P(u + 0.047, v + 0.053, 0.009)], [0.012 * H, 0.008 * H], 6);
  }
  cast.stem([P(0.62, 0.815, 0.014), P(0.7, 0.775, 0.016), P(0.8, 0.72, 0.018), P(0.87, 0.68, 0.014), P(0.9, 0.665, 0.012)], [0.016 * H, 0.03 * H, 0.055 * H, 0.028 * H, 0.034 * H], 11, { flat: 0.7 }, 4);
  // Life runs from it in a chain of ankhs.
  const ankh = (u: number, v: number, a: number, scale: number): void => {
    cast.put(P(u, v, 0.002), [[Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1]], H * scale, () => {
      cast.bar([[0, -0.036, 0], [0, 0.006, 0]], [0.007, 0.007], 5);
      cast.bar([[-0.02, 0.006, 0], [0.02, 0.006, 0]], [0.007, 0.007], 5);
      cast.bar(Array.from({ length: 9 }, (_, i): V3 => [0.014 * Math.sin((i / 8) * TAU), 0.026 - 0.019 * Math.cos((i / 8) * TAU), 0]),
        Array.from({ length: 9 }, () => 0.0055), 4);
    });
  };
  for (let i = 0; i < 8; i += 1) {
    const t = i / 7;
    ankh(mix(0.86, 0.611, t ** 0.65), mix(0.62, 0.065, t), -0.68 + t * 0.27, 0.96);
  }
  for (let i = 0; i < 5; i += 1) {
    const t = i / 4;
    ankh(mix(0.898, 0.936, t), mix(0.621, 0.406, t), 0.25, 0.69);
  }
  // Follow the cut from the nape down to the throat, burying the broken underside.
  bed(P(0.839, 0.05), [0.26, 1], 0.044 * H, 0.034 * H, (piece) => {
    piece.put(P(0.839, 0.278), rotY(90), [0.00046 * H, 0.00149 * H, 0.00156 * H], () => {
      inner(piece, 'head @egypt ~bald on:none', told);
    });
  });
};

/** A mat of reeds standing in a half round, dark teeth woven across it. */
const insika: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.7, 0.35, 1), p = paintsOf(w, told, 'straw'), ink = p.cloth ?? painted('#2c221b', '#15100c', 0.8), arc = 1.9, x = W / 2 / Math.min(1, Math.sin(Math.min(arc, Math.PI / 2))), at = (u: number, v: number, l = 0): V3 => { const a = mix(-arc, arc, u); return [(x + l) * Math.sin(a), v * H, (D / 1.33 + l) * (Math.cos(a) - 0.33)]; };
  cast.use(p.skin); cast.lattice(9, 57, (i, j) => at(j / 56, i / 8, 0.003 * (j % 1 === 0 && j % 2 === 0 ? 1 : 0)), { shade: (_, j) => (j % 2 === 0 ? 1 : 0.72) }); cast.as(toned(p.skin, 0.7), () => { cast.lattice(3, 29, (i, j) => at(j / 28, i / 2, -0.008), { flip: true }); });
  const b = new Brush(cast, { at: (u, v, l) => at(u, v, 0.005 + l), round: () => (2 * arc * x) / H }, 0.0015), n = 5;
  for (let i = 0; i < n; i += 1) for (const s of [0, 1]) b.stroke(ink, Array.from({ length: 11 }, (_, q): V2 => [s ? 0.5 + 0.5 * (q / 10) : 0.5 * (q / 10), (i + 0.5) / n + 0.03 * Math.sin((q / 10) * Math.PI)]), Array.from({ length: 11 }, (_, q) => (0.96 / n) * (q / 10)));
  for (const v of [0.012, 0.988]) cast.as(ink, () => { cast.bar(Array.from({ length: 29 }, (_, i) => at(i / 28, v, 0.002)), Array.from({ length: 29 }, () => 0.006), 5); });
};

/** A garland of flowers, fruit and leaves that lies along a ledge, thick at its middle; `hangs` lets it swing. */
const garland: Maker = (cast, w, told) => {
  const L = w.number('w', 0.6), T = w.number('h', 0.1), D = w.number('d', 0.09), sag = w.has('hangs') ? w.number('sag', 0.24) : 0;
  const p = paintsOf(w, told, 'plaster'), green = p.cloth ?? toned(p.skin, 0.87), pale = p.cloak ?? toned(p.skin, 1.12);
  // Keep the leaves and berries on one continuous, tapering branch even on the most crowded group.
  const n = Math.max(8, Math.round((L / T) * 2.35)), fullness = (t: number): number => 0.58 + 0.42 * Math.sin(Math.PI * t);
  const axis = (t: number): V3 => [(t - 0.5) * L, T * (0.23 + 0.05 * Math.sin(3 * Math.PI * t)) - sag * 4 * t * (1 - t), 0.08 * D * Math.cos(t * 7)];
  const points = Array.from({ length: n + 1 }, (_, i) => axis(i / n));
  cast.as(green, () => { cast.bar(points, points.map((_, i) => 0.23 * T * fullness(i / n)), 6, { flat: 0.91 }); });
  for (let i = 0; i < n; i += 1) {
    const t = (i + 0.5) / n, [x, y, z] = axis(t), r = T * fullness(t), a = i * 2.4;
    if (i % 2 === 0) cast.as(p.skin, () => { cast.ball([x, y + 0.18 * r, z + 0.16 * r * Math.cos(a)], [0.26 * r, 0.29 * r, 0.31 * r], 8, 5); });
    else for (const side of [-1, 1]) cast.as(side > 0 ? pale : green, () => {
      cast.bar([[x, y, z], [x + 0.12 * r, y + 0.28 * r, z + side * 0.25 * r], [x + 0.42 * r, y + (0.36 + 0.1 * Math.sin(a)) * r, z + side * 0.48 * r]], [0.035 * r, 0.23 * r, 0.012 * r], 5, { flat: 0.45 });
    });
  }
};

/** A belt of upright iron plates that flare at both ends, laced together, a cord round it: its front half, for it hangs from a bracket. */
const platebelt: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.42, 0.2, 0.146), p = paintsOf(w, told, 'iron'), n = 25, arc = 1.7, at = (u: number, t: number, l = 0): V3 => { const a = mix(-arc, arc, u), f = 1 - 0.12 * Math.sin(Math.PI * t) + l; return [(W / 2) * f * Math.sin(a), H * t, (D / 1.13) * f * (Math.cos(a) - 0.13)]; };
  for (let i = 0; i < n; i += 1) cast.as(toned(p.skin, 0.86 + 0.2 * noise(i * 3.1, 1.2)), () => { const lean = 0.012 * (i % 2); cast.lattice(6, 4, (r, c) => { const t = Math.min(1, r / 5), u = (i + 1.16 * Math.min(1, c / 3)) / n, tip = t > 0.9 || t < 0.1 ? 0.025 * Math.abs(c / 1.5 - 1) : 0; return at(Math.min(1, u), mix(tip, 1 - tip, t), lean + 0.012 * Math.sin((c / 3) * Math.PI)); }); });
  cast.as(toned(p.skin, 0.4), () => { cast.lattice(3, 25, (r, c) => at(c / 24, 0.02 + 0.48 * Math.min(2, r), -0.03), { flip: true }); });
  cast.as(p.cloth ?? painted('#8a6a40', '#4a3620', 0.9), () => { for (const t of [0.9, 0.2]) for (const o of [0, 0.4]) cast.bar(Array.from({ length: 49 }, (_, i) => at(i / 48, t + 0.02 * Math.sin(i * 1.9 + o * 9), 0.035)), Array.from({ length: 49 }, () => 0.0028), 4); cast.stem([at(0.72, 0.6, 0.05), at(0.6, 0.34, 0.08), at(0.46, 0.2, 0.08), at(0.3, 0.12, 0.08), at(0.12, 0.16, 0.05)], [0.005, 0.005, 0.005, 0.005, 0.004], 6, {}, 6); });
};

/** A pavise: a tall shield round at the top, a hollow keel down its middle, its gesso painted with a dark lozenge border and a small coat of arms. */
const pavise: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.46, 0.11, 1.08), p = paintsOf(w, told, 'wood'), ink = p.cloth ?? painted('#2a2019', '#14100c', 0.7), top = 0.8, side = (v: number): number => (v < top ? 1 - 0.05 * (1 - v / top) : Math.sqrt(Math.max(0, 1 - ((v - top) / (1 - top)) ** 2)) * 0.94 + 0.06), at = (u: number, v: number, l = 0): V3 => { const x = (u - 0.5) * W * side(v), k = Math.abs(x) / W, keel = 0.19 * (0.62 + 0.38 * v); return [x, v * H, -D / 2 + 0.02 + 0.16 * D * (1 - (2 * k) ** 2) + 0.62 * D * (1 - Math.min(1, Math.max(0, (k - keel * 0.45) / (keel * 0.5)))) ** 1.4 + l]; };
  cast.use(p.skin); cast.lattice(15, 33, (i, j) => at(j / 32, i / 14)); cast.as(toned(p.skin, 0.5), () => { cast.lattice(9, 17, (i, j) => at(j / 16, i / 8, -0.012), { flip: true }); });
  const wide = 0.055, b = new Brush(cast, { at: (u, v, l) => at(u, v, 0.003 + l), round: () => W / H }, 0.0016);
  for (const s of [0, 1]) { b.stroke(ink, Array.from({ length: 12 }, (_, i): V2 => [s ? 0.985 : 0.015, (i / 11) * top]), 0.008).stroke(ink, Array.from({ length: 12 }, (_, i): V2 => [s ? 1 - 2.9 * wide : 2.9 * wide, 0.05 + (i / 11) * (top - 0.05)]), 0.006); for (let i = 0; i < 13; i += 1) { const v = 0.05 + (0.76 * i) / 12, u = s ? 1 - 1.5 * wide : 1.5 * wide; b.blot(ink, u, v, (a) => 0.027 / (Math.abs(Math.sin(a)) * 1.2 + Math.abs(Math.cos(a))), 4).over().blot(p.skin, u, v, (a) => 0.013 / (Math.abs(Math.sin(a)) * 1.2 + Math.abs(Math.cos(a))), 4).bare(); } }
  b.stroke(ink, Array.from({ length: 17 }, (_, i): V2 => { const a = (i / 16) * Math.PI; return [0.5 - 0.33 * Math.cos(a), top + 0.155 * Math.sin(a)]; }), 0.007); b.stroke(ink, Array.from({ length: 17 }, (_, i): V2 => { const a = (i / 16) * Math.PI; return [0.5 - 0.4 * Math.cos(a), top + 0.17 * Math.sin(a) - 0.02]; }), 0.005);
  for (const s of [-1, 1]) { vine(new Brush(cast, { at: (u, v, l) => at(0.5 + s * mix(0.19, 0.32, v), mix(0.08, 0.76, u), 0.003 + l), round: () => (0.68 * H) / (0.13 * W) }, 0.0016), toned(ink, 1.5), toned(ink, 1.8), 0.1, 0.9, 5, told.seed + s); b.stroke(ink, [[0.5 + s * 0.13, 0.02], [0.5 + s * 0.12, 0.5], [0.5 + s * 0.09, 0.93]], 0.006); }
  b.over().blot(painted('#a3342c'), 0.5, 0.8, (a) => 0.055 * (Math.cos(a) > 0 ? 1 / Math.max(0.72, Math.abs(Math.sin(a)) + Math.abs(Math.cos(a)) * 0.6) : 1 - 0.12 * Math.abs(Math.sin(2 * a))), 20).over(); for (const s of [-1, 1]) b.blot(painted('#d9d2bf'), 0.5 + s * 0.035, 0.815, () => 0.012, 8); b.blot(painted('#d9d2bf'), 0.5, 0.783, () => 0.013, 8);
};

export const HEROES: Readonly<Record<string, Maker>> = { temple, todini, roundtable: rounded, thoth, insika, garland, platebelt, pavise };
