/**
 * Suits of eastern armour on their stands, after the museum's own pictures: a samurai's laced boards under a horned helmet (22521, 22506, 894750, 894753,
 * 24975, 658575) and a rider's mail and plate from Sindh (24008). A man's own measures in metres. Worker-safe.
 */
import { I3, mix } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { Brush } from './brush.js';
import type { Cast, Paint } from './cast.js';
import { along, loft } from './harness.js';
import type { Loft } from './harness.js';
import { lit, painted, paintOf } from './palette.js';
import { paintsOf } from './work.js';
import type { Maker } from './work.js';

const TAU = 2 * Math.PI, SIDES = [-1, 1] as const, DARK = painted('#1f1c1b', '#12100f', 0.85);
/** What boards are laced with, what they are, and the lowest one's own cords. */
interface Laces { readonly silk: Paint; readonly board: Paint; readonly hem?: Paint }

/** `n` boards laced over each other with silk cords; `at` gives the place at a share across, a share up and a distance off the sheet. The cords cover each board but its upper edge. */
function laced(cast: Cast, n: number, cols: number, { silk, board, hem }: Laces, at: (u: number, v: number, off: number) => V3, lip = 0.009): void {
  for (let i = 0; i < n; i += 1) {
    const low = i / n - (i > 0 ? 0.1 / n : 0), top = (i + 1) / n, mid = mix(low, top, 0.72), cord = (_: number, j: number): number => (j % 2 === 0 ? 1 : 0.5);
    cast.as(i === 0 && hem ? hem : silk, () => { cast.grid(2, cols, (a, j) => at(j / (cols - 1), mix(low, mid, a), lip * (1 - 0.7 * a)), { shade: cord }); });
    cast.as(board, () => { cast.grid(2, cols, (a, j) => at(j / (cols - 1), mix(mid, top, a), lip * 0.3 * (1 - a)), { shade: cord }); cast.grid(2, cols, (a, j) => at(j / (cols - 1), low, lip * a - 0.003)); });
  }
}
/** A sheet of cloth or plate seen from its front. */
const sheet = (cast: Cast, paint: Paint, rows: number, cols: number, at: (u: number, v: number, off: number) => V3, shade?: (i: number, j: number) => number): void => { cast.as(paint, () => { cast.grid(rows, cols, (i, j) => at(j / (cols - 1), i / (rows - 1), 0), shade ? { shade } : {}); }); };

const HOLLOW: Loft = [[0.96, 0.17, 0.135, 0.13], [1.08, 0.172, 0.146, 0.136], [1.2, 0.186, 0.158, 0.146], [1.3, 0.186, 0.15, 0.142], [1.355, 0.16, 0.126, 0.126]];
const BOWL: Loft = [[1.545, 0.116, 0.132, 0.136], [1.59, 0.115, 0.13, 0.134], [1.635, 0.1, 0.112, 0.118], [1.665, 0.07, 0.078, 0.084], [1.678, 0.03, 0.034, 0.038], [1.68, 0, 0, 0]];

/**
 * A samurai's armour. `seated` sits on its box, its apron spread before it; `yoroi` is the old great armour: leather, a deep four-sided skirt and a wide helmet
 * over it on a post; `torso` is a trunk and hips alone. The helmet has `horns`, `tall` horns, `rods`, `wings`, a `cone` or a `plume` of hair.
 */
