/** Flat works that stand among things: pictures in their frames, leaded windows, hanging scrolls, mounted fans; and a few pieces of metal that are little more than an outline. Metres. Worker-safe. */
import { I3, mix, noise, rotX, rotZ } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { Brush, flat } from './brush.js';
import type { Paint, V2 } from './cast.js';
import { board, frame, sectionOf, tassel } from './joint.js';
import { between, lit, painted, paintOf } from './palette.js';
import { dims } from './seats.js';
import { paintsOf } from './work.js';
import type { Maker } from './work.js';

const flatly = (hex: string): Paint => painted(hex, lit(hex, 0.8), 0.62), INK = flatly('#211d1b'), WHITE = flatly('#eee6d6');
const pickOf = <T>(among: readonly T[], id: number): T => among[Math.abs(id) % among.length] as T;

/** A head and shoulders, or half a figure, `h` high with its crown at the top. */
export function sitter(b: Brush, u: number, v: number, h: number, seed: number, woman: boolean, skin = pickOf(['#e2b492', '#d9a884', '#c99a78', '#e6bfa2'], seed)): void {
  const k = b.wall.round(0.5), at = (x: number, y: number): V2 => [u + (x * h) / k, v + y * h], coat = flatly(pickOf(woman ? ['#e8d8d0', '#6f86ad', '#a8424a', '#d9b45a', '#4d7a68'] : ['#2b2a33', '#5a2f28', '#33483f', '#22304a'], seed)), hair = flatly(pickOf(['#3a2a1e', '#6a452a', '#1f1a18', '#8c7a66', '#a8763e'], seed >> 1)), flesh = flatly(skin), warm = flatly(between(skin, '#b0563f', 0.35)), shade = flatly(lit(skin, 0.74));
  b.blot(hair, ...at(0, 0.8), (a) => h * (woman ? 0.155 + 0.04 * Math.max(0, -Math.cos(a)) : 0.128), 18);
  b.over().stroke(coat, [at(0, 0), at(0, 0.2), at(0, 0.4), at(0, 0.52)], [0.78 * h, 0.74 * h, 0.62 * h, 0.22 * h]);
  b.over().stroke(woman ? flesh : WHITE, [at(0, woman ? 0.4 : 0.26), at(0, 0.53)], [woman ? 0.24 * h : 0.03 * h, 0.15 * h]).stroke(lit3(coat, 1.35), [at(-0.3, 0.05), at(-0.24, 0.3), at(-0.14, 0.44)], 0.03 * h).stroke(lit3(coat, 0.7), [at(0.32, 0.05), at(0.25, 0.3), at(0.15, 0.43)], 0.05 * h);
  b.over().stroke(shade, [at(0.01, 0.5), at(0.01, 0.66)], 0.11 * h);
  b.over().blot(flesh, ...at(0, 0.77), (a) => h * (0.094 + 0.034 * Math.abs(Math.cos(a))), 20);
  b.over().curve(hair, [at(-0.1, 0.74), at(-0.09, 0.87), at(0.01, 0.905), at(0.1, 0.86), at(0.1, 0.74)], [0.03 * h, 0.07 * h, 0.03 * h], 4);
  b.blot(warm, ...at(-0.05, 0.735), () => 0.018 * h, 8).blot(warm, ...at(0.055, 0.735), () => 0.018 * h, 8).stroke(shade, [at(0.006, 0.79), at(0.016, 0.745), at(-0.004, 0.738)], 0.011 * h).stroke(shade, [at(0.09, 0.8), at(0.085, 0.72), at(0.05, 0.665)], 0.018 * h);
  for (const s of [-1, 1]) b.over().blot(INK, ...at(s * 0.042, 0.785), (a) => h * (0.007 + 0.008 * Math.abs(Math.sin(a))), 8).stroke(hair, [at(s * 0.018, 0.81), at(s * 0.045, 0.818), at(s * 0.068, 0.808)], 0.007 * h);
  b.stroke(flatly('#a8453f'), [at(-0.026, 0.702), at(0, 0.699), at(0.026, 0.703)], [0.006 * h, 0.014 * h, 0.006 * h]);
  b.blot(flesh, ...at(pickOf([-0.16, 0.14], seed), 0.14), (a) => h * (0.045 + 0.02 * Math.cos(2 * a)), 10);
}
const lit3 = (p: Paint, k: number): Paint => ({ ...p, hex: lit(p.hex, k) });
/** Bands of colour one over the other, as a painter lays a sky or a wall in. */
const bands = (b: Brush, hues: readonly string[], v0 = 0, v1 = 1): void => { hues.forEach((c, i) => { b.field(flatly(c), 0, 1, mix(v0, v1, i / hues.length), mix(v0, v1, (i + 1) / hues.length), 6, 2); }); };
export function leafy(b: Brush, u: number, v: number, h: number, seed: number): void {
  const k = b.wall.round(0.5), greens = ['#4f6b34', '#6d8a42', '#3a5230', '#8a9a4a'].map(flatly);
  b.over().stroke(flatly('#5a4230'), [[u, v], [u + (0.02 * h) / k, v + 0.5 * h]], [0.05 * h, 0.025 * h]);
  for (let i = 0; i < 7; i += 1) b.over().blot(greens[(i + seed) % 4] ?? INK, u + (0.2 * h * noise(i, seed)) / k, v + h * (0.5 + 0.065 * i), (a) => h * (0.15 - 0.012 * i) * (1 + 0.16 * Math.sin(5 * a + i)), 12);
}

