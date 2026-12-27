/**
 * Landscapes, seas, gardens and streets for the easel (./easel.ts): skies, water that mirrors what stands over it, trees of leaves, houses and small people,
 * laid down from far to near as a painter would. Each is a free picture on its subject, in the manner of its time; none copies the work it stands for.
 */
import { drift, eased, held, mixed, rgb, times } from './easel.js';
import type { Easel, Rgb, V2 } from './easel.js';

const WHITE = rgb('#f6f1e6');

export interface Sky {
  readonly top: string;
  readonly low: string;
  readonly cloud?: string;
  readonly under?: string;
  /** How much of the sky is cloud, and how large the clouds are. */
  readonly much?: number;
  readonly size?: number;
}
export const SKIES = {
  fair: { top: '#6f9fce', low: '#cfe0e4', cloud: '#fbf6ea', under: '#a9b6c8', much: 0.5, size: 0.8 },
  bright: { top: '#5f97cf', low: '#bcd8e2', cloud: '#ffffff', under: '#b4c3d4', much: 0.42, size: 0.6 },
  grey: { top: '#a3a9ae', low: '#d6d3c8', cloud: '#e4e0d4', under: '#8e949b', much: 0.65, size: 0.7 },
  storm: { top: '#3f4650', low: '#8d8a80', cloud: '#a7a294', under: '#2c3139', much: 0.75, size: 0.9 },
  dawn: { top: '#a8b4d2', low: '#ecd9c6', cloud: '#f3e6dc', under: '#c1b8cf', much: 0.4, size: 0.6 },
  dusk: { top: '#5d6e94', low: '#eeb876', cloud: '#e99c6a', under: '#77658a', much: 0.5, size: 0.7 },
  south: { top: '#7fa9cd', low: '#f0ddb9', much: 0.12, cloud: '#f7ecd8', under: '#d7cdc4', size: 0.7 },
  gold: { top: '#b7a271', low: '#ead9a4', cloud: '#f1e4bb', under: '#a58d60', much: 0.4, size: 0.8 },
  winter: { top: '#b9bfca', low: '#e6dfd6', cloud: '#eae5dd', under: '#a9afbb', much: 0.4, size: 0.9 },
} as const satisfies Record<string, Sky>;

export function sky(e: Easel, at: Sky, horizon: number): void {
  const top = rgb(at.top), low = rgb(at.low), cloud = rgb(at.cloud ?? at.low), under = rgb(at.under ?? at.top), much = at.much ?? 0, size = at.size ?? 0.7, o = e.r() * 7;
  e.lay(0, 0, e.a, horizon + 0.01, () => 1, (x, y) => {
    const t = y / horizon, base = mixed(top, low, t * t * 0.4 + t * 0.6);
    // Clouds lie in rows that close up toward the horizon, bright above and grey below.
    const v = y / (0.35 + 0.65 * (1 - t)), d = drift(x * 0.45 + o, v * 1.1 + o, 0.75 / size), h = drift(x * 0.45 + o, v * 1.1 + o + 0.05, 0.75 / size);
    const w = eased(0.42 - much, 0.95 - much, d + 0.22);
    return mixed(base, mixed(under, cloud, held(0.62 + 2.4 * (d - h) + 0.3 * d)), w * 0.92);
  });
}

/** A ridge from side to side: heights given at even steps, filled down to `foot`. */
export function ridge(e: Easel, heights: readonly number[], foot: number, colour: Rgb, low: Rgb = colour, rough = 0.01): void {
  const n = heights.length - 1, o = e.r() * 5;
  const top = (x: number): number => {
    const t = held(x / e.a) * n, i = Math.min(n - 1, Math.floor(t));
    return (heights[i] ?? foot) + ((heights[i + 1] ?? foot) - (heights[i] ?? foot)) * eased(0, 1, t - i) + rough * drift(x + o, o, 2.4);
  };
  e.lay(0, Math.min(...heights) - 0.03, e.a, foot, (x, y) => held(0.5 + (y - top(x)) / (2 * e.soft)), (x, y) => {
    const c = mixed(colour, low, held((y - top(x)) / Math.max(0.02, foot - top(x))));
    return times(c, 1 + 0.12 * drift(x + o, y * 2 + o, 2));
  });
}

