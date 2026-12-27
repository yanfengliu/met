/**
 * Pots and things in the shape of something else, each a kind of its own: an Egyptian jar with its owner's head for a lid, a ring of small jars on one foot, a Khmer
 * lime pot with an elephant's head, a flask like a bunch of grapes, a pickle stand of shells, a jewelled chariot that tells the hour. Built about 1 high. Worker-safe.
 */
import { I3, mix, noise, rotX, rotY, rotZ } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { rock } from './bases.js';
import { birdHead, muzzle } from './beast.js';
import { Brush, flat } from './brush.js';
import type { Wall } from './brush.js';
import type { Cast, Paint, V2 } from './cast.js';
import { board, curve, handle, leg, moulding, scroll, turned } from './joint.js';
import { lit, painted, paintOf } from './palette.js';
import { dims } from './seats.js';
import { inner, paintsOf } from './work.js';
import type { Maker } from './work.js';

const TAU = 2 * Math.PI, INK = painted('#2c2420'), BLUE = painted('#33548f', '#24406e', 0.22), WHITE = painted('#f2efe6', '#cfcabc', 0.3);
const dimmer = (p: Paint, k = 0.6): Paint => ({ ...p, hex: lit(p.hex, k) });
const ring = (r: number, y: number, n = 25): V3[] => Array.from({ length: n }, (_, i): V3 => [r * Math.sin((i / (n - 1)) * TAU), y, r * Math.cos((i / (n - 1)) * TAU)]);
/** The wall of a turned outline, for the brush: `u` 0.5 is the front. */
const wallOf = (line: readonly V2[], y0: number, y1: number): Wall => {
  const at = (y: number): number => { for (let i = 1; i < line.length; i += 1) { const a = line[i - 1] ?? [0, 0], b = line[i] ?? a; if (b[1] >= y && b[1] > a[1]) return mix(a[0], b[0], Math.max(0, Math.min(1, (y - a[1]) / (b[1] - a[1])))); } return line[line.length - 1]?.[0] ?? 0.1; };
  return { at: (u, v, l) => { const y = mix(y0, y1, v), a = (u - 0.5) * TAU, r = at(y) + l; return [r * Math.sin(a), y, r * Math.cos(a)]; }, round: (v) => (TAU * Math.max(0.02, at(mix(y0, y1, v)))) / (y1 - y0) };
};

/** The jar for what was taken from a mummy: high shoulders, three lines of signs, and a stopper in the shape of a head. */
const canopic: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'limestone'), marks = w.list.filter((q) => /^[@~^]|^beard|^woman|^low/.test(q)).join(' ') || '@egypt ~wig', tall = w.number('lid', 0.28), y = 1 - tall;
  const line = curve([[0.165, 0], [0.172, 0.02], [0.2, 0.2], [0.262, 0.5], [0.29, 0.74], [0.262, 0.9], [0.19, 0.985], [0.17, 1]].map(([r = 0, v = 0]): V2 => [r, v * y]), 24);
  cast.use(p.skin); turned(cast, [0, 0, 0], [[0, 0], [0.16, 0, 1], ...line, [0.16, y + 0.004, 1], [0, y + 0.004]], 44);
  if (!w.has('plain')) { const b = new Brush(cast, wallOf(line, 0.16 * y, 0.86 * y), 0.0016), ink = p.dark ?? painted('#3f6a8c', '#5f6f74', 0.7); for (let c = 0; c < 3; c += 1) for (let r = 0; r < 11; r += 1) { const u = 0.5 + (c - 1) * 0.052, v = 0.94 - r * 0.082, k = Math.round(3 * noise(c * 7 + told.seed, r * 5)); if (k > 0) b.stroke(ink, [[u - 0.015, v], [u + 0.015, v + 0.012 * noise(r, c)]], 0.016); if (k % 2 === 0) b.stroke(ink, [[u, v + 0.022], [u + 0.003, v - 0.022]], 0.014); if (k < 1) b.blot(ink, u + 0.008, v, () => 0.017, 7); if (k < 0) b.stroke(ink, [[u - 0.014, v - 0.02], [u + 0.013, v - 0.024]], 0.012); } }
  cast.put([0, y + 0.178 * (tall / 0.28), 0.012], I3, 0.00142 * (tall / 0.28), () => { inner(cast, `head ${marks} on:none`, told); });
  // Its neck widens to the stopper's flange.
  turned(cast, [0, y, 0], [[0, 0], [0.165, 0, 1], [0.17, 0.02, 1], [0.12, 0.045], [0.07, 0.08], [0, 0.085]], 30);
};

/** Small jars in two rings on one high flaring foot, joined at their bellies: an offering vase of the Cyclades. */
const kernos: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'terracotta'), brown = p.dark ?? painted('#5a3a28', '#4a2f22', 0.8), foot: V2[] = curve([[0.33, 0], [0.32, 0.03], [0.24, 0.2], [0.19, 0.42], [0.2, 0.52]], 14);
  cast.use(p.skin); turned(cast, [0, 0, 0], [[0, 0.004], [0.31, 0, 1], ...foot, [0.34, 0.58], [0.36, 0.64], [0.2, 0.68], [0, 0.68]], 44);
  const b = new Brush(cast, wallOf(foot, 0.02, 0.5), 0.0022); for (let i = 0; i < 9; i += 1) for (const s of [-1, 0, 1]) b.stroke(brown, [[i / 9 + s * 0.012, 0], [i / 9 + s * 0.014, 0.5], [i / 9 + s * 0.017, 1]], 0.012);
  const jar = (r: number, a: number, y: number): void => { cast.put([r * Math.sin(a), y, r * Math.cos(a)], rotY((a * 180) / Math.PI), 1, () => { cast.turn([[0, -0.02], [0.03, -0.01], [0.062, 0.05], [0.056, 0.14], [0.034, 0.24], [0.034, 0.285], [0.062, 0.335, 1], [0.05, 0.33], [0.024, 0.28], [0, 0.26]], 12); for (const s of [-1, 0, 1]) cast.as(brown, () => { cast.stem([[s * 0.03, 0.03, 0.051], [s * 0.026, 0.12, 0.052], [s * 0.016, 0.24, 0.033]], [0.004, 0.005, 0.003], 4, { flat: 0.4 }, 2); }); }); };
  for (let i = 0; i < 17; i += 1) jar(0.415, (i / 17) * TAU, 0.56); for (let i = 0; i < 9; i += 1) jar(0.265, (i / 9) * TAU + 0.2, 0.62);
  cast.bar(ring(0.4, 0.64), Array.from({ length: 25 }, () => 0.02), 6); turned(cast, [0, 0.66, 0], [[0.1, 0], [0.12, 0.08], [0.13, 0.27, 1], [0.105, 0.26], [0.08, 0.1], [0, 0.08]], 22);
};