/** A painting, a pastel or a drawing in its frame, on a small easel. */
const picture: Maker = (cast, w, told) => {
  const kind = w.one(['portrait', 'two', 'group', 'land', 'sea', 'still', 'animals', 'interior', 'nude', 'fresco', 'plan', 'sketch'] as const, 'portrait'), [W, H, D] = dims(told, ['land', 'sea', 'animals', 'plan'].includes(kind) ? 1.35 : 0.82, 0.12, 0.5), p = paintsOf(w, told, 'gilt'), paper = w.has('paper'), m = Math.min(W, H) * (paper ? 0.05 : 0.1), { seed } = told, k = (W - 2 * m) / (H - 2 * m);
  cast.put([0, 0, D * 0.2], rotX(-5), 1, () => {
    cast.use(p.skin);
    frame(cast, [0, H / 2, 0], W - 2 * m, H - 2 * m, sectionOf(paper ? 'flat' : pickOf(['ogee', 'hollow', 'ogee'] as const, seed), m));
    cast.as(painted('#8a6a48', '#5a4030', 0.9), () => { cast.box([-W * 0.46, H * 0.04, -m * 0.3], [W * 0.46, H * 0.96, m * 0.05]); });
    // What the painter drew past the canvas's edge stops at the frame.
    const canvas = flat(W - 1.6 * m, H - 1.6 * m, 0.8 * m, m * 0.06), hold = (v: number): number => Math.max(0, Math.min(1, v)), b = new Brush(cast, { at: (u, v, l) => canvas.at(hold(u), hold(v), l), round: canvas.round }, 0.0012);
    switch (kind) {
      case 'portrait': bands(b, pickOf([['#4a3a30', '#584638', '#6a5644'], ['#38453f', '#47564d', '#566659'], ['#4a5668', '#5d6b7e', '#76859a']] as const, seed)); b.over(); sitter(b, 0.5, 0, 0.98, seed, w.has('woman')); break;
      case 'two': case 'group': bands(b, ['#4a4a38', '#5f6a50', '#8a9a90', '#a9b8bc']); b.over(); leafy(b, 0.9, 0.2, 0.8, seed); for (const [i, u] of (kind === 'two' ? [0.33, 0.68] : [0.2, 0.42, 0.63, 0.83]).entries()) { b.over(); sitter(b, u, kind === 'two' ? -0.05 - 0.06 * i : -0.08 + 0.06 * (i % 2), kind === 'two' ? 0.94 - 0.16 * i : 0.8, seed + i, (i + (w.has('woman') ? 1 : 0)) % 2 === 1, w.has('black') && i === kind.length - 3 ? '#6a4430' : undefined); } break;
      case 'land': bands(b, ['#6f7a42', '#879150', '#9fa565', '#aab88e', '#c3d0c8', '#b3c9d8', '#93b4cf']); b.over().curve(flatly('#7f93a0'), [[0, 0.52], [0.25, 0.62], [0.5, 0.54], [0.75, 0.64], [1, 0.53]], 0.09, 5); b.over().curve(flatly('#a9c2cc'), [[0, 0.34], [0.35, 0.36], [0.7, 0.33], [1, 0.35]], [0.05, 0.09, 0.04], 5); for (const [u, h] of [[0.14, 0.6], [0.86, 0.72], [0.72, 0.36]] as const) leafy(b, u, 0.12, h, seed); for (let i = 0; i < 3; i += 1) b.over().person(flatly('#8a3f33'), INK, 0.4 + 0.07 * i, 0.14, 0.14, seed + i, flatly('#e0d3b8')); break;
      case 'sea': bands(b, ['#3f6f80', '#4f8595', '#6fa3ac', '#c8d3cf', '#d8dcd0', '#b9cbd6']); for (let i = 0; i < 14; i += 1) b.over().stroke(WHITE, [[0.04 + 0.066 * i, 0.08 + 0.1 * (i % 4)], [0.09 + 0.066 * i, 0.09 + 0.1 * (i % 4)]], 0.012); b.over().stroke(flatly('#4a3a30'), [[0.34, 0.5], [0.62, 0.5]], 0.05).stroke(WHITE, [[0.47, 0.54], [0.49, 0.86]], [0.26, 0.02]); break;
      case 'still': bands(b, ['#c8b89a', '#d6c8ac', '#6a5a48', '#7a6852', '#7a6852']); b.over().blot(flatly('#5a7a98'), 0.5, 0.4, (a) => 0.2 / Math.hypot(Math.sin(a) / 1.5, Math.cos(a)), 20); for (let i = 0; i < 8; i += 1) b.over().blot(flatly(pickOf(['#c8503a', '#d8902f', '#8a9a3f', '#7a3a52'], i)), 0.5 + (0.24 * Math.sin(i * 2.4)) / k, 0.52 + 0.07 * Math.cos(i * 1.7), () => 0.075, 14); for (let i = 0; i < 5; i += 1) b.flower(flatly(pickOf(['#e0a8b0', '#e8dcc0', '#c8485a'], i)), flatly('#d8b04a'), flatly('#5a7a42'), 0.3 + 0.1 * i, 0.8 + 0.04 * (i % 2), 0.05, 0.3); break;
      case 'animals': bands(b, ['#6a5a34', '#8a7a42', '#a8924f', '#c0b27a', '#cfd0b8', '#b9c8cc']); for (const [u, h] of [[0.12, 0.95], [0.9, 0.9]] as const) leafy(b, u, 0.05, h, seed); for (let i = 0; i < 4; i += 1) { const u = 0.3 + 0.15 * i, v = 0.24 + 0.13 * (i % 2), s = i % 2 ? 1 : -1, fur = flatly(pickOf(['#8a4a2a', '#5f6a5a', '#a8683a'], i + seed)); b.over().blot(fur, u, v, (a) => 0.09 / Math.hypot(Math.sin(a) / 1.5, Math.cos(a)), 14).blot(fur, u + (s * 0.13) / k, v + 0.08, () => 0.045, 10).over().curve(fur, [[u - (s * 0.1) / k, v], [u - (s * 0.2) / k, v + 0.05], [u - (s * 0.19) / k, v + 0.17]], [0.05, 0.08, 0.03], 3).blot(INK, u + (s * 0.14) / k, v + 0.09, () => 0.009, 6); } break;
      case 'interior': bands(b, ['#5a3a2a', '#6f4a34', '#8a7a62', '#a8977a', '#b8a888']); b.over().field(flatly('#c9d8dc'), 0.08, 0.26, 0.5, 0.88, 2, 2).field(flatly('#4a5a48'), 0.62, 0.9, 0.52, 0.86, 2, 2).field(flatly('#7a3a30'), 0.3, 0.78, 0.0, 0.16, 4, 2); for (let i = 0; i < 4; i += 1) b.over().person(flatly(pickOf(['#3a3440', '#a8504a', '#d8c8a8', '#46607a'], i)), INK, 0.24 + 0.18 * i, 0.1, 0.56, 1 + 2 * i, flatly(pickOf(['#3a3440', '#a8504a', '#d8c8a8', '#46607a'], i))); break;
      case 'nude': bands(b, ['#6a5a52', '#7a685c', '#8f8070']); b.over(); sitter(b, 0.5, 0, 1, seed, true); break;
      case 'fresco': { bands(b, ['#1f1b1a', '#231f1d', '#1f1b1a']); const gold = flatly('#d9c89a'), red = flatly('#9a4434'); b.over().stroke(red, [[0, 0.04], [1, 0.04]], 0.05).stroke(gold, [[0, 0.09], [1, 0.09]], 0.008); for (const u of [0.18, 0.5, 0.82]) { b.stroke(gold, [[u, 0.1], [u, 0.9]], 0.014); for (let i = 0; i < 5; i += 1) for (const s of [-1, 1]) b.leaf(gold, u, 0.2 + 0.14 * i, s * 1.2, 0.08, 0.025, 0.4); } b.over().blot(flatly('#7fa0a0'), 0.5, 0.62, (a) => 0.1 / Math.hypot(Math.sin(a) / 1.4, Math.cos(a)), 16); break; }
      case 'plan': bands(b, ['#e6ddc8', '#eae2d0', '#e6ddc8']); b.over().field(flatly('#cfd8cc'), 0.1, 0.9, 0.12, 0.88, 6, 2); for (let i = 0; i < 6; i += 1) b.over().stroke(INK, [[0.16 + 0.136 * i, 0.16], [0.16 + 0.136 * i, 0.62], [0.228 + 0.136 * Math.min(i, 5), 0.76], [0.296 + 0.136 * Math.min(i, 4), 0.62]], 0.008); b.stroke(INK, [[0.12, 0.16], [0.88, 0.16]], 0.012).field(flatly('#8fae7a'), 0.2, 0.8, 0.17, 0.3, 6, 2); break;
      case 'sketch': bands(b, ['#d9cdb8', '#ddd2be', '#d9cdb8']); b.over(); sitter(b, 0.5, 0.04, 0.88, seed, w.has('woman'), '#cfa88a'); break;
    }
  });
  cast.as(painted('#3f2c20', '#241811', 0.6), () => { cast.bar([[0, H * 0.7, D * 0.2 - H * 0.0615 - m * 0.4], [0, 0.004, -D * 0.8]], [W * 0.018, W * 0.018], 6); });
};