/** Ground in strokes: near ones longer, their colours from the list. */
export function field(e: Easel, y0: number, y1: number, colours: readonly Rgb[], { long = 0.05, wide = 0.014, n = 620, way = 0, by = 0.05 } = {}): void {
  const [first = WHITE, last = first] = [colours[0], colours[colours.length - 1]];
  e.wash(first, last, 0.05, 1.4, y0, y1);
  for (let i = 0; i < n; i += 1) {
    const t = i / n, y = y0 + (y1 - y0) * (0.12 * e.r() + 0.88 * t * t * 0.6 + 0.4 * t * 0.88), near = 0.35 + (y - y0) / Math.max(0.02, 1 - y0);
    e.dab(e.a * e.r(), y, e.near(way, 0.3), long * near * (0.6 + 0.8 * e.r()), wide * near, e.about(e.of(colours), by), 0.8);
  }
}

/** Water from `y0` to `y1` that holds the picture above it upside down, broken in level strokes. */
export function water(e: Easel, y0: number, y1: number, colour: Rgb, { mirror = 0.55, stir = 0.5, sparkle = WHITE, n = 420 } = {}): void {
  e.lay(0, y0, e.a, y1, () => 1, (x, y) => {
    const t = (y - y0) / Math.max(0.02, y1 - y0), up = e.seen(x + 0.02 * stir * drift(x, y * 6, 2) * (1 + 3 * t), y0 - (y - y0) * 0.9 - 0.006);
    return mixed(mixed(up, colour, 1 - mirror * (1 - 0.35 * t)), times(colour, 0.75), 0.35 * t);
  });
  for (let i = 0; i < n * stir; i += 1) {
    const y = y0 + (y1 - y0) * Math.sqrt(e.r()), near = 0.25 + (y - y0) / (y1 - y0), x = e.a * e.r();
    const bright = e.r() < 0.2, c = bright ? sparkle : e.about(e.seen(x + e.near(0, 0.03), y + e.near(0, 0.03 * near)), 0.05);
    e.dab(x, y, e.near(0, 0.06), 0.06 * near, 0.009 * near + 0.003, c, bright ? 0.5 : 0.75);
  }
}

/** A tree in leaf: `w` wide, `h` high from its foot at (x, y). */
export function tree(e: Easel, x: number, y: number, h: number, w: number, leaves: readonly Rgb[], { trunk = rgb('#4a3b2c'), bare = false, n = 150, slim = 0.5 } = {}): void {
  const lean = e.near(0, 0.06) * h;
  e.line([[x, y], [x + lean * 0.4, y - h * 0.4], [x + lean, y - h * 0.8]], [h * 0.055, h * 0.018], trunk);
  for (let i = 0; i < (bare ? 9 : 4); i += 1) {
    const t = 0.35 + 0.55 * e.r(), s = e.r() < 0.5 ? -1 : 1, bx = x + lean * t, by = y - h * 0.8 * t;
    e.line([[bx, by], [bx + s * w * 0.22, by - h * 0.12], [bx + s * w * (0.3 + 0.18 * e.r()), by - h * 0.26]], [h * 0.02, h * 0.007], trunk, 0.9);
  }
  if (bare) return;
  const lobes = Array.from({ length: 7 }, (_, i): readonly [number, number, number] => {
    const a = (i * 2.4), r = 0.62 * Math.sqrt(i / 7);
    return [x + lean + Math.cos(a) * r * w * 0.5, y - h * (0.66 + 0.2 * slim * Math.sin(a) * (r / 0.6)) + 0.1 * h * e.near(0, 1) * slim, (0.2 + 0.12 * e.r()) * w];
  });
  const [dark = WHITE, mid = dark, light = mid] = leaves;
  for (const [lx, ly, r] of lobes) e.oval(lx, ly, r, r * (0.55 + 0.6 * slim) * (h / Math.max(w, 0.01)) ** 0.35, dark, 0.92, 0, 0.35);
  for (let i = 0; i < n; i += 1) {
    const [lx, ly, r] = e.of(lobes), a = e.r() * 6.28, q = Math.sqrt(e.r()), ox = Math.cos(a) * q, oy = Math.sin(a) * q;
    const lit = held(0.5 - 0.42 * ox - 0.55 * oy + e.near(0, 0.25));
    e.dab(lx + ox * r * 1.12, ly + oy * r * (0.6 + 0.6 * slim) * 1.1, e.near(-0.6, 0.9), 0.05 * w + 0.012, 0.022 * w + 0.007, e.about(lit < 0.4 ? dark : lit < 0.7 ? mid : light, 0.05), 0.85);
  }
}

