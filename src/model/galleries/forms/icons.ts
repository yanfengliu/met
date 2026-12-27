/**
 * Small works that visitors come for, each unlike anything else in the house: the ivory mask of a queen mother of Benin and the brass head of a king, the harp player of the Cyclades, the lips
 * and chin of a queen in yellow jasper, and the seated cats of Bastet in bronze. Drawn after The Met's own pictures of them (docs/research/interior-images.md #220). Worker-safe.
 */
import { Field } from '../../collection/sculpture/field.js';
import { add, basisFrom, I3, mix, noise, rotX, rotY, rotZ, smooth, sub } from '../../collection/sculpture/vec.js';
import type { M3, V3 } from '../../collection/sculpture/vec.js';
import { aura } from './bases.js';
import { figure } from './figure.js';
import { face, hairline, placed, surfaceOf } from './head.js';
import type { HeadSpec } from './head.js';
import { idolHead } from './idol.js';
import { board } from './joint.js';
import { latona } from './latona.js';
import { lit, painted, paintOf } from './palette.js';
import type { Bones, Limb } from './pose.js';
import { dims } from './seats.js';
import { paintsOf } from './work.js';
import type { Maker } from './work.js';

/** A block and a pin under what is `low` at its foot, in the head's own millimetres. */
const stand = (cast: Parameters<Maker>[0], low: number, z: number, wide: number): void => {
  cast.as(painted('#1d1b1a', '#0f0e0e', 0.5), () => { cast.box([-wide, low - 46, z - wide * 0.8], [wide, low - 16, z + wide * 0.8]); cast.bar([[0, low - 18, z], [0, low + 34, z]], [4.5, 4.5], 8); });
};

/** The mask, in millimetres of a living face: heavy lids, two strips of iron let into the brow, a band of close hair, a crown and a collar of small bearded heads. */
const iyoba: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'ivory'), iron = painted('#4a2a1c', '#2a1710', 0.7), spec: HeadSpec = { look: 'african', female: true, eyes: 'low', mask: true, seed: 11 }, at = surfaceOf(spec);
  cast.use(p.skin);
  cast.put([0, 0, 0], I3, [1, 1, 0.66], () => {
    face(cast, spec, { skin: p.skin, white: p.skin, dark: iron }, false);
    // The hair: four rows of small beads over the brow, from temple to temple.
    const C = 41;
    cast.lattice(9, C, (i, j) => {
      const t = mix(-0.21, 0.21, Math.max(0, Math.min(1, j / (C - 1)))), q = at(hairline((t + 1) % 1, 0, 0) - 1.26 * i, (t + 1) % 1), end = i <= 0 || i >= 8 ? 0 : 1, out = end * (4.4 + 2.6 * Math.cos(Math.PI * i) * Math.cos(Math.PI * j)), n = Math.hypot(q[0], q[1] - 22, q[2] + 22);
      return [q[0] + (q[0] / n) * out, q[1] + ((q[1] - 22) / n) * out, q[2] + ((q[2] + 22) / n) * out];
    }, { bumps: true, shade: (i, j) => 0.78 + 0.22 * Math.cos(Math.PI * i) * Math.cos(Math.PI * j) });
    cast.as(iron, () => { for (const s of [-1, 1]) cast.bar([24, 34, 46, 58].map((y): V3 => { const q = placed(at, s * 9, y); return [q[0], q[1], q[2] + 1.2]; }), [3.6, 3.8, 3.8, 3.4], 6, { flat: 0.35 }); });
    /** One small head with its brimmed hat and its beard of two fish, standing out from the middle by the way `(x, y)`. */
    const person = (o: V3, x: number, y: number, k: number): void => {
      const on = (a: number, b: number, z = 0): V3 => [o[0] + (x * b + y * a) * k, o[1] + (y * b - x * a) * k, o[2] + z * k];
      cast.ball(on(0, 4), [7.4 * k, 8.4 * k, 7 * k], 7, 5); cast.bar([on(-10, 12.5), on(0, 14, 2.5), on(10, 12.5)], [2 * k, 3.6 * k, 2 * k], 5); cast.ball(on(0, 17), [5.6 * k, 5.6 * k, 5 * k], 6, 3);
      for (const s of [-1, 1]) cast.bar([on(s * 3.5, -2, 4), on(s * 8.5, -8, 2), on(s * 5, -13, 0)], [2 * k, 2.2 * k, 1.2 * k], 4);
    };
    const arc = (n: number, x: number, y: number, z: number, a: number, r: number): void => { cast.bar(Array.from({ length: n }, (_, i): V3 => { const e = a * ((2 * i) / (n - 1) - 1); return [x * Math.sin(e), (y < 0 ? -36 : 32) + y * Math.cos(e), z]; }), Array.from({ length: n }, () => r), 6); };
    for (let i = -5; i <= 5; i += 1) { const a = i * 0.25; person([85 * Math.sin(a), 32 + 95 * Math.cos(a), -6], Math.sin(a), Math.cos(a), 1.16); }
    arc(17, 85, 91, -8, 1.42, 4.6);
    // The collar's heads hang from a band under the chin, and a dark rim closes it.
    for (let i = -6; i <= 6; i += 1) { const a = i * 0.225; person([88 * Math.sin(a), -36 - 82 * Math.cos(a), -12], Math.sin(a), -Math.cos(a), 0.94); }
    arc(19, 80, -72, -10, 1.5, 6); arc(19, 108, -106, -16, 1.46, 3.6); cast.as(iron, () => { arc(19, 112, -110, -18, 1.42, 2.4); });
    // The lugs that held cords, at the temples and under the ears.
    for (const s of [-1, 1]) for (const y of [44, -26]) board(cast, [Math.min(s * 74, s * 94), y - 5, -20], [Math.max(s * 74, s * 94), y + 5, -4], 2, 40);
  });
  stand(cast, cast.bounds().min[1], -12, 44);
};

