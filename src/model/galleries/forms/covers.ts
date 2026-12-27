/** How potters, painters and smiths cover a wall: the ground's paint, what stands out of it, and what the brush draws on it (./brush.ts). Worker-safe. */
import { noise } from '../../collection/sculpture/vec.js';
import { vine } from './brush.js';
import type { Brush } from './brush.js';
import type { Paint, V2 } from './cast.js';
import { lobes } from './joint.js';
import { manises } from './manises.js';
import { lit, painted } from './palette.js';
import { leafy, sitter } from './leaves.js';
import type { Told } from './work.js';

export interface Cover {
  readonly ground?: Paint;
  /** Handles, spouts and feet, when they are not the ground's. */
  readonly fittings?: Paint;
  /** How far a place stands out, by the turn's share (0 the front) and the height's. */
  readonly relief?: (u: number, v: number) => number;
  readonly shade?: (u: number, v: number) => number;
  /** Broad bands of another ground, by the height's share: the wall's own mesh takes the paint, so that nothing lies over it. */
  readonly band?: (v: number) => Paint | undefined;
  /** The wall's mesh, times the plain one. */
  readonly fine?: number;
  readonly draw?: (b: Brush, seed: number) => void;
  /** The picture in a plate's well, on a field of its own: `u` and `v` from the lower left. */
  readonly picture?: number;
  readonly well?: (b: Brush, seed: number) => void;
}
const CLAY = painted('#c0673a', '#8e4526', 0.34), BLACK = painted('#241c1a', '#5a3324', 0.24), CREAM = painted('#e3d3b0', '#a88a62', 0.5), WHITE = painted('#edeee9', '#c4cac8', 0.14), GOLD = painted('#c9a04a', '#8a6a2a', 0.3), WINE = painted('#6d2f2a', '#4a201c', 0.3), GREEN = painted('#5b8a4a', '#3f6a3a', 0.16), COBALT = painted('#2f4c9c', '#1f3468', 0.14), PALE = painted('#6f8ac4', '#4a62a0', 0.14);
const dark = (p: Paint, k = 0.55): Paint => ({ ...p, hex: lit(p.hex, k) });