/** A far wood along a line. */
export function wood(e: Easel, y: number, h: number, colours: readonly Rgb[], x0 = 0, x1 = e.a): void {
  const n = Math.ceil((x1 - x0) / (h * 0.7));
  for (let i = 0; i <= n; i += 1) {
    const x = x0 + ((x1 - x0) * (i + e.near(0, 0.3))) / n, t = h * (0.7 + 0.5 * e.r()), c = e.of(colours);
    e.oval(x, y - t * 0.45, h * 0.55, t * 0.55, c, 0.9, 0, 0.3);
    for (let k = 0; k < 12; k += 1) e.dab(x + e.near(0, h * 0.45), y - t * (0.2 + 0.75 * e.r()), e.near(-0.8, 0.6), h * 0.2, h * 0.08, e.about(c, 0.07), 0.7);
  }
}

/** A house by its left foot. */
export function house(e: Easel, x: number, y: number, w: number, h: number, wall: Rgb, roof: Rgb, windows = 2, peak = 0.45): void {
  e.shape([[x, y], [x, y - h], [x + w, y - h], [x + w, y]], (u) => times(wall, u > x + w * 0.68 ? 0.8 : 1.02));
  e.shape([[x - 0.06 * w, y - h], [x + 0.14 * w, y - h - peak * h], [x + 0.86 * w, y - h - peak * h], [x + 1.06 * w, y - h]], roof);
  for (let i = 0; i < windows; i += 1) e.lay(x + (w * (i + 0.36)) / windows, y - h * 0.72, x + (w * (i + 0.62)) / windows, y - h * 0.38, () => 1, times(wall, 0.42), 0.85);
}

/** A far walker, a few strokes: `h` high, feet at (x, y). */
export function walker(e: Easel, x: number, y: number, h: number, coat: Rgb, hat: Rgb = times(coat, 0.6), gown = false): void {
  e.line([[x, y], [x, y - h * 0.5]], gown ? [h * 0.42, h * 0.16] : [h * 0.2, h * 0.24], gown ? coat : times(coat, 0.6));
  e.line([[x, y - h * 0.42], [x, y - h * 0.76]], [h * 0.24, h * 0.27], coat);
  e.oval(x, y - h * 0.88, h * 0.075, h * 0.095, rgb('#d9a884'));
  e.dab(x, y - h * 0.955, 0, h * 0.24, h * 0.07, hat);
}

export function sail(e: Easel, x: number, y: number, h: number, cloth: Rgb, hull: Rgb): void {
  e.shape([[x, y - 0.04 * h], [x, y - h], [x + 0.42 * h, y - 0.1 * h]], cloth);
  e.shape([[x - 0.02 * h, y - 0.06 * h], [x - 0.02 * h, y - 0.86 * h], [x - 0.24 * h, y - 0.08 * h]], times(cloth, 0.86));
  e.dab(x + 0.06 * h, y, 0, 0.62 * h, 0.09 * h, hull);
}

/** A flag on its pole, in bands of colour. */
export function flag(e: Easel, x: number, foot: number, h: number, bands: readonly Rgb[], way = 1, size = 0.22, level = false): void {
  e.line([[x, foot], [x, foot - h]], [0.008, 0.005], rgb('#cfc3a8'));
  const w = size * h;
  bands.forEach((c, i) => {
    const t = i / bands.length, u = (i + 1) / bands.length, dip = (v: number): number => 0.03 * h * Math.sin(v * 5 + x * 9);
    if (level) e.shape([[x, foot - h * 0.98 + t * w * 0.62], [x + way * w, foot - h * 0.98 + t * w * 0.62 + dip(1)], [x + way * w, foot - h * 0.98 + u * w * 0.62 + dip(1)], [x, foot - h * 0.98 + u * w * 0.62]], c);
    else e.shape([[x + way * w * t, foot - h * 0.98 + dip(t)], [x + way * w * u, foot - h * 0.98 + dip(u)], [x + way * w * u, foot - h * 0.98 + dip(u) + w * 0.62], [x + way * w * t, foot - h * 0.98 + dip(t) + w * 0.62]], c);
  });
}

