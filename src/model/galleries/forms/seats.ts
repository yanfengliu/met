/** Seats of every kind: chairs, armchairs, sofas, benches, stools and thrones, by the way their legs, backs and arms are made. Metres. Worker-safe. */
import { I3, mix, rotX, rotY } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import type { Cast } from './cast.js';
import { board, leg, pad, rounded, scroll, turned } from './joint.js';
import type { Leg } from './joint.js';
import { flat, Brush, vine } from './brush.js';
import { lit } from './palette.js';
import { paintsOf } from './work.js';
import type { Maker, Told, Words } from './work.js';

/** The work's measures; what its record does not give (0) takes the usual share of its height. */
export function dims({ size }: Told, wide: number, deep: number, tall = 1): readonly [w: number, h: number, d: number] {
  const h = size.h > 0 ? size.h : tall;
  return [size.w > 0 ? size.w : wide * h, h, size.d > 0 ? size.d : deep * h];
}
const LEGS: readonly Leg[] = ['taper', 'cabriole', 'turned', 'square', 'sabre', 'fluted', 'baluster', 'ball', 'horse'];
export const legOf = (w: Words, other: Leg): Leg => w.one(LEGS, other);

/** A chair or a sofa: `back` and the arms by the words. */
const seat = (wideShare: number, deepShare: number, tall: number): Maker => (cast, w, told) => {
  const [W, H, D] = dims(told, wideShare, deepShare, tall), p = paintsOf(w, told, 'wood'), wood = p.skin, cloth = p.cloth ?? p.skin, arms = w.has('arms'), long = W > 0.95, r = Math.min(0.03, 0.05 * Math.min(W, D) + 0.006), kind = legOf(w, 'cabriole');
  const at = w.number('seat', Math.min(0.46, H * (w.has('lounge') ? 0.38 : 0.44))), x = W / 2 - r * 1.6, z = D / 2 - r * 2, low = at - 0.07, lean = 0.13 * (H - at), closed = w.has('wing') || w.has('tub'), padded = p.cloth !== undefined;
  cast.use(wood);
  const feet = long ? Math.max(3, Math.min(5, Math.round(W / 0.6))) : 2;
  for (let i = 0; i < feet; i += 1) { const u = mix(-x, x, i / (feet - 1)); leg(cast, kind, u, z, low, r, u < -0.01 ? (kind === 'sabre' ? 0 : -35) : u > 0.01 ? (kind === 'sabre' ? 0 : 35) : 0); leg(cast, kind === 'cabriole' || kind === 'ball' ? 'taper' : kind, u, -z, low, r, 180); }
  if (w.has('stretcher')) { for (const s of [-1, 1]) cast.bar([[s * x, low * 0.36, -z], [s * x, low * 0.36, z]], [r * 0.6, r * 0.6], 8); cast.bar([[-x, low * 0.36, 0], [x, low * 0.36, 0]], [r * 0.6, r * 0.6], 8); }
  // Rails, the seat.
  board(cast, [-W / 2 + r * 0.4, low, -z - r * 0.6], [W / 2 - r * 0.4, at - 0.012, z + r * 1.2], 0.008, 0.2);
  if (w.has('carved')) for (const s of [-1, 1]) scroll(cast, [s * W * 0.02, low + 0.004, z + r * 1.4], [s * W * 0.3, low + 0.02, z + r * 1.4], 0.009, 0.16 * s, [0, 0, 1]);
  const seatPad = (): void => { if (w.has('cane') || w.has('plank')) board(cast, [-W / 2 + r, at - 0.012, -z], [W / 2 - r, at + 0.012, z + r], 0.006, 0.12); else if (long && !w.has('plain')) for (let i = 0; i < (W > 1.7 ? 3 : 2); i += 1) { const n = W > 1.7 ? 3 : 2, a = (W - 4 * r) / n; pad(cast, [-W / 2 + 2 * r + i * a + 0.004, at - 0.014, -z], [-W / 2 + 2 * r + (i + 1) * a - 0.004, at + 0.075, z + r], 0.5); } else pad(cast, [-W / 2 + r, at - 0.014, -z], [W / 2 - r, at + 0.06, z + r], 0.6); };
  cast.as(w.has('plank') ? wood : cloth, seatPad);
  // The back leans; its ground plane is turned about the seat's rear edge.
  cast.put([0, at, -z], rotX(-Math.atan2(lean, H - at) * 57.3), 1, () => {
    const h = (H - at) / Math.cos(Math.atan2(lean, H - at)), b = W / 2 - r * 1.4, style = w.one(['splat', 'ladder', 'shield', 'spindle', 'padded', 'oval', 'slats', 'lyre', 'panel', 'lattice', 'hoop'] as const, padded ? 'padded' : 'splat');
    const crest = (y: number, drop = 0.02): void => { cast.stem([[-b - r * 0.7, y - drop, 0], [-b * 0.6, y - r * 0.3, -0.006], [0, y, -0.008], [b * 0.6, y - r * 0.3, -0.006], [b + r * 0.7, y - drop, 0]], [r * 0.8, r * 0.95, r * 1.25, r * 0.95, r * 0.8], 8, { flat: 0.7 }); };
    const posts = (top: number): void => { for (const s of [-1, 1]) cast.stem([[s * b, -0.05, 0], [s * b, h * 0.4, -0.004], [s * b, top, 0]], [r * 0.95, r * 0.85, r * 0.75], 8, {}, 2); };
    if (style === 'oval' || style === 'hoop') {
      const c = h * 0.6, rx = b * (style === 'hoop' ? 1 : 0.95), ry = h * 0.4, ring = Array.from({ length: 25 }, (_, i): V3 => [rx * Math.sin((i / 24) * 2 * Math.PI), c + ry * Math.cos((i / 24) * 2 * Math.PI), 0]);
      cast.bar(ring, ring.map(() => r * 0.85), 8);
      for (const s of [-1, 1]) cast.stem([[s * b * 0.8, -0.03, 0], [s * b * 0.75, h * 0.14, 0], [s * b * 0.62, c - ry * 0.78, 0]], [r, r * 0.8, r * 0.8], 8);
      if (style === 'oval') cast.as(cloth, () => { cast.put([0, c, 0], rotX(90), [rx * 0.96, 1, ry * 0.96], () => { cast.turn([[0, -0.012], [1, -0.012], [1, 0.012], [0.8, 0.034], [0.4, 0.042], [0, 0.044]], 26); }); });
      else for (let i = -3; i <= 3; i += 1) cast.bar([[i * b * 0.2, 0, 0], [i * b * 0.26, c + ry * Math.sqrt(Math.max(0, 1 - (i * 0.26) ** 2)), 0]], [r * 0.3, r * 0.26], 6);
    } else if (style === 'padded') {
      const tall = w.has('lounge') ? h : h - r * 0.6;
      posts(tall * 0.97); crest(tall, w.has('straight') ? 0 : 0.03);
      cast.as(cloth, () => { cast.put([0, 0, 0], rotX(0), 1, () => { cast.lattice(9, long ? 15 : 9, (i, j) => { const n = long ? 14 : 8, s = Math.max(0, Math.min(1, j / n)), t = Math.max(0, Math.min(1, i / 8)), k = (1 - Math.abs(2 * s - 1) ** 6) * (1 - Math.abs(2 * t - 1) ** 6), tuft = w.has('tufted') ? 0.012 * (Math.cos(s * n * Math.PI) * Math.cos(t * 8 * Math.PI)) * k : 0; return [mix(-b, b, s), mix(0.05, tall - 0.03, t), r * 0.5 + 0.05 * k + tuft]; }); board(cast, [-b, 0.05, -r * 0.6], [b, tall - 0.03, r * 0.5], 0.006, 0.4); }); });
    } else {
      posts(style === 'shield' ? h * 0.35 : h * (w.has('finials') ? 1 : 0.96)); if (style !== 'shield') crest(h - r * 0.4, w.has('ears') ? -0.02 : 0.015);
      switch (style) {
        case 'splat': { const o: V3[] = [[0, 0, 0], [0, h * 0.2, 0], [0, h * 0.45, 0], [0, h * 0.7, 0], [0, h * 0.95, 0]], wide = [b * 0.34, b * 0.2, b * 0.42, b * 0.24, b * 0.4]; if (w.has('pierced')) { for (const s of [-1, 1]) { cast.stem(o.map((q, i): V3 => [s * (wide[i] ?? 0) * 0.86, q[1], 0]), o.map(() => 0.011), 6, { flat: 0.6 }); cast.stem([[0, h * 0.05, 0], [s * b * 0.16, h * 0.32, 0], [-s * b * 0.16, h * 0.6, 0], [0, h * 0.93, 0]], [0.009, 0.01, 0.01, 0.009], 6, { flat: 0.6 }); } } else cast.stem(o, wide, 6, { flat: 0.05 }, 3); break; }
        case 'ladder': for (let i = 0; i < 4; i += 1) { const y = h * (0.2 + 0.2 * i); cast.stem([[-b, y, 0], [0, y + 0.018, -0.012], [b, y, 0]], [0.022, 0.032, 0.022], 6, { flat: 0.3 }); } break;
        case 'spindle': for (let i = -3; i <= 3; i += 1) turned(cast, [i * b * 0.25, 0, 0], [[r * 0.35, 0], [r * 0.55, h * 0.3], [r * 0.3, h * 0.6], [r * 0.3, h * 0.95]], 7); break;
        case 'slats': for (let i = -2; i <= 2; i += 1) board(cast, [i * b * 0.34 - 0.02, 0, -0.006], [i * b * 0.34 + 0.02, h * 0.95, 0.006], 0.002, 0.5); break;
        case 'lattice': for (let i = 0; i < 4; i += 1) for (const s of [-1, 1]) cast.bar([[s * -b, h * (0.06 + 0.22 * i), 0], [s * b, h * (0.28 + 0.22 * i), 0]], [0.009, 0.009], 5); break;
        case 'panel': board(cast, [-b, h * 0.06, -0.012], [b, h * 0.92, 0.012], 0.005, 0.1); for (const s of [-1, 1]) scroll(cast, [s * b * 0.1, h * 0.3, 0.014], [s * b * 0.6, h * 0.72, 0.014], 0.01, 0.2 * s); break;
        case 'lyre': for (const s of [-1, 1]) cast.stem([[s * b * 0.1, h * 0.08, 0], [s * b * 0.5, h * 0.24, 0], [s * b * 0.3, h * 0.56, 0], [s * b * 0.6, h * 0.86, 0]], [0.012, 0.018, 0.013, 0.012], 7); for (const i of [-1, 0, 1]) cast.bar([[i * 0.02, h * 0.14, 0], [i * 0.02, h * 0.88, 0]], [0.003, 0.003], 4); break;
        case 'shield': { const line: V3[] = [[0, h * 0.16, 0], [-b * 0.7, h * 0.34, 0], [-b, h * 0.68, 0], [-b * 0.9, h * 0.94, 0], [0, h, 0], [b * 0.9, h * 0.94, 0], [b, h * 0.68, 0], [b * 0.7, h * 0.34, 0], [0, h * 0.16, 0]]; cast.stem(line, line.map(() => r * 0.6), 7); for (const s of [-0.5, 0, 0.5]) cast.stem([[s * 0.1, h * 0.18, 0], [s * b * 0.7, h * 0.5, 0], [s * b * 1.2, h * 0.95, 0]], [0.008, 0.014, 0.01], 6, { flat: 0.5 }); break; }
      }
    }
    if (w.has('carved')) { cast.ball([0, h + 0.012, 0.004], [0.05, 0.035, 0.02], 10, 6); for (const s of [-1, 1]) scroll(cast, [s * 0.05, h + 0.004, 0.006], [s * b * 0.66, h - 0.012, 0.006], 0.011, 0.14 * s); }
    if (w.has('wing')) cast.as(cloth, () => { for (const s of [-1, 1]) cast.stem([[s * b, 0.14, 0.02], [s * (b + 0.02), h * 0.5, 0.1], [s * b, h * 0.88, 0.05]], [0.05, 0.13, 0.06], 9, { front: [1, 0, 0], flat: 0.32 }, 3); });
  });
  if (!arms) return;
  const y = at + Math.min(0.24, (H - at) * 0.5), back = -z - lean * ((y - at) / (H - at));
  for (const s of [-1, 1]) {
    const ax = s * (W / 2 - r * 1.1);
    if (closed || w.has('rolled')) cast.as(cloth, () => { cast.stem([[ax - s * 0.03, y - 0.03, back], [ax - s * 0.03, y - 0.02, 0], [ax - s * 0.02, y - 0.03, z - 0.01]], [0.055, 0.06, 0.066], 11); board(cast, [Math.min(ax - s * 0.06, ax), at - 0.02, back], [Math.max(ax - s * 0.06, ax), y - 0.02, z - 0.02], 0.01, 0.3); });
    else {
      const line = rounded([[ax, y - 0.02, back], [ax, y + 0.012, -z * 0.3], [ax + s * 0.008, y, z * 0.55], [ax, y - 0.02, z * 0.72]]);
      cast.bar(line, line.map((_, i) => r * (0.75 + 0.35 * (i / line.length))), 8, { flat: 0.85 });
      cast.stem([[ax, y - 0.01, z * 0.6], [ax + s * 0.01, mix(at, y, 0.5), z * 0.72], [ax - s * 0.004, at - 0.03, z * 0.62]], [r * 0.85, r * 0.7, r * 0.95], 8);
      if (padded) cast.as(cloth, () => { cast.stem([[ax, y + 0.012, -z * 0.35], [ax, y + 0.03, 0], [ax, y + 0.016, z * 0.38]], [0.012, 0.026, 0.012], 8, {}, 3); });
    }
  }
  if (w.has('rockers')) for (const s of [-1, 1]) cast.stem([[s * x, 0.05, -D * 0.66], [s * x, -0.03, 0], [s * x, 0.05, D * 0.6]], [0.014, 0.016, 0.014], 6, {}, 5);
};