/** People round the belly; `dressed` for those of a porcelain painter, who wear robes. */
const people = (b: Brush, paint: Paint, line: Paint, seed: number, v0: number, v1: number, robe?: Paint, dressed?: readonly Paint[]): void => {
  const h = v1 - v0, n = Math.max(3, Math.min(9, Math.round(b.wall.round((v0 + v1) / 2) / (0.62 * h))));
  if (dressed) { for (let i = 0; i < n; i += 1) b.courtier(paint, line, i / n + 0.012, v0, h * (0.78 + 0.08 * ((seed + i) % 2)), seed + 3 * i + (i % 2), dressed[(seed + i) % dressed.length] ?? line, dressed[(seed + 2 * i + 1) % dressed.length] ?? line); return; }
  for (let i = 0; i < n; i += 1) b.person(paint, line, i / n + 0.012, v0, h * 0.88, seed + i * (1 + (seed % 3)), (seed + i) % 3 === 0 ? robe : undefined);
};
const posy = (b: Brush, seed: number, u: number, v: number, r: number): void => {
  const petals = ['#c8485a', '#d98a3a', '#7a5aa8', '#e2b34a', '#d8788a'];
  for (let i = 0; i < 5; i += 1) { const a = i * 2.4 + seed, k = b.wall.round(v); b.flower(painted(petals[(i + seed) % 5] ?? '#c8485a', '#8a3a3f', 0.16), GOLD, GREEN, u + (r * 0.6 * (i === 0 ? 0 : 1) * Math.sin(a)) / k, v + r * 0.45 * (i === 0 ? 0 : Math.cos(a)), r * (i === 0 ? 0.36 : 0.25), 0.5 * Math.sin(a), 5 + (i % 3)); }
};
/** A spray of leaves and blooms climbing the wall, as Chinese and Dutch painters set them. */
const sprays = (b: Brush, n: number, v0: number, v1: number, stem: Paint, leaf: Paint, blooms: readonly Paint[], heart: Paint, seed: number): void => {
  const h = v1 - v0;
  for (let i = 0; i < n; i += 1) {
    const u = i / n + 0.02, k = b.wall.round((v0 + v1) / 2), s = i % 2 ? 1 : -1, w = 0.28 / n, at = (x: number, y: number): V2 => [u + s * x * w, v0 + y * h];
    b.curve(stem, [at(-0.3, 0), at(0.4, 0.3), at(-0.1, 0.62), at(0.5, 0.95)], [h * 0.035, h * 0.028, h * 0.012], 5).curve(stem, [at(0.3, 0.26), at(1, 0.42), at(1.2, 0.62)], [h * 0.02, h * 0.018, h * 0.01], 4).curve(stem, [at(0.0, 0.55), at(-0.8, 0.66), at(-1.05, 0.84)], [h * 0.02, h * 0.018, h * 0.01], 4);
    for (const [x, y, a] of [[0.1, 0.2, 1.1], [0.36, 0.36, -1.0], [0.1, 0.5, 1.4], [-0.5, 0.62, -0.4], [0.8, 0.4, 2], [0.2, 0.78, -0.9], [1.1, 0.54, 0.7], [-0.9, 0.74, 0.8]] as const) b.leaf(leaf, at(x, y)[0], at(x, y)[1], s * a, h * 0.13, Math.min(h * 0.05, 0.06 * k * w * 6), 0.4 * s);
    for (const [j, [x, y, r]] of ([[0.5, 0.95, 0.085], [1.2, 0.64, 0.075], [-1.05, 0.86, 0.07], [0.2, 0.32, 0.06]] as const).entries()) { b.over().blot(blooms[(i + j + seed) % blooms.length] ?? stem, at(x, y)[0], at(x, y)[1], (a) => h * r * (0.8 + 0.2 * Math.cos(6 * a)), 18).over().blot(heart, at(x, y)[0], at(x, y)[1], () => h * r * 0.3, 7); }
  }
};