const gusoku: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'lacquer'), gilt = p.gilt ?? paintOf('gilt'), under = p.cloak ?? painted('#2c3448', '#181c28', 0.95), iron = painted('#2b2726', '#5a3a2a', 0.45), great = w.has('yoroi'), torso = w.has('torso'), limbs = !great && !torso, seated = limbs && w.has('seated');
  const laces: Laces = { silk: p.cloth ?? painted('#8c3a2a', '#5a241a', 0.9), board: p.white ?? p.skin, ...(p.lips ? { hem: p.lips } : {}) }, drop = seated ? 0.37 : 0;
  cast.use(p.skin);
  cast.put([0, -drop, 0], I3, 1, () => { trunk(cast, w, laces, p.skin, gilt, p.hair ?? painted('#cbb992', '#8a7450', 0.8), great || torso ? 4 : 7, great); });
  if (torso) { cast.as(DARK, () => { cast.bar([[0, 0.62, 0], [0, 1.2, 0]], [0.02, 0.02], 8); }); return; }
  if (great) {
    cast.as(DARK, () => { cast.bar([[0, 0.6, 0], [0, 1.6, 0]], [0.016, 0.016], 8); });
    helmet(cast, w, laces, p.dark ?? iron, gilt, true);
    return;
  }
  cast.put([0, -drop, 0], I3, 1, () => {
    for (const s of SIDES) {
      const wide = 0.23, long = 0.27;
      laced(cast, 6, 11, laces, (u, v, off) => { const k = u * 2 - 1; return [s * (0.222 + 0.062 * (1 - v) + off - 0.03 * k * k), mix(1.372 - long, 1.372, v), -s * k * (wide / 2) * mix(1, 0.93, v)]; });
      cast.as(gilt, () => { cast.bar([[s * 0.196, 1.376, -wide * 0.45], [s * 0.224, 1.384, 0], [s * 0.196, 1.376, wide * 0.45]], [0.008, 0.01, 0.008], 6); });
      // Sleeves of cloth with iron splints, and a plate on the back of the hand; tassels hang from the shoulders.
      const top: V3 = [s * 0.19, 1.31, 0], elbow: V3 = seated ? [s * 0.305, 1.07, 0] : [s * 0.285, 1.07, -0.02], wrist: V3 = seated ? [s * 0.262, 0.94, 0.15] : [s * 0.292, 0.86, 0.075], hand: V3 = seated ? [s * 0.2, 0.9, 0.235] : [s * 0.28, 0.73, 0.11];
      cast.as(under, () => { cast.stem([top, elbow, wrist], [0.06, 0.056, 0.036], 10, {}, 4); });
      cast.as(iron, () => { splints(cast, wrist, elbow, [s, 0, 0.3], 0.041, 0.06, 5); });
      cast.as(p.skin, () => { along(cast, hand, wrist, [s, 0.4, 0], (l) => { cast.put([0, 0, 0], I3, [1, 1, 0.5], () => { cast.turn([[0, -0.02], [0.028, 0], [0.043, l * 0.4], [0.04, l * 0.9]], 11); }); }); });
      if (w.has('tassels')) cast.as(painted('#c8532a', '#7a2c14', 0.9), () => { cast.stem([[s * 0.13, 1.34, 0.142], [s * 0.135, 1.27, 0.166], [s * 0.135, 1.2, 0.17]], [0.006, 0.012, 0.02], 7, {}, 2); });
    }
    mask(cast, p.dark ?? painted('#5e1c16', '#2c0e0b', 0.35), laces);
    helmet(cast, w, laces, p.hair ?? iron, gilt, false);
  });
  legs(cast, w, laces, under, iron, p.base ?? painted('#26201d', '#141110', 0.4), seated);
};

/** Iron splints on a sleeve or a shin: a ribbed shell over its front. */
function splints(cast: Cast, a: V3, b: V3, front: V3, r0: number, r1: number, n: number): void {
  along(cast, a, b, front, (l) => { cast.lattice(3, 2 * n + 1, (i, j) => { const u = (j / (2 * n)) * 2 - 1, r = mix(r0, r1, i / 2) + 0.004 * Math.cos(Math.PI * j); return [r * Math.sin(u * 1.7), mix(0.04, l * 0.9, i / 2), r * Math.cos(u * 1.7)]; }, { shade: (_, j) => (j % 2 === 0 ? 1 : 0.5) }); });
}

