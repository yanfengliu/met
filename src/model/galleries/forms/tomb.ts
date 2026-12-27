/** What lies in tombs: coffins in the shape of a body, wrapped mummies, and small models of houses, gardens and granaries with their people. Metres. Worker-safe. */
import { I3, mix, noise, rotX, rotY } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { Brush } from './brush.js';
import type { Wall } from './brush.js';
import type { Cast, V2 } from './cast.js';
import { board } from './joint.js';
import { lit, painted } from './palette.js';
import { dims } from './seats.js';
import { inner, paintsOf } from './work.js';
import type { Maker, Told, Words } from './work.js';

/** Half the width and how far the front stands out, up the body from the feet: shares of the case's own. */
const WIDE: readonly V2[] = [[0, 0.5], [0.02, 0.56], [0.1, 0.53], [0.3, 0.6], [0.5, 0.74], [0.68, 0.93], [0.78, 1], [0.83, 0.93], [0.865, 0.7], [0.91, 0.66], [0.95, 0.58], [0.985, 0.38], [1, 0.08]];
const FRONT: readonly V2[] = [[0, 0.95], [0.02, 1], [0.05, 0.94], [0.1, 0.52], [0.3, 0.6], [0.5, 0.7], [0.68, 0.83], [0.78, 0.82], [0.84, 0.7], [0.87, 0.68], [0.94, 0.7], [0.985, 0.44], [1, 0.1]];
const along = (line: readonly V2[], t: number): number => { for (let i = 1; i < line.length; i += 1) { const a = line[i - 1] ?? [0, 0], b = line[i] ?? a; if (t <= b[0]) return mix(a[1], b[1], (t - a[0]) / Math.max(1e-6, b[0] - a[0])); } return line[line.length - 1]?.[1] ?? 0; };
const boxy = (s: number, k: number): number => Math.sign(s) * Math.abs(s) ** k;
const INK = painted('#2a221c', '#1a1410', 0.8);