const ROBES: readonly Paint[] = ['#c8606a', '#4f74b0', '#6f9a5a', '#d8a040', '#8a5a9a'].map((c) => painted(c, '#5a3a3a', 0.16));
/** A pavilion by the water under a tree, a boat and far hills: what blue-and-white painters set in a dish. */
const shore = (b: Brush, seed: number, ink: Paint, pale: Paint): void => {
  const s = seed % 2 ? 1 : -1, at = (x: number, y: number): V2 => [0.5 + s * x, y];
  b.curve(pale, [at(-0.4, 0.62), at(-0.2, 0.74), at(0, 0.64), at(0.2, 0.8), at(0.4, 0.62)], [0.02, 0.07, 0.02], 5).curve(ink, [at(-0.36, 0.3), at(0, 0.25), at(0.36, 0.3)], [0.01, 0.05, 0.01], 4);
  for (const x of [0.08, 0.2, 0.32]) b.stroke(ink, [at(x, 0.28), at(x, 0.48)], 0.018);
  b.stroke(ink, [at(0.03, 0.5), at(0.2, 0.62), at(0.37, 0.5)], [0.03, 0.09, 0.03]).stroke(ink, [at(0.01, 0.485), at(0.39, 0.485)], 0.02);
  b.curve(ink, [at(-0.16, 0.28), at(-0.2, 0.5), at(-0.1, 0.72)], [0.035, 0.026, 0.012], 4);
  for (let i = 0; i < 11; i += 1) b.leaf(i % 3 ? ink : pale, at(-0.1, 0.72)[0] + 0.11 * Math.sin(i * 2.1) * (0.5 + 0.06 * i), 0.72 + 0.09 * Math.cos(i * 1.7), i * 1.9, 0.11, 0.05, 0.5);
  b.curve(ink, [at(-0.36, 0.17), at(-0.26, 0.13), at(-0.14, 0.17)], [0.01, 0.035, 0.01], 3).stroke(ink, [at(-0.25, 0.14), at(-0.25, 0.24)], 0.01);
  for (let i = 0; i < 5; i += 1) b.stroke(pale, [at(-0.05 + 0.09 * i, 0.12 + 0.03 * (i % 2)), at(0.0 + 0.09 * i, 0.12 + 0.03 * (i % 2))], 0.008);
};
const TIN = painted('#e8dfc8', '#b8a888', 0.2), AZURE = painted('#2f4f98', '#1f2f58', 0.18), OCHRE = painted('#d8902a', '#8a5a1a', 0.2), VERD = painted('#4f7f4a', '#2f5a34', 0.2), FLESH = painted('#d8a878', '#8a5a3a', 0.2);
/** Four kinds of painted tin glaze: strapwork about people, a bust on blue, a story in a landscape, a coat of arms. */
const MAIOLICA: readonly Cover[] = [
  { ground: TIN, draw: (b, seed) => { b.ring(OCHRE, 0.96, 0.999).ring(AZURE, 0.06, 0.075).ring(OCHRE, 0.09, 0.11).ring(AZURE, 0.8, 0.815).ring(OCHRE, 0.83, 0.85).row(AZURE, 'leaf', 0.87, 0.95, 12); vine(b, AZURE, VERD, 0.14, 0.78, 3, seed, OCHRE); people(b, FLESH, AZURE, seed, 0.18, 0.74, seed % 2 ? OCHRE : AZURE); } },
  { ground: TIN, picture: 0.58, draw: (b) => { b.ring(OCHRE, 0, 0.03).row(AZURE, 'leaf', 0.05, 0.16, 14).ring(OCHRE, 0.18, 0.2).row(OCHRE, 'tongue', 0.21, 0.31, 26).ring(AZURE, 0.33, 0.999, 40, 6); }, well: (b, seed) => { b.over().over(); sitter(b, 0.5, 0.1, 0.8, seed, seed % 3 > 0, '#e2c096'); b.over().curve(TIN, [[0.12, 0.34], [0.2, 0.62], [0.32, 0.86]], [0.02, 0.07, 0.02], 5); } },
  { ground: painted('#a8c0c8', '#7a98a8', 0.18), picture: 0.44, draw: (b) => { b.ring(OCHRE, 0, 0.022).ring(painted('#8a9a52', '#5a6a34', 0.2), 0.4, 0.42); }, well: (b, seed) => { b.stroke(VERD, [[0.02, 0.2], [0.5, 0.17], [0.98, 0.2]], [0.16, 0.2, 0.16]).curve(AZURE, [[0.02, 0.5], [0.25, 0.64], [0.5, 0.52], [0.78, 0.66], [0.98, 0.5]], [0.03, 0.09, 0.03], 5); b.over(); leafy(b, 0.1, 0.18, 0.72, seed); leafy(b, 0.9, 0.2, 0.6, seed + 1); for (let i = 0; i < 4; i += 1) b.over().person(FLESH, painted('#4a3020'), 0.26 + 0.16 * i, 0.2, 0.5, seed + 2 * i + (i % 2), [OCHRE, AZURE, VERD, painted('#a8502f')][(i + seed) % 4]); } },
  { ground: TIN, draw: (b) => { b.ring(AZURE, 0, 0.03).row(AZURE, 'leaf', 0.06, 0.2, 16).row(OCHRE, 'dot', 0.215, 0.25, 40).ring(AZURE, 0.28, 0.3).row(VERD, 'leaf', 0.32, 0.42, 14).ring(OCHRE, 0.44, 0.455); }, well: (b, seed) => { b.over().stroke(OCHRE, [[0.5, 0.2], [0.5, 0.34], [0.5, 0.56], [0.5, 0.78]], [0.03, 0.4, 0.56, 0.56]).over().stroke(seed % 2 ? AZURE : painted('#a8432f'), [[0.5, 0.25], [0.5, 0.36], [0.5, 0.56], [0.5, 0.74]], [0.02, 0.34, 0.48, 0.48]).over().stroke(TIN, [[0.34, 0.32], [0.66, 0.68]], 0.09).over().blot(OCHRE, 0.5, 0.52, (a) => 0.08 * (0.8 + 0.2 * Math.cos(5 * a)), 15); } },
];

