/**
 * Figures and faces carved in simple volumes, as the sculptors of Africa, the Pacific and the ancient Americas and Cyclades cut them: a column of a neck, a barrel
 * of a body, a large head, limbs set apart and bent, and faces of a few clear planes. Also masks, and the heads on posts and staffs. Metres. Worker-safe.
 */
import { I3, mix, noise, rotX, rotY, rotZ, smooth } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { plinth } from './bases.js';
import type { Cast } from './cast.js';

/** The plans a face is cut to: a heart-shaped hollow, a smooth oval with an arched brow, a long arrow of a nose, blocks, wide eyes and an open mouth, slits cut through clay, or the deep folds of tree fern. */
export type Plan = 'heart' | 'oval' | 'arrow' | 'block' | 'tiki' | 'plate' | 'maya' | 'cyclades' | 'clay' | 'slit' | 'fern';
export type Coif = 'crest' | 'tresses' | 'bun' | 'cap' | 'crown' | 'horns' | 'none' | 'ringlets' | 'plume' | 'turban' | 'antelope' | 'bird' | 'mass' | 'planks' | 'roll' | 'flaps' | 'fan';

export interface IdolSpec {
  readonly plan: Plan;
  readonly coif: Coif;
  readonly legs: 'bent' | 'straight' | 'seated' | 'cross' | 'kneel' | 'none' | 'squat';
  readonly arms: 'belly' | 'sides' | 'raised' | 'breast' | 'chin' | 'bowl' | 'none' | 'crossed';
  readonly female?: boolean;
  /** Head to body: 0.2 of the height for a naturalistic one, 0.34 for a child-like one. */
  readonly head?: number;
  readonly girth?: number;
  /** Rows of raised scars on the belly. */
  readonly scars?: boolean;
  readonly beard?: boolean;
  readonly child?: boolean;
  readonly base?: 'round' | 'stool' | 'block' | 'none';
  /** Shoulders under a head that has no body. */
  readonly bust?: boolean;
  readonly seed: number;
}
export interface MaskSpec {
  readonly plan: Plan;
  readonly coif: Coif;
  readonly beard?: 'raffia' | 'carved' | 'none';
  readonly stripes?: boolean;
  /** Stands on a pin on a block; a wall mask hangs. */
  readonly stand: boolean;
  readonly seed: number;
}

const bell = (x: number, s: number): number => Math.exp(-((x / s) ** 2));