/** A window of coloured glass held by lead. */
const pane: Maker = (cast, w, told) => {
  const kind = w.one(['bloom', 'prairie', 'arms', 'saint', 'plain'] as const, 'bloom'), [W, H] = dims(told, 0.62, 0.06, 1), p = paintsOf(w, told, 'dark wood'), t = 0.045 * Math.min(W, H) + 0.008, x = W / 2 - t, y0 = t, y1 = H - t, wide = 2 * x, tall = y1 - y0, { seed } = told, glass = (hex: string): Paint => ({ hex, under: lit(hex, 0.8), rough: 0.16, metal: 0, age: 'plain' });
  cast.use(p.skin);
  for (const [a, b] of [[[-W / 2, 0], [-x, H]], [[x, 0], [W / 2, H]], [[-x, 0], [x, y0]], [[-x, y1], [x, H]]] as const) board(cast, [a[0], a[1], -0.022], [b[0], b[1], 0.022], 0.005, 0.2);
  const lead = glass('#2a2a2c');
  cast.as(lead, () => { cast.box([-x, y0, -0.004], [x, y1, 0.004]); });
  const face = (z: number): void => {
    const nx = Math.max(4, Math.min(13, Math.round((wide / Math.min(wide, tall)) * 7))), ny = Math.max(4, Math.min(16, Math.round((tall / Math.min(wide, tall)) * 7))), cols = kind === 'prairie' ? [0, 0.09, 0.15, 0.34, 0.66, 0.85, 0.91, 1] : Array.from({ length: nx + 1 }, (_, i) => i / nx), rows = kind === 'prairie' ? [0, 0.07, 0.3, 0.36, 0.42, 0.62, 0.78, 0.84, 0.9, 1] : Array.from({ length: ny + 1 }, (_, i) => i / ny);
    const at = (i: number, j: number): V2 => { const u = cols[j] ?? 0, v = rows[i] ?? 0, free = kind !== 'prairie' && i > 0 && j > 0 && i < rows.length - 1 && j < cols.length - 1; return [u + (free ? (0.3 / nx) * noise(i * 7 + seed, j * 5) : 0), v + (free ? (0.3 / ny) * noise(i * 3, j * 11 + seed) : 0)]; };
    const hue = (u: number, v: number, i: number, j: number): string => {
      const n = 0.5 + 0.5 * noise(i * 5.3 + seed, j * 3.7);
      if (kind === 'prairie') return (i + j) % 5 === 0 && v > 0.28 ? pickOf(['#c8a03a', '#6f8f4a', '#b8603a'], i + j) : '#dfe2d3';
      if (kind === 'plain') return between('#dfe4da', '#bcd0cc', n);
      if (kind === 'arms' || kind === 'saint') { const r = Math.hypot((u - 0.5) * 2, (v - 0.5) * 2); return r > 0.92 ? pickOf(['#a8342f', '#2f549a', '#d8a83a'], i + j) : kind === 'saint' ? between('#2f549a', '#4a74b8', n) : between('#e2dcc2', '#d8c890', n); }
      if (v > 0.62) return between('#d8dfe0', '#9fb6cc', n); if (v > 0.46) return between('#8f8fb4', '#6f86a8', n); if (v > 0.32) return between('#e2c98a', '#d8a878', n); return between('#4f7a4a', '#7f9a4a', n);
    };
    for (let i = 0; i + 1 < rows.length; i += 1) for (let j = 0; j + 1 < cols.length; j += 1) { const c: readonly V2[] = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], m: V2 = [(c[0]?.[0] ?? 0) / 4 + (c[1]?.[0] ?? 0) / 4 + (c[2]?.[0] ?? 0) / 4 + (c[3]?.[0] ?? 0) / 4, (c[0]?.[1] ?? 0) / 4 + (c[1]?.[1] ?? 0) / 4 + (c[2]?.[1] ?? 0) / 4 + (c[3]?.[1] ?? 0) / 4]; cast.as(glass(hue(m[0], m[1], i, j)), () => { const v = c.map(([u, q]) => cast.vertex(-x + wide * mix(m[0], u, 0.93), y0 + tall * mix(m[1], q, 0.93), z, 0, 0, 1)) as [number, number, number, number]; cast.quad(...v); }); }
    const b = new Brush(cast, flat(wide, tall, y0, z), 0.0015);
    if (kind === 'bloom') { for (const [u0, u1, v0] of [[0.02, 0.62, 0.3], [0.98, 0.42, 0.2]] as const) { b.over().curve(glass('#5a3f30'), [[u0, v0], [mix(u0, u1, 0.4), v0 + 0.22], [mix(u0, u1, 0.7), v0 + 0.45], [u1, 0.93]], [0.045, 0.03, 0.012], 5); for (let i = 0; i < 9; i += 1) { const q = i / 8, u = mix(u0, u1, q) + 0.09 * noise(i, seed), v = mix(v0 + 0.1, 0.93, q); b.over().blot(lead, u, v, (a) => 0.058 * (0.8 + 0.2 * Math.cos(5 * a + i)), 20).over().blot(glass(pickOf(['#f0dce0', '#e8b8c8', '#f4ece2', '#d890a8'], i + seed)), u, v, (a) => 0.05 * (0.8 + 0.2 * Math.cos(5 * a + i)), 20).over().blot(glass('#c8788a'), u, v, () => 0.014, 6); b.leaf(glass('#6f9a5a'), u + 0.02, v + 0.02, i * 1.3, 0.07, 0.03, 0.3); } } for (let i = 0; i < 7; i += 1) { const u = 0.08 + 0.14 * i; b.over().stroke(glass('#4f8a4a'), [[u, 0], [u + 0.02, 0.12], [u, 0.22]], [0.03, 0.022, 0.004]).blot(glass(pickOf(['#6a5ab0', '#8a7ac8'], i)), u + 0.01, 0.22, (a) => 0.032 * (0.75 + 0.25 * Math.cos(3 * a)), 15); } }
    if (kind === 'arms') { b.over().stroke(lead, [[0.5, 0.18], [0.5, 0.3], [0.5, 0.5], [0.5, 0.74]], [0.02, 0.36, 0.52, 0.52]).over().stroke(glass(pickOf(['#b03a32', '#2f5a9f', '#d8a83a'], seed)), [[0.5, 0.21], [0.5, 0.31], [0.5, 0.5], [0.5, 0.72]], [0.02, 0.33, 0.48, 0.48]).over().stroke(glass('#e8dcb0'), [[0.36, 0.28], [0.64, 0.68]], 0.08).person(glass('#d8b04a'), lead, 0.5, 0.74, 0.2, seed); for (let i = 0; i < 18; i += 1) b.leaf(glass(i % 2 ? '#5f8a4a' : '#c8a03a'), 0.5 + 0.4 * Math.sin(i * 0.35), 0.5 + 0.4 * Math.cos(i * 0.35), i * 0.35 + 1.6, 0.1, 0.03, 0.4); }
    if (kind === 'saint') { b.over().person(glass('#d8b48a'), lead, 0.5, 0.06, 0.84, 1 + 2 * (seed % 3), glass('#a8342f')); b.over().stroke(glass('#5a8a5a'), [[0.44, 0.1], [0.45, 0.4], [0.48, 0.62]], [0.1, 0.09, 0.03]).ring(glass('#d8a83a'), 0, 0.05, 8); }
  };
  face(0.006);
  cast.put([0, 0, 0], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], 1, () => { cast.as(lead, () => { cast.quad(cast.vertex(-x, y0, 0.0055, 0, 0, 1), cast.vertex(x, y0, 0.0055, 0, 0, 1), cast.vertex(x, y1, 0.0055, 0, 0, 1), cast.vertex(-x, y1, 0.0055, 0, 0, 1)); }); });
};