const bench: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 3, 0.9, 0.48), p = paintsOf(w, told, 'wood'), r = Math.min(0.034, 0.05 * D + 0.006), x = W / 2 - r * 2, z = D / 2 - r * 1.6;
  cast.use(p.skin);
  if (w.has('stone')) { board(cast, [-W / 2, H * 0.72, -D / 2], [W / 2, H, D / 2], 0.02, 0.12); for (const s of [-1, 1]) for (const f of [-1, 1]) cast.stem([[s * W * 0.32, H * 0.76, f * D * 0.34], [s * W * 0.32, 0, f * D * 0.34]], [Math.min(W, D) * 0.11, Math.min(W, D) * 0.1], 10); return; }
  const n = Math.max(2, Math.round(W / 0.9) + 1), kind = legOf(w, 'square');
  for (let i = 0; i < n; i += 1) for (const s of [-1, 1]) leg(cast, kind, mix(-x, x, i / (n - 1)), s * z, H - 0.04, r, s > 0 ? 0 : 180);
  board(cast, [-W / 2 + r, H - 0.1, -z - r], [W / 2 - r, H - 0.03, z + r], 0.005, 0.25);
  if (p.cloth) cast.as(p.cloth, () => { pad(cast, [-W / 2, H - 0.05, -D / 2], [W / 2, H, D / 2], 0.5); }); else board(cast, [-W / 2, H - 0.034, -D / 2], [W / 2, H, D / 2], 0.007, 0.14);
};