/** The head of a king of Benin in brass, in millimetres: a woven cap to the brow, strings of coral down either side, a collar of coils that spreads to the altar it stood on. */
const oba: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'bronze'), dark = { ...p.skin, hex: lit(p.skin.hex, 0.45), under: lit(p.skin.hex, 0.3) }, pale = { ...p.skin, hex: lit(p.skin.hex, 1.35) };
  cast.use(p.skin);
  face(cast, { look: 'african', eyes: 'open', seed: 7 }, { skin: p.skin, white: pale, dark, lips: p.skin }, true);
  // The cap is plaited: strands over and under one another, the hollows dark.
  const rows = 15, cols = 52, over = (i: number, j: number): number => Math.cos(Math.PI * i) * Math.cos(Math.PI * j);
  cast.lattice(rows, cols, (i, j) => {
    const s = Math.max(0, Math.min(1, i / (rows - 1))) * (Math.PI / 2), a = (j / cols) * 2 * Math.PI, k = Math.cos(s * 0.995) ** 0.42, r = 1 + 0.026 * over(i, j) * smooth(rows - 1, rows - 3, i), c = Math.cos(a);
    return [97 * k * r * Math.sin(a), 46 + 88 * Math.sin(s) ** 1.15 + 4 * Math.max(0, c) * Math.cos(s), -17 + (c > 0 ? 110 : 112) * k * r * c];
  }, { wrap: true, shade: (i, j) => 0.72 + 0.28 * over(i, j) });
  const round = (y: number, x: number, z: number, n: number): readonly V3[] => Array.from({ length: n + 1 }, (_, i): V3 => { const a = (i / n) * 2 * Math.PI; return [x * Math.sin(a), y + 4 * Math.max(0, Math.cos(a)), -17 + z * Math.cos(a)]; });
  for (const y of [41, 49]) cast.bar(round(y, 100, 114, 36), Array.from({ length: 37 }, () => 4.6), 5);
  // A string of beads falls from the cap over the brow.
  const beads = (line: readonly V3[], r: number): void => { const n = line.length - 1; cast.bar(line, line.map((_, i) => (i % 2 === 0 || i === n ? r * 0.62 : r)), 4); };
  const run = (a: V3, b: V3, c: V3, n: number): readonly V3[] => Array.from({ length: n + 1 }, (_, i): V3 => { const t = i / n, m = (u: number, v: number, x: number): number => (1 - t) * (1 - t) * u + 2 * t * (1 - t) * v + t * t * x; return [m(a[0], b[0], c[0]), m(a[1], b[1], c[1]), m(a[2], b[2], c[2])]; });
  beads(run([0, 44, 97], [0, 28, 99], [0, 14, 95], 8), 4.4);
  // The strings at the sides, five abreast, from the temples to the collar's edge.
  for (const s of [-1, 1]) for (let i = 0; i < 5; i += 1) beads(run([s * (92 - 3 * i), 42, 40 - 11 * i], [s * (92 + 2 * i), -64, 46 - 14 * i], [s * (121 + 1.5 * i), -163, 52 - 20 * i], 24), 6.4);
  // The collar: coils round the neck, then a broad plaited skirt.
  const coils: (readonly [number, number])[] = []; for (let i = 0; i < 5; i += 1) coils.push([80 + 0.8 * i, -108 - 7 * i], [86 + 0.8 * i, -111.5 - 7 * i]);
  cast.put([0, 0, -8], I3, [0.94, 1, 1], () => { cast.turn([...coils, [84, -146] as const].reverse(), 32); });
  cast.lattice(9, 60, (i, j) => { const t = Math.max(0, Math.min(1, i / 8)), a = (j / 60) * 2 * Math.PI, r = 84 + 56 * Math.sin(t * 1.5) + 2.6 * over(i, j) * smooth(0, 0.15, t) * smooth(1, 0.85, t); return [r * Math.sin(a), -140 - 40 * t - 5 * smooth(0.86, 1, t), -8 + r * 0.98 * Math.cos(a)]; }, { wrap: true, down: true, shade: (i, j) => 0.74 + 0.26 * over(i, j) });
  cast.put([0, 0, -8], I3, [1, 1, 0.98], () => { cast.turn([[60, -194], [140, -194, 1], [140, -184]], 36); });
};