/** A landscape in leaded glass, three lights under one low arch: pines with roses up their trunks, a stair between flower beds to a fountain, hills over water. */
const garden: Maker = (cast, w, told) => {
  const [W, H] = dims(told, 0.92, 0.05, 1), p = paintsOf(w, told, 'iron'), t = 0.022 * W, x = W / 2 - t, tall = H - 2 * t, { seed } = told, glass = (hex: string): Paint => ({ hex, under: lit(hex, 0.8), rough: 0.14, metal: 0, age: 'plain' }), lead = glass('#23252a'), nx = 33, ny = 35;
  const up = (u: number, v: number): V3 => [mix(-x, x, u), t + tall * (v - 0.13 * (2 * u - 1) ** 2 * Math.max(0, v) ** 4), 0.006];
  const at = (i: number, j: number): V2 => { const free = i > 0 && j > 0 && i < ny && j < nx; return [(j + (free ? 0.42 * noise(i * 7 + seed, j * 5) : 0)) / nx, (i + (free ? 0.42 * noise(i * 3, j * 11 + seed) : 0)) / ny]; };
  const hue = (u: number, v: number, i: number, j: number): string => {
    const n = 0.5 + 0.5 * noise(i * 5.3 + seed, j * 3.7), c = Math.abs(u - 0.5), wide = 0.055 + 0.26 * Math.max(0, 0.4 - v), soft = noise(u * 7 + seed, v * 9);
    if (v < 0.4 && c < wide) return Math.floor(v * 26) % 3 === 0 ? between('#8f98a0', '#a8a49a', n) : between('#d8d0b8', '#c0c2c0', n);
    if (v < 0.09) return between('#5f6f52', '#8a8a5a', n);
    if (v < 0.44 + 0.05 * soft) return pickOf(['#4f8a52', '#d8688a', '#3f7a56', '#f0c8d4', '#6a55a8', '#7fae5a', '#e8b8c4', '#4a8468', '#8a78c4', '#e4c85a'], Math.floor(n * 9.9) + (i % 2));
    if (v > 0.8 - 0.5 * c + 0.14 * soft || (c > 0.33 && v > 0.52 && soft > 0.1)) return pickOf(['#1f5a4a', '#2f7a5a', '#27607a', '#3f8a58', '#1d4a52', '#5a9a5a'], Math.floor(n * 5.9));
    if (v < 0.5) return between('#5a7ab8', '#7f9fc8', n);
    if (v < 0.57 + 0.03 * Math.sin(u * 9)) return between('#6a6ab0', '#8f8fc4', n);
    return between('#f2e2b8', '#9fc4d8', Math.max(0, Math.min(1, (v - 0.57) / 0.26 + 0.24 * (n - 0.5))));
  };
  cast.use(p.skin); board(cast, [-W / 2, 0, -0.03], [W / 2, t, 0.03], 0.004, 0.4); for (const s of [-1, 1]) board(cast, [s > 0 ? x : -W / 2, t, -0.03], [s > 0 ? W / 2 : -x, up(0, 1)[1], 0.03], 0.004, 0.4);
  for (const u of [0.31, 0.69]) { const top = up(u, 1)[1]; board(cast, [mix(-x, x, u) - t * 0.42, t, -0.018], [mix(-x, x, u) + t * 0.42, top, 0.018], 0.003, 0.4); }
  cast.stem(Array.from({ length: 13 }, (_, i): V3 => { const u = mix(-t / (2 * x), 1 + t / (2 * x), i / 12), q = up(u, 1); return [q[0], q[1] + t * 0.45, 0]; }), Array.from({ length: 13 }, () => t * 0.78), 4, { front: [0, 1, 1] }, 1);
  cast.as(lead, () => { cast.lattice(9, 17, (i, j) => { const q = up(Math.max(0, Math.min(1, j / 16)), Math.max(0, Math.min(1, i / 8))); return [q[0], q[1], 0.003]; }); cast.lattice(9, 17, (i, j) => { const q = up(Math.max(0, Math.min(1, j / 16)), Math.max(0, Math.min(1, i / 8))); return [q[0], q[1], -0.003]; }, { flip: true }); });
  for (let i = 0; i < ny; i += 1) for (let j = 0; j < nx; j += 1) { const c = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], mu = c.reduce((a, q) => a + q[0] / 4, 0), mv = c.reduce((a, q) => a + q[1] / 4, 0); cast.as(glass(hue(mu, mv, i, j)), () => { const v = c.map(([u, q]) => { const o = up(mix(mu, u, 0.9), mix(mv, q, 0.9)); return cast.vertex(o[0], o[1], o[2], 0, 0, 1); }) as [number, number, number, number]; cast.quad(...v); }); }
  // The trunks, the cypresses, the fountain and the tall flowers, each a few large panes of its own.
  const b = new Brush(cast, { at: (u, v, l) => { const q = up(u, v); return [q[0], q[1], q[2] + l]; }, round: () => (2 * x) / tall }, 0.0016);
  for (const [u, k] of [[0.4, 0.13], [0.6, 0.12], [0.35, 0.1], [0.655, 0.09]] as const) b.stroke(glass('#1f4a42'), [[u, 0.43], [u, 0.43 + k * 0.5], [u, 0.45 + k * 1.4]], [0.05, 0.04, 0.004]);
  b.over().stroke(glass('#eef0ea'), [[0.5, 0.4], [0.5, 0.47], [0.5, 0.52], [0.5, 0.6]], [0.05, 0.016, 0.024, 0.004]).stroke(glass('#dfe8ea'), [[0.455, 0.47], [0.545, 0.47]], 0.016);
  for (const [u, s] of [[0.1, 1], [0.9, -1], [0.235, 1], [0.77, -1]] as const) { const big = u < 0.15 || u > 0.85; b.over().curve(lead, [[u, big ? 0.05 : 0.3], [u + 0.012 * s, 0.5], [u - 0.006 * s, 0.94]], big ? [0.088, 0.066, 0.045] : [0.05, 0.04, 0.03], 5).over().curve(glass(big ? '#7a5238' : '#6a4a38'), [[u, big ? 0.055 : 0.305], [u + 0.012 * s, 0.5], [u - 0.006 * s, 0.935]], big ? [0.072, 0.052, 0.034] : [0.038, 0.029, 0.02], 5); if (big) for (let i = 0; i < 9; i += 1) { b.over().blot(glass(pickOf(['#d85a7a', '#f0b8c4', '#c8486a'], i + seed)), u + 0.03 * s * Math.sin(i * 1.9), 0.14 + i * 0.075, (a) => 0.026 * (0.8 + 0.2 * Math.cos(5 * a + i)), 11); b.leaf(glass('#5a9a5a'), u + 0.02 * Math.cos(i), 0.17 + i * 0.075, i * 1.3, 0.05, 0.022, 0.3); } b.bare(); }
  for (let i = 0; i < 16; i += 1) { const s = i % 2 ? 1 : -1, u = 0.5 + s * (0.17 + 0.02 * (i >> 1)), v = 0.12 + 0.05 * noise(i, 4), long = 0.22 + 0.06 * noise(i, 8); b.over().stroke(glass('#4f8f52'), [[u, v], [u + 0.004, v + long]], [0.014, 0.004]); for (let k = 0; k < 5; k += 1) b.over().blot(glass(pickOf(['#e87a9a', '#f4e4ec', '#8a68c0', '#d84a6a'], i >> 1)), u + 0.008 * (k % 2 ? 1 : -1), v + long * (0.42 + 0.14 * k), (a) => (0.02 - 0.002 * k) * (0.82 + 0.18 * Math.cos(5 * a)), 9); b.bare(); }
};