/** The cuirass and its skirt of flaps. */
function trunk(cast: Cast, w: { has(flag: string): boolean }, laces: Laces, lacquer: Paint, gilt: Paint, hide: Paint, flaps: number, great: boolean): void {
  const plated = w.has('plates'), torso = w.has('torso'), wall = (u: number, v: number, off: number): V3 => loft(HOLLOW, v, u * TAU - Math.PI, off);
  if (torso || plated) {
    cast.as(lacquer, () => { cast.lattice(9, 36, (i, j) => wall(j / 36, i / 8, 0), { wrap: true }); for (const v of [0.24, 0.46, 0.68]) cast.stem(Array.from({ length: 21 }, (_, i) => wall(i / 20, v, 0.001)), Array.from({ length: 21 }, () => 0.004), 4, {}, 1); });
    if (plated) { laced(cast, 2, 37, laces, (u, v, off) => wall(u, mix(0.78, 1, v), 0.004 + off)); cast.as(iron(), () => { cast.ball([0, 1.13, 0.15], [0.05, 0.045, 0.02], 12, 7); for (let i = 0; i < 5; i += 1) { const a = i * 1.257; cast.ball([0.05 * Math.sin(a), 1.13 + 0.045 * Math.cos(a), 0.15], [0.024, 0.024, 0.014], 7, 5); } }); }
    if (torso) { const b = new Brush(cast, { at: wall, round: () => 2.6 }, 0.0016); for (let i = 0; i < 7; i += 1) { const u = (i + 0.5) / 7; b.curve(laces.board, [[u - 0.05, 0.2], [u + 0.03, 0.4], [u - 0.03, 0.62], [u + 0.04, 0.9]], [0.03, 0.05, 0.02], 5).ring(laces.board, 0.02, 0.07, 30); } cast.as(lacquer, () => { for (const z of SIDES) for (const s of SIDES) cast.put([s * 0.062, 1.36, z * 0.122], I3, 1, () => { cast.ball([0, 0, 0], [0.066, 0.075, 0.007], 14, 8); }); }); }
  } else laced(cast, great ? 5 : 7, 37, laces, wall);
  if (!torso) cast.as(lacquer, () => { cast.stem(Array.from({ length: 21 }, (_, i) => loft(HOLLOW, 1, (i / 20) * TAU, 0.003)), Array.from({ length: 21 }, () => 0.01), 6, {}, 1); for (const s of SIDES) cast.bar([[s * 0.1, 1.345, 0.12], [s * 0.115, 1.4, 0.03], [s * 0.1, 1.35, -0.12]], [0.022, 0.026, 0.022], 7, { flat: 0.5 }); });
  if (great) {
    // The leather over its breast, with faded flowers and a gilt edge.
    const b = new Brush(cast, { at: (u, v, off) => loft(HOLLOW, mix(0.04, 0.97, v), (u - 0.5) * 1.9, 0.012 + off), round: () => 0.9 }, 0.0014);
    sheet(cast, hide, 8, 13, (u, v) => b.wall.at(u, v, 0));
    for (const [u, v] of [[0.2, 0.2], [0.5, 0.36], [0.8, 0.2], [0.2, 0.66], [0.5, 0.8], [0.8, 0.66]] as const) b.blot({ ...hide, hex: lit(hide.hex, 0.62) }, u, v, (a) => 0.085 * (0.72 + 0.28 * Math.cos(5 * a)), 20).over().blot(gilt, u, v, () => 0.022, 8).bare();
    b.stroke(gilt, [[0.02, 0.01], [0.02, 0.99], [0.98, 0.99], [0.98, 0.01]], 0.03);
  }
  // The skirt: four broad flaps that make a square, or seven narrow ones.
  const half = TAU / flaps / 2 - (flaps === 4 ? 0.01 : 0.03), square = (a: number): number => (flaps === 4 ? (Math.sin(a) ** 4 + Math.cos(a) ** 4) ** -0.25 : 1), low = flaps === 4 ? 0.6 : 0.68, x = flaps === 4 ? 0.3 : 0.262, z = flaps === 4 ? 0.28 : 0.228;
  for (let k = 0; k < flaps; k += 1) laced(cast, 5, flaps === 4 ? 17 : 9, laces, (u, v, off) => { const a = (k / flaps) * TAU + (u * 2 - 1) * half * mix(1, 0.94, v), r = square(a) ** (1 - 0.7 * v); return [(mix(x, 0.176, v) + off) * r * Math.sin(a), mix(low, 0.955, v), (mix(z, 0.142, v) + off) * r * Math.cos(a)]; }, flaps === 4 ? 0.014 : 0.009);
  cast.as(DARK, () => { cast.turn([[0.19, 0.74], [0.165, 0.97]], 20); });
  if (w.has('sash')) cast.as(painted('#e6e0d2', '#b0a890', 0.9), () => { cast.stem(Array.from({ length: 23 }, (_, i) => loft(HOLLOW, 0.02, (i / 22) * TAU, 0.012)), Array.from({ length: 23 }, () => 0.021), 7, {}, 1); cast.ball([0.03, 0.965, 0.168], [0.036, 0.026, 0.024], 9, 6); });
}
const iron = (): Paint => painted('#3a3431', '#1c1816', 0.4);