/** A face's relief at (x, y), each −1 to 1 seen from the front, in shares of its half width; and how dark the place is. */
function cut(plan: Plan, x: number, y: number, seed: number): readonly [out: number, dark: number] {
  const side = Math.abs(x), own = 0.03 * noise(seed, side * 3, y * 3), slit = (dx: number, dy: number, w: number, h: number): number => bell(dx, w) * bell(dy, h);
  let o = own, dark = 0;
  /** A nose from the brow down to `foot`, `w` wide at the wings. */
  const nose = (top: number, foot: number, w: number, high: number): void => { const t = Math.max(0, Math.min(1, (top - y) / (top - foot))); if (y < top + 0.05 && y > foot - 0.08) o += high * (0.45 + 0.55 * t) * bell(x, w * (0.55 + 0.45 * t)) * smooth(foot - 0.07, foot, y); dark = Math.max(dark, 0.6 * bell(y - foot + 0.06, 0.05) * bell(x, w * 0.8)); };
  const mouth = (at: number, w: number, high: number, open: number): void => { o += high * bell(x, w) * (bell(y - at - 0.055, 0.05) + bell(y - at + 0.055, 0.05)) - open * bell(x, w * 0.8) * bell(y - at, 0.035); dark = Math.max(dark, 0.85 * bell(x, w * 0.85) * bell(y - at, 0.03)); };
  /** Eyes: a mound with a slit across it, slanting `slant`. */
  const eyes = (ex: number, ey: number, w: number, h: number, mound: number, cutDeep: number, slant = 0): void => { const dx = side - ex, dy = y - ey - slant * dx; o += mound * bell(dx, w) * bell(dy, h); o -= cutDeep * slit(dx, dy, w * 0.8, h * 0.28); dark = Math.max(dark, 0.9 * slit(dx, dy, w * 0.82, h * 0.26)); };
  switch (plan) {
    case 'heart': {
      const heart = 0.34 + 0.17 * Math.cos(side * 5), edge = Math.hypot(side / 0.78, (y - 0.02) / 0.86);
      o -= 0.2 * smooth(1.08, 0.5, edge) * smooth(heart + 0.2, heart - 0.16, y);
      nose(0.36, -0.2, 0.1, 0.28); eyes(0.36, 0.02, 0.19, 0.1, 0.1, 0.05, 0.25); mouth(-0.52, 0.17, 0.12, 0.04);
      break;
    }
    case 'oval': {
      o += 0.1 * bell(y - 0.3 + 0.32 * (side - 0.38) ** 2, 0.05) * smooth(0.05, 0.14, side) * smooth(0.85, 0.7, side); o -= 0.1 * bell(side - 0.38, 0.2) * bell(y - 0.12, 0.13);
      nose(0.32, -0.2, 0.1, 0.3); eyes(0.37, 0.08, 0.17, 0.085, 0.13, 0.07); mouth(-0.5, 0.15, 0.13, 0.05);
      break;
    }
    case 'arrow': nose(0.62, -0.32, 0.11, 0.42); o -= 0.2 * smooth(0.13, 0.24, side) * smooth(0.85, 0.6, side) * smooth(-0.35, -0.2, y) * smooth(0.45, 0.3, y); eyes(0.4, 0.04, 0.12, 0.12, 0.08, 0.05); mouth(-0.58, 0.16, 0.14, 0.05); break;
    case 'block': o += 0.17 * smooth(0.18, 0.28, y) * smooth(0.55, 0.4, y); o -= 0.12 * bell(y - 0.05, 0.14) * smooth(0.1, 0.2, side); nose(0.25, -0.24, 0.13, 0.34); eyes(0.42, 0.05, 0.19, 0.11, 0.16, 0.08); o += 0.2 * bell(x, 0.34) * bell(y + 0.52, 0.17); mouth(-0.52, 0.27, 0.05, 0.12); break;
    case 'tiki': eyes(0.42, 0.18, 0.26, 0.24, 0.2, 0); { const ring = Math.hypot((side - 0.42) / 0.25, (y - 0.18) / 0.22); o -= 0.07 * bell(ring - 0.82, 0.12); dark = Math.max(dark, 0.55 * bell(ring - 0.82, 0.13)); } nose(0.1, -0.16, 0.24, 0.2); mouth(-0.5, 0.5, 0.12, 0.13); break;
    case 'plate': nose(0.4, -0.12, 0.07, 0.24); eyes(0.34, 0.12, 0.1, 0.1, 0.12, 0); mouth(-0.44, 0.13, 0.1, 0.04); break;
    case 'maya': nose(0.55, -0.2, 0.17, 0.42); o += 0.09 * bell(y - 0.24, 0.05) * smooth(0.12, 0.2, side); eyes(0.42, 0.08, 0.2, 0.1, 0.1, 0.05, -0.15); o += 0.12 * bell(x, 0.3) * bell(y + 0.48, 0.14); mouth(-0.48, 0.26, 0.06, 0.09); break;
    case 'slit': nose(0.34, -0.12, 0.1, 0.34); eyes(0.42, 0.16, 0.23, 0.2, 0, 0.16); mouth(-0.42, 0.24, 0, 0.16); { const e = Math.max(bell(side - 0.42, 0.21) * bell(y - 0.16, 0.055), bell(x, 0.2) * bell(y + 0.42, 0.05)); dark = Math.max(dark, 1.25 * smooth(0.4, 0.8, e)); } break;
    case 'fern': { nose(0.46, -0.16, 0.15, 0.34); const wing = Math.hypot((side - 0.4) / 0.2, (y + 0.04) / 0.24); o += 0.2 * bell(y - 0.5, 0.07) * smooth(0.95, 0.7, side) - 0.22 * bell(side - 0.46, 0.2) * bell(y - 0.32, 0.12) + 0.22 * bell(wing - 1, 0.24) - 0.2 * smooth(0.95, 0.5, wing) + smooth(0.95, 0.65, side) * (0.2 * bell(y + 0.44, 0.05) + 0.2 * bell(y + 0.68, 0.06) - 0.1 * bell(y + 0.56, 0.05)); dark = Math.max(dark, 0.95 * smooth(0.9, 0.45, wing), 0.7 * bell(side - 0.46, 0.2) * bell(y - 0.32, 0.12), 0.8 * bell(y + 0.56, 0.035) * smooth(0.9, 0.6, side)); break; }
    case 'cyclades': nose(0.35, -0.28, 0.12, 0.36); break;
    case 'clay': eyes(0.4, 0.1, 0.18, 0.08, 0.1, 0.07); nose(0.3, -0.16, 0.13, 0.28); mouth(-0.44, 0.22, 0.1, 0.07); break;
  }
  return [o, dark * 0.8];
}