/** Khmer pots under a dark glaze: a round lime pot with an elephant's, a hare's or a cock's head at its mouth, and a bottle with a man's face for its neck. */
const khmerpot: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'terracotta'), raw = p.cloth ?? painted('#8f7a62', '#6f5c48', 0.9), man = w.has('man');
  cast.use(p.skin);
  if (man) {
    const line = curve([[0.19, 0.0], [0.21, 0.06], [0.25, 0.2], [0.29, 0.44], [0.275, 0.62], [0.215, 0.71], [0.2, 0.8], [0.17, 0.87], [0.09, 0.9]], 26); turned(cast, [0, 0, 0], [[0, 0], [0.18, 0, 1], ...line, [0.085, 0.99, 1], [0.06, 0.985], [0.05, 0.88], [0, 0.87]], 44); cast.as(raw, () => { turned(cast, [0, 0, 0], [[0.202, 0.0], [0.226, 0.09], [0.2, 0.092]], 44); });
    for (const s of [-1, 1]) { cast.stem([[s * 0.19, 0.84, 0.0], [s * 0.235, 0.8, 0], [s * 0.22, 0.73, 0.02]], [0.012, 0.03, 0.012], 8, { front: [1, 0, 0], flat: 0.6 }); cast.stem([[s * 0.05, 0.832, 0.176], [s * 0.085, 0.842, 0.168], [s * 0.125, 0.832, 0.145]], [0.005, 0.008, 0.004], 6); cast.ball([s * 0.085, 0.812, 0.172], [0.034, 0.013, 0.014], 9, 6); cast.stem([[s * 0.255, 0.63, 0.05], [s * 0.24, 0.55, 0.15], [s * 0.13, 0.56, 0.235], [s * 0.04, 0.6, 0.243]], [0.03, 0.022, 0.017, 0.012], 8, { flat: 0.7 }); }
    cast.stem([[0, 0.835, 0.185], [0, 0.79, 0.213], [0, 0.775, 0.2]], [0.012, 0.024, 0.012], 8); cast.stem([[-0.05, 0.748, 0.19], [0, 0.752, 0.212], [0.05, 0.748, 0.19]], [0.006, 0.013, 0.006], 7); cast.bar(ring(0.224, 0.7), Array.from({ length: 25 }, () => 0.012), 6); return;
  }
  const line = curve([[0.2, 0.12], [0.36, 0.2], [0.47, 0.42], [0.45, 0.66], [0.3, 0.82], [0.13, 0.88]], 24); turned(cast, [0, 0, 0], [[0, 0.11], ...line, [0.14, 0.92, 1], [0.11, 0.915], [0.1, 0.8], [0, 0.78]], 40);
  cast.as(raw, () => { turned(cast, [0, 0, 0], [[0.205, 0.117], [0.37, 0.198], [0.418, 0.27], [0.4, 0.27]], 40); for (const x of [-1, 1]) for (const z of [-1, 1]) cast.stem([[x * 0.2, 0.2, z * 0.2], [x * 0.23, 0.08, z * 0.23], [x * 0.23, 0, z * 0.23]], [0.08, 0.066, 0.055], 8); });
  // Its head at one side, low on the shoulder; its tail across from it.
  cast.put([-0.34, w.has('cock') ? 0.76 : 0.78, 0], rotY(-90), 1, () => {
    if (w.has('hare')) { cast.ball([0, 0.06, 0.02], [0.12, 0.11, 0.15], 14, 9); for (const s of [-1, 1]) { cast.stem([[s * 0.04, 0.14, -0.02], [s * 0.07, 0.2, -0.14], [s * 0.07, 0.17, -0.27]], [0.026, 0.046, 0.02], 8, { front: [0, 1, 0], flat: 0.5 }); cast.as(INK, () => { cast.ball([s * 0.088, 0.09, 0.08], [0.018, 0.02, 0.02], 7, 5); }); } } else if (w.has('cock')) cast.put([0, 0.1, -0.02], I3, 1, () => { birdHead(cast, 'cock', 0.34); }); else {
      cast.ball([0, 0.1, 0.02], [0.13, 0.13, 0.15], 14, 10); cast.stem([[0, 0.1, 0.12], [0, 0.06, 0.2], [0, -0.1, 0.23], [0, -0.26, 0.21], [0, -0.33, 0.25]], [0.062, 0.05, 0.036, 0.026, 0.02], 10, {}, 4);
      for (const s of [-1, 1]) { cast.stem([[s * 0.1, 0.16, -0.03], [s * 0.17, 0.12, -0.06], [s * 0.16, 0.0, -0.05]], [0.03, 0.075, 0.03], 9, { flat: 0.32 }); cast.stem([[s * 0.06, 0.03, 0.14], [s * 0.075, -0.04, 0.2]], [0.018, 0.006], 6); cast.ball([s * 0.085, 0.15, 0.12], [0.02, 0.02, 0.014], 7, 5); }
    }
  });
  cast.stem(w.has('cock') ? [[0.3, 0.74, 0], [0.42, 0.86, 0], [0.46, 0.98, 0]] : [[0.24, 0.86, 0], [0.34, 0.83, 0], [0.45, 0.62, 0]], w.has('cock') ? [0.05, 0.06, 0.02] : [0.018, 0.024, 0.014], 8);
};

/** A flask blown as grapes or a fish or drawn as a mouse, and a pomegranate in gilt leaves. */
const fruit: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'glass'), gilt = p.gilt ?? paintOf('gilt');
  cast.use(p.skin);
  if (w.has('grapes')) {
    for (let r = 0; r < 7; r += 1) { const y = 0.09 + r * 0.082, q = 0.06 + 0.175 * Math.sin((0.16 + r * 0.115) * Math.PI), n = Math.max(4, Math.round(q * 40)); for (let i = 0; i < n; i += 1) { const a = ((i + (r % 2) / 2) / n) * TAU; cast.ball([q * Math.sin(a), y, q * Math.cos(a)], [0.056, 0.05, 0.056], 9, 6); } }
    cast.ball([0, 0.34, 0], [0.18, 0.28, 0.18], 12, 7); turned(cast, [0, 0, 0], [[0, 0], [0.11, 0, 1], [0.1, 0.03], [0.05, 0.06]], 18); turned(cast, [0, 0.62, 0], [[0.14, 0], [0.07, 0.05], [0.062, 0.26], [0.115, 0.36], [0.125, 0.38, 1], [0.1, 0.375], [0.045, 0.28], [0, 0.26]], 22); for (const s of [-1, 1] as const) handle(cast, s, [[0.1, 0.66], [0.2, 0.68], [0.19, 0.86], [0.07, 0.9]], 0.02);
  } else if (w.has('mouse')) {
    cast.stem([[0, 0.3, -0.72], [0, 0.42, -0.5], [0, 0.44, -0.1], [0, 0.36, 0.34], [0, 0.26, 0.66]], [0.16, 0.36, 0.4, 0.26, 0.05], 20, { front: [0, 1, 0] }, 4); for (const s of [-1, 1]) { cast.ball([s * 0.17, 0.66, 0.24], [0.1, 0.11, 0.03], 9, 6, rotY(s * 24)); cast.as(INK, () => { cast.ball([s * 0.12, 0.42, 0.48], [0.026, 0.026, 0.026], 7, 5); }); for (const z of [-0.34, 0.2]) cast.stem([[s * 0.2, 0.2, z], [s * 0.26, 0.03, z + 0.06]], [0.07, 0.035], 7); }
    // The thread laid on in a snake's line, and the mouth of the flask at its back end.
    cast.as(p.cloth ?? { ...p.skin, hex: lit(p.skin.hex, 1.5) }, () => { cast.stem(Array.from({ length: 40 }, (_, i): V3 => { const t = i / 39, a = 1.9 * Math.sin(i * 0.9), z = mix(-0.5, 0.3, t), r = 0.4 * Math.sin(Math.PI * mix(0.3, 0.86, t)) ** 0.5 + 0.03; return [r * Math.sin(a), 0.42 + r * Math.cos(a) * 0.96, z]; }), Array.from({ length: 40 }, () => 0.017), 5, {}, 2); }); cast.put([0, 0.3, -0.7], rotX(-90), 1, () => { cast.turn([[0.14, 0], [0.09, 0.08], [0.09, 0.2], [0.16, 0.26, 1], [0.12, 0.25], [0.06, 0.16], [0, 0.15]], 18); }); cast.stem([[0, 0.24, 0.62], [0, 0.18, 0.7]], [0.03, 0.01], 6);
  } else if (w.has('fish')) {
    // It stands on its nose, scales cast in rows; the neck of the flask is its tail.
    cast.lattice(30, 32, (i, j) => { const t = Math.max(0, Math.min(1, i / 29)), a = (j / 32) * TAU, r = t < 0.68 ? 0.03 + 0.15 * Math.sin(Math.PI * Math.min(1, (t / 0.68) * 0.94 + 0.03)) ** 0.75 : 0.055 - 0.012 * Math.sin((t - 0.68) * 9), k = t > 0.2 && t < 0.66 ? 0.008 * Math.cos(Math.PI * i) * Math.cos(Math.PI * j) : 0; return [(r * 1.12 + k) * Math.sin(a), 0.98 * t, (r * (t < 0.68 ? 0.72 : 1) + k) * Math.cos(a)]; }, { wrap: true, bumps: true }); cast.turn([[0.05, 0.97], [0.082, 0.985], [0.085, 1, 1], [0.04, 1], [0.034, 0.7], [0, 0.69]], 20); for (const s of [-1, 1]) { cast.ball([0, 0.13, s * 0.088], [0.032, 0.032, 0.012], 12, 6); cast.stem([[s * 0.15, 0.3, 0], [s * 0.21, 0.42, 0], [s * 0.17, 0.52, 0]], [0.02, 0.03, 0.01], 7, { flat: 0.35 }); }
  } else {
    turned(cast, [0, 0.06, 0], [[0, 0], [0.2, 0.02], [0.42, 0.2], [0.48, 0.42], [0.4, 0.64], [0.2, 0.78], [0.1, 0.82], [0.09, 0.86], [0, 0.86]], 34); for (let i = 0; i < 6; i += 1) { const a = (i / 6) * TAU; cast.stem([[0.07 * Math.sin(a), 0.86, 0.07 * Math.cos(a)], [0.11 * Math.sin(a), 0.98, 0.11 * Math.cos(a)], [0.17 * Math.sin(a), 1.04, 0.17 * Math.cos(a)]], [0.04, 0.034, 0.006], 6, {}, 2); }
    cast.as(gilt, () => { for (let i = 0; i < 7; i += 1) { const a = (i / 7) * TAU + 0.3; cast.stem([[0.1 * Math.sin(a), 0.03, 0.1 * Math.cos(a)], [0.5 * Math.sin(a), 0.05, 0.5 * Math.cos(a)], [0.72 * Math.sin(a + 0.2), 0.12, 0.72 * Math.cos(a + 0.2)], [0.8 * Math.sin(a + 0.3), 0.04, 0.8 * Math.cos(a + 0.3)]], [0.05, 0.14, 0.12, 0.01], 8, { front: [0, 1, 0], flat: 0.3 }, 3); } turned(cast, [0, 0, 0], [[0, 0], [0.34, 0, 1], [0.36, 0.04, 1], [0.2, 0.08], [0, 0.08]], 24); });
  }
};