/** A case in the shape of a wrapped body, upright, its feet on the ground: `W` × `L` × `T`. */
function body(cast: Cast, W: number, L: number, T: number, w: Words, told: Told): void {
  const p = paintsOf(w, told, 'pale wood'), wrapped = w.has('wrapped'), at = (t: number, a: number, l = 0): V3 => { const s = Math.sin(a), c = Math.cos(a); // A case lies on a flat board; a wrapped body is round behind.
    const flat = !wrapped && c < 0; return [(W / 2) * along(WIDE, t) * boxy(s, flat ? 0.4 : 0.82) + l * s, t * L, (T / 2) * (c > 0 ? along(FRONT, t) : 0.8) * boxy(c, flat ? 0.36 : 0.8) + l * c]; };
  const rows = 38, cols = 30, step = (i: number): number => Math.max(0, Math.min(1, (i - 1) / (rows - 2)));
  cast.use(p.skin);
  cast.lattice(rows, cols, (i, j) => { const q = at(step(i), (j / cols) * 2 * Math.PI); return i < 0.99 ? [q[0] * Math.max(0, i), 0, q[2] * Math.max(0, i)] : q; }, { wrap: true });
  const wall: Wall = { at: (u, v, l) => at(v, u * 2 * Math.PI, l), round: (v) => (2.6 * W * along(WIDE, v)) / L }, b = new Brush(cast, wall, 0.0026), blue = p.cloth ?? painted('#33628a', '#2a3a4a', 0.7), red = painted('#9a3f2c', '#5a2a1f', 0.7), green = painted('#4f8068', '#2f4a3c', 0.7), pale = painted('#e6d5ac', '#a89468', 0.8);
  if (w.has('stone')) { for (let i = 0; i < 3; i += 1) b.stroke({ ...p.skin, hex: lit(p.skin.hex, 0.55) }, [[-0.05 + 0.05 * i, 0.08], [-0.05 + 0.05 * i, 0.62]], 0.002); for (let i = 0; i < 30; i += 1) for (const u of [-0.025, 0.025]) b.stroke({ ...p.skin, hex: lit(p.skin.hex, 0.5) }, [[u - 0.012, 0.09 + 0.0175 * i], [u + 0.012 * noise(i, u * 90), 0.096 + 0.0175 * i]], 0.004); }
  else if (wrapped) {
    const shade = { ...p.skin, hex: lit(p.skin.hex, 0.8) };
    for (let i = 0; i < 17; i += 1) for (const s of [-1, 1]) b.curve(shade, [[s * 0.3, 0.05 + 0.043 * i], [0, 0.075 + 0.043 * i], [-s * 0.3, 0.09 + 0.043 * i]], 0.0045, 3);
  } else if (w.has('rishi')) {
    // Wings folded about the whole body, feather over feather.
    for (let i = 0; i < 15; i += 1) { const v = 0.07 + 0.042 * i, n = 15; for (let j = 0; j < n; j += 1) { const u = -0.27 + (0.54 * (j + 0.5 * (i % 2))) / n; if (Math.abs(u) < 0.02) continue; b.leaf([blue, green, blue, red][(i + (j % 2)) % 4] ?? blue, u, v + 0.04, Math.PI + 0.2 * Math.sign(u), 0.052, 0.026, 0); } }
    b.over().stroke(pale, [[0, 0.06], [0, 0.66]], 0.05);
  } else {
    b.stroke(pale, [[0, 0.06], [0, 0.6]], 0.05);
    for (let i = 0; i < 4; i += 1) { const v = 0.15 + 0.125 * i; b.stroke(pale, [[-0.27, v + 0.012], [0, v], [0.27, v + 0.012]], 0.02); for (const s of [-1, 1]) { b.over().person([red, green, blue][i % 3] ?? red, INK, s * 0.12, v + 0.02, 0.086, 1 + 2 * i, blue); b.stroke(INK, [[s * 0.055, v + 0.01], [s * 0.26, v + 0.016]], 0.004); } }
    // Nut over the breast with her wings out.
    for (const s of [-1, 1]) for (let i = 0; i < 3; i += 1) b.curve([blue, green, red][i] ?? blue, [[0, 0.655 - 0.014 * i], [s * 0.12, 0.635 - 0.014 * i], [s * 0.26, 0.672 - 0.014 * i]], [0.012, 0.013, 0.005], 4);
  }
  if (!w.has('stone')) {
    if (!wrapped) for (let i = 0; i < 26; i += 1) b.over().stroke(INK, [[-0.012, 0.075 + 0.02 * i], [0.012 * noise(i, told.seed), 0.082 + 0.02 * i]], 0.006);
    // The broad collar, row under row.
    for (let i = 0; i < 6; i += 1) b.over().curve([blue, pale, red, green, pale, blue][i] ?? blue, [[-0.235, 0.795 - 0.004 * i], [-0.12, 0.765 - 0.012 * i], [0, 0.752 - 0.014 * i], [0.12, 0.765 - 0.012 * i], [0.235, 0.795 - 0.004 * i]], 0.0125, 4);
  }
  const k = (0.118 * L) / 250, face = w.has('stone') ? '' : `hair:${wrapped ? '#2f4f74' : (w.of('hair') ?? '#28384f')} skin:${wrapped || w.has('gold') ? 'gilt' : (w.of('face') ?? '#c99a5e')}`;
  // The face stands out of the lid by the same share however deep the case is.
  const deep = Math.max(0.6, Math.min(1.2, (T / L) * 3.4));
  cast.put([0, 0.927 * L, at(0.93, 0)[2] - 0.0185 * L * deep], I3, [k * Math.max(0.8, Math.min(1.25, (W / L) * 3.6)), k, k * deep], () => { inner(cast, `head @egypt ~wig beard:8 on:none ${face}`, told); });
}
const mummy: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.28, 0.24, 1.9);
  if (H >= W && H >= D) { body(cast, W, H, D, w, told); return; }
  const across = W > D, L = Math.max(W, D), wide = Math.min(W, D);
  cast.put([0, 0.4 * H, 0], across ? rotY(90) : I3, 1, () => { cast.put([0, 0, L / 2], rotX(-90), 1, () => { body(cast, wide, L, H, w, told); }); });
};