/** Characters or running script in columns, right to left. */
function writing(b: Brush, u0: number, u1: number, v0: number, v1: number, cols: number, rows: number, seed: number, ink = INK): void {
  const k = b.wall.round(0.5), cu = (u1 - u0) / cols, cv = (v1 - v0) / rows, s = Math.min(cu * k, cv) * 0.72;
  for (let c = 0; c < cols; c += 1) for (let r = 0; r < rows; r += 1) {
    const u = u0 + (c + 0.5) * cu, v = v0 + (r + 0.5) * cv, n = 3 + (Math.abs(Math.round(noise(c * 5 + seed, r * 3) * 7)) % 3);
    for (let i = 0; i < n; i += 1) { const a = i % 2 === 0 ? 1.45 + 0.3 * noise(i, c + r * 3) : 0.25 * noise(i * 3, r + seed), x = (0.32 * s * noise(i * 7 + c, r * 5 + seed)) / k, y = 0.34 * s * noise(i * 5 + r, c * 7 + seed), l = s * (0.3 + 0.16 * noise(i, r * c + 2)); b.stroke(ink, [[u + x - (l * Math.sin(a)) / k, v + y - l * Math.cos(a)], [u + x, v + y + 0.03 * s], [u + x + (l * Math.sin(a)) / k, v + y + l * Math.cos(a)]], [0.05 * s, 0.13 * s, 0.03 * s]); }
  }
}
/** A hanging scroll, its rods and its brocade mount. */
const kakemono: Maker = (cast, w, told) => {
  const [W, H] = dims(told, 0.34, 0.03, 1.6), p = paintsOf(w, told, 'cloth'), mount = p.cloth ?? painted(pickOf(['#7f8a72', '#8a7a5a', '#5f6f7a'], told.seed), '#5a5a48', 0.9), paper = p.skin;
  cast.put([0, 0.02, 0], I3, 1, () => {
    cast.use(mount); cast.box([-W / 2, 0, -0.006], [W / 2, H - 0.03, 0.004]);
    const b = new Brush(cast, flat(W, H - 0.03, 0, 0.004), 0.0012), big = w.has('big');
    b.field(lit3(mount, 1.25), 0.0, 1, 0.1, 0.13, 6, 2).field(lit3(mount, 1.25), 0, 1, 0.86, 0.885, 6, 2);
    b.over().field(paper, 0.08, 0.92, 0.135, 0.855, 6, 5).over();
    if (w.has('picture')) { b.curve(painted('#6f7a72'), [[0.1, 0.5], [0.3, 0.74], [0.45, 0.6], [0.6, 0.8], [0.9, 0.55]], 0.03, 5); for (let i = 0; i < 5; i += 1) leafy(b, 0.2 + 0.15 * i, 0.2 + 0.05 * (i % 2), 0.16, told.seed + i); } else if (big) writing(b, 0.2, 0.8, 0.16, 0.83, 1, Math.max(4, Math.round((H / W) * 1.2)), told.seed); else { writing(b, 0.12, 0.88, 0.16, 0.83, Math.max(3, Math.min(7, Math.round(W / 0.12))), Math.max(6, Math.min(12, Math.round((H / W) * 3.4))), told.seed); }
    b.over().blot(painted('#b03a2a'), 0.16, 0.2, () => 0.018, 4);
    cast.as(paintOf('dark wood'), () => { for (const [y, r] of [[0, 0.017], [H - 0.03, 0.01]] as const) cast.put([0, y, 0], rotZ(-90), 1, () => { cast.turn([[r, -W / 2 - 0.02], [r, W / 2 + 0.02, 1], [0, W / 2 + 0.02]], 10); cast.put([0, -W / 2 - 0.02, 0], rotX(180), 1, () => { cast.turnFlat(r, 10, 1); }); }); });
    cast.bar([[-W * 0.3, H - 0.025, 0], [0, H, 0], [W * 0.3, H - 0.025, 0]], [0.003, 0.003, 0.003], 5);
  });
};
/** A folding fan's paper, mounted flat. */
const fanleaf: Maker = (cast, w, told) => {
  const [W, H] = dims(told, 2.4, 0.03, 0.2), p = paintsOf(w, told, 'cloth');
  cast.use(p.cloth ?? painted('#cbb996', '#a8906a', 0.9)); cast.box([-W / 2, 0, -0.006], [W / 2, H, 0.004]);
  const gold = painted('#d3b878', '#a8854a', 0.6), R = Math.min(W * 0.52, H * 1.35), at = (u: number, v: number, l: number): V3 => { const a = mix(-0.95, 0.95, u), r = R * mix(0.4, 1, v); return [r * Math.sin(a), H * 0.93 - R + r * Math.cos(a), 0.005 + l]; }, b = new Brush(cast, { at, round: () => 1.9 }, 0.0012);
  b.field(gold, 0, 1, 0, 1, 24, 4).over(); writing(b, 0.05, 0.95, 0.12, 0.92, 14, 3, told.seed);
};