export const COVERS: Readonly<Record<string, (told: Told, main: Paint) => Cover>> = {
  plain: () => ({}),
  manises: () => ({ ground: painted('#ecd4a6', '#b08452', 0.23), draw: manises }),
  // Figures in black on the clay's red, or left red in the black; tongues, keys and rays about them.
  black: ({ seed }) => ({ ground: CLAY, fittings: BLACK, draw: (b) => { b.ring(BLACK, 0.81, 0.999, 40, 5).ring(BLACK, 0.0, 0.075, 30, 3).row(BLACK, 'tongue', 0.76, 0.8, 34).row(BLACK, 'tongue', 0.08, 0.17, 18).ring(BLACK, 0.2, 0.214).ring(BLACK, 0.222, 0.228); people(b, BLACK, CLAY, seed, 0.24, 0.755, WINE); } }),
  red: ({ seed }) => ({ ground: BLACK, draw: (b) => { b.row(CLAY, 'key', 0.17, 0.2, 26).row(CLAY, 'tongue', 0.765, 0.8, 34).ring(CLAY, 0.152, 0.158).ring(CLAY, 0.212, 0.217); people(b, CLAY, BLACK, seed, 0.222, 0.75, dark(CLAY, 1.12)); } }),
  white: ({ seed }) => ({ ground: CREAM, fittings: BLACK, draw: (b) => { b.ring(BLACK, 0.7, 0.999, 30, 8).ring(BLACK, 0, 0.13, 30, 4).row(BLACK, 'key', 0.66, 0.69, 16).ring(CLAY, 0.645, 0.65); b.person(painted('#a35a3a'), BLACK, 0.96, 0.14, 0.46, seed * 5 + 1, painted('#8a3f34')).person(painted('#a35a3a'), BLACK, 0.12, 0.14, 0.46, seed * 5 + 3); } }),
  geometric: () => ({ ground: painted('#c98a55', '#8e5a36', 0.5), fittings: painted('#4a2c20'), draw: (b) => { const ink = painted('#4a2c20', '#2f1a12', 0.5); for (const [a, c] of [[0.02, 0.09], [0.13, 0.15], [0.24, 0.255], [0.35, 0.365], [0.46, 0.475], [0.6, 0.615], [0.7, 0.715], [0.8, 0.815], [0.93, 0.99]] as const) b.ring(ink, a, c); b.row(ink, 'zigzag', 0.165, 0.225, 24).row(ink, 'check', 0.27, 0.335, 26).row(ink, 'key', 0.375, 0.45, 18).row(ink, 'key', 0.49, 0.59, 13).row(ink, 'zigzag', 0.625, 0.69, 24).row(ink, 'dot', 0.73, 0.78, 30).row(ink, 'key', 0.83, 0.91, 14); } }),
  bands: (_, main) => ({ draw: (b) => { for (const [a, c] of [[0.28, 0.3], [0.315, 0.322], [0.6, 0.63], [0.645, 0.652], [0.92, 0.99], [0, 0.05]] as const) b.ring(dark(main), a, c); b.row(dark(main), 'wave', 0.5, 0.59, 12); } }),
  octopus: () => ({ ground: CREAM, draw: (b) => { const ink = painted('#6b3b26', '#4a2618', 0.45); for (const [a, c] of [[0.03, 0.08], [0.11, 0.12], [0.84, 0.86], [0.88, 0.89], [0.95, 0.99]] as const) b.ring(ink, a, c); for (const o of [0, 0.5]) { b.blot(ink, o, 0.62, (t) => 0.07 * (1 + 0.25 * Math.cos(2 * t)), 14); for (const s of [-1, 1]) { b.over().blot(CREAM, o + s * 0.014, 0.64, () => 0.022, 9).over().blot(ink, o + s * 0.014, 0.64, () => 0.01, 7); for (let i = 0; i < 4; i += 1) b.curve(ink, [[o + s * 0.02, 0.58 - 0.02 * i], [o + s * 0.09, 0.74 - 0.13 * i], [o + s * (0.17 + 0.01 * i), 0.7 - 0.15 * i], [o + s * 0.21, 0.58 - 0.1 * i], [o + s * 0.17, 0.52 - 0.09 * i], [o + s * 0.15, 0.58 - 0.1 * i]], [0.034, 0.024, 0.008], 4); } } } }),
  // Cobalt under a clear glaze: a flowering vine about the belly, lappets at the foot, waves at the shoulder.
  blue: ({ seed }) => ({ ground: WHITE, draw: (b) => { b.row(COBALT, 'lappet', 0.03, 0.17, 12).ring(COBALT, 0.185, 0.193).ring(COBALT, 0.205, 0.21).ring(COBALT, 0.765, 0.772).row(PALE, 'wave', 0.79, 0.87, 16).ring(COBALT, 0.885, 0.892).row(COBALT, 'leaf', 0.9, 0.97, 9); if (seed % 2) sprays(b, 3, 0.23, 0.75, COBALT, COBALT, [PALE, COBALT], WHITE, seed); else vine(b, COBALT, COBALT, 0.225, 0.75, 3, seed, PALE); } }),
  // The same with a picture in the well, for plates.
  willow: ({ seed }) => ({ ground: WHITE, draw: (b) => { b.ring(COBALT, 0.02, 0.05).row(COBALT, 'key', 0.07, 0.17, 22).ring(COBALT, 0.2, 0.21).ring(COBALT, 0.34, 0.355).row(PALE, 'leaf', 0.22, 0.32, 20); }, well: (b) => { shore(b, seed, COBALT, PALE); } }),
  // Overglaze flowers on white.
  flowers: ({ seed }) => ({ ground: WHITE, draw: (b) => { b.ring(GOLD, 0.965, 0.999).ring(GOLD, 0.03, 0.05).row(painted('#b8434a', '#8a3a3f', 0.16), 'dot', 0.88, 0.92, 26); sprays(b, 3, 0.14, 0.82, painted('#7a5a3a', '#4a3a2a', 0.2), GREEN, ['#c8485a', '#d98a3a', '#7a5aa8', '#e2b34a'].map((c) => painted(c, '#8a3a3f', 0.16)), GOLD, seed); } }),
  posies: ({ seed }) => ({ ground: WHITE, draw: (b) => { b.ring(GOLD, 0.965, 0.999).ring(GOLD, 0.02, 0.045); posy(b, seed, 0, 0.52, 0.22); posy(b, seed + 2, 0.5, 0.52, 0.22); for (const u of [0.2, 0.3, 0.7, 0.8]) b.flower(painted('#d8788a', '#8a3a4a', 0.16), GOLD, GREEN, u, 0.42 + 0.5 * (u % 0.3), 0.035, 0.4); } }),
  // Panels in a coloured ground with a gilt edge, a posy in a white reserve.
  ground: ({ sample, seed }) => ({ ground: painted(sample ?? '#3f6aa8', '#2a3f66', 0.14), fittings: GOLD, draw: (b) => { b.ring(GOLD, 0.95, 0.999).ring(GOLD, 0.05, 0.075).ring(GOLD, 0.8, 0.81); for (const u of [0, 0.5]) { const k = b.wall.round(0.5), edge = (g: number) => (a: number): number => g * (1 + 0.07 * Math.cos(4 * a)) / Math.hypot(Math.sin(a) / Math.min(1, 0.2 * k / 0.25), Math.cos(a)); b.blot(GOLD, u, 0.5, edge(0.25), 32).over().blot(WHITE, u, 0.5, edge(0.225), 32).over(); posy(b, seed + (u > 0 ? 3 : 0), u, 0.5, 0.15); } } }),
  // Three glazes run into each other; an iron or ash glaze that stops short of the foot.
  splash: ({ seed }, main) => ({ ground: main, draw: (b) => { const wild = [painted('#c1802f', '#7a4a1f', 0.16), painted('#e9dcb6', '#a88a52', 0.16), painted('#4f7d46', '#2f5a34', 0.16)]; for (let i = 0; i < 26; i += 1) { const u = (i * 0.618) % 1, v = 0.9 - 0.42 * ((i * 0.37) % 1), long = 0.2 + 0.24 * ((i * 0.71) % 1); b.curve(wild[(i + seed) % 3] ?? main, [[u, v], [u + 0.008, v - long * 0.5], [u - 0.004, v - long]], [0.05, 0.075, 0.02], 4); } b.ring(painted('#dcc6a0', '#a88a62', 0.7), 0, 0.09, 40, 3); } }),
  drip: ({ seed }) => ({ draw: (b) => { const bare = painted('#8a6a50', '#5a4030', 0.8); b.ring(bare, 0, 0.1, 40, 3); for (let i = 0; i < 24; i += 1) b.stroke(bare, [[i / 24, 0.09], [i / 24 + 0.01, 0.12 + 0.05 * Math.abs(noise(i, seed))]], [0.09, 0.02]); } }),
  crackle: (_, main) => ({ draw: (b) => { for (let i = 0; i < 26; i += 1) { const u = (i * 0.618) % 1, v = 0.12 + 0.8 * ((i * 0.37) % 1); b.stroke(dark(main, 0.7), [[u, v], [u + 0.03, v + 0.05], [u + 0.04, v + 0.12], [u + 0.075, v + 0.15]], 0.0035); } } }),
  // Lustre: gold brown leaves on a cream ground.
  lustre: ({ seed }) => { const ink = painted('#8c5a22', '#5a3a18', 0.24); return { ground: painted('#e2d3b2', '#a8906a', 0.3), draw: (b) => { b.ring(ink, 0.1, 0.12).ring(ink, 0.82, 0.835).ring(ink, 0.95, 0.99).row(ink, 'zigzag', 0.85, 0.93, 24); vine(b, ink, ink, 0.15, 0.8, 4, seed, painted('#a8702f', '#5a3a18', 0.24)); } }; },
  islamic: ({ sample, seed }) => ({ ground: painted(sample ?? '#2f7f8a', '#1f4a52', 0.18), draw: (b) => { b.ring(BLACK, 0.15, 0.16).ring(BLACK, 0.8, 0.81).row(BLACK, 'leaf', 0.83, 0.93, 14); vine(b, BLACK, BLACK, 0.18, 0.78, 4, seed); } }),
  maiolica: ({ seed }) => MAIOLICA[seed % MAIOLICA.length] ?? {},
  // Andean and Maya painters: people in cream, red and black between bands of steps.
  codex: ({ seed }) => { const ink = painted('#3a2620', '#2a1a14', 0.5), cream = painted('#ead6ac', '#b8986a', 0.5), red = painted('#8f3a26', '#5a2418', 0.5); return { fine: 1.15, band: (v) => (v > 0.87 || v < 0.07 ? ink : v > 0.24 && v < 0.76 ? cream : undefined), draw: (b) => { b.row(red, 'check', 0.79, 0.85, 22).ring(ink, 0.755, 0.772).ring(ink, 0.225, 0.24).row(red, 'zigzag', 0.11, 0.2, 16); people(b, red, ink, seed, 0.25, 0.75, painted(seed % 2 ? '#c07a3a' : '#5a3a2a')); } }; },
  scene: ({ seed }) => ({ ground: WHITE, draw: (b) => { b.ring(GOLD, 0.95, 0.999).ring(GOLD, 0.03, 0.05).row(GREEN, 'leaf', 0.12, 0.2, 12); people(b, painted('#e0b090', '#a07050', 0.16), painted('#3f3230', '#3a2a20', 0.16), seed, 0.2, 0.74, undefined, ROBES); } }),
  meander: (_, main) => ({ draw: (b) => { b.row(dark(main), 'key', 0.62, 0.7, 18).row(dark(main), 'key', 0.22, 0.3, 14).ring(dark(main), 0.6, 0.605).ring(dark(main), 0.715, 0.72); } }),
  net: (_, main) => ({ draw: (b) => { for (let i = 0; i < 14; i += 1) for (const s of [-1, 1]) b.stroke(dark(main, 0.6), Array.from({ length: 9 }, (_, k): V2 => [i / 14 + s * 0.05 * k, 0.12 + 0.095 * k]), 0.012); } }),
  marbled: ({ seed }) => ({ draw: (b) => { for (let i = 0; i < 9; i += 1) b.stroke(painted(i % 2 ? '#d9c08a' : '#8a4a2a', '#8a6a3a', 0.12), Array.from({ length: 33 }, (_, k): V2 => [k / 32, 0.1 + 0.095 * i + 0.03 * Math.sin((k / 32) * 2 * Math.PI * 3 + i + seed)]), 0.026); } }),
  feather: () => ({ ground: painted('#23477a', '#1f2f4a', 0.14), draw: (b) => { for (let i = 0; i < 11; i += 1) { const k = 30; b.stroke(painted(i % 3 === 0 ? '#d8b24a' : '#7fb0b8', '#1f2f4a', 0.14), Array.from({ length: k + 1 }, (_, j): V2 => [j / k, 0.1 + 0.075 * i + 0.028 * Math.abs(((j / k) * 5 * 2) % 2 - 1)]), i % 3 === 0 ? 0.022 : 0.012); } } }),
  stripes: (_, main) => ({ draw: (b) => { for (let i = 0; i < 16; i += 1) b.stroke(dark(main, 1.5), Array.from({ length: 9 }, (_, k): V2 => [i / 16 + 0.02 * k, 0.04 + 0.115 * k]), 0.02); } }),
  // Smiths' and potters' work in relief.
  gadroon: () => ({ relief: lobes(16, 0.022, 0.05, 0.42, 0.6), fine: 1.2 }),
  fluted: () => ({ relief: lobes(13, 0.03, 0.04, 0.96), fine: 1.2 }),
  ribbed: () => ({ fine: 1.2, relief: (_, v) => 0.008 * Math.sin(v * 120) }),
  // The masks of the Shang: eyes, brows and jaws either side of a flange, on a ground of spirals.
  taotie: (_, main) => ({
    fine: 1.1, relief: (u, v) => (Math.abs(((u * 6 + 0.5) % 1) - 0.5) < 0.04 && v > 0.08 && v < 0.92 ? 0.03 : 0),
    draw: (b) => {
      const deep = dark(main, 0.42), high = dark(main, 1.25);
      b.row(deep, 'key', 0.86, 0.93, 24).row(deep, 'key', 0.1, 0.17, 24).ring(deep, 0.84, 0.85).ring(deep, 0.185, 0.195);
      for (let i = 0; i < 3; i += 1) for (const s of [-1, 1]) {
        const c = i / 3 + 1 / 6, x = (t: number): number => c + (s * t) / 6;
        b.curve(deep, [[x(0.1), 0.72], [x(0.42), 0.8], [x(0.8), 0.72], [x(0.86), 0.58], [x(0.7), 0.6]], [0.02, 0.045, 0.02], 4).curve(deep, [[x(0.12), 0.3], [x(0.45), 0.24], [x(0.75), 0.32], [x(0.8), 0.44], [x(0.62), 0.42]], [0.02, 0.045, 0.02], 4).curve(deep, [[x(0.12), 0.58], [x(0.2), 0.46], [x(0.18), 0.34]], [0.02, 0.03, 0.02], 3);
        b.over().blot(high, x(0.46), 0.54, (a) => 0.05 / Math.hypot(Math.sin(a) / 1.5, Math.cos(a)), 14).over().blot(deep, x(0.46), 0.54, () => 0.018, 8);
      }
    },
  }),
  chased: (_, main) => ({ fine: 1.2, relief: (u, v) => (v < 0.12 || v > 0.88 ? 0.006 * Math.abs(Math.sin(2 * Math.PI * 14 * u)) : 0), draw: (b, seed) => { vine(b, dark(main, 0.55), dark(main, 1.2), 0.2, 0.8, 3, seed, dark(main, 1.25)); b.ring(dark(main, 0.5), 0.17, 0.178).ring(dark(main, 0.5), 0.83, 0.838); } }),
  script: (_, main) => ({ draw: (b, seed) => { const ink = dark(main, 0.4); b.ring(ink, 0.44, 0.448).ring(ink, 0.7, 0.708); for (let i = 0; i < 26; i += 1) { const u = i / 26, tall = i % 3 === 0 ? 0.2 : 0.1; b.stroke(ink, [[u, 0.5], [u + 0.004, 0.5 + tall]], 0.016).curve(ink, [[u, 0.5], [u + 0.018, 0.485], [u + 0.034, 0.52 + 0.02 * Math.sin(i + seed)]], 0.013, 3); } vine(b, ink, ink, 0.12, 0.42, 3, seed); } }),
  relief: ({ seed }, main) => ({ draw: (b) => { people(b, dark(main, 1.18), dark(main, 0.5), seed, 0.2, 0.78, dark(main, 1.05)); b.ring(dark(main, 0.55), 0.16, 0.17).ring(dark(main, 0.55), 0.82, 0.83).row(dark(main, 0.6), 'leaf', 0.85, 0.94, 14).row(dark(main, 0.6), 'tongue', 0.05, 0.14, 18); } }),
  petals: () => ({ fine: 1.3, relief: (u, v) => { let o = 0; for (let k = 0; k < 4; k += 1) { const t = (v - 0.08 - 0.2 * k) / 0.26, x = Math.abs(((u * 12 + 0.5 * (k % 2)) % 1) - 0.5) * 2; if (t > 0 && t < 1 && x < Math.sqrt(1 - t ** 3)) o = 0.02 * (1 - 0.4 * x) + 0.004 * k; } return o; } }),
  carved: ({ seed }, main) => ({ fine: 1.1, draw: (b) => { vine(b, dark(main, 0.5), dark(main, 1.22), 0.14, 0.86, 4, seed, dark(main, 1.3)); vine(b, dark(main, 0.6), dark(main, 1.15), 0.2, 0.8, 5, seed + 3); } }),
  cage: () => ({ fine: 1.4, relief: (u, v) => (v > 0.08 && v < 0.9 && (Math.abs(((u * 12 + v * 5) % 1) - 0.5) < 0.12 || Math.abs((((u * 12 - v * 5) % 1) + 1) % 1 - 0.5) < 0.12) ? 0.024 : 0) }),
  nail: () => ({ fine: 1.2, relief: (u, v) => 0.012 * Math.max(0, Math.sin(2 * Math.PI * 18 * u + (Math.floor(v * 14) % 2) * Math.PI) * Math.sin(v * 14 * Math.PI)) }),
};