const stool: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 1.1, 0.9, 0.42), p = paintsOf(w, told, 'wood'), r = Math.min(0.03, 0.06 * W);
  cast.use(p.skin);
  if (w.has('carved') || w.has('figures')) {
    // An African stool: a curved seat on a pierced or figured middle.
    cast.lattice(5, 15, (i, j) => { const s = Math.max(0, Math.min(1, j / 14)) * 2 - 1, t = Math.max(0, Math.min(1, i / 4)); return [s * W / 2, H - 0.03 + 0.16 * H * s * s, mix(D / 2, -D / 2, t)]; });
    cast.lattice(5, 15, (i, j) => { const s = Math.max(0, Math.min(1, j / 14)) * 2 - 1, t = Math.max(0, Math.min(1, i / 4)); return [s * W / 2, H - 0.075 + 0.16 * H * s * s, mix(D / 2, -D / 2, t)]; }, { flip: true });
    for (const s of [-1, 1]) { cast.lattice(2, 15, (i, j) => { const u = (j / 14) * 2 - 1; return [s * u * W / 2, H - mix(0.075, 0.03, i) + 0.16 * H * u * u, s * D / 2]; }); cast.lattice(2, 5, (i, j) => [s * W / 2, H - mix(0.075, 0.03, i) + 0.16 * H, s * mix(D / 2, -D / 2, j / 4)]); }
    for (let i = 0; i < 6; i += 1) { const a = (i / 6) * 2 * Math.PI; cast.stem([[0.26 * W * Math.sin(a), H * 0.1, 0.26 * D * Math.cos(a)], [0.17 * W * Math.sin(a + 0.4), H * 0.5, 0.17 * D * Math.cos(a + 0.4)], [0.25 * W * Math.sin(a + 0.1), H * 0.9, 0.25 * D * Math.cos(a + 0.1)]], [0.02, 0.026, 0.02], 7); }
    cast.put([0, 0, 0], I3, [W * 0.42, 1, D * 0.42], () => { cast.turn([[1, 0], [1, H * 0.08, 1], [0.86, H * 0.12, 1], [0, H * 0.12]], 22); });
    return;
  }
  const round = w.has('round'), kind = legOf(w, 'turned');
  for (const a of [45, 135, 225, 315]) { const q = (a * Math.PI) / 180, k = round ? 0.72 : 1; leg(cast, kind, Math.sign(Math.sin(q)) * (W / 2 - r * 1.6) * k, Math.sign(Math.cos(q)) * (D / 2 - r * 1.6) * k, H - 0.05, r, a); }
  if (round) cast.put([0, 0, 0], I3, [W / 2, 1, D / 2], () => { cast.turn([[0.94, H - 0.08], [1, H - 0.05, 1], [1, H - 0.02], [0.9, H], [0, H]], 28); });
  else { board(cast, [-W / 2 + r, H - 0.1, -D / 2 + r], [W / 2 - r, H - 0.03, D / 2 - r], 0.005, 0.2); cast.as(p.cloth ?? p.skin, () => { if (p.cloth) pad(cast, [-W / 2, H - 0.06, -D / 2], [W / 2, H, D / 2], 0.6); else board(cast, [-W / 2, H - 0.034, -D / 2], [W / 2, H, D / 2], 0.007, 0.14); }); }
};