/** A head on its own axis: `w` half wide, `h` half high, `d` half deep, its middle at the origin. */
export function idolHead(cast: Cast, plan: Plan, w: number, h: number, d: number, seed: number, fine = 1): void {
  const rows = Math.round(31 * fine), cols = Math.round(44 * fine), skin = plan === 'cyclades';
  const at = (i: number, j: number): readonly [V3, number] => {
    const b = (i / (rows - 1)) * Math.PI, t = (j / cols + 1) % 1, a = (t - 0.075 * Math.sin(4 * Math.PI * t) * 0.8) * 2 * Math.PI, y = -Math.cos(b), r = Math.sin(b) ** (plan === 'block' || plan === 'tiki' || plan === 'fern' ? (plan === 'fern' ? 0.4 : 0.66) : 0.82), c = Math.cos(a), s = Math.sin(a);
    // The front is a tall shield; the back a round skull, high behind.
    const flat = c > 0 ? 0.74 : 1, x = r * Math.sign(s) * Math.abs(s) ** 0.86 * (1 - 0.16 * smooth(-0.2, -1, y)), z = r * c * (skin ? 0.42 : flat);
    const [o, k] = c > 0.05 && i > 0 && i < rows - 1 ? cut(plan, x, y, seed) : [0, 0], on = smooth(0.05, 0.4, c) * smooth(0, 0.35, r);
    return [[w * x, h * (y + (skin && c < 0 ? 0.06 : 0)), d * (z + o * on) - (skin ? 0.3 * d * smooth(0.4, 1, y) : 0)], k * on];
  };
  cast.lattice(rows, cols, (i, j) => at(i, j)[0], { wrap: true, shade: (i, j) => 1 - 0.72 * at(i, j)[1] });
  if (plan !== 'slit') return;
  // The slits go through to the dark inside.
  const on = (x: number, y: number): V3 => { const r = Math.sqrt(1 - y * y) ** 0.82, s = Math.min(1, Math.abs(x) / r) ** (1 / 0.86); return [w * x, h * y, d * (r * Math.sqrt(1 - s * s) * 0.74 + cut(plan, x, y, seed)[0] + 0.1)]; };
  cast.as({ ...cast.paint, hex: '#1c1310', under: '#120c0a' }, () => {
    for (const s of [-1, 1]) cast.stem([on(s * 0.2, 0.15), on(s * 0.42, 0.18), on(s * 0.66, 0.13)], [0.004 * h, 0.062 * h, 0.004 * h], 8, { flat: 0.5 });
    cast.stem([on(-0.2, -0.42), on(0, -0.41), on(0.2, -0.42)], [0.01 * h, 0.055 * h, 0.01 * h], 8, { flat: 0.5 });
  });
}