/** A man on a chair with an arched back, his head thrown up, a harp on his thigh with a bird's bill at its top: 1 high. */
const harper: Maker = (cast, w, told) => {
  const [, H] = dims(told, 0.36, 0.42), p = paintsOf(w, told, 'marble'), x = -0.045;
  cast.use(p.skin);
  cast.put([0, 0, 0], I3, H, () => {
    // The chair.
    board(cast, [-0.15, 0.345, -0.27], [0.15, 0.39, 0.02], 0.012, 0.1);
    for (const [a, b] of [[-0.125, -0.245], [0.125, -0.245], [-0.125, -0.005], [0.125, -0.005]] as const) cast.bar([[a, 0, b], [a, 0.36, b]], [0.027, 0.025], 9);
    cast.bar([[-0.125, 0.37, -0.25], [-0.128, 0.62, -0.262], [-0.095, 0.75, -0.268], [0, 0.79, -0.27], [0.095, 0.75, -0.268], [0.128, 0.62, -0.262], [0.125, 0.37, -0.25]], [0.022, 0.022, 0.021, 0.021, 0.021, 0.022, 0.022], 9); cast.bar([[-0.12, 0.56, -0.258], [0.12, 0.56, -0.258]], [0.016, 0.016], 8);
    // The man: a slim trunk, long legs, broad calves, feet with their toes up.
    cast.stem([[0, 0.4, -0.13], [0, 0.47, -0.135], [0, 0.58, -0.145], [0, 0.69, -0.14], [0, 0.755, -0.13], [0, 0.79, -0.125]], [0.088, 0.09, 0.074, 0.096, 0.082, 0.042], 18, { flat: 0.7 });
    cast.bar([[0, 0.76, -0.125], [0, 0.855, -0.1]], [0.04, 0.036], 12); cast.put([0, 0.905, -0.088], rotX(-24), 1, () => { idolHead(cast, 'cyclades', 0.068, 0.098, 0.1, told.seed, 0.8); });
    for (const s of [-1, 1]) {
      cast.ball([s * 0.066, 0.905, -0.1], [0.012, 0.026, 0.018], 8, 5);
      cast.stem([[s * 0.05, 0.43, -0.13], [s * 0.068, 0.435, 0.0], [s * 0.076, 0.43, 0.1], [s * 0.078, 0.37, 0.138], [s * 0.078, 0.22, 0.118], [s * 0.076, 0.09, 0.1], [s * 0.076, 0.035, 0.1]], [0.056, 0.054, 0.047, 0.044, 0.044, 0.028, 0.026], 12);
      cast.stem([[s * 0.076, 0.03, 0.08], [s * 0.08, 0.03, 0.135], [s * 0.084, 0.022, 0.19]], [0.026, 0.032, 0.02], 9, { front: [0, 1, 0], flat: 0.6 });
    }
    cast.stem([[-0.09, 0.735, -0.135], [-0.125, 0.66, -0.07], [-0.13, 0.6, 0.01], [-0.095, 0.655, 0.1], [x - 0.012, 0.72, 0.205]], [0.034, 0.033, 0.031, 0.027, 0.02], 10); cast.stem([[x - 0.02, 0.71, 0.2], [x - 0.004, 0.745, 0.232], [x + 0.02, 0.75, 0.226]], [0.02, 0.017, 0.01], 7);
    cast.stem([[0.09, 0.735, -0.135], [0.13, 0.65, -0.08], [0.128, 0.575, 0.0], [0.075, 0.585, 0.09], [x + 0.03, 0.605, 0.15]], [0.034, 0.033, 0.031, 0.027, 0.02], 10); cast.stem([[x + 0.035, 0.6, 0.145], [x + 0.01, 0.625, 0.18], [x, 0.655, 0.18]], [0.02, 0.016, 0.009], 7);
    // The harp: a sounding box along the thigh, a neck that rises and bends back to a bird's bill.
    cast.stem([[x, 0.505, -0.03], [x, 0.5, 0.09], [x, 0.485, 0.25]], [0.026, 0.032, 0.036], 10, { flat: 0.8 });
    cast.bar([[x, 0.48, 0.245], [x, 0.6, 0.262], [x, 0.76, 0.25], [x, 0.9, 0.19], [x, 0.965, 0.11], [x, 0.955, 0.04], [x, 0.9, 0.005]], [0.026, 0.021, 0.021, 0.021, 0.022, 0.022, 0.018], 10); cast.stem([[x, 0.955, 0.12], [x, 1.0, 0.145], [x, 0.99, 0.185]], [0.018, 0.017, 0.006], 7);
  });
};