/** Three scallop shells round a stalk of coral and small shells, a fluted cup at its top: porcelain painted blue. */
const pickle: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'porcelain'), blue = p.cloth ?? BLUE;
  cast.use(p.skin);
  for (let k = 0; k < 3; k += 1) cast.put([0, 0, 0], rotY(k * 120), 1, () => {
    const at = (t: number, s: number): V3 => { const a = s * 1.12, r = 0.66 * t * Math.max(0.1, Math.cos(a * 0.92)) ** 0.62 * (1 + 0.05 * t * Math.abs(Math.cos(a * 9))), sag = Math.max(0, Math.sin(Math.PI * Math.min(1, t * 1.02))) * (1 - 0.75 * s * s); return [r * Math.sin(a), 0.17 - 0.15 * sag + 0.1 * t * t + 0.05 * t * s * s, 0.13 + r * Math.cos(a)]; };
    cast.lattice(12, 29, (i, j) => at(1 - Math.max(0, Math.min(1, i / 11)), Math.max(-1, Math.min(1, (j / 28) * 2 - 1))), { lined: 1, shade: (i, j) => 0.86 + 0.14 * Math.abs(Math.cos((j / 28 - 0.5) * 2 * 1.25 * 9)) * (1 - i / 22) });
    const b = new Brush(cast, { at: (u, v, l) => { const q = at(v, u * 2 - 1); return [q[0], q[1] + l, q[2]]; }, round: () => 2 }, 0.004); b.stroke(blue, Array.from({ length: 29 }, (_, i): V2 => [1 - i / 28, 0.965]), 0.06); b.over(); for (let i = 0; i < 4; i += 1) b.leaf(blue, 0.42 + 0.05 * i, 0.5 + 0.06 * (i % 2), i * 1.2, 0.16, 0.07, 0.3); b.blot(blue, 0.56, 0.62, (a) => 0.07 * (0.75 + 0.25 * Math.cos(5 * a)), 15); b.stroke(blue, [[0.4, 0.36], [0.5, 0.45], [0.62, 0.42]], 0.02);
  });
  cast.stem([[0, 0.04, 0], [0.02, 0.26, 0.01], [-0.01, 0.5, 0], [0, 0.72, 0]], [0.16, 0.11, 0.08, 0.09], 12, {}, 3); for (let i = 0; i < 34; i += 1) { const a = i * 2.4, y = 0.12 + 0.62 * ((i * 0.29) % 1) ** 1.4, r = mix(0.2, 0.09, (y - 0.12) / 0.62); cast.as(i % 3 === 0 ? blue : p.skin, () => { cast.ball([r * Math.sin(a), y, r * Math.cos(a)], [0.042, 0.032, 0.042], 7, 5, rotX(i * 40)); }); }
  const cup = 24; cast.lattice(8, cup * 2, (i, j) => { const t = i / 7, r = mix(0.08, 0.23, Math.max(0, Math.min(1, t)) ** 0.6) * (1 + 0.03 * t * Math.cos((j / 2) * Math.PI)); return [r * Math.sin((j / (cup * 2)) * TAU), 0.72 + 0.28 * t, r * Math.cos((j / (cup * 2)) * TAU)]; }, { wrap: true }); cast.turn([[0.225, 1], [0.2, 0.985], [0.14, 0.82], [0, 0.78]], 30); cast.as(blue, () => { cast.turn([[0.216, 0.95], [0.236, 0.972], [0.238, 1.004], [0.2, 1.002]], 40); });
};

/** A bronze incense stand: three beasts' feet, a man who steadies a rough trunk, birds round the bowl at its top. */
const censerstand: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'green-bronze');
  cast.use(p.skin);
  for (let i = 0; i < 3; i += 1) cast.put([0, 0, 0], rotY(i * 120 + 30), 1, () => { cast.stem([[0, 0.125, 0.02], [0, 0.135, 0.1], [0, 0.1, 0.17], [0, 0.03, 0.2], [0, 0.014, 0.235]], [0.026, 0.024, 0.02, 0.016, 0.02], 9, {}, 3); cast.stem([[0, 0.012, 0.19], [0, 0.012, 0.25]], [0.024, 0.016], 8, { front: [0, 1, 0], flat: 0.6 }); for (const s of [-1, 1]) cast.stem([[0, 0.135, 0.06], [s * 0.03, 0.155, 0.1], [s * 0.012, 0.17, 0.13]], [0.012, 0.012, 0.004], 6); });
  turned(cast, [0, 0.11, 0], [[0, 0], [0.05, 0, 1], [0.055, 0.03, 1], [0.02, 0.05], [0.022, 0.085], [0.07, 0.11], [0.075, 0.13, 1], [0, 0.135]], 26);
  cast.put([-0.004, 0.243, 0], I3, 0.198, () => { inner(cast, 'contra r:up l:down nude strong @greek ~curls beard30 _none', told); });
  cast.stem([[-0.03, 0.42, -0.03], [-0.035, 0.56, -0.02], [-0.012, 0.68, -0.01], [-0.016, 0.8, 0], [0, 0.93, 0]], [0.012, 0.014, 0.015, 0.013, 0.014], 9, {}, 5); cast.stem(Array.from({ length: 22 }, (_, i): V3 => { const t = i / 21, a = t * 4.5 * Math.PI, y = mix(0.55, 0.92, t); return [-0.018 + 0.02 * Math.sin(a), y, -0.006 + 0.02 * Math.cos(a)]; }), Array.from({ length: 22 }, (_, i) => mix(0.004, 0.008, i / 21)), 6, {}, 2);
  turned(cast, [0, 0.93, 0], [[0.014, 0], [0.04, 0.012], [0.12, 0.022, 1], [0.125, 0.032, 1], [0.08, 0.03], [0, 0.028]], 28); for (let i = 0; i < 4; i += 1) cast.put([0, 0.955, 0], rotY(i * 90 + 45), 1, () => { cast.stem([[0, 0.014, 0.085], [0, 0.026, 0.12], [0, 0.03, 0.155]], [0.008, 0.018, 0.01], 8); cast.ball([0, 0.046, 0.084], [0.011, 0.011, 0.012], 7, 5); });
};