/** What the head wears, from its crown: `w`, `h`, `d` the head's half measures. */
function coif(cast: Cast, kind: Coif, w: number, h: number, d: number, seed: number): void {
  const n = 14;
  switch (kind) {
    case 'none': break;
    case 'cap': cast.put([0, h * 0.18, -0.06 * d], rotX(-14), [w * 1.06, h * 0.88, d * 1.06], () => { cast.turn([[1, 0], [1.02, 0.08, 1], [0.94, 0.3], [0.7, 0.68], [0.32, 0.93], [0, 1]], 20); }); break;
    case 'crest': cast.stem([[0, h * 0.35, d * 0.75], [0, h * 0.98, d * 0.42], [0, h * 1.32, -d * 0.15], [0, h * 0.95, -d * 0.85], [0, h * 0.1, -d * 1.1]], [0.12 * w, 0.24 * w, 0.32 * w, 0.27 * w, 0.14 * w], 9, { front: [1, 0, 0], flat: 1.5 }); for (const s of [-1, 1]) cast.stem([[s * w * 0.5, h * 0.5, d * 0.55], [s * w * 0.62, h * 0.82, 0], [s * w * 0.5, h * 0.35, -d * 0.85]], [0.07 * w, 0.13 * w, 0.08 * w], 7); break;
    case 'tresses': coif(cast, 'cap', w, h, d, seed); for (let i = 0; i < n; i += 1) { const a = 0.9 + (i / (n - 1)) * (2 * Math.PI - 1.8), x = Math.sin(a), z = Math.cos(a); cast.stem([[w * x, h * 0.25, d * z], [w * 1.12 * x, -h * 0.35, d * 1.08 * z], [w * 1.08 * x, -h * 1.05, d * 1.02 * z]], [0.1 * w, 0.11 * w, 0.08 * w], 6); } break;
    case 'bun': coif(cast, 'cap', w, h, d, seed); cast.ball([0, h * 0.75, -d * 0.75], [w * 0.5, h * 0.36, d * 0.5], 14, 8); cast.stem([[0, h * 1.02, d * 0.25], [0, h * 1.12, -d * 0.3]], [0.12 * w, 0.18 * w], 7); break;
    case 'ringlets': for (let r = 0; r < 5; r += 1) for (let i = 0; i < 16 - 2 * r; i += 1) { const a = ((i + (r % 2) * 0.5) / (16 - 2 * r)) * 2 * Math.PI, b = 0.32 + r * 0.24, k = Math.cos(b); if (r < 1 && Math.cos(a) > 0.35) continue; cast.ball([w * 1.02 * k * Math.sin(a), h * Math.sin(b), d * 1.02 * k * Math.cos(a)], [0.13 * w, 0.13 * w, 0.13 * w], 6, 4); } break;
    case 'crown': cast.put([0, h * 0.42, 0], I3, [w, h, d], () => { cast.turn([[1.04, 0], [1.1, 0.05, 1], [1.08, 0.4], [1.2, 0.72, 1], [1.1, 0.74], [0, 0.66]], 20); }); for (const s of [-1, 0, 1]) cast.stem([[s * w * 0.75, h * 1.1, d * 0.5], [s * w * 0.85, h * 1.55, d * 0.4], [s * w * 0.9, h * 1.9, d * 0.2]], [0.16 * w, 0.2 * w, 0.03 * w], 6, { flat: 0.35 }); break;
    case 'plume': coif(cast, 'cap', w, h, d, seed); for (let i = -4; i <= 4; i += 1) cast.put([0, h * 0.72, -d * 0.2], rotZ(-i * 17), 1, () => { cast.stem([[0, 0, 0], [0, h * 0.85, -d * 0.1], [0, h * (1.62 - 0.05 * Math.abs(i)), -d * 0.35]], [0.08 * w, 0.17 * w, 0.03 * w], 5, { flat: 0.3 }); }); break;
    case 'turban': for (const [y, r] of [[0.42, 1.12], [0.68, 1.02], [0.9, 0.78]] as const) cast.put([0, h * y, -d * 0.05], I3, [w * r, h * 0.24, d * r], () => { cast.turn([[0.78, -0.5], [1, -0.3], [1.06, 0], [1, 0.4], [0.72, 0.6], [0, 0.6]], 18); }); break;
    case 'horns': case 'antelope': {
      const tall = kind === 'antelope' ? 3.1 : 1.5;
      for (const s of [-1, 1]) cast.stem([[s * w * 0.42, h * 0.72, 0], [s * w * (kind === 'antelope' ? 0.5 : 1.05), h * (0.72 + tall * 0.42), -d * 0.1], [s * w * (kind === 'antelope' ? 0.62 : 0.95), h * (0.72 + tall * 0.8), -d * (kind === 'antelope' ? 0.55 : 0.05)], [s * w * (kind === 'antelope' ? 0.7 : 0.35), h * (0.72 + tall), -d * (kind === 'antelope' ? 1.1 : 0)]], [0.24 * w, 0.19 * w, 0.13 * w, 0.03 * w], 9);
      if (kind === 'antelope') for (const s of [-1, 1]) cast.stem([[s * w * 0.6, h * 0.55, -d * 0.2], [s * w * 1.35, h * 0.95, -d * 0.35], [s * w * 1.7, h * 1.35, -d * 0.4]], [0.12 * w, 0.24 * w, 0.03 * w], 6, { flat: 0.4 });
      break;
    }
    // Locks heaped over the head; planks of a wig behind the temples; a thick roll about the brow; a helmet's cheek pieces over looped hair; hair spread like a fan.
    case 'mass': cast.ball([0, h * 1.02, -d * 0.12], [w * 1.04, h * 0.84, d * 1.04], 16, 10); for (let i = 0; i < 30; i += 1) { const a = i * 2.4, b = 0.05 + 1.25 * ((i + 0.5) / 30), k = Math.cos(b), at = (q: number, e: number, fall: number): V3 => [w * 1.04 * k * Math.sin(a + e) * q, h * (1.02 + 0.84 * Math.sin(b) * q - fall), d * (1.04 * k * Math.cos(a + e) * q - 0.12)]; cast.stem([at(0.94, -0.12, -0.1), at(1.07, 0, 0.05), at(1.08, 0.16, 0.3), at(1.0, 0.24, 0.44)], [0.1 * w, 0.18 * w, 0.14 * w, 0.02 * w], 6, {}, 2); } cast.put([0, h * 0.42, -d * 0.04], I3, [w, h, d], () => { cast.turn([[0.94, 0], [1.01, 0.03, 1], [1.0, 0.12, 1], [0.86, 0.15]], 20); }); break;
    case 'planks': for (const s of [-1, 1]) { cast.stem([[s * w * 0.5, h * 0.86, -d * 0.1], [s * w * 0.98, h * 0.5, -d * 0.3], [s * w * 1.12, 0, -d * 0.34], [s * w * 1.1, -h * 0.82, -d * 0.26]], [w * 0.13, w * 0.16, w * 0.15, w * 0.14], 8, { front: [s, 0, 0], flat: 0.45 }); for (const y of [-0.14, -0.36]) cast.stem([[s * w * 1.02, h * y, d * 0.02], [s * w * 1.26, h * y, d * 0.04]], [w * 0.12, w * 0.11], 9, {}, 2); } cast.stem([[0, h * 0.95, d * 0.3], [0, h * 1.07, -d * 0.2], [0, h * 0.7, -d * 0.98], [0, -h * 0.75, -d * 0.95]], [w * 0.09, w * 0.17, w * 0.2, w * 0.18], 8, { flat: 0.5 }); break;
    case 'roll': for (const s of [-1, 1]) for (let i = 0; i < 9; i += 1) { const t = i / 8, a = 0.12 + 1.75 * t, o: V3 = [s * w * (0.98 + 0.1 * t) * Math.sin(a), h * mix(0.72, -0.12, t * t), d * 0.92 * Math.cos(a)]; cast.stem([[o[0] * 0.8, o[1] + 0.16 * h, o[2] * 0.75], [o[0] * 1.08, o[1] + 0.06 * h, o[2] * 1.06], [o[0] * 1.02, o[1] - 0.13 * h, o[2] * 1.02]], [w * 0.15, w * 0.2, w * 0.13], 7, {}, 2); } cast.ball([0, h * 0.66, -d * 0.1], [w * 1.06, h * 0.34, d * 0.96], 14, 7); break;
    case 'flaps': coif(cast, 'cap', w, h, d, seed); cast.stem([[0, h * 0.92, d * 0.55], [0, h * 1.12, d * 0.3], [0, h * 1.1, -d * 0.2]], [w * 0.12, w * 0.22, w * 0.14], 8, {}, 2); for (let i = 0; i < 15; i += 1) { const a = (i / 15) * 2 * Math.PI; cast.ball([w * 1.09 * Math.sin(a), h * (0.27 + 0.13 * Math.cos(a) * 1), d * 1.07 * Math.cos(a)], [w * 0.06, w * 0.06, w * 0.06], 6, 4); } for (const s of [-1, 1]) { cast.stem([[s * w * 1.0, h * 0.4, -d * 0.05], [s * w * 1.2, -h * 0.1, 0], [s * w * 1.3, -h * 0.62, d * 0.04]], [w * 0.36, w * 0.4, w * 0.34], 8, { front: [s, 0.1, 0], flat: 0.24 }, 2); cast.stem([[s * w * 0.98, -h * 0.5, d * 0.3], [s * w * 1.04, -h * 0.95, d * 0.42], [s * w * 1.0, -h * 1.5, d * 0.62]], [w * 0.17, w * 0.17, w * 0.19], 9, {}, 2); } break;
    case 'fan': for (const [y0, y1, a, b, z] of [[0.34, 0.86, 1.02, 1.22, 0.1], [0.82, 1.24, 1.16, 1.36, 0]] as const) { cast.lattice(3, 24, (i, j) => { const e = ((j + (i % 2) * 0) / 24) * 2 * Math.PI, k = mix(a, b, Math.min(1, i / 2)), c = Math.cos(e), q = Math.sin(e); return [w * k * Math.sign(q) * Math.abs(q) ** 0.6, h * mix(y0, y1, Math.min(1, i / 2)), d * (0.82 * Math.sign(c) * Math.abs(c) ** 0.7 + z)]; }, { wrap: true }); cast.lattice(2, 24, (i, j) => { const e = (j / 24) * 2 * Math.PI, c = Math.cos(e), q = Math.sin(e), k = b * (1 - Math.min(1, i)); return [w * k * Math.sign(q) * Math.abs(q) ** 0.6, h * y1, d * (0.82 * Math.sign(c) * Math.abs(c) ** 0.7 * (1 - Math.min(1, i)) + z)]; }, { wrap: true }); for (let i = 0; i < 9; i += 1) { const x = (i - 4) / 4.6, at = (u: number, v: number): V3 => [w * mix(a, b, v) * (x + u), h * mix(y0, y1, v), d * (0.84 * Math.max(0.2, 1 - Math.abs(x + u) ** 3) ** 0.5 + z + 0.02)]; cast.bar([at(-0.1, 0.12), at(0, 0.88), at(0.1, 0.12)], [0.016 * w, 0.016 * w, 0.016 * w], 4); } } for (const s of [-1, 1]) cast.ball([s * w * 0.96, -h * 0.34, d * 0.1], [w * 0.14, w * 0.2, w * 0.1], 8, 5); break;
    case 'bird': cast.stem([[0, h * 0.85, -d * 0.5], [0, h * 1.3, -d * 0.2], [0, h * 1.42, d * 0.3]], [0.2 * w, 0.42 * w, 0.18 * w], 10); cast.ball([0, h * 1.68, d * 0.45], [0.22 * w, 0.22 * w, 0.26 * w], 10, 7); cast.stem([[0, h * 1.68, d * 0.6], [0, h * 1.5, d * 1.2], [0, h * 1.16, d * 1.45]], [0.14 * w, 0.09 * w, 0.015 * w], 7); break;
  }
}