/** The fragment, in millimetres of a living face: from under the nose to the throat, polished like glass, its breaks dull. */
const lowerface: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'marble'), at = surfaceOf({ look: 'amarna', female: true, seed: 5 }), R = 38, C = 40, dull = { ...p.skin, rough: 0.75, hex: p.skin.under };
  const top = (t: number): number => 33.6 + 9 * t + 1.1 * noise(t * 30, 2.2) + 26 * Math.max(0, Math.abs(t) - 0.15), low = (t: number): number => 55 - 20 * Math.max(0, Math.abs(t) - 0.12) + 1.2 * noise(t * 24, 7.7);
  const on = (i: number, j: number): V3 => { const t = mix(-0.215, 0.215, Math.max(0, Math.min(1, j / (C - 1)))), k = Math.max(0, Math.min(1, i / (R - 1))); return at(mix(low(t), top(t), k), (t + 1) % 1); };
  cast.use({ ...p.skin, rough: 0.16 });
  cast.lattice(R, C, on);
  // Its broken edge all round, then the rough back.
  const n = 2 * (R + C - 2), rim = (k: number): V3 => { const q = ((k % n) + n) % n; return q < C - 1 ? on(0, q) : q < C + R - 2 ? on(q - (C - 1), C - 1) : q < 2 * C + R - 3 ? on(R - 1, C - 1 - (q - (C + R - 2))) : on(R - 1 - (q - (2 * C + R - 3)), 0); };
  cast.as(dull, () => {
    cast.lattice(6, n, (i, k) => { const e = rim(k), s = Math.max(0, Math.min(1, i / 5)), rough = i <= 0 || i >= 5 ? 0 : 3.4 * noise(e[0] * 0.07 + i, e[1] * 0.07, 4.4); return [mix(e[0], 0, s * s) + rough, mix(e[1], -78, s * s) + rough, mix(e[2], -8, Math.sin((s * Math.PI) / 2)) + rough]; }, { wrap: true, flip: true, shade: () => 0.9 });
  });
  stand(cast, cast.bounds().min[1], 14, 38);
};