/** A reading stand of ebony: a cupboard with scrolled doors on turned legs, its sloping top open for a folio. */
const bookstand: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'black-wood'), brass = p.gilt ?? paintOf('gilt'), red = p.cloth ?? painted('#7a3426', '#4a1e16', 0.3), ivory = paintOf('ivory');
  cast.use(p.skin);
  board(cast, [-0.3, 0.045, -0.21], [0.3, 0.085, 0.21], 0.006, 0.2); cast.as(brass, () => { for (const x of [-1, 1]) for (const z of [-1, 1]) cast.stem([[x * 0.26, 0.05, z * 0.18], [x * 0.29, 0.03, z * 0.2], [x * 0.31, 0, z * 0.215]], [0.03, 0.026, 0.012], 8); });
  for (const x of [-1, 1]) for (const z of [-1, 1]) turned(cast, [x * 0.25, 0.085, z * 0.17], [[0.034, 0], [0.034, 0.03, 1], [0.014, 0.05], [0.034, 0.08], [0.02, 0.12], [0.036, 0.16], [0.015, 0.23], [0.03, 0.29], [0.016, 0.33], [0.034, 0.37, 1], [0.034, 0.4, 1], [0, 0.4]], 14);
  board(cast, [-0.29, 0.48, -0.2], [0.29, 0.53, 0.2], 0.008, 0.2); board(cast, [-0.25, 0.53, -0.18], [0.25, 0.83, 0.165], 0.004, 0.2); board(cast, [-0.3, 0.83, -0.215], [0.3, 0.86, 0.215], 0.008, 0.2);
  for (const x of [-1, 1]) for (const z of [-1, 1]) turned(cast, [x * 0.262, 0.53, z * 0.178], [[0.028, 0], [0.028, 0.03, 1], [0.015, 0.045], [0.026, 0.13], [0.014, 0.23], [0.027, 0.262, 1], [0.03, 0.3, 1], [0, 0.3]], 12);
  for (const s of [-1, 1]) { const x = s * 0.118; board(cast, [x - 0.105, 0.55, 0.165], [x + 0.105, 0.81, 0.178], 0.005, 0.2); for (const q of [-1, 1]) for (const f of [-1, 1]) { scroll(cast, [x + q * 0.02, 0.68 + f * 0.035, 0.183], [x + q * 0.075, 0.68 + f * 0.105, 0.183], 0.007, q * f * 0.3); scroll(cast, [x + q * 0.085, 0.68 + f * 0.02, 0.182], [x + q * 0.03, 0.68 + f * 0.1, 0.182], 0.0055, q * f * 0.24); } cast.as(ivory, () => { cast.ball([x, 0.68, 0.18], [0.019, 0.025, 0.007], 14, 6); }); }
  for (const s of [-1, 1]) scroll(cast, [s * 0.03, 0.47, 0.19], [s * 0.2, 0.475, 0.19], 0.009, s * 0.16); cast.as(ivory, () => { for (let i = 0; i < 19; i += 1) cast.ball([-0.27 + i * 0.03, 0.845, 0.216], [0.005, 0.005, 0.003], 6, 4); });
  // The desk: two cheeks that rise to the back, the leaf laid on them, red shell inlaid with scrolls.
  for (const s of [-1, 1]) cast.stem([[s * 0.268, 0.868, 0.19], [s * 0.268, 0.9, -0.02], [s * 0.268, 0.925, -0.18]], [0.012, 0.045, 0.075], 4, { front: [1, 0, 0], flat: 0.25 }, 2);
  cast.put([0, 0.872, 0.2], rotX(19), 1, () => { board(cast, [-0.285, 0, -0.41], [0.285, 0.02, 0], 0.004, 0.2); cast.as(red, () => { board(cast, [-0.25, 0.018, -0.375], [0.25, 0.026, -0.035], 0.002, 0.3); }); const b = new Brush(cast, { at: (u, v, l) => [mix(-0.24, 0.24, u), 0.026 + l, mix(-0.045, -0.365, v)], round: () => 1.5 }, 0.0012); b.stroke(ivory, [[0.03, 0.05], [0.97, 0.05], [0.97, 0.95], [0.03, 0.95], [0.03, 0.05]], 0.012); for (let i = 0; i < 12; i += 1) for (let j = 0; j < 4; j += 1) b.leaf(ivory, 0.09 + i * 0.075, 0.18 + j * 0.21, i * 1.1 + j, 0.11, 0.035, 0.5); });
  cast.lattice(3, 9, (i, j) => [mix(-0.27, 0.27, j / 8), mix(0.86, 1.0, i / 2), -0.186], { lined: 1 }); board(cast, [-0.12, 0.085, -0.07], [0.12, 0.13, 0.07], 0.01, 0.2);
};

/** A clay tablet, thick as a small cushion, its lines of wedges pressed in from edge to edge. */
const letter: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'terracotta'), dark = dimmer(p.skin, 0.52), x = 0.34, z = 0.13, over = (v: number): number => (1 - Math.min(1, Math.abs(v)) ** 5) ** 0.3;
  cast.use(p.skin);
  const at = (u: number, v: number, s: number, l = 0): V3 => { const q = Math.min(over(u), over(v)); return [x * u * (0.96 + 0.04 * over(v)), 0.5 + 0.5 * v * (0.97 + 0.03 * over(u)), s * (z * q + l) * (0.86 + 0.14 * q)]; };
  for (const s of [1, -1]) cast.lattice(23, 17, (i, j) => at(Math.max(-1, Math.min(1, (j / 16) * 2 - 1)), Math.max(-1, Math.min(1, (i / 22) * 2 - 1)), s), { flip: s < 0, shade: (i, j) => 0.94 + 0.06 * noise(i + told.seed, j * 1.3) });
  const b = new Brush(cast, { at: (u, v, l) => at(u * 2 - 1, v * 2 - 1, 1, l), round: () => 0.68 }, 0.003); for (let r = 0; r < 17; r += 1) for (let c = 0; c < 9; c += 1) { const u = 0.12 + c * 0.093 + 0.02 * noise(r * 3, c), v = 0.93 - r * 0.054, k = noise(r * 5 + told.seed, c * 7); if (k > 0.72) continue; if (k > -0.1) b.stroke(dark, [[u, v + 0.017], [u + 0.006, v - 0.017]], [0.017, 0.004]); if (k < 0.25) b.stroke(dark, [[u - 0.022, v + 0.004], [u + 0.034, v]], [0.015, 0.004]); if (k < -0.35) b.stroke(dark, [[u + 0.03, v + 0.014], [u + 0.012, v - 0.012]], [0.016, 0.004]); }
};

/** The bronze handle of a water jar by itself: a mask where it joined the belly, spools at the lip. */
const jarhandle: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'green-bronze'), foot = painted('#2b2623', '#1a1614', 0.6);
  cast.as(foot, () => { board(cast, [-0.16, 0, -0.16], [0.16, 0.08, 0.16], 0.006, 0.3); cast.bar([[0, 0.08, 0], [0, 0.24, 0]], [0.012, 0.012], 7); }); cast.use(p.skin);
  cast.stem([[0, 0.3, 0.05], [0, 0.5, 0.17], [0, 0.78, 0.18], [0, 0.94, 0.06], [0, 0.9, -0.1]], [0.036, 0.034, 0.036, 0.04, 0.045], 12, { front: [1, 0, 0], flat: 0.7 }, 5); for (let i = -1; i <= 1; i += 1) cast.stem([[i * 0.022, 0.32, 0.076], [i * 0.022, 0.5, 0.198], [i * 0.022, 0.78, 0.208], [i * 0.022, 0.95, 0.08]], [0.009, 0.009, 0.009, 0.009], 6, {}, 4);
  cast.put([0, 0.9, -0.1], rotZ(90), 1, () => { cast.turn([[0, -0.32], [0.07, -0.32, 1], [0.08, -0.28, 1], [0.03, -0.25], [0.03, 0.25], [0.08, 0.28, 1], [0.07, 0.32, 1], [0, 0.32]], 20); }); cast.put([0, 0.32, 0.075], I3, [0.0009, 0.0009, 0.0006], () => { inner(cast, 'head @archaic ~locks woman on:none', told); }); for (const s of [-1, 1]) scroll(cast, [s * 0.08, 0.28, 0.05], [s * 0.2, 0.34, 0.03], 0.016, s * 0.3);
};

/** The knob of a jar's lid, and a flat lid coiled of papyrus. */
const knob: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'black');
  cast.use(p.skin);
  if (w.has('coil')) { const n = 150; cast.stem(Array.from({ length: n }, (_, i): V3 => { const t = i / (n - 1), a = t * 7 * TAU, r = 0.03 + 0.45 * t; return [r * Math.sin(a), 0.5 + r * Math.cos(a), 0.008 * Math.sin(i * 1.7)]; }), Array.from({ length: n }, (_, i) => 0.034 + 0.004 * Math.sin(i * 2.3)), 6, { flat: 0.8 }, 1); cast.ball([0, 0.5, 0], [0.05, 0.05, 0.026], 9, 6); return; }
  turned(cast, [0, 0, 0], [[0, 0], [0.2, 0, 1], [0.21, 0.05, 1], [0.1, 0.12], [0.09, 0.26], [0.22, 0.42], [0.3, 0.6], [0.24, 0.8], [0.1, 0.9], [0.075, 1, 1], [0, 0.98]], 30); cast.as(p.cloth ?? painted('#b5683c', '#8a4a2a', 0.5), () => { turned(cast, [0, 0, 0], [[0.27, 0.51], [0.306, 0.58], [0.304, 0.62], [0.28, 0.69]], 30); });
};