/** A whole figure `1` high before its base, from the ground; the crown's coif goes over it. */
export function idol(cast: Cast, s: IdolSpec, fine: number): void {
  const head = s.head ?? 0.25, g = s.girth ?? 1, w = head * 0.36, h = head * 0.5, d = head * 0.44, sides = Math.round(16 * fine), base = s.base === undefined || s.base === 'none' ? 0 : 0.07, low = { bent: 0.34, straight: 0.42, seated: 0.32, cross: 0.1, kneel: 0.2, none: 0.04, squat: 0.2 }[s.legs];
  const hip = base + low * (1 - head), neck = 1 - head * 1.12, chest = mix(hip, neck, 0.72), r = 0.088 * g;
  if (s.base === 'round') cast.turn([[0.19, 0], [0.2, 0.012], [0.19, base - 0.012], [0.18, base, 1], [0, base]], 24);
  else if (s.base === 'block') plinth(cast, 0.36, base, 0.3, true);
  else if (s.base === 'stool') { cast.turn([[0.17, 0], [0.18, 0.012], [0.17, 0.03, 1], [0.07, 0.036], [0.07, 0.05], [0.06, base]], 22); }
  // The body: a barrel, wider at the shoulders and the hips, with a navel that stands out.
  const line: V3[] = [[0, hip - 0.02, -0.004], [0, hip + 0.03, -0.006], [0, mix(hip, chest, 0.42), 0.004], [0, chest, 0], [0, mix(chest, neck, 0.62), -0.004], [0, neck, 0]];
  // A head alone keeps no more than its neck, broken off below.
  const alone = s.legs === 'none' && s.arms === 'none';
  if (s.bust === true) {
    // The shoulders of a hollow clay figure, broken off below them, and a string of beads.
    const top = 1 - head * 0.94; cast.put([0, 0, -0.01], I3, [1, 1, 0.62], () => { cast.turn([[0, 0], [w * 1.25, 0, 1], [w * 1.42, top * 0.3], [w * 1.4, top * 0.52], [w * 1.1, top * 0.72], [w * 0.6, top * 0.88], [w * 0.5, top], [w * 0.48, top + head * 0.2]], 22); });
    for (let i = 0; i < 9; i += 1) { const a = (i - 4) * 0.36; cast.ball([w * 0.62 * Math.sin(a), top * 0.9, w * 0.5 * Math.cos(a)], [w * 0.13, w * 0.13, w * 0.09], 8, 5); }
  } else if (alone) cast.turn([[0, 0], [w * 0.52, 0, 1], [w * 0.47, 1 - head * 0.9], [w * 0.45, 1 - head * 0.6]], sides);
  else { cast.stem(line, [r * 0.96, r * 1.12, r * 0.94, r * 1.16, r * 0.98, r * 0.52], sides, { flat: s.plan === 'cyclades' ? 0.4 : 0.86 }); cast.bar([[0, neck - 0.02, 0], [0, 1 - head * 0.72, 0.004]], [r * 0.56, r * 0.5], Math.round(12 * fine)); }
  if (s.plan !== 'cyclades' && !alone) { cast.ball([0, mix(hip, chest, 0.36), r * 0.86], [0.02, 0.02, 0.02], 8, 5); cast.ball([0, mix(hip, chest, 0.4), r * 0.35], [r * 0.8, r * 0.9, r * 0.62], 12, 8); }
  if (s.female === true) for (const q of [-1, 1]) cast.stem([[q * r * 0.55, chest + 0.01, r * 0.45], [q * r * 0.62, chest - 0.018, r * 1.15], [q * r * 0.64, chest - 0.034, r * 1.5]], [r * 0.4, r * 0.34, r * 0.1], 9);
  if (s.scars === true) for (let i = -2; i <= 2; i += 1) for (let k = 0; k < 5; k += 1) cast.ball([i * r * 0.32, mix(hip, chest, 0.52) + k * 0.018 - 0.01, r * (0.98 - 0.09 * i * i)], [0.005, 0.007, 0.006], 5, 3);
  // Legs, each one piece from the hip to the heel.
  for (const q of [-1, 1]) {
    const x = q * r * 0.66, t = r * 0.62;
    if (s.legs === 'none') break;
    if (s.legs === 'cross') { cast.stem([[x * 0.6, hip + 0.01, 0], [q * 0.17, base + 0.055, 0.07], [q * 0.16, base + 0.04, 0.16], [q * 0.05, base + 0.035, 0.2], [-q * 0.05, base + 0.03, 0.19]], [t, t * 0.95, t * 0.8, t * 0.62, t * 0.4], 10); continue; }
    if (s.legs === 'kneel') { cast.stem([[x * 0.8, hip + 0.02, -0.01], [x * 1.1, base + 0.06, 0.11], [x * 1.12, base + 0.03, 0.08], [x * 1.1, base + 0.028, -0.09]], [t, t * 0.85, t * 0.7, t * 0.45], 10); continue; }
    const z = s.legs === 'seated' ? 0.135 : s.legs === 'squat' ? 0.07 : 0, bend = s.legs === 'bent' ? 0.045 : 0, wide = s.legs === 'squat' ? 1.7 : 1.2;
    if (s.legs === 'seated') cast.stem([[x * 0.7, hip + 0.012, -0.03], [x * 1.1, hip + 0.012, 0.07], [x * 1.25, hip - 0.002, 0.142], [x * 1.3, mix(base, hip, 0.5), 0.15], [x * 1.3, base + 0.02, 0.135]], [t * 1.02, t * 1.05, t * 0.86, t * 0.84, t * 0.5], 11);
    else if (s.legs === 'squat') cast.stem([[x * 0.7, hip + 0.01, -0.02], [x * 1.5, hip + 0.06, 0.06], [x * 1.95, hip + 0.085, 0.115], [x * 1.85, mix(base, hip, 0.55), 0.085], [x * 1.7, base + 0.02, 0.07]], [t, t, t * 0.8, t * 0.82, t * 0.5], 10);
    else cast.stem([[x * 0.85, hip + 0.045, -0.006], [x * 1.05, mix(base, hip, 0.82), bend * 0.4], [x * 1.15, mix(base, hip, 0.54), bend], [x * 1.15, mix(base, hip, 0.3), -bend * 0.35], [x * 1.15, base + 0.024, 0]], [t * 0.95, t * 1.16, t * 0.82, t * 0.88, t * 0.52], 12);
    cast.stem([[x * wide, base + 0.018, z - 0.024], [x * wide * 1.02, base + 0.017, z + 0.02], [x * wide * 1.05, base + 0.011, z + 0.06]], [t * 0.5, t * 0.62, t * 0.5], 8, { front: [0, 1, 0], flat: 0.55 }, 2);
  }
  if (s.legs === 'seated') cast.turn([[0.12, base], [0.125, base + 0.012, 1], [0.045, base + 0.03], [0.05, hip - 0.055], [0.12, hip - 0.045, 1], [0.12, hip - 0.025, 1], [0, hip - 0.025]], 18);
  // Arms, held clear of the body, their shoulders part of it.
  const high = mix(chest, neck, 0.5), elbow = mix(hip, chest, 0.55), a = r * 0.36, fold = mix(hip, chest, 0.62);
  if (s.arms !== 'none') for (const q of [-1, 1]) {
    const out = q * r * 1.55, mid = (z: number, y = mix(high, elbow, 0.5)): V3 => [q * r * 1.42, y, z];
    const ways: Record<Exclude<IdolSpec['arms'], 'none'>, readonly V3[]> = {
      belly: [mid(-0.006), [out, elbow, 0], [q * r * 1.1, mix(hip, chest, 0.4), r * 0.75], [q * r * 0.5, mix(hip, chest, 0.32), r * 1.08]],
      sides: [mid(-0.008), [out, elbow, -0.006], [q * r * 1.5, mix(elbow, hip, 0.6), 0.012], [q * r * 1.45, hip + 0.01, 0.03]],
      raised: [[q * r * 1.55, high + 0.01, 0], [out * 1.2, high + 0.03, 0.01], [out * 1.2, mix(high, 1 - head * 0.3, 0.5), 0.016], [out * 1.1, 1 - head * 0.25, 0.02]],
      breast: [mid(-0.004), [out, elbow + 0.02, 0.004], [q * r * 1.2, mix(elbow, chest, 0.55), r * 0.8], [q * r * 0.72, chest - 0.025, r * 1.32]],
      chin: [mid(0.01), [out, elbow + 0.03, 0.05], [q * r * 0.95, mix(elbow, neck, 0.6), r * 1.1], [q * r * 0.35, neck + 0.02, r * 1.3]],
      bowl: [mid(0), [out, elbow, 0.02], [q * r * 1.1, mix(hip, chest, 0.5), r * 1.2], [q * r * 0.6, mix(hip, chest, 0.5), r * 1.9]],
      crossed: [mid(0, mix(high, fold, 0.55)), [out * 0.92, fold + (q > 0 ? 0.03 : 0), 0.012], [q * r * 0.4, fold + (q > 0 ? 0.03 : 0), r * 0.9], [-q * r * 0.7, fold + (q > 0 ? 0.03 : 0), r * 0.82]],
    };
    const way = ways[s.arms], hand = way[3] ?? [0, 0, 0];
    cast.stem([[q * r * 0.35, high + 0.016, -0.004], [q * r * 1.02, high + 0.008, -0.004], ...way], [a * 1.1, a * 1.32, a * 1.12, a * 0.96, a * 0.84, a * 0.66], 10);
    cast.ball(hand, [a * 0.95, a * 0.72, a * 0.95], 8, 5);
  }
  if (s.arms === 'bowl') cast.put([0, mix(hip, chest, 0.42), r * 2.3], I3, 1, () => { cast.turn([[0.02, 0], [0.05, 0.012], [0.07, 0.05], [0.074, 0.075, 1], [0.062, 0.072], [0, 0.04]], 16); });
  cast.put([0, 1 - head * 0.5, 0.012], I3, 1, () => { idolHead(cast, s.plan, w, h, d, s.seed, fine); coif(cast, s.coif, w, h * 0.96, d, s.seed); if (s.beard === true) cast.stem([[0, -h * 0.8, d * 0.6], [0, -h * 1.25, d * 0.85], [0, -h * 1.7, d * 0.75]], [w * 0.36, w * 0.3, w * 0.12], 8, { flat: 0.6 }); if (s.plan !== 'cyclades') for (const q of [-1, 1]) cast.stem([[q * w * 0.98, h * 0.22, -d * 0.05], [q * w * 1.14, 0, -d * 0.12], [q * w * 0.98, -h * 0.26, 0]], [w * 0.08, w * 0.15, w * 0.07], 6); });
  if (s.child === true) cast.put([0, mix(hip, chest, 0.18), r * 1.2], rotX(-8), 0.4, () => { idol(cast, { ...s, child: false, legs: 'none', arms: 'sides', base: 'none', female: false, scars: false }, fine * 0.7); });
}