/** A cat of Bastet, seated: a narrow egg of a body, forelegs like two reeds, a small round head under tall ears, the tail laid along its right side. A height of one. */
const mau: Maker = (cast, w, told) => {
  const [, H] = dims(told, 0.85, 0.44), p = paintsOf(w, told, 'bronze'), f = new Field(), dark = { ...p.skin, hex: lit(p.skin.hex, 0.42) };
  const limb = (g: Field, a: V3, b: V3, ra: readonly [number, number], rb: readonly [number, number], k: number): void => { g.cone(a, b, ra, rb, basisFrom(sub(b, a), [0, 0, 1]), { k }); };
  cast.use(p.skin);
  f.ellipsoid([0, 0.2, -0.1], [0.135, 0.205, 0.185], I3, { k: 0.02 });
  f.ellipsoid([0, 0.4, -0.015], [0.105, 0.2, 0.125], rotX(14), { k: 0.09 });
  limb(f, [0, 0.5, 0.04], [0, 0.76, 0.085], [0.078, 0.088], [0.05, 0.053], 0.06);
  f.ellipsoid([0, 0.47, 0.06], [0.082, 0.15, 0.085], I3, { k: 0.05 });
  for (const s of [-1, 1]) {
    f.ellipsoid([s * 0.095, 0.155, -0.05], [0.06, 0.145, 0.14], rotX(-12), { k: 0.025 });
    f.ellipsoid([s * 0.115, 0.03, 0.055], [0.036, 0.032, 0.12], I3, { k: 0.02 });
    limb(f, [s * 0.05, 0.43, 0.095], [s * 0.04, 0.03, 0.155], [0.046, 0.05], [0.026, 0.028], 0.02);
    f.ellipsoid([s * 0.04, 0.026, 0.19], [0.034, 0.027, 0.056], I3, { k: 0.015 });
  }
  cast.put([0, 0, 0], rotY(90), H, () => {
    cast.skin(f, [-0.19, 0, -0.32], [0.19, 0.72, 0.27], 0.03);
    // The head, finer: a round skull, broad cheeks, a short muzzle with its two pads.
    const h = new Field();
    limb(h, [0, 0.66, 0.066], [0, 0.78, 0.09], [0.054, 0.058], [0.048, 0.051], 0.01);
    h.ellipsoid([0, 0.838, 0.105], [0.079, 0.066, 0.08], I3, { k: 0.03 });
    for (const s of [-1, 1]) { h.ellipsoid([s * 0.04, 0.812, 0.128], [0.04, 0.037, 0.043], I3, { k: 0.025 }); h.ellipsoid([s * 0.017, 0.79, 0.198], [0.021, 0.018, 0.02], I3, { k: 0.012 }); h.ellipsoid([s * 0.037, 0.853, 0.15], [0.03, 0.012, 0.024], rotZ(s * 16), { k: 0.012 }); }
    h.ellipsoid([0, 0.796, 0.178], [0.034, 0.03, 0.032], I3, { k: 0.02 });
    limb(h, [0, 0.85, 0.165], [0, 0.812, 0.212], [0.02, 0.018], [0.014, 0.012], 0.016);
    h.ellipsoid([0, 0.767, 0.182], [0.022, 0.015, 0.02], I3, { k: 0.012 });
    cast.skin(h, [-0.1, 0.69, 0], [0.1, 0.92, 0.24], 0.0125);
    // Where the face lies at a place seen from the front.
    const all = h.all(), on = (x: number, y: number, off = 0): V3 => { let z = 0.26; for (let k = 0; k < 24; k += 1) z -= Math.max(0, h.evalList(all, h.count, x, y, z)) * 0.9; return [x, y, z + off]; };
    for (const s of [-1, 1]) {
      // Ears like cupped leaves, open to the front.
      const line: readonly V3[] = [[s * 0.05, 0.868, 0.07], [s * 0.062, 0.925, 0.066], [s * 0.07, 0.998, 0.056]], front: V3 = [s * 0.35, 0.1, 1];
      cast.stem(line, [0.044, 0.04, 0.005], 10, { front, flat: 0.34 }, 3);
      cast.as(dark, () => { cast.stem(line.map((q): V3 => [q[0] + s * 0.004, q[1] + 0.002, q[2] + 0.009]), [0.026, 0.026, 0.002], 8, { front, flat: 0.3 }, 3); });
      // Slanting eyes with a rim round each, the mouth under the nose.
      const eye = (u: number, up: number, off: number): V3 => on(s * (0.036 + 0.02 * u), 0.836 + 0.005 * u + up * 0.0125 * Math.sqrt(Math.max(0, 1 - u * u)), off), us = [-1, -0.75, -0.3, 0.2, 0.65, 1];
      cast.as(p.gilt ?? { ...p.skin, hex: lit(p.skin.hex, 1.5) }, () => { cast.lattice(3, 7, (r, c) => { const u = Math.max(-1, Math.min(1, c / 3 - 1)) * s; return eye(u * 0.98, r - 1, 0.0012 + 0.003 * (1 - u * u) * (1 - (r - 1) ** 2)); }); cast.ball(eye(0, 0, 0.0035), [0.0052, 0.0085, 0.0022], 8, 5); });
      cast.as(dark, () => { for (const up of [1, -1]) cast.stem(us.map((u) => eye(u, up, 0.001)), [0.0016, 0.0028, 0.0032, 0.0032, 0.0026, 0.0014], 5, {}, 2); cast.stem([on(0, 0.804, 0.001), on(s * 0.006, 0.794, 0.001), on(s * 0.02, 0.784, 0.001), on(s * 0.033, 0.788, 0.001)], [0.002, 0.0022, 0.002, 0.001], 5, {}, 3); });
    }
    cast.as(dark, () => { cast.ball(on(0, 0.81, -0.001), [0.0095, 0.006, 0.005], 8, 5); });
    cast.stem([[0.02, 0.035, -0.27], [-0.08, 0.032, -0.275], [-0.165, 0.03, -0.17], [-0.182, 0.028, -0.02], [-0.168, 0.026, 0.12], [-0.13, 0.024, 0.185]], [0.034, 0.032, 0.029, 0.027, 0.023, 0.012], 9, {}, 4);
  });
};