/** Openwork hangings of a Buddhist hall: a gilt leaf broader than high, flowering vines about a cord tied down its middle, bells below. */
const keman: Maker = (cast, w, told) => {
  const [W, H] = dims(told, 1.1, 0.05, 0.3), p = paintsOf(w, told, 'gilt'), edge = (a: number): V2 => { const s = Math.sin(a), c = Math.cos(a); return [(W / 2) * Math.sign(s) * Math.abs(s) ** 0.72 * (1 - 0.12 * Math.max(0, c)), H * (0.56 + 0.4 * (c > 0 ? c ** 0.7 * (1 - 0.14 * Math.exp(-((a / 0.3) ** 2))) : c))]; };
  cast.use({ ...p.skin, hex: lit(p.skin.hex, 0.4) });
  const o = cast.vertex(0, H * 0.56, 0, 0, 0, 1), back = cast.vertex(0, H * 0.56, -0.001, 0, 0, -1), n = 40, rim = Array.from({ length: n }, (_, i) => edge((i / n) * 2 * Math.PI)), front = rim.map(([x, y]) => cast.vertex(x * 0.97, y, 0, 0, 0, 1)), rear = rim.map(([x, y]) => cast.vertex(x * 0.97, y, -0.001, 0, 0, -1));
  for (let i = 0; i < n; i += 1) { const j = (i + 1) % n; cast.tri(o, front[j] ?? o, front[i] ?? o); cast.tri(back, rear[i] ?? back, rear[j] ?? back); }
  cast.use(p.skin);
  const loop = [...rim, rim[0] ?? [0, 0]].map(([x, y]): V3 => [x, y, 0]); cast.bar(loop, loop.map(() => 0.028 * H), 6);
  for (const turn of [0, 1]) cast.put([0, 0, 0], turn ? [[-1, 0, 0], [0, 1, 0], [0, 0, -1]] : I3, 1, () => { const b = new Brush(cast, flat(W, H, 0, 0.002), 0.003); for (const s of [-1, 1]) for (let i = 0; i < 4; i += 1) { const a = 0.6 + i * 0.75, [x, y] = edge(s * a); b.curve(p.skin, [[0.5, 0.5], [0.5 + (0.5 * x) / W + s * 0.04, (0.5 * H + 0.5 * y) / H + 0.05], [0.5 + (0.84 * x) / W, 0.09 + (0.84 * y) / H]], [0.05, 0.045, 0.02], 5); b.over().blot(lit3(p.skin, 1.2), 0.5 + (0.62 * x) / W, 0.2 + (0.64 * y) / H, (q) => 0.075 * (0.78 + 0.22 * Math.cos(6 * q)), 18); b.leaf(p.skin, 0.5 + (0.4 * x) / W, 0.34 + (0.4 * y) / H, s * (a + 0.8), 0.16, 0.06, 0.5); } });
  cast.stem([[0, H, 0], [0, H * 0.8, 0.012], [0, H * 0.5, 0.014], [0, H * 0.2, 0.012]], [0.016, 0.024, 0.02, 0.016], 7); for (const s of [-1, 1]) cast.stem([[0, H * 0.62, 0.014], [s * W * 0.07, H * 0.7, 0.014], [s * W * 0.09, H * 0.6, 0.014], [0, H * 0.58, 0.016]], [0.01, 0.012, 0.012, 0.01], 6);
  for (const s of [-0.3, 0, 0.3]) tassel(cast, [s * W, H * 0.17, 0], 0.014, H * 0.16);
};
/** A monk's ringed staff head; copper cut-outs in the shape of a man; a tripod of rods. */
const rod: Maker = (cast, w, told) => {
  const kind = w.one(['staff', 'man', 'tripod'] as const, 'staff'), [W, H, D] = dims(told, { staff: 0.52, man: 0.8, tripod: 0.66 }[kind], { staff: 0.16, man: 0.05, tripod: 0.66 }[kind], 0.4), p = paintsOf(w, told, 'bronze'), x = W / 2;
  cast.use(p.skin);
  if (kind === 'staff') {
    const loop = Array.from({ length: 21 }, (_, i): V3 => { const a = 0.25 + (i / 20) * (2 * Math.PI - 0.5); return [-x * 0.86 * Math.sin(a) * (1 - 0.24 * Math.cos(a)), H * (0.62 - 0.34 * Math.cos(a)), 0]; });
    cast.bar([[0, 0, 0], [0, H * 0.3, 0]], [H * 0.05, H * 0.04], 10); cast.bar(loop, loop.map((_, i) => H * (0.018 + 0.012 * Math.sin((i / 20) * Math.PI))), 8); cast.stem([[0, H * 0.3, 0], [0, H * 0.46, 0], [0, H * 0.56, 0], [0, H * 0.66, 0]], [H * 0.03, H * 0.05, H * 0.022, H * 0.006], 9); cast.stem([[0, H * 0.94, 0], [0, H, 0]], [H * 0.035, 0.002], 8);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i += 1) { const o: V3 = [s * x * 0.8, H * (0.36 + 0.09 * i), 0]; const ring = Array.from({ length: 13 }, (_, j): V3 => [o[0] + s * x * 0.12 * Math.sin((j / 12) * 2 * Math.PI) * 0.5, o[1] - H * 0.09 + H * 0.09 * Math.cos((j / 12) * 2 * Math.PI), H * 0.07 * Math.sin((j / 12) * 2 * Math.PI)]); cast.bar(ring, ring.map(() => H * 0.009), 5); }
  } else if (kind === 'man') {
    const flatOf = { front: [0, 0, 1] as V3, flat: 0.12 };
    cast.stem([[0, H, 0], [0, H * 0.9, 0], [0, H * 0.6, 0], [0, H * 0.46, 0]], [W * 0.1, W * 0.15, W * 0.17, W * 0.15], 10, flatOf);
    for (const s of [-1, 1]) { cast.stem([[0, H * 0.84, 0], [s * x * 0.5, H * 0.84, 0], [s * x * 0.9, H * 0.66, 0], [s * x * 0.82, H * 0.44, 0], [s * x * 0.62, H * 0.42, 0]], [W * 0.13, W * 0.13, W * 0.09, W * 0.06, W * 0.02], 10, flatOf); cast.stem([[0, H * 0.52, 0], [s * x * 0.34, H * 0.26, 0], [s * x * 0.72, 0, 0]], [W * 0.14, W * 0.1, W * 0.12], 10, flatOf); }
  } else {
    const r = Math.min(W, D) / 2;
    for (const y of [H * 0.97, H * 0.9]) { const ring = Array.from({ length: 33 }, (_, i): V3 => [r * 0.8 * Math.sin((i / 32) * 2 * Math.PI), y, r * 0.8 * Math.cos((i / 32) * 2 * Math.PI)]); cast.bar(ring, ring.map(() => H * 0.012), 6); }
    for (let i = 0; i < 3; i += 1) { const a = (i / 3) * 2 * Math.PI, s = Math.sin(a), c = Math.cos(a); for (const o of [-0.5, 0, 0.5]) { const b = a + o; cast.stem([[r * 0.8 * Math.sin(b), H * 0.94, r * 0.8 * Math.cos(b)], [r * 0.9 * mix(s, Math.sin(b), 0.5), H * 0.5, r * 0.9 * mix(c, Math.cos(b), 0.5)], [r * 0.94 * s, H * 0.06, r * 0.94 * c]], [H * 0.011, H * 0.011, H * 0.014], 6); } cast.ball([r * 0.95 * s, H * 0.025, r * 0.95 * c], [H * 0.035, H * 0.025, H * 0.035], 8, 5); cast.ball([r * 0.8 * s, H * 1.0, r * 0.8 * c], [H * 0.02, H * 0.03, H * 0.04], 8, 5); }
  }
};
/** The hooped handle and spout of an Andean bottle, to be set on its body. */
const stirrup: Maker = (cast, w, told) => { cast.use(paintsOf(w, told, 'clay').skin); cast.stem([[-0.3, 0, 0], [-0.32, 0.22, 0], [-0.2, 0.42, 0], [0, 0.5, 0], [0.2, 0.42, 0], [0.32, 0.22, 0], [0.3, 0, 0]], [0.075, 0.07, 0.07, 0.075, 0.07, 0.07, 0.075], 10, {}, 3); cast.turn([[0.075, 0.46], [0.07, 0.8], [0.09, 0.9, 1], [0.06, 0.9], [0.05, 0.7]], 12); };

export const LEAVES: Readonly<Record<string, Maker>> = { picture, pane, garden, kakemono, fanleaf, keman, rod, stirrup };