/** The mask under the helmet: cheeks, chin, nose and a white moustache, and its bib. */
function mask(cast: Cast, paint: Paint, laces: Laces): void {
  const cheek = (u: number, v: number, off = 0): V3 => { const a = (u * 2 - 1) * 1.45, r = mix(0.74, 1, Math.sin(Math.min(1, v * 1.4) * Math.PI * 0.5)); return [(0.083 * r + off) * Math.sin(a), mix(1.412, 1.512, v) + 0.02 * Math.abs(u * 2 - 1) ** 2 * v, (0.104 * r + 0.012 * Math.exp(-((a / 0.3) ** 2)) * (1 - v) + off) * Math.cos(a)]; };
  cast.as(DARK, () => { cast.ball([0, 1.53, 0.008], [0.09, 0.07, 0.092], 12, 8); });
  cast.as(paint, () => { cast.lattice(6, 17, (i, j) => cheek(j / 16, i / 5)); cast.stem([[0, 1.53, 0.1], [0, 1.505, 0.122], [0, 1.486, 0.124], [0, 1.478, 0.106]], [0.008, 0.011, 0.015, 0.008], 7, {}, 3); });
  cast.as(painted('#1a1110'), () => { cast.stem([cheek(0.4, 0.42, 0.001), cheek(0.5, 0.5, 0.002), cheek(0.6, 0.42, 0.001)], [0.003, 0.0055, 0.003], 5, {}, 3); });
  cast.as(painted('#d8d0c0', '#a89c86', 0.9), () => { for (const s of SIDES) cast.stem([cheek(0.5 + s * 0.02, 0.62, 0.004), cheek(0.5 + s * 0.1, 0.56, 0.01), cheek(0.5 + s * 0.17, 0.36, 0.012)], [0.004, 0.006, 0.0015], 5, {}, 3); });
  laced(cast, 3, 11, laces, (u, v, off) => { const a = (u * 2 - 1) * 1.35; return [(mix(0.13, 0.086, v) + off) * Math.sin(a), mix(1.33, 1.422, v), (mix(0.158, 0.1, v) + off) * Math.cos(a)]; });
}