/** A small vessel that is a bird's: a duck on a high pierced foot, or an eagle's head with a mouth behind it for scent. And a sea monster, coiled. */
const birdpot: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'terracotta'), dark = p.dark ?? INK;
  cast.use(p.skin);
  if (w.has('eagle')) { cast.put([0, 0.36, 0.1], rotX(6), 1, () => { birdHead(cast, 'falcon', 0.8); }); turned(cast, [0, 0.5, -0.46], [[0, -0.3], [0.2, -0.24], [0.27, -0.02], [0.15, 0.2], [0.09, 0.28], [0.1, 0.36], [0.2, 0.42, 1], [0.2, 0.47, 1], [0.06, 0.46], [0, 0.4]], 26); cast.stem([[0, 0.86, -0.3], [0, 0.94, -0.12], [0, 0.78, 0.0]], [0.035, 0.03, 0.035], 7); return; }
  if (w.has('ketos')) {
    cast.stem([[-0.5, 0.52, -0.1], [-0.6, 0.3, 0], [-0.36, 0.17, 0.08], [0, 0.22, 0], [0.3, 0.3, 0]], [0.02, 0.09, 0.16, 0.2, 0.18], 18, { front: [0, 1, 0] }, 5); for (const s of [-1, 1]) { cast.stem([[-0.5, 0.52, -0.1], [-0.46 + s * 0.02, 0.62, -0.1 + s * 0.1]], [0.03, 0.05], 6, { flat: 0.3 }); cast.stem([[0.06, 0.2, s * 0.18], [-0.06, 0.12, s * 0.32], [-0.14, 0.1, s * 0.36]], [0.05, 0.06, 0.01], 8, { front: [0, 1, 0], flat: 0.35 }); } cast.put([0.23, 0.42, 0], rotY(90), 1, () => { cast.put([0, 0, 0], rotX(-14), 1, () => { muzzle(cast, 'dog', 0.34, 1); }); });
    for (let i = 0; i < 9; i += 1) cast.stem([[-0.42 + i * 0.075, 0.33 + 0.08 * Math.sin(i * 0.36), 0], [-0.45 + i * 0.075, 0.42 + 0.08 * Math.sin(i * 0.36), 0]], [0.03, 0.006], 6, { front: [0, 0, 1], flat: 0.4 }); cast.as(dark, () => { for (let i = 0; i < 9; i += 1) for (const s of [-1, 1]) cast.ball([-0.4 + i * 0.075, 0.2 + 0.02 * (i % 2), s * (0.14 + 0.05 * Math.sin((i / 8) * Math.PI))], [0.016, 0.022, 0.012], 7, 5); }); turned(cast, [0.02, 0.38, 0], [[0.07, 0], [0.055, 0.08], [0.1, 0.13, 1], [0.05, 0.12], [0, 0.08]], 16); return;
  }
  turned(cast, [0, 0, 0], [[0, 0.004], [0.26, 0, 1], [0.27, 0.03, 1], [0.17, 0.2], [0.15, 0.3], [0, 0.33]], 34); cast.as(dark, () => { for (let i = 0; i < 8; i += 1) { const a = (i / 8) * TAU + 0.2; cast.box([0.206 * Math.sin(a) - 0.022, 0.09, 0.206 * Math.cos(a) - 0.022], [0.206 * Math.sin(a) + 0.022, 0.17, 0.206 * Math.cos(a) + 0.022]); } });
  cast.stem([[0, 0.44, 0.42], [0, 0.42, 0.22], [0, 0.44, -0.12], [0, 0.6, -0.42], [0, 0.66, -0.52]], [0.1, 0.2, 0.22, 0.11, 0.05], 22, { front: [0, 1, 0] }, 5); cast.stem([[0, 0.5, 0.34], [0, 0.72, 0.44], [0, 0.88, 0.42]], [0.11, 0.07, 0.08], 14, { front: [1, 0, 0] }, 4); cast.ball([0, 0.92, 0.45], [0.075, 0.075, 0.1], 14, 9); cast.stem([[0, 0.91, 0.52], [0, 0.9, 0.66]], [0.05, 0.035], 9, { front: [0, 1, 0], flat: 0.45 }); for (const s of [-1, 1]) { cast.as(dark, () => { cast.ball([s * 0.066, 0.94, 0.47], [0.014, 0.016, 0.016], 7, 5); }); cast.stem([[s * 0.17, 0.5, 0.2], [s * 0.22, 0.5, -0.06], [s * 0.13, 0.6, -0.36]], [0.05, 0.1, 0.02], 9, { front: [1, 0, 0], flat: 0.35 }, 4); }
  turned(cast, [0, 0.6, -0.08], [[0.1, 0], [0.085, 0.08], [0.11, 0.2, 1], [0.09, 0.19], [0.06, 0.06], [0, 0.04]], 20);
};

/** Vietnamese stoneware 37558. A bird-shaped ewer in profile, with a hollow bill, a high loop at the tail and underglaze blue on the wings. */
const phoenix: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'porcelain'), blue = p.dark ?? INK, wash = p.cloth ?? blue;
  cast.use(p.skin);
  cast.put([0, 0, 0], I3, [1, 1, 0.8], () => {
    cast.turn([[0, 0.012], [0.17, 0.012], [0.178, 0, 1], [0.188, 0.008], [0.184, 0.052, 1], [0.15, 0.078], [0.167, 0.156], [0, 0.17]], 26);
    cast.as(blue, () => { cast.turn([[0.187, 0.033], [0.187, 0.045]], 26); });
  });
  const a = 0.355, b = 0.314, c = 0.252, y = 0.416;
  cast.ball([0, y, 0], [a, b, c], 38, 20);
  cast.stem([[-0.128, 0.39, 0], [-0.245, 0.535, 0], [-0.295, 0.678, 0], [-0.279, 0.795, 0]], [0.187, 0.145, 0.074, 0.085], 18, { front: [0, 0, 1] }, 5);
  cast.ball([-0.3, 0.817, 0], [0.117, 0.096, 0.103], 24, 13);
  // The shaded throat of the beak, and three rising feathers curling away from the eyes.
  cast.put([-0.377, 0.806, 0], rotZ(65), 1, () => {
    cast.turn([[0.068, -0.02], [0.057, 0.038], [0.031, 0.116], [0.034, 0.134, 1], [0.023, 0.134], [0.021, 0.093]], 14);
    cast.as(blue, () => { cast.turn([[0.032, 0.109], [0.035, 0.129], [0.024, 0.13], [0, 0.105]], 14); });
  });
  for (let j = 0; j < 3; j += 1) {
    const x = -0.31 + j * 0.037;
    cast.stem([[x, 0.876, 0], [x + 0.012, 0.934 - j * 0.016, 0], [x + 0.122, 0.995 - j * 0.06, 0]], [0.023, 0.028, 0.006], 8, { front: [0, 0, 1], flat: 0.53 }, 4);
  }
  cast.stem([[0.18, 0.47, 0], [0.36, 0.55, 0], [0.461, 0.726, 0], [0.404, 0.848, 0], [0.23, 0.802, 0], [0.112, 0.677, 0]], [0.108, 0.066, 0.036, 0.032, 0.044, 0.046], 12, { front: [0, 0, 1] }, 6);
  turned(cast, [0.046, 0.642, 0], [[0.145, 0], [0.12, 0.089], [0.108, 0.105], [0.118, 0.133, 1], [0.099, 0.137], [0.095, 0.062]], 26);
  cast.use(blue);
  turned(cast, [0.046, 0.754, 0], [[0.112, 0], [0.117, 0.012], [0.099, 0.012], [0.092, -0.024], [0, -0.026]], 26);
  for (const s of [-1, 1]) {
    cast.ball([-0.344, 0.842, s * 0.09], [0.023, 0.019, 0.012], 10, 6);
    cast.stem([[-0.368, 0.853, s * 0.061], [-0.326, 0.874, s * 0.08], [-0.245, 0.87, s * 0.07]], [0.003, 0.008, 0.002], 5);
    // The wing lies on the rounded body. Reverse the horizontal direction on the back to keep its marks facing out.
    const wing = new Brush(cast, {
      at: (u, v, lift): V3 => {
        const h = (v - 0.5) * 1.83, t = s * (u - 0.5) * 2.48, q = Math.sqrt(Math.max(0, 1 - h * h));
        return [a * q * Math.sin(t), y + b * h, s * (c * q * Math.cos(t) + lift)];
      },
      round: () => 1.43,
    }, 0.005);
    const u = (x: number): number => s === 1 ? x : 1 - x;
    wing.curve(blue, [[u(0.84), 0.78], [u(0.45), 0.85], [u(0.19), 0.66], [u(0.21), 0.4], [u(0.54), 0.23], [u(0.82), 0.61]], [0.007, 0.024, 0.006], 6);
    for (let j = 0; j < 6; j += 1) {
      const v = 0.303 + j * 0.074;
      wing.curve(j % 2 ? wash : blue, [[u(0.33), v + 0.085], [u(0.45), v - 0.012], [u(0.62), v + 0.015], [u(0.84), 0.7 + 0.023 * j]], [0.005, 0.039, 0.006], 6);
    }
    wing.over().blot(wash, u(0.33), 0.56, (t) => 0.171 + 0.026 * Math.cos(11 * t), 44);
    wing.over().blot(blue, u(0.33), 0.56, (t) => 0.111 + 0.023 * Math.cos(8 * t), 32);
    wing.over().blot(p.skin, u(0.33), 0.56, () => 0.052, 12);
  }
};