/** Eros asleep on his back across a rock, his head on his arm, the other arm and both feet hanging: a child in bronze on a pale stone. Metres of a figure 1.75 m tall. */
const eros: Maker = (cast, w, told) => {
  const [, H] = dims(told, 1.5, 0.72), p = paintsOf(w, told, 'green bronze'), k = H / 0.99;
  // Where his left side, his head and his breast look to: the head to the right and a little up, the breast to the visitor.
  const lies: M3 = [[0.264, -0.904, 0.336], [0.96, 0.28, 0], [-0.094, 0.323, 0.942]], limb = (l: Limb, up: V3, on: V3, tip: V3, face: V3, grip: Limb['grip']): Limb => { const joint = add(l.root, up); return { ...l, joint, end: add(joint, on), tip, face, grip }; };
  let shoulder: V3 = [0, 0, 0];
  const limbs = (b: Bones): Bones => {
    const [r, l] = b.legs, [ra, la] = b.arms;
    if (!ra || !la) return b;
    shoulder = ra.root;
    return { ...b, legs: [limb(r, [-0.026, -0.36, 0.103], [0.24, -0.186, -0.177], [0.3, -0.75, 0.5], [0, 0, 1], 'none'), limb(l, [0.084, -0.184, 0.32], [0.249, -0.236, -0.135], [0.45, -0.75, 0.45], [0, 0, 1], 'none')], arms: [limb(ra, [0.212, -0.102, 0.125], [0.192, -0.094, -0.05], [0.92, -0.33, -0.22], [-0.34, 0, -0.94], 'soft'), limb(la, [0.13, 0.2, 0.106], [-0.14, 0.003, -0.17], [-0.6, 0, -0.8], [0.4, 0, -0.9], 'soft')] };
  };
  cast.use(p.skin);
  cast.put([-0.13 * k, 0.56 * k, 0.03 * k], lies, k, () => {
    cast.put([0, -0.945, 0], I3, 1, () => { figure(cast, { stance: 'stand', arms: ['down', 'down'], build: { child: true, girth: 1.3, muscle: 0, belly: 0.6 }, head: { look: 'greek', hair: 'curls', eyes: 'shut', size: 1.4, tilt: [8, 0, -30] }, wear: [], limbs, seed: told.seed }, p, told.size.w, told.size.h, told.size.d); cast.ball(add(shoulder, [0.012, -0.02, 0]), [0.07, 0.082, 0.072], 14, 9); cast.put([-0.05, 0.34, 0], I3, 0.7, () => { aura(cast, 'wings', [0, 1.6, 0], 1.8, 0.02, 1, -0.16, told.seed); }); });
  });
  cast.as(p.base ?? paintOf('marble'), () => {
    // The rock slopes with him; its foot is squarer than its top.
    const x0 = -0.52, x1 = 0.72, z0 = -0.4, z1 = 0.12, top = (x: number, z: number): number => 0.42 + 0.27 * (x + 0.13) + 0.03 * noise(x * 5, z * 6, 2.2) - 0.05 * smooth(-0.2, -0.5, x);
    cast.lattice(12, 34, (i, j) => {
      const t = i / 11, a = (j / 34) * 2 * Math.PI, sn = Math.sin(a), cs = Math.cos(a), side = Math.min(1, t / 0.62), over = Math.max(0, (t - 0.62) / 0.38), e = 0.55, r = (1 - 0.05 * side ** 3) * Math.cos(over * Math.PI * 0.5) ** 0.45 * (1 + 0.05 * noise(sn * 2.4, cs * 2.4, t * 3)), x = mix(x0, x1, 0.5 + 0.5 * Math.sign(sn) * Math.abs(sn) ** e * r), z = mix(z0, z1, 0.5 + 0.5 * Math.sign(cs) * Math.abs(cs) ** e * r);
      return [x * k, top(x, z) * (side * 0.9 + 0.1 * Math.sin(over * Math.PI * 0.5)) * k, z * k];
    }, { wrap: true });
  });
};

export const ICONS: Readonly<Record<string, Maker>> = { iyoba, oba, harper, lowerface, mau, eros, latona };