const greens = (...hex: string[]): Rgb[] => hex.map(rgb);
export const LEAVES = {
  summer: greens('#2f4a2a', '#5c7d38', '#a3b354'), deep: greens('#1f3223', '#3a5633', '#71884a'), spring: greens('#5d7f45', '#92ab5b', '#d3d790'), autumn: greens('#6a3f22', '#b26b2b', '#e0a344'),
  blossom: greens('#8f8d8c', '#e7dcd6', '#fdf6ee'), blue: greens('#46587a', '#6d85a5', '#a7bccb'), cypress: greens('#1b2a22', '#2c4232', '#4b6245'), olive: greens('#5a5f43', '#878a62', '#b9b98e'),
};
export const GRASS = greens('#6f8a40', '#8ca34d', '#a9b862', '#4f6b34');

/** Three Italian landscape studies. Paint the shore before its reflection, the castle on its hill, and the stone arch against the river beneath it. */
export function waterfront(e: Easel): void {
  const a = e.a, dark = rgb('#453939'), sand = rgb('#ceaa76');
  sky(e, SKIES.south, 0.6);
  ridge(e, [0.4, 0.42, 0.5, 0.46, 0.41, 0.51, 0.53], 0.61, rgb('#9298ac'), rgb('#d5bda8'));
  ridge(e, [0.35, 0.41, 0.49, 0.53, 0.56, 0.62, 0.63, 0.62], 0.65, rgb('#727955'), rgb('#665345'));
  for (const [x, w, h] of [[0.23, 0.19, 0.18], [0.38, 0.31, 0.31], [0.67, 0.11, 0.24]] as const) {
    house(e, a * x, 0.62, a * w, h, sand, rgb('#9b6747'), Math.ceil(15 * w), 0.06);
    for (let u = x + 0.032; u < x + w; u += 0.063) {
      e.oval(a * u, 0.56, a * 0.022, 0.035, dark);
      e.lay(a * (u - 0.022), 0.56, a * (u + 0.022), 0.63, () => 1, dark);
    }
    e.line([[a * x, 0.51], [a * (x + w), 0.51]], 0.01, rgb('#f2d598'));
  }
  tree(e, a * 0.19, 0.58, 0.4, 0.2, LEAVES.olive);
  water(e, 0.61, 1, rgb('#597e8b'), { mirror: 0.66 });
  e.shape([[0, 1], [0, 0.68], [a * 0.1, 0.79], [a * 0.39, 0.96], [a * 0.48, 1]], rgb('#a48a62'));
  e.shape([[a * 0.57, 0.8], [a * 0.83, 0.79], [a * 0.77, 0.83], [a * 0.6, 0.83]], dark);
  walker(e, a * 0.68, 0.8, 0.087, rgb('#9e4834'));
}

export function hillFort(e: Easel): void {
  const a = e.a;
  sky(e, SKIES.south, 0.55);
  ridge(e, [0.42, 0.39, 0.34, 0.27, 0.27, 0.44, 0.41], 0.59, rgb('#808177'), rgb('#ac9472'));
  e.shape([[a * 0.38, 0.31], [a * 0.416, 0.225], [a * 0.662, 0.214], [a * 0.7, 0.31]], rgb('#c7a270'));
  house(e, a * 0.456, 0.248, a * 0.138, 0.066, rgb('#cfb78f'), rgb('#995d3c'), 4, 0.25);
  for (let i = 0; i < 12; i += 1) e.dab(a * (0.419 + 0.021 * i), 0.266, 0, 0.014, 0.009, rgb('#715744'));
  for (let i = 0; i < 20; i += 1) {
    const x = (0.11 + 0.41 * i) % 1, y = 0.39 + i * 0.01;
    house(e, a * x, y, a * 0.09, 0.058 + e.r() * 0.037, e.about(rgb('#c5b188')), rgb('#996849'), 3, 0.32);
  }
  field(e, 0.57, 1, greens('#b7a072', '#918155', '#a58d53'));
  tree(e, a * 0.17, 0.79, 0.51, 0.31, LEAVES.olive);
  for (const x of [0.71, 0.77]) walker(e, a * x, 0.73, 0.12, rgb('#553736'));
}