/** The helmet: a ribbed bowl, a peak, a guard round the neck with its turned-back wings, and what rises over the brow. */
function helmet(cast: Cast, w: { has(flag: string): boolean }, laces: Laces, bowl: Paint, gilt: Paint, great: boolean): void {
  const cone = w.has('cone');
  cast.as(bowl, () => {
    if (cone) cast.stem([[0, 1.55, 0], [0, 1.64, 0], [0, 1.78, -0.012], [0, 1.92, -0.02], [0.004, 2.03, -0.012]], [0.126, 0.12, 0.076, 0.044, 0.02], 22, { front: [0, 0, 1], flat: 1.06 }, 4);
    else cast.lattice(8, 48, (i, j) => loft(BOWL, i / 7, (j / 48) * TAU, i > 6.5 ? 0 : 0.0032 * Math.cos(Math.PI * j)), { wrap: true, shade: (_, j) => (j % 2 === 0 ? 1 : 0.6) });
    for (const under of [0, 0.004]) cast.grid(3, 15, (i, j) => { const a = ((j / 14) * 2 - 1) * 1.02, q = loft(BOWL, 0.02, a, 0.052 * (1 - i / 2) * Math.cos(a * 0.9)); return [q[0], 1.532 + 0.016 * i - under, q[2]]; }, { flip: under > 0 });
  });
  const wide = great ? 0.35 : 0.226, deep = great ? 0.31 : 0.214, low = great ? 1.47 : 1.395, from = great ? 0.62 : 0.86;
  laced(cast, 5, great ? 41 : 27, great ? { silk: laces.board, board: laces.board, hem: laces.hem ?? laces.silk } : laces, (u, v, off) => { const a = from + u * (TAU - 2 * from), t = great ? v ** 1.25 : v; return [(mix(wide, 0.124, t) + off) * Math.sin(a), mix(low, 1.56, v), (mix(deep, 0.138, t) + off) * Math.cos(a)]; });
  // Its inside, seen from under a wide one.
  sheet(cast, DARK, 2, great ? 41 : 27, (u, v) => { const a = TAU - from - u * (TAU - 2 * from); return [(mix(wide, 0.12, v) - 0.004) * Math.sin(a), mix(low, 1.55, v), (mix(deep, 0.134, v) - 0.004) * Math.cos(a)]; });
  for (const s of SIDES) cast.as(great ? gilt : laces.board, () => { for (const f of [1, -1]) cast.grid(3, 4, (i, j) => { const x = j / 3; return [s * (0.1 + 0.022 * i + (great ? 0.09 : 0.055) * x), 1.5 + 0.034 * i, 0.118 - 0.05 * x * x + f * 0.003]; }, { flip: f * s < 0 }); });
  cast.as(gilt, () => {
    if (!cone) cast.turn([[0.02, 1.674], [0.016, 1.684], [0.02, 1.69], [0.008, 1.7], [0, 1.704]], 10);
    cast.stem(Array.from({ length: 13 }, (_, i): V3 => { const q = loft(BOWL, 0.02, ((i / 12) * 2 - 1) * 1.02, 0.053 * Math.cos(((i / 12) * 2 - 1) * 0.9)); return [q[0], 1.532, q[2]]; }), Array.from({ length: 13 }, () => 0.0035), 5, {}, 1);
    for (const s of SIDES) {
      if (great) cast.stem([[s * 0.016, 1.585, 0.145], [s * 0.04, 1.63, 0.172], [s * 0.05, 1.72, 0.172], [s * 0.1, 1.78, 0.15], [s * 0.2, 1.81, 0.12]], [0.014, 0.018, 0.022, 0.03, 0.008], 7, { flat: 0.24 }, 5);
      else if (w.has('horns')) cast.stem([[s * 0.012, 1.572, 0.142], [s * 0.075, 1.61, 0.15], [s * 0.135, 1.7, 0.138], [s * 0.168, 1.82, 0.11], [s * 0.176, 1.9, 0.09]], [0.012, 0.02, 0.032, 0.028, 0.006], 7, { flat: 0.18 }, 4);
      else if (w.has('tall')) cast.stem([[s * 0.09, 1.585, 0.1], [s * 0.135, 1.66, 0.1], [s * 0.15, 1.8, 0.09], [s * 0.14, 2.02, 0.07]], [0.014, 0.018, 0.018, 0.013], 7, { flat: 0.4 }, 4);
      else if (w.has('rods')) for (const k of [0, 1]) cast.stem([[s * 0.1, 1.6, 0.1], [s * (0.1 - 0.05 * k), 1.78, 0.1 + 0.01 * k], [s * (0.09 - 0.16 * k), 1.98 - 0.09 * k, 0.09]], [0.008, 0.008, 0.005], 6, {}, 3);
    }
  });
  if (w.has('wings')) cast.as(bowl, () => { for (const s of SIDES) cast.ball([s * 0.17, 1.625, 0.07], [0.068, 0.045, 0.006], 14, 6); });
  if (w.has('wings')) cast.as(gilt, () => { cast.stem([[0, 1.4, 0.17], [0, 1.5, 0.178], [0, 1.58, 0.17]], [0.022, 0.028, 0.012], 8, {}, 3); for (const s of SIDES) cast.stem([[0, 1.52, 0.18], [s * 0.05, 1.56, 0.19], [s * 0.06, 1.48, 0.21]], [0.008, 0.009, 0.003], 5, {}, 3); });
  if (w.has('plume')) cast.as(DARK, () => { for (let i = 0; i < 12; i += 1) { const s = i % 2 === 0 ? 1 : -1, k = Math.floor(i / 2) / 5; cast.stem([[s * 0.03, 1.69, -0.02], [s * (0.11 + 0.02 * k), 1.62, 0.05 - 0.14 * k], [s * (0.15 + 0.03 * k), 1.44, 0.07 - 0.17 * k], [s * (0.15 + 0.09 * k), 1.2 - 0.05 * k, 0.09 - 0.16 * k]], [0.016, 0.026, 0.02, 0.004], 6, {}, 4); } });
}