/** A stone or wooden throne without its sitter. */
const throneSeat: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.6, 0.5, 0.8);
  cast.use(paintsOf(w, told, 'limestone').skin);
  board(cast, [-W / 2, 0, -D / 2], [W / 2, H * 0.46, D / 2], 0.02, 0.1);
  board(cast, [-W / 2, H * 0.46, -D / 2], [W / 2, H, -D * 0.28], 0.02, 0.1);
  for (const s of [-1, 1]) { board(cast, [Math.min(s * W * 0.34, s * W * 0.5), H * 0.46, -D * 0.28], [Math.max(s * W * 0.34, s * W * 0.5), H * 0.66, D * 0.42], 0.014, 0.1); cast.ball([s * W * 0.42, H * 0.3, D * 0.5], [W * 0.09, H * 0.12, 0.04], 10, 7); }
  board(cast, [-W * 0.42, 0, D / 2], [W * 0.42, H * 0.1, D * 0.72], 0.01, 0.1);
};

/** A saddle: its tree, pommel, cantle and flaps. */
const saddle: Maker = (cast, w, told) => {
  const [W, H, D] = dims(told, 0.8, 1.3, 0.36), p = paintsOf(w, told, 'leather');
  cast.use(p.skin);
  cast.lattice(13, 17, (i, j) => { const t = Math.max(0, Math.min(1, i / 12)), a = (Math.max(0, Math.min(1, j / 16)) - 0.5) * 2.7, z = mix(-D * 0.4, D * 0.4, t), rise = 0.3 * H * Math.abs(2 * t - 1) ** 2.6; return [W * 0.42 * Math.sin(a), H * 0.55 * Math.cos(a) + rise * Math.max(0, Math.cos(a)) + H * 0.18, z]; }, { flip: true });
  cast.lattice(13, 17, (i, j) => { const t = Math.max(0, Math.min(1, i / 12)), u = Math.max(0, Math.min(1, j / 16)), a = (u - 0.5) * 2.7, z = mix(-D * 0.4, D * 0.4, t), rise = 0.3 * H * Math.abs(2 * t - 1) ** 2.6, k = Math.min(1, 5 * Math.min(t, 1 - t), 5 * Math.min(u, 1 - u)); return [W * (0.42 - 0.04 * k) * Math.sin(a), H * (0.55 - 0.05 * k) * Math.cos(a) + rise * (1 - k) * Math.max(0, Math.cos(a)) + H * (0.18 - 0.02 * k), z]; });
  cast.as(p.gilt ?? p.skin, () => { for (const s of [-1, 1]) { cast.stem([[-W * 0.3, H * 0.42, s * D * 0.42], [-W * 0.18, H * 0.82, s * D * 0.44], [0, H * 0.98, s * D * 0.45], [W * 0.18, H * 0.82, s * D * 0.44], [W * 0.3, H * 0.42, s * D * 0.42]], [0.016, 0.03, 0.04, 0.03, 0.016], 8, { flat: 0.6 }); cast.stem([[s * W * 0.42, H * 0.3, 0], [s * W * 0.46, H * 0.1, 0.01], [s * W * 0.46, 0.0, 0.01]], [0.012, 0.012, 0.012], 6); } });
};

const cushion: Maker = (cast, w, told) => { const [W, H, D] = dims(told, 3, 3, 0.16), p = paintsOf(w, told, 'cloth'); cast.use(p.skin); pad(cast, [-W / 2, 0, -D / 2], [W / 2, H, D / 2], 0.7); vine(new Brush(cast, flat(W * 0.8, H * 0.1, H, D * 0.5)), p.gilt ?? { ...p.skin, hex: lit(p.skin.hex, 1.4) }, p.gilt ?? p.skin, 0, 1, 3, 1); };

export const SEATS: Readonly<Record<string, Maker>> = { chair: seat(0.56, 0.58, 0.95), sofa: seat(2.1, 0.8, 0.95), bench, stool, 'throne-seat': throneSeat, saddle, cushion };
export const facing = (cast: Cast, turn: number, build: () => void): void => { cast.put([0, 0, 0], rotY(turn), 1, build); };