const dial = (cast: Cast, r: number): void => { cast.as(WHITE, () => { cast.turnFlat(r, 28, 1); }); const b = new Brush(cast, flat(2 * r, 2 * r, -r, r * 0.05), r * 0.02); for (let i = 0; i < 12; i += 1) { const a = (i / 12) * TAU; b.stroke(INK, [[0.5 + 0.35 * Math.sin(a), 0.5 + 0.35 * Math.cos(a)], [0.5 + 0.44 * Math.sin(a), 0.5 + 0.44 * Math.cos(a)]], 0.035); } b.over().stroke(INK, [[0.5, 0.5], [0.62, 0.68]], 0.04).stroke(INK, [[0.5, 0.5], [0.42, 0.8]], 0.028).blot(INK, 0.5, 0.5, () => 0.04, 8); };
const wheel = (cast: Cast, o: V3, r: number, spoke: Paint): void => { cast.put(o, rotX(90), 1, () => { cast.bar(ring(r, 0, 21), Array.from({ length: 21 }, () => r * 0.13), 6); cast.turn([[0, -r * 0.16], [r * 0.24, -r * 0.14], [r * 0.24, r * 0.14], [0, r * 0.16]], 12); cast.as(spoke, () => { for (let i = 0; i < 4; i += 1) { const a = (i / 4) * Math.PI; cast.bar([[-r * Math.sin(a), 0, -r * Math.cos(a)], [r * Math.sin(a), 0, r * Math.cos(a)]], [r * 0.07, r * 0.07], 5); } }); }); };

/** Two jewelled clocks: a gold chariot pushed by a man in a pointed hat, its parasols hung with pearls; and an agate elephant with the watch on its back. */
const jewelclock: Maker = (cast, w, told) => {
  const gold = paintOf('gilt'), gems = ['#2f8a5a', '#b8384a', '#f2efe6', '#3a5fb0'].map((hex) => painted(hex, hex, 0.12)), gem = (i: number): Paint => gems[((i % 4) + 4) % 4] ?? gold;
  cast.use(gold);
  if (w.has('elephant')) {
    const stone = paintsOf(w, told, 'marble').skin; board(cast, [-0.36, 0.05, -0.2], [0.36, 0.12, 0.2], 0.012, 0.2); board(cast, [-0.32, 0.12, -0.17], [0.32, 0.17, 0.17], 0.008, 0.2); cast.as(painted('#8a3a30', '#5a2018', 0.2), () => { board(cast, [-0.27, 0.065, 0.196], [0.27, 0.107, 0.206], 0.003, 0.3); }); for (const x of [-1, 1]) for (const z of [-1, 1]) cast.stem([[x * 0.33, 0.06, z * 0.17], [x * 0.37, 0.03, z * 0.2], [x * 0.36, 0, z * 0.19]], [0.036, 0.03, 0.014], 8); cast.as(painted('#a88a96', '#7a5f6c', 0.2), () => { cast.ball([0, 0.16, 0], [0.27, 0.05, 0.14], 18, 8); });
    cast.put([0.01, 0.19, 0], rotY(-90), 0.36, () => { inner(cast, `beast elephant stand skin:${w.of('skin') ?? 'marble'}`, { ...told, of: stone }); }); cast.use(gold);
    const { max } = cast.bounds(), y = max[1]; for (const s of [-0.06, 0.09]) cast.bar(Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * Math.PI - Math.PI / 2; return [s, mix(y - 0.17, y + 0.004, Math.cos(a) ** 0.6), 0.112 * Math.sin(a)]; }), Array.from({ length: 13 }, () => 0.012), 6); turned(cast, [0.015, y - 0.02, 0], [[0.1, 0], [0.09, 0.03], [0.04, 0.05], [0.05, 0.09], [0, 0.1]], 18);
    cast.put([0.015, y + 0.2, 0], rotX(90), 1, () => { cast.turn([[0, -0.06], [0.13, -0.055], [0.165, -0.02], [0.155, 0.03, 1], [0.115, 0.05, 1], [0, 0.05]], 34); }); for (let i = 0; i < 7; i += 1) { const a = (i / 7) * TAU; cast.ball([0.015 + 0.155 * Math.sin(a), y + 0.2 + 0.155 * Math.cos(a), 0.02], [0.034, 0.034, 0.026], 8, 6); } cast.put([0.015, y + 0.2, 0.052], I3, 1, () => { dial(cast, 0.108); }); cast.as(painted('#2f6a58', '#1f4a3e', 0.25), () => { cast.put([0.015, y + 0.375, 0], I3, 0.09, () => { inner(cast, 'squat child nude r:out l:knee @lady ~curls _none', { ...told, of: painted('#2f6a58', '#1f4a3e', 0.25) }); }); }); return;
  }
  cast.lattice(9, 25, (i, j) => { const s = Math.max(0, Math.min(1, j / 24)), a = (Math.max(0, Math.min(1, i / 8)) - 0.5) * Math.PI, x = mix(-0.2, 0.34, s), k = Math.sin(Math.PI * mix(0.06, 0.94, s)) ** 0.6, up = 0.16 * (2 * Math.abs(s - 0.42)) ** 2.4; return [x, 0.22 + up + 0.012 - 0.11 * k * Math.cos(a), -0.115 * k * Math.sin(a)]; }, { lined: 1 });
  for (let i = 0; i < 9; i += 1) cast.stem([[mix(-0.18, 0.32, i / 8), 0.25 + 0.16 * (2 * Math.abs(i / 8 - 0.42)) ** 2.4, 0.08], [mix(-0.16, 0.3, i / 8), 0.18, 0.1]], [0.014, 0.008], 6); cast.box([-0.14, 0.17, -0.07], [0.28, 0.24, 0.07]); wheel(cast, [-0.03, 0.09, 0.11], 0.085, gem(3)); wheel(cast, [-0.03, 0.09, -0.11], 0.085, gem(3)); wheel(cast, [0.24, 0.06, 0.06], 0.055, gem(1)); cast.bar([[-0.03, 0.09, -0.12], [-0.03, 0.09, 0.12]], [0.012, 0.012], 6); cast.stem([[0.24, 0.06, 0.03], [0.24, 0.16, 0]], [0.012, 0.016], 6);
  // The porter's hands meet a crossbar on the two shafts behind the chariot.
  for (const s of [-1, 1]) cast.stem([[-0.1, 0.19, s * 0.05], [-0.211, 0.22, s * 0.06], [-0.28, 0.22, s * 0.06]], [0.009, 0.008, 0.008], 6);
  cast.bar([[-0.255, 0.22, -0.07], [-0.255, 0.22, 0.07]], [0.008, 0.008], 6);
  cast.put([-0.3, 0.005, 0.02], rotY(82), 0.185, () => { inner(cast, 'stride r:out l:out habit @china ~topknot _none skin:gilt cloth:gilt', told); }); cast.put([-0.285, 0.32, 0.02], I3, 1, () => { cast.turn([[0, 0.0], [0.055, -0.004, 1], [0.012, 0.03], [0, 0.036]], 16); cast.as(gem(1), () => { cast.ball([0, 0.042, 0], [0.011, 0.011, 0.011], 7, 5); }); });
  cast.put([0.11, 0.25, 0], rotY(20), 0.2, () => { inner(cast, 'pendant woman r:lap l:out gown @lady ~chignon _stool skin:gilt cloth:gilt', told); }); cast.put([-0.075, 0.43, 0.06], rotX(90), 1, () => { cast.turn([[0, -0.04], [0.065, -0.036], [0.08, -0.01], [0.074, 0.018, 1], [0.058, 0.022, 1], [0, 0.022]], 26); }); cast.put([-0.075, 0.43, 0.083], I3, 1, () => { dial(cast, 0.056); });
  cast.use(gold);
  for (const s of [-1, 1]) cast.stem([[-0.075 + s * 0.041, 0.227, 0.05], [-0.075 + s * 0.019, 0.295, 0.052], [-0.075 + s * 0.052, 0.39, 0.055]], [0.014, 0.009, 0.013], 6);
  // The pole with two parasols, a spray of flowers, and the bird over all.
  cast.stem([[-0.02, 0.24, -0.03], [0.01, 0.5, -0.02], [0.02, 0.8, 0]], [0.012, 0.01, 0.008], 7); for (const [y, r] of [[0.64, 0.15], [0.755, 0.085]] as const) { cast.put([0.015, y, 0], I3, 1, () => { cast.turn([[r * 0.96, -0.012], [r, 0, 1], [r * 0.6, 0.03], [r * 0.3, 0.05], [r * 0.24, 0.1], [0, 0.11]], 26); cast.turn([[0, 0.004], [r * 0.96, -0.012]].reverse() as [number, number][], 26); }); for (let i = 0; i < 16; i += 1) { const a = (i / 16) * TAU; cast.as(gem(i), () => { cast.ball([0.015 + r * Math.sin(a), y - 0.024, r * Math.cos(a)], [0.011, 0.014, 0.011], 7, 5); }); } }
  cast.bar([[0.018, 0.83, 0], [0.018, 0.965, 0]], [0.007, 0.004], 6);
  for (let i = 0; i < 15; i += 1) { const a = i * 2.4, r = 0.045 * Math.sqrt(((i * 7) % 15) / 15) + 0.012, y = 0.88 + 0.055 * noise(i, 3); cast.bar([[0.018, 0.84, 0], [0.018 + r * Math.sin(a), y, r * Math.cos(a)]], [0.004, 0.003], 5); cast.as(gem(i), () => { cast.ball([0.018 + r * Math.sin(a), y, r * Math.cos(a)], [0.014, 0.014, 0.014], 7, 5); }); } for (const s of [-1, 1]) cast.as(gem(s < 0 ? 0 : 1), () => { cast.stem([[0.018, 0.965, 0], [0.018 + s * 0.035, 0.985, 0], [0.018 + s * 0.07, 0.975, 0.01]], [0.011, 0.014, 0.003], 7, { front: [0, 1, 0], flat: 0.4 }); }); for (let i = 0; i < 9; i += 1) cast.as(gem(i + 1), () => { cast.ball([-0.03 + 0.024 * i, 0.4 + 0.05 * noise(i, 9), 0.09], [0.013, 0.013, 0.013], 7, 5); });
};