export function bridge(e: Easel): void {
  const a = e.a;
  land(e, { sky: 'south', horizon: 0.43, trees: 'deep', many: 4, ground: ['#8a7f4f', '#6f6a3f', '#4f4d2e'] });
  e.shape([[a * 0.38, 0.55], [a * 0.57, 0.55], [a * 0.92, 1], [a * 0.18, 1]], rgb('#768782'));
  e.dabs(82, () => { const t = e.r(); return [a * (0.48 + 0.06 * t + (0.1 + 0.44 * t) * (e.r() - 0.5)), 0.61 + 0.39 * t]; }, () => e.about(rgb('#afaf97')), 0.057, 0.009, 0, 0.6);
  e.lay(a * 0.32, 0.536, a * 0.66, 0.742, (_x, y) => 1 - eased(0.64, 0.742, y), rgb('#333631'), 0.82);
  for (let i = 0; i < 45; i += 1) {
    const x = e.r() - 0.5, y = 0.68 + e.r() * 0.18;
    e.dab(a * (0.487 + 0.31 * x), y, 0, 0.047, 0.008, rgb(Math.abs(x) > 0.39 ? '#c4ac82' : '#5b6b69'), 0.62);
  }
  const arch = Array.from({ length: 17 }, (_, i): V2 => {
    const angle = Math.PI * i / 16;
    return [a * (0.49 + 0.151 * Math.cos(angle)), 0.69 - 0.14 * Math.sin(angle)];
  });
  const road: V2[] = [[a * 0.18, 0.58], [a * 0.49, 0.461], [a * 0.8, 0.56]];
  e.shape([...road, [a * 0.8, 0.67], ...arch, [a * 0.18, 0.661]], rgb('#b0946b'));
  e.line(arch, 0.024, rgb('#dbc099'));
  e.line(road, 0.021, rgb('#e0ca9e'));
  walker(e, a * 0.45, 0.468, 0.09, rgb('#89382a'));
  for (const x of [0.22, 0.8]) tree(e, a * x, 0.77, 0.22, 0.23, LEAVES.deep, { n: 45 });
}

/** Any view of land by a few numbers: how far up the horizon lies, what stands on it, and what is before. */
export interface View {
  readonly sky?: keyof typeof SKIES;
  readonly horizon?: number;
  readonly hills?: string;
  readonly ground?: readonly string[];
  readonly water?: string;
  readonly trees?: keyof typeof LEAVES;
  readonly many?: number;
  readonly houses?: number;
  readonly people?: number;
  readonly flowers?: readonly string[];
  readonly snow?: boolean;
}
export function land(e: Easel, v: View): void {
  const h = v.horizon ?? 0.5, leaves = LEAVES[v.trees ?? 'summer'], far = mixed(rgb(SKIES[v.sky ?? 'fair'].low), rgb(v.hills ?? '#6f83a0'), 0.62);
  sky(e, SKIES[v.sky ?? 'fair'], h + 0.02);
  ridge(e, Array.from({ length: 6 }, () => h - 0.03 - 0.13 * e.r()), h + 0.04, far, mixed(far, WHITE, 0.2));
  wood(e, h + 0.03, 0.07, [mixed(leaves[0] ?? WHITE, far, 0.45), mixed(leaves[1] ?? WHITE, far, 0.4)]);
  const town = e.a * (0.25 + 0.5 * e.r());
  for (let i = 0; i < (v.houses ?? 0); i += 1) house(e, town + (i - (v.houses ?? 0) / 2) * 0.09 + e.near(0, 0.02), h + 0.04 + 0.02 * e.r(), 0.075, 0.05, e.about(rgb('#ddd0b4')), e.about(rgb(e.r() < 0.5 ? '#a4573b' : '#6e6a70')));
  const ground = (v.ground ?? ['#a9b862', '#8ca34d', '#6f8a40', '#4f6b34']).map(rgb);
  if (v.water !== undefined) {
    const shore = h + 0.05 + 0.27 * (1 - h);
    water(e, h + 0.035, 1, rgb(v.water));
    e.shape([[0, shore + 0.3], [e.a * 0.3, shore + 0.34], [e.a * 0.62, 1.02], [0, 1.02]], (x, y) => times(ground[1] ?? WHITE, 0.9 + 0.3 * drift(x, y, 3)));
    e.dabs(130, () => { const x = e.a * 0.6 * e.r(), y = shore + 0.32 + (0.68 - shore) * e.r(); return y > shore + 0.3 + 0.9 * x ** 2 ? [x, y] : null; }, () => e.about(e.of(ground)), 0.05, 0.014, -1.1);
  } else field(e, h + 0.03, 1, ground);
  if (v.flowers) {
    const c = v.flowers.map(rgb);
    e.dabs(260, () => { const t = e.r() ** 0.7; return [e.a * e.r(), h + 0.12 + (0.88 - h) * t]; }, () => e.about(e.of(c), 0.05), 0.02, 0.016, 0, 0.95);
  }
  const n = v.many ?? 2;
  for (let i = 0; i < n; i += 1) {
    const side = i % 2 === 0 ? 0.12 : 0.86, near = 0.55 + 0.45 * e.r(), x = e.a * (side + e.near(0, 0.11)), t = h * near * 1.05;
    e.oval(x + 0.05, h + 0.1 + 0.3 * near * (1 - h) + 0.004, t * 0.36, 0.018, times(ground[ground.length - 1] ?? WHITE, 0.6), 0.6, 0, 0.6);
    tree(e, x, h + 0.1 + 0.3 * near * (1 - h), t + 0.06, t * 0.72, leaves, { bare: v.snow === true });
  }
  for (let i = 0; i < (v.people ?? 0); i += 1) {
    const y = h + 0.12 + 0.3 * e.r() * (1 - h), s = 0.05 + 0.32 * (y - h);
    walker(e, e.a * (0.25 + 0.55 * e.r()), y, s, e.about(e.of(['#ece4d4', '#39445e', '#8f3a2e', '#4a4038'].map(rgb))), undefined, e.r() < 0.5);
  }
}