/** A mask `1` high, facing the front, on a pin or to hang. */
export function mask(cast: Cast, s: MaskSpec, fine: number): void {
  cast.put([0, 0.5, 0], I3, 1, () => {
    idolHead(cast, s.plan, 0.33, 0.48, 0.24, s.seed, fine * 1.2);
    coif(cast, s.coif, 0.33, 0.46, 0.24, s.seed);
    if (s.beard === 'raffia') for (let i = 0; i < 26; i += 1) { const a = -1.5 + (3 * i) / 25; cast.stem([[0.3 * Math.sin(a), -0.24 - 0.2 * Math.cos(a), 0.1], [0.36 * Math.sin(a), -0.5 - 0.22 * Math.cos(a), 0.12 + 0.02 * Math.sin(i * 7)], [0.4 * Math.sin(a), -0.78 - 0.16 * Math.cos(a) - 0.05 * Math.sin(i * 5), 0.08]], [0.02, 0.03, 0.012], 4); }
    else if (s.beard === 'carved') cast.stem([[0, -0.36, 0.12], [0, -0.56, 0.17], [0, -0.7, 0.14]], [0.14, 0.12, 0.05], 10, { flat: 0.6 });
    if (s.stripes === true) for (let i = -3; i <= 3; i += 1) for (const q of [-1, 1]) cast.bar([[q * 0.13, i * 0.055 - 0.12, 0.2], [q * 0.24, i * 0.055 - 0.14, 0.15]], [0.006, 0.006], 4);
    for (const q of [-1, 1]) cast.stem([[q * 0.32, 0.1, -0.02], [q * 0.4, 0.0, -0.03], [q * 0.33, -0.12, -0.02]], [0.025, 0.045, 0.02], 6);
  });
  if (!s.stand) return;
  const { min } = cast.bounds();
  cast.bar([[0, min[1] - 0.16, -0.02], [0, min[1] + 0.3, -0.06]], [0.012, 0.012], 6);
  cast.put([0, min[1] - 0.24, -0.02], rotY(0), 1, () => { cast.box([-0.16, 0, -0.12], [0.16, 0.09, 0.12]); });
}