/** A low table for a couch, its apron cut in cusps, and the plinth a carved column's head stands on elsewhere. */
const kang: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'wood'), { w: a, h, d } = told.size, k = h > 0 ? 1 / h : 1, x = (a * k) / 2, z = (d * k) / 2;
  cast.use(p.skin); board(cast, [-x, 0.8, -z], [x, 1, z], 0.05, 0.6); board(cast, [-x * 0.95, 0.62, -z * 0.92], [x * 0.95, 0.8, z * 0.92], 0.03, 0.6); for (const s of [-1, 1]) for (const f of [-1, 1]) leg(cast, 'cabriole', s * x * 0.88, f * z * 0.8, 0.78, 0.15, s * (f > 0 ? 45 : 135));
  moulding(cast, [[0, 0], [0.06, 0.04], [0.06, 0.1], [0, 0.14]], [[x * 0.95, 0.5, z * 0.92], [-x * 0.95, 0.5, z * 0.92]]);
};

/** A chair of the New Kingdom: lion's legs on small drums, a seat of plaited string, a straight back of slats framed in ivory, or a pierced row of guardian figures over two-coloured blocks. */
const pawchair: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.62, 0.66, 0.86), p = paintsOf(w, told, 'dark wood'), pale = p.gilt ?? paintOf('ivory'), string = p.cloth ?? paintOf('straw'), s = H * w.number('seat', 0.43), r = 0.036 * (W + 0.1), x = W / 2 - r, z = D / 2 - r, y = s - 0.05;
  cast.use(p.skin);
  for (const f of [1, -1]) for (const q of [-1, 1]) {
    const o = f * z, bend = f > 0 ? 0 : 1; cast.stem([[q * x, y + 0.01, o], [q * x, y * 0.76, o + (bend ? 0.02 : 0.012)], [q * x, y * 0.48, o - (bend ? 0.012 : 0.014)], [q * x, y * 0.3, o - (bend ? 0.034 : 0.016)], [q * x, y * 0.17, o + 0.004]], [r * 1.25, r * 1.05, r * 0.72, r * 0.6, r * 0.7], 10, {}, 4);
    cast.stem([[q * x, y * 0.17, o - 0.006], [q * x, y * 0.135, o + r * 0.8], [q * x, y * 0.11, o + r * 1.3]], [r * 0.8, r * 0.86, r * 0.5], 10, { front: [0, 1, 0], flat: 0.75 }); for (const t of [-1, 0, 1]) cast.stem([[q * x + t * r * 0.44, y * 0.17, o + r * 0.6], [q * x + t * r * 0.5, y * 0.15, o + r * 1.4], [q * x + t * r * 0.5, y * 0.105, o + r * 1.6]], [r * 0.24, r * 0.27, r * 0.12], 6);
    turned(cast, [q * x, 0, o + r * 0.3], [[0, 0], [r * 0.95, 0, 1], [r * 1.02, y * 0.025], [r * 0.92, y * 0.05], [r * 1.06, y * 0.075], [r * 1.0, y * 0.1, 1], [0, y * 0.1]], 14);
  }
  for (const q of [-1, 1]) board(cast, [q > 0 ? x - r : -x - r, y, -D / 2 + 0.005], [q > 0 ? x + r : -x + r, s, D / 2 - 0.004], 0.005, 0.3); for (const q of [-1, 1]) board(cast, [-x + r, y, q > 0 ? z - r : -z - r], [x - r, s - 0.004, q > 0 ? z + r * 0.9 : -z + r], 0.005, 0.3);
  cast.as(string, () => { cast.box([-x + r, s - 0.026, -z + r], [x - r, s - 0.012, z - r]); }); const mat = new Brush(cast, { at: (u, v, l) => [mix(-x + r, x - r, u), s - 0.012 + l, mix(z - r, -z + r, v)], round: () => (x - r) / (z - r) }, 0.0016), dark = dimmer(string, 0.66); for (let i = 1; i < 15; i += 1) { mat.stroke(dark, [[i / 15, 0], [i / 15, 1]], 0.012); mat.stroke(dark, [[0, i / 15], [1, i / 15]], 0.012); }
  // The back slopes; two struts behind it stand straight.
  const h = H - s, lean = 9, b = x + r * 0.4; for (const q of [-1, 1]) board(cast, [q * b - 0.012, s - 0.02, -D / 2 + 0.002], [q * b + 0.012, H - 0.05, -D / 2 + 0.028], 0.003, 0.3);
  cast.put([0, s, -D / 2 + 0.03 + h * Math.tan((lean * Math.PI) / 180)], rotX(-lean), 1, () => {
    const t = h / Math.cos((lean * Math.PI) / 180), m = Math.min(0.045, 0.1 * W), in0 = b - m, bar = (x0: number, x1: number, y0: number, y1: number, paint: Paint, d = 0.012): void => { cast.as(paint, () => { board(cast, [x0, y0, -d], [x1, y1, d], 0.003, 0.4); }); };
    bar(-b, -in0, 0, t, p.skin, 0.015); bar(in0, b, 0, t, p.skin, 0.015); bar(-b, b, t - m * 1.1, t, p.skin, 0.017);
    if (w.has('figures')) {
      const mid = t * 0.44; bar(-in0, in0, 0.01, mid - 0.012, p.skin, 0.008); bar(-in0, in0, mid - 0.012, mid + 0.004, pale, 0.012); bar(-in0, in0, t - m * 1.1 - 0.014, t - m * 1.1, pale, 0.012);
      const n = 9, a = (2 * in0) / n; for (let i = 0; i < n; i += 1) bar(-in0 + i * a + 0.006, -in0 + (i + 1) * a - 0.006, 0.03, mid - 0.026, i % 2 ? pale : dimmer(p.skin, 0.62), 0.0105);
      // Bes, the knot of Isis and the pillar of Osiris by turns.
      const y0 = mid + 0.004, k = t - m * 1.1 - 0.014 - y0; for (let i = 0; i < 8; i += 1) cast.put([-in0 + ((i + 0.5) * 2 * in0) / 8, y0, 0], I3, k, () => { if (i % 3 === 1) { cast.ball([0, 0.74, 0], [0.13, 0.15, 0.07], 11, 7); cast.stem([[0, 0.1, 0], [0, 0.34, 0.02], [0, 0.58, 0]], [0.12, 0.17, 0.12], 9, { flat: 0.55 }); for (const q of [-1, 1]) { cast.stem([[q * 0.08, 0.2, 0], [q * 0.18, 0.1, 0.01], [q * 0.12, 0, 0]], [0.07, 0.06, 0.06], 7, { flat: 0.7 }); cast.stem([[q * 0.12, 0.55, 0], [q * 0.22, 0.4, 0], [q * 0.13, 0.28, 0.03]], [0.05, 0.045, 0.04], 6); } cast.bar([[0, 0.86, 0], [0, 1, 0]], [0.1, 0.13], 6, { flat: 0.4 }); } else { cast.stem([[0, 0, 0], [0, 0.5, 0], [0, 1, 0]], [0.09, 0.05, 0.07], 8, { flat: 0.6 }); for (let q = 0; q < (i % 3 === 0 ? 4 : 1); q += 1) cast.stem([[-0.17, 0.62 + 0.09 * q, 0], [0, 0.65 + 0.09 * q, 0], [0.17, 0.62 + 0.09 * q, 0]], [0.02, 0.034, 0.02], 6, { flat: 0.6 }); if (i % 3 === 2) for (const q of [-1, 1]) cast.stem([[0, 0.6, 0], [q * 0.17, 0.44, 0], [q * 0.12, 0.2, 0]], [0.04, 0.045, 0.02], 6, { flat: 0.6 }); } });
    } else {
      const f = m * 0.9, y0 = 0.02, y1 = t - m * 1.1 - 0.006; bar(-in0 + 0.004, in0 - 0.004, y1 - f, y1, pale); bar(-in0 + 0.004, in0 - 0.004, y0, y0 + f, pale); const n = 7, a = (2 * in0 - 0.008) / n; for (let i = 0; i < n; i += 1) bar(-in0 + 0.004 + i * a + 0.0015, -in0 + 0.004 + (i + 1) * a - 0.0015, y0 + f, y1 - f, i % 2 ? p.skin : pale, 0.01);
      cast.as(pale, () => { cast.put([0, y0 + f + (y1 - y0) * 0.36, 0.011], I3, 1, () => { new Brush(cast, flat(a * 0.9, (y1 - y0) * 0.4, 0, 0), 0.001).person(pale, dimmer(p.skin, 0.4), 0.5, 0.04, 0.9, 1, pale); }); });
    }
  });
  // Braces run from the back down on to the seat's sides.
  for (const q of [-1, 1]) { const z0 = -D / 2 + 0.05; cast.stem([[q * b, s + h * 0.56, z0 + 0.03], [q * b, s + h * 0.3, z0 + 0.075], [q * b, s + 0.05, z0 + 0.12], [q * b, s + 0.006, z0 + 0.25]], [0.012, 0.02, 0.024, 0.008], 4, { front: [1, 0, 0], flat: 0.55 }, 4); cast.as(pale, () => { cast.stem([[q * (b + 0.0125), s + h * 0.52, z0 + 0.04], [q * (b + 0.0125), s + h * 0.3, z0 + 0.08], [q * (b + 0.0125), s + 0.05, z0 + 0.124], [q * (b + 0.0125), s + 0.01, z0 + 0.22]], [0.006, 0.01, 0.01, 0.005], 4, { front: [1, 0, 0], flat: 0.4 }, 4); }); }
};