/** Snow on the ground: blue in the shade, warm in the sun. */
export const SNOW = ['#dfe3ec', '#f4efe6', '#c3cbdd', '#e9e4dc'];

/** Water lilies: a pond from edge to edge, sky and willows in it, pads in level drifts, flowers on them. */
export function lilies(e: Easel, tones: readonly string[], pads: readonly string[], flowers: readonly string[], n = 9, first = 0.12): void {
  const [a = WHITE, b = a, c = b] = tones.map(rgb), p = pads.map(rgb), o = e.r() * 9;
  const willow = rgb('#32575a'), sun = rgb('#d7dbad'), shadow = rgb('#273658'), sky = rgb('#b3cfe1');
  // The broken reflections run down the canvas. A light passage bends between two masses of willow.
  e.ground((x, y) => {
    const wind = drift(x * 0.32 + o, y * 1.9, 1.4), u = x / e.a + 0.043 * wind + 0.052 * Math.sin(y * 7);
    const side = Math.abs(u - 0.53 - y * 0.08), curtain = drift(u * 2.6 + o, y * 0.43 + o, 1.1);
    const base = mixed(mixed(a, b, held(0.33 + 0.88 * curtain)), c, held(0.18 + 0.9 * drift(u - o, y * 0.66, 0.7)));
    const leaves = held((side - 0.25) * 2.6 + 0.64 * curtain + 0.23 - 0.39 * y);
    const bright = held(0.42 - 1.55 * side + 0.4 * wind);
    return mixed(mixed(base, sky, bright), willow, leaves * 0.85);
  });
  e.dabs(690, e.in(0, 0, e.a, 1), (x, y) => e.about(e.seen(x, y), 0.13), 0.092, 0.021, (x) => 1.45 + 0.22 * Math.sin(x * 19), 0.66);
  // Short level ripples pick up the colours from either side of the reflected branches.
  for (let i = 0; i < 740; i += 1) {
    const x = e.a * e.r(), y = e.r(), at = e.seen(e.near(x, 0.056), y), k = 0.65 + y * 0.6;
    e.dab(x, y, e.near(0, 0.14), e.near(0.06, 0.037) * k, e.near(0.013, 0.005), e.about(at, 0.14), 0.57);
  }
  // Neighbouring pads run together in rafts, with short violet shadows, a yellow-green rim and a few flowers.
  for (let i = 0; i < n; i += 1) {
    const y = first + (0.93 - first) * ((i + 0.72 * e.r()) / n), near = 0.45 + 0.65 * y;
    const x = e.a * ((0.37 * i + 0.15 * e.r() + 0.12) % 1), w = (0.15 + 0.21 * e.r()) * near;
    const sweep = (q: number): number => 0.04 * near * Math.sin(3 * q + i * 3.5);
    for (let k = 0; k < 34 * near + 9; k += 1) {
      const q = e.near(0, 1), px = x + q * w, py = y + sweep(q) + e.near(0, 0.048 * near) * (1.1 - q * q * 0.75);
      const r = e.near(0.042, 0.021) * near, green = e.about(e.of(p), 0.09);
      e.dab(px, py + 0.015 * near, e.near(0, 0.11), r * 2.9, r * 0.66, shadow, 0.48);
      e.oval(px, py, r, 0.39 * r, green, 0.87, e.near(0, 0.19));
      e.dab(px - 0.18 * r, py - 0.21 * r, e.near(0, 0.16), r * 1.4, r * 0.26, mixed(sun, green, e.r() * 0.8), 0.84);
    }
    const blooms = 1 + Math.floor(4 * e.r());
    for (let k = 0; k < blooms; k += 1) {
      const q = e.near(0, 0.78), px = x + q * w, py = y + sweep(q) - 0.013 * near, f = rgb(e.of(flowers));
      const r = e.near(0.033, 0.014) * near;
      e.dab(px + r * 0.3, py + r * 0.79, 0.14, 2 * r, r * 0.6, mixed(f, shadow, 0.5), 0.67);
      for (let j = 0; j < 5; j += 1) {
        const t = (j - 2) / 2;
        e.dab(px + r * t * 0.73, py - 0.34 * r * (1 - t * t), -1.57 + t, r * 1.16, r * 0.5, e.about(f, 0.11), 0.95);
      }
      e.dab(px, py, 0.04, 0.72 * r, 0.45 * r, sun);
    }
  }
}