/** Breeches to the knee and splinted shins, or an apron spread over the box the suit sits on. */
function legs(cast: Cast, w: { has(flag: string): boolean }, laces: Laces, under: Paint, iron_: Paint, base: Paint, seated: boolean): void {
  const marks = painted('#d8cfb8', '#a89c80', 0.9), ties = w.has('tassels') ? painted('#7f9a4a', '#4a5a2c', 0.9) : painted('#5a8aa0', '#2f4a58', 0.9);
  if (seated) {
    const lap = (u: number, v: number, off: number): V3 => { const k = u * 2 - 1, b = 1 - v; return [k * mix(0.29, 0.385, b), mix(0.27, 0.6, v ** 0.8), 0.17 + 0.09 * b - 0.12 * k * k + off]; }, b = new Brush(cast, { at: (u, v, off) => lap(u, mix(0.45, 1, v), off), round: () => 3.6 }, 0.0016);
    sheet(cast, under, 6, 17, (u, v) => lap(u, mix(0.44, 1, v), 0));
    if (w.has('letters')) for (let i = 0; i < 24; i += 1) { const u = 0.04 + 0.92 * ((i % 12) / 11), v = i < 12 ? 0.25 : 0.62; b.stroke(marks, [[u - 0.018, v], [u + 0.018, v + 0.02]], 0.03).stroke(marks, [[u, v - 0.1], [u + 0.004, v + 0.12]], 0.03); }
    laced(cast, 4, 25, laces, (u, v, off) => lap(u, v * 0.46, 0.004 + off));
    cast.as(DARK, () => { cast.grid(2, 9, (i, j) => { const q = lap(1 - j / 8, i, -0.008); return q; }); });
    cast.as(painted('#6a4428', '#3a2414', 0.6), () => { cast.box([-0.21, -0.03, -0.27], [0.21, 0.44, 0.13]); });
  }
  for (const s of SIDES) {
    const knee: V3 = seated ? [s * 0.088, 0.4, 0.29] : [s * 0.128, 0.5, 0.03], ankle: V3 = seated ? [s * 0.082, 0.07, 0.27] : [s * 0.13, 0.09, 0];
    if (!seated) {
      cast.as(under, () => { cast.put([s * 0.108, 0, 0.012], I3, [1, 1, 0.92], () => { cast.turn([[0.085, 0.42], [0.112, 0.418, 1], [0.108, 0.56], [0.098, 0.74], [0.085, 0.9]], 20); }); });
      const b = new Brush(cast, { at: (u, v, off) => { const a = (u - 0.5) * 3, r = mix(0.112, 0.1, v) + off; return [s * 0.108 + r * Math.sin(a), mix(0.42, 0.72, v), 0.012 + r * 0.92 * Math.cos(a)]; }, round: () => 1.1 }, 0.0016);
      for (let i = 0; i < 9; i += 1) b.stroke(marks, [[(i + 0.5) / 9, 0.02], [(i + 0.5) / 9, 0.98]], 0.022);
      b.stroke(ties, [[0.01, 0.03], [0.99, 0.03]], 0.05);
    }
    cast.as(under, () => { cast.stem([[knee[0], knee[1] + 0.03, knee[2] - 0.02], knee, ankle], [0.055, 0.06, 0.04], 11, {}, 4); });
    cast.as(iron_, () => { splints(cast, ankle, knee, [0, 0, 1], 0.047, 0.07, 6); cast.ball([knee[0], knee[1] - 0.004, knee[2] + 0.034], [0.054, 0.058, 0.04], 10, 7); });
    cast.as(ties, () => { for (const t of [0.12, 0.78]) { const y = mix(ankle[1], knee[1], t), z = mix(ankle[2], knee[2], t), x = mix(ankle[0], knee[0], t), r = mix(0.05, 0.07, t); cast.stem(Array.from({ length: 13 }, (_, i): V3 => [x + r * Math.sin((i / 12) * TAU), y, z + r * Math.cos((i / 12) * TAU)]), Array.from({ length: 13 }, () => 0.007), 5, {}, 1); } });
    cast.as(painted('#3a2a20', '#1c1410', 0.95), () => { const [x, , z] = ankle; cast.stem([[x, 0.045, z - 0.05], [x, 0.05, z + 0.03], [x + s * 0.016, 0.034, z + 0.13], [x + s * 0.02, 0.022, z + 0.19]], [0.044, 0.05, 0.042, 0.024], 10, { front: [0, 1, 0], flat: 0.85 }, 3); });
  }
  if (!seated) cast.as(base, () => { cast.box([-0.28, -0.05, -0.17], [0.28, 0, 0.26]); });
}