/** Bernini's faun: thrown back from a slanting tree whose top is heavy with grapes, two children at his face, another and a cub at its foot, all from one rock. */
const bacchanal: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'marble'), { seed } = told;
  cast.use(p.skin); cast.put([0.02, 0, 0], I3, 1, () => { rock(cast, 1.0, 0.3, 0.66, seed); });
  cast.stem([[-0.04, 0.12, -0.06], [0.08, 0.5, -0.1], [0.2, 0.95, -0.1], [0.3, 1.42, -0.06], [0.4, 1.86, 0.0]], [0.17, 0.13, 0.115, 0.1, 0.09], 13, {}, 4); cast.stem([[0.12, 0.66, -0.1], [-0.16, 0.7, -0.02], [-0.44, 0.88, 0.08]], [0.09, 0.075, 0.06], 10, {}, 4); cast.stem([[0.16, 0.8, -0.08], [0.36, 0.98, 0.0], [0.5, 1.22, 0.02]], [0.08, 0.06, 0.045], 9, {}, 3);
  const bunch = (o: V3, r: V3, n: number, size: number): void => { cast.ball(o, [r[0] * 0.8, r[1] * 0.8, r[2] * 0.8], 9, 6); for (let i = 0; i < n; i += 1) { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.4, q = Math.sqrt(1 - y * y); cast.ball([o[0] + r[0] * q * Math.sin(a), o[1] + r[1] * y, o[2] + r[2] * q * Math.cos(a)], [size, size, size], 7, 5); } };
  bunch([0.44, 1.92, 0.05], [0.2, 0.17, 0.17], 34, 0.052); bunch([0.36, 1.68, 0.1], [0.09, 0.12, 0.08], 14, 0.032); bunch([0.5, 1.08, 0.04], [0.06, 0.13, 0.06], 14, 0.03); bunch([-0.42, 0.78, 0.1], [0.08, 0.13, 0.07], 12, 0.034);
  cast.put([-0.26, 0.22, 0.05], rotY(44), 1, () => { inner(cast, 'contra r:down l:up lean-22 nod-36 nude strong @greek ~locks beard20 ^wreath _none', told); });
  cast.stem([[-0.2, 1.235, -0.16], [-0.03, 1.215, -0.084], [0.11, 1.247, -0.025], [0.26, 1.31, -0.06]], [0.049, 0.062, 0.064, 0.076], 9);
  cast.put([0.06, 1.24, -0.02], rotY(-34), 0.5, () => { inner(cast, 'contra child r:out l:up nod12 nude @greek ~curls _none', told); }); cast.put([-0.2, 1.24, -0.16], rotY(20), 0.5, () => { inner(cast, 'stand child r:down l:rest nude @greek ~curls _none', { ...told, seed: seed + 7 }); });
  cast.put([0.32, 0.24, 0.12], rotY(-30), 0.42, () => { inner(cast, 'lounge child r:up l:rest nod-20 nude @greek ~curls _none', { ...told, seed: seed + 3 }); }); cast.put([0.2, 0.25, 0.24], rotY(70), 0.34, () => { inner(cast, 'beast leopard lie look:20', told); });
};

/** A cup of glazed earthenware like a small boat, shells round its stern; a spring's nymph lies in the water that fills it, a horn of flowers on her arm. */
const springcup: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'glaze'), sea = p.cloth ?? painted('#2f4f86', '#22345c', 0.2), water = p.cloak ?? painted('#6f9a8c', '#3f6a6a', 0.2);
  const rim = (a: number): V2 => { const c = Math.cos(a), s = Math.sin(a), k = c > 0 ? 1 - 0.36 * c * c : 1; return [0.3 * s * k, c > 0 ? 0.72 * c : 0.44 * c]; };
  cast.put([0, 0.12, 0], rotX(14), 1, () => {
    cast.as(sea, () => { cast.lattice(6, 40, (i, j) => { const t = Math.max(0, Math.min(1, i / 5)), [x, z] = rim((j / 40) * TAU), k = mix(0.5, 1, t ** 0.5); return [x * k, 0.2 * t ** 1.4, z * k]; }, { wrap: true }); cast.lattice(4, 40, (i, j) => { const t = Math.max(0, Math.min(1, i / 3)), [x, z] = rim((j / 40) * TAU), k = mix(1, 0.86, t); return [x * k, 0.2 - 0.1 * t ** 2 + 0.012 * Math.sin(t * Math.PI), z * k]; }, { wrap: true }); cast.lattice(2, 40, (i, j) => { const [x, z] = rim((j / 40) * TAU), k = i < 1 ? 0.02 : 0.5; return [x * k, 0.001, z * k]; }, { wrap: true, flip: false }); });
    cast.as(water, () => { cast.lattice(7, 40, (i, j) => { const t = Math.max(0, Math.min(1, i / 6)), [x, z] = rim((j / 40) * TAU), k = 0.88 * (1 - t) + 0.001; return [x * k, 0.1 + 0.009 * Math.sin(24 * z * k + 3 * Math.sin(9 * x * k)), z * k]; }, { wrap: true }); });
    for (let i = 0; i < 5; i += 1) { const a = Math.PI + (i - 2) * 0.5, [x, z] = rim(a); cast.as(i === 2 ? sea : p.white ?? WHITE, () => { cast.put([x * 1.02, 0.2, z * 1.02], rotY((a * 180) / Math.PI), 1, () => { for (let q = -2; q <= 2; q += 1) cast.stem([[q * 0.008, 0, -0.02], [q * 0.026, 0.02, 0.05], [q * 0.032, 0.012, 0.1 - 0.012 * Math.abs(q)]], [0.012, 0.02, 0.014], 7, { front: [0, 1, 0], flat: 0.6 }); }); }); }
    cast.put([0.0, 0.1, 0.6], rotX(-82), 0.52, () => { inner(cast, `contra woman nude r:out l:out nod22 @lady ~chignon _none skin:${w.of('skin') ?? '#f0e4cc'} hair:${w.of('hair') ?? '#6a4630'}`, told); });
    cast.as(painted('#8a5a34', '#5a3a22', 0.3), () => { cast.stem([[-0.12, 0.14, 0.12], [-0.17, 0.18, -0.02], [-0.15, 0.24, -0.12]], [0.012, 0.03, 0.055], 9, {}, 3); }); for (let i = 0; i < 9; i += 1) cast.as(painted(['#e8c04a', '#f0ece0', '#c8553a', '#6f9a4a'][i % 4] ?? '#e8c04a', '#6a5a3a', 0.25), () => { cast.ball([-0.15 + 0.045 * Math.sin(i * 2.4), 0.285 + 0.012 * (i % 3), -0.14 + 0.045 * Math.cos(i * 2.4)], [0.022, 0.018, 0.022], 7, 5); });
  });
};

export const SHAPED: Readonly<Record<string, Maker>> = { canopic, kernos, khmerpot, fruit, pickle, censerstand, bookstand, letter, jarhandle, knob, birdpot, phoenix, jewelclock, kang, pawchair, bacchanal, springcup };