/** Flowers in a vase on a table. */
export function bouquet(e: Easel, back: readonly [string, string], cloth: string, vase: string, blooms: readonly string[], { leaf = '#5c7a3c', size = 0.055, many = 26, spread = 0.36 } = {}): void {
  const cx = e.a / 2, table = 0.76;
  e.wash(rgb(back[0]), rgb(back[1]), 0.09, 0.8);
  e.brush(260, 0.08, 0.03, 0.05, 0.6);
  e.lay(0, table, e.a, 1, () => 1, (x, y) => times(rgb(cloth), 1.05 - 0.4 * (y - table) + 0.22 * drift(x, y, 2.2)));
  e.dabs(120, e.in(0, table, e.a, 1), () => e.about(rgb(cloth), 0.08), 0.07, 0.02, -0.2);
  e.oval(cx + 0.07, table + 0.115, 0.17, 0.03, times(rgb(cloth), 0.5), 0.6, 0, 0.7);
  const v = rgb(vase);
  e.model([{ a: [cx, table + 0.05], ra: 0.085, colour: v, shine: 0.5 }, { a: [cx, table], b: [cx, table - 0.12], ra: 0.075, rb: 0.05, z: 0.01, colour: v, shine: 0.5 }]);
  const place = (): V2 => {
    const t = e.r() * 6.28, q = Math.sqrt(e.r());
    return [cx + Math.cos(t) * q * spread * Math.min(1, e.a * 1.15), 0.39 + Math.sin(t) * q * spread * 0.88];
  };
  e.dabs(190, place, () => e.about(e.of([rgb(leaf), times(rgb(leaf), 0.6), times(rgb(leaf), 1.25)]), 0.05), 0.07, 0.022, (x, y) => Math.atan2(y - 0.6, x - cx));
  const heads = Array.from({ length: many }, place).sort((p, q) => Math.abs(q[0] - cx) - Math.abs(p[0] - cx));
  for (const [x, y] of heads) {
    const c = rgb(e.of(blooms)), r = size * (0.75 + 0.5 * e.r());
    e.oval(x + 0.008, y + 0.01, r, r * 0.9, times(c, 0.55), 0.7);
    for (let k = 0; k < 13; k += 1) {
      const t = (k / 13) * 6.28;
      e.dab(x + Math.cos(t) * r * 0.62, y + Math.sin(t) * r * 0.55, t, r * 0.95, r * 0.36, e.about(times(c, Math.sin(t) < 0.2 ? 1.06 : 0.82), 0.06), 0.95);
    }
    e.oval(x, y, r * 0.33, r * 0.3, e.about(times(c, 0.6), 0.05));
  }
}