const COAT: Loft = [[0.84, 0.166, 0.128, 0.132], [0.96, 0.158, 0.124, 0.12], [1.08, 0.166, 0.142, 0.126], [1.22, 0.192, 0.156, 0.138], [1.33, 0.19, 0.138, 0.13], [1.41, 0.13, 0.1, 0.1], [1.45, 0.1, 0.096, 0.1], [1.5, 0.094, 0.104, 0.112], [1.6, 0.098, 0.112, 0.122], [1.67, 0.082, 0.092, 0.1], [1.72, 0.044, 0.048, 0.052], [1.75, 0.012, 0.012, 0.012]];
/** Mail from crown to heel with small plates let into it in upright rows: a rider's from Sindh, two peaked holes in its hood to see by. */
const mail: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'steel'), rings = p.cloth ?? painted('#6b6152', '#3a342b', 0.5), scale = p.gilt ?? painted('#9a8a66', '#5a4e36', 0.45), link = (i: number, j: number): number => ((i + j) % 2 === 0 ? 1 : 0.42);
  /** Rows of plates up a wall: `n` across, `m` up. */
  const rows = (at: (u: number, v: number, off: number) => V3, n: number, m: number, long: number): void => { const b = new Brush(cast, { at, round: () => long }, 0.002); cast.as(scale, () => { for (let i = 0; i < n; i += 1) for (let k = 0; k < m; k += 1) b.stroke(scale, [[(i + 0.5) / n, (k + 0.06) / m], [(i + 0.5) / n, (k + 0.9) / m]], (0.62 * long) / n); }); };
  cast.as(rings, () => { cast.lattice(44, 40, (i, j) => loft(COAT, i / 43, (j / 40) * TAU), { wrap: true, shade: link }); });
  rows((u, v, off) => loft(COAT, mix(0.02, 0.36, v), (u - 0.5) * TAU, off), 14, 5, 2.4);
  cast.as(DARK, () => { for (const s of SIDES) { const at = (x: number, y: number): V3 => { const q = loft(COAT, (7 + (y - 1.5) / 0.1) / 11, 0); return [s * x, y, Math.sqrt(Math.max(0, 1 - (x / 0.1) ** 2)) * q[2] * 1.02 + 0.004]; }; const [a, b, c] = [at(0.016, 1.52), at(0.058, 1.545), at(0.034, 1.61)]; for (const o of [0, 0.001]) { const i = [a, b, c].map((q) => cast.vertex(q[0], q[1], q[2] + o, s * 0.2, 0, 1)); if (s > 0) cast.tri(i[0] ?? 0, i[1] ?? 0, i[2] ?? 0); else cast.tri(i[0] ?? 0, i[2] ?? 0, i[1] ?? 0); } } });
  cast.as(painted('#b06a42', '#6a3a22', 0.8), () => { for (let i = 0; i < 6; i += 1) for (const s of SIDES) { const y = 1.02 + 0.055 * i, q = loft(COAT, 0.1 + 0.042 * i, 0, 0.004); cast.bar([[-s * 0.018, y, q[2] - 0.001], [s * 0.018, y + 0.045, q[2]]], [0.003, 0.003], 4); } });
  for (const s of SIDES) {
    const limb = (a: V3, b: V3, r0: number, r1: number, up: number, m: number): void => { along(cast, b, a, [0, 0, 1], (l) => { const at = (u: number, v: number, off: number): V3 => { const r = mix(r1, r0, v) + off; return [r * Math.sin((u - 0.5) * TAU), v * l, r * Math.cos((u - 0.5) * TAU)]; }; cast.as(rings, () => { cast.lattice(up, 14, (i, j) => at(j / 14, i / (up - 1), 0), { wrap: true, shade: link }); }); if (m > 0) rows((u, v, off) => at(u, mix(0.03, 0.97, v), off), 7, m, 1); }); };
    limb([s * 0.17, 1.35, 0], [s * 0.285, 1.07, -0.02], 0.07, 0.056, 9, 0);
    limb([s * 0.092, 0.9, 0], [s * 0.122, 0.5, 0.02], 0.09, 0.066, 11, 3);
    limb([s * 0.122, 0.5, 0.02], [s * 0.13, 0.08, 0], 0.066, 0.046, 11, 3);
    cast.as(p.skin, () => { along(cast, [s * 0.292, 0.86, 0.07], [s * 0.285, 1.07, -0.02], [s, 0, 0.3], (l) => { cast.turn([[0.036, 0, 1], [0.048, l * 0.5], [0.054, l * 0.86], [0.04, l * 1.1]], 14); }); });
    cast.as(rings, () => { cast.ball([s * 0.286, 0.79, 0.095], [0.028, 0.068, 0.042], 10, 7); cast.stem([[s * 0.13, 0.05, -0.05], [s * 0.132, 0.055, 0.04], [s * 0.148, 0.036, 0.14], [s * 0.155, 0.028, 0.2]], [0.044, 0.05, 0.042, 0.022], 11, { front: [0, 1, 0], flat: 0.85 }, 3); });
  }
  cast.as(p.skin, () => { cast.turn([[0.03, 1.735], [0.02, 1.752], [0.008, 1.765], [0.006, 1.79], [0, 1.8]], 9); });
  cast.as(p.base ?? painted('#8d8d8b', '#6a6a68', 0.6), () => { cast.put([0, 0, 0.04], I3, 1, () => { cast.turn([[0.3, -0.03], [0.3, -0.004, 1], [0.296, 0, 1], [0, 0]], 30); }); });
};

export const LACED: Readonly<Record<string, Maker>> = { gusoku, mail };