const SKIN = painted('#a4603c', '#6a3a24', 0.7), KILT = painted('#ece6d8', '#c8bca4', 0.9), HAIR = painted('#1f1916');
/** A small carved man at work, `h` high. */
function man(cast: Cast, x: number, y: number, z: number, h: number, turn: number, sits: boolean): void {
  cast.put([x, y, z], rotY(turn), h, () => {
    cast.as(KILT, () => { if (sits) cast.ball([0, 0.16, 0.08], [0.22, 0.16, 0.26], 8, 5); else cast.turn([[0.13, 0.3], [0.15, 0.32], [0.12, 0.54]], 8); });
    cast.as(SKIN, () => { const o = sits ? -0.26 : 0; if (!sits) for (const s of [-1, 1]) cast.bar([[s * 0.07, 0, 0.02 * s], [s * 0.07, 0.32, 0]], [0.045, 0.06], 5); cast.stem([[0, 0.52 + o, 0], [0, 0.74 + o, 0], [0, 0.84 + o, 0]], [0.1, 0.15, 0.05], 7, { flat: 0.7 }); cast.ball([0, 0.93 + o, 0.01], [0.08, 0.1, 0.09], 8, 6); for (const s of [-1, 1]) cast.stem([[s * 0.15, 0.78 + o, 0], [s * 0.2, 0.58 + o, 0.08], [s * 0.12, 0.54 + o, 0.26]], [0.045, 0.04, 0.035], 5, {}, 2); });
    cast.as(HAIR, () => { cast.ball([0, 0.955 + (sits ? -0.26 : 0), -0.015], [0.09, 0.095, 0.092], 8, 5); });
  });
}
/** Granaries, gardens, pens, houses: a box with its walls low enough to look in. */
const model: Maker = (cast, w, told) => {
  const kind = w.one(['granary', 'garden', 'pen', 'house', 'mastaba'] as const, 'house'), [W, H, D] = dims(told, 1.5, 1.4, 0.4), p = paintsOf(w, told, 'plaster'), x = W / 2, z = D / 2, t = Math.min(W, D) * 0.045, tall = H * ({ granary: 0.5, garden: 0.42, pen: 0.4, house: 0.24, mastaba: 0.3 })[kind], floor = H * 0.06;
  cast.use(p.skin);
  board(cast, [-x, 0, -z], [x, floor, z], 0.004, 0.2);
  if (kind === 'mastaba') { for (const [w0, h0, y0] of [[0.94, 0.78, floor], [0.98, 0.04, floor + H * 0.76]] as const) cast.put([0, y0, 0], I3, 1, () => { cast.lattice(3, 24, (i, j) => { const a = ((j + 0.5) / 24) * 2 * Math.PI, k = (w0 * (1 - 0.07 * (i / 2))) / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))); return [Math.max(-1, Math.min(1, k * Math.sin(a))) * x * 0.94, (i / 2) * h0 * H, Math.max(-1, Math.min(1, k * Math.cos(a))) * z * 0.94]; }, { wrap: true }); cast.box([-x * 0.86, h0 * H - 0.004, -z * 0.86], [x * 0.86, h0 * H, z * 0.86]); }); cast.as(painted('#4a3a2c'), () => { cast.box([-x * 0.08, floor, z * 0.9], [x * 0.08, H * 0.5, z * 0.93]); for (const s of [-1, 1]) cast.box([s * x * 0.5 - 0.02, floor, z * 0.9], [s * x * 0.5 + 0.02, H * 0.62, z * 0.925]); }); return; }
  for (const [a, b] of [[[-x, -z], [x, -z + t]], [[-x, -z], [-x + t, z]], [[x - t, -z], [x, z]], [[-x, z - t], [x, z]]] as const) { const front = a[1] > 0 && kind !== 'granary'; board(cast, [a[0], floor * 0.5, a[1]], [b[0], front ? tall * 0.6 : tall, b[1]], 0.003, 0.2); }
  if (kind === 'granary') { board(cast, [-t * 0.4, floor * 0.5, -z], [t * 0.4, tall * 0.94, z * 0.9], 0.003, 0.2); for (let i = 0; i < 3; i += 1) cast.as(painted('#c9a45a', '#8a6a3a', 0.9), () => { cast.ball([x * 0.5, floor + H * 0.2, mix(-z * 0.66, z * 0.66, i / 2)], [x * 0.34, H * 0.22, z * 0.24], 10, 5); }); for (let i = 0; i < 7; i += 1) man(cast, i < 4 ? -x * (0.75 - 0.18 * i) : x * (0.2 + 0.24 * (i - 4)), floor, z * 0.55 * noise(i, 3), H * 0.9, i * 77, i < 3); }
  if (kind === 'garden') { cast.as(painted('#4f8aa0', '#2f5a6a', 0.14), () => { cast.box([-x * 0.36, floor, -z * 0.1], [x * 0.36, floor + 0.003, z * 0.6]); }); const leaf = painted('#5a7f3f', '#3a5a2a', 0.8), bole = painted('#7a5636', '#4a3422', 0.8); for (let i = 0; i < 7; i += 1) { const a = (i / 7) * 2 * Math.PI, o: V3 = [x * 0.62 * Math.sin(a), floor, z * 0.26 + z * 0.52 * Math.cos(a)]; cast.as(bole, () => { cast.bar([o, [o[0], H * 0.42, o[2]]], [H * 0.022, H * 0.018], 6); }); cast.as(leaf, () => { cast.ball([o[0], H * 0.54, o[2]], [H * 0.15, H * 0.17, H * 0.15], 9, 6); }); } cast.use(p.skin); board(cast, [-x, H * 0.9, -z], [x, H, -z * 0.4], 0.004, 0.2); for (const q of [0.5, 0.72]) for (let i = 0; i < 4; i += 1) cast.as(painted('#8a5a3a'), () => { cast.stem([[mix(-x * 0.8, x * 0.8, i / 3), floor, -z * q], [mix(-x * 0.8, x * 0.8, i / 3), H * 0.6, -z * q], [mix(-x * 0.8, x * 0.8, i / 3), H * 0.9, -z * q]], [H * 0.03, H * 0.03, H * 0.055], 8, {}, 2); }); }
  if (kind === 'pen') { cast.as(p.skin, () => { board(cast, [-x * 0.5, tall, -z], [x * 0.5, H * 0.66, -z * 0.2], 0.004, 0.2); for (const s of [-1, 1]) cast.grid(2, 2, (r, c) => { const e = (c * 2 - 1) * s; return [e * x * mix(0.6, 0.5, r), H * mix(0.62, 0.98, r), -z * 0.6 + s * z * 0.56 * (1 - r)]; }); for (const s of [-1, 1]) cast.grid(2, 2, (r, c) => [s * x * mix(0.6, 0.5, r), H * mix(0.62, 0.98, r), -z * 0.6 + s * (1 - 2 * c) * z * 0.56 * (1.001 - r)]); }); for (let i = 0; i < 3; i += 1) { const o: V3 = [x * (0.5 * i - 0.5), floor + H * 0.1, z * 0.36]; cast.ball(o, [x * 0.17, H * 0.1, z * 0.13], 10, 6); cast.ball([o[0] + x * 0.17, o[1] + H * 0.03, o[2]], [x * 0.07, H * 0.06, z * 0.08], 8, 5); } man(cast, x * 0.1, floor, z * 0.05, H * 0.5, 0, false); }
  if (kind === 'house') { const steps = 3; for (let i = 0; i < steps; i += 1) { const k = 1 - 0.24 * (i + 1); board(cast, [-x * k, mix(tall, H, i / steps) - 0.002, -z * k], [x * k, mix(tall, H, (i + 0.92) / steps), z * k], 0.004, 0.2); cast.as(painted('#8a3f2c', '#5a2a1f', 0.8), () => { for (let c = 0; c < 4; c += 1) cast.box([mix(-x * k * 0.8, x * k * 0.8, c / 3) - x * 0.05, mix(tall, H, (i + 0.2) / steps), z * k], [mix(-x * k * 0.8, x * k * 0.8, c / 3) + x * 0.05, mix(tall, H, (i + 0.66) / steps), z * k + 0.003]); }); } }
};
export const TOMB: Readonly<Record<string, Maker>> = { mummy, model };
