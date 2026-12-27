/** Four views by Claude Monet in 818 and 819. The colours, strokes and placement within each canvas are estimates. */
import { drift, eased, held, mixed, rgb, SIDE, times } from './easel.js';
import type { Easel, Rgb, V2 } from './easel.js';
import { house, sky, walker } from './scenes.js';

const c = rgb;
const spray = c('#f6f4dc'), mist = c('#abc6bd');

/** A broken crest. Long streaks run with the wave, with dots of white thrown over its edge. */
function breaker(e: Easel, x: number, y: number, w: number, h: number, tilt: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const t = e.near(0, 1), middle = 1 - t * t, dx = t * w;
    const rise = 0.8 + 0.8 * drift(x + dx, y, 1.9) + 0.25 * drift(x + dx, y, 4.2);
    const edge = y + tilt * dx - h * middle * rise;
    const scatter = e.r() < 0.35;
    const up = (scatter ? e.near(0.21, 0.68) : -(e.r() ** 2) * 0.79) * h;
    const tone = e.r() < 0.44 + up ? spray : mist;
    e.dab(x + dx, edge - up, e.near(tilt + 2 * t * h / w, 0.56), scatter ? 0.013 : e.near(0.041, 0.029),
      scatter ? 0.006 : e.near(0.012, 0.006), e.about(tone, 0.06), 0.25 + 0.75 * middle);
  }
}

/** The Green Wave, 29.100.111. Fishing boats heeling in opposite directions, with the horizon almost at the top. */
export function greenWave(e: Easel): void {
  const horizon = 0.195;
  sky(e, { top: '#858e92', low: '#cabfa4', cloud: '#c2c6b8', under: '#77838c', much: 0.66 }, horizon);
  const dark = c('#0c1e24'), bottle = c('#204638'), glass = c('#7e9f67'), far = c('#596e70');
  const swell = (x: number, y: number): number => y + 0.085 * Math.sin(x * 4.4 + y * 3.6) + 0.033 * drift(x, y, 1.15);
  e.lay(0, horizon, e.a, 1, () => 1, (x, y) => {
    const t = swell(x, y), depth = eased(horizon, 0.51, y);
    const colour = mixed(dark, bottle, held(0.53 + 0.38 * Math.sin(27 * t) + drift(x, y * 2, 1.8)));
    return mixed(far, mixed(colour, glass, 0.71 * eased(0.48, 0.65, t) * eased(0.78, 0.62, t)), 0.45 + 0.55 * depth);
  });
  for (let i = 0; i < 1280; i++) {
    const x = e.a * e.r(), y = horizon + (1 - horizon) * e.r(), t = swell(x, y);
    const way = -0.35 * Math.cos(x * 4.4 + y * 3.6);
    const scud = mixed(e.seen(x, y), e.of([bottle, dark, glass, far]), e.near(0.35, 0.27));
    e.dab(x, y, e.near(way, 0.16), (0.08 + y * 0.1) * e.r(), 0.008 + y * 0.012, e.about(scud, 0.075 + 0.025 * Math.sin(27 * t)), 0.85);
  }

  // The glassy lip of the swell gives way to a dark trough.
  for (let i = 0; i < 320; i++) {
    const x = e.near(0.58, 0.62), t = e.r(), y = 0.806 - 0.307 * x + 0.22 * t;
    const paint = mixed(c('#a4b975'), dark, eased(0.15, 0.84, t));
    e.dab(x, y, e.near(-0.5, 0.24), e.near(0.11, 0.07), 0.019, e.about(paint, 0.061), 0.36);
  }
  // The pale silhouette on the horizon gives the nearer sails their scale.
  const haze = c('#696f6c');
  e.line([[0.112, 0.188], [0.19, 0.196], [0.267, 0.184]], 0.014, haze);
  for (const [x, h] of [[0.15, 0.09], [0.196, 0.137], [0.232, 0.087]] as const) {
    e.line([[x, horizon], [x - 0.012, horizon - h]], 0.005, haze);
    for (const t of [0.35, 0.59, 0.8]) e.dab(x - 0.007, horizon - t * h, -0.06, 0.044 - t * 0.017, 0.01, haze, 0.62);
  }
  const oak = c('#292525');
  const boat = (x: number, y: number, size: number, side: number, sail: Rgb): void => {
    const p = (u: number, v: number): V2 => [x + side * size * u, y + size * v];
    e.shape([p(-0.31, -0.96), p(0.115, -0.76), p(0.275, -0.47), p(0.32, -0.23), p(-0.036, -0.11)],
      (a, b) => times(sail, 1 + 0.17 * drift(a, b, 2) - 0.31 * held((b - y) / size + 0.68)));
    for (const u of [0.1, 0.24, 0.35]) {
      e.line([p(u - 0.31, u * 0.47 - 0.96), p(u * 0.91 - 0.11, -0.49), p(u * 0.84 - 0.031, -0.12 - u * 0.29)],
        0.008, times(sail, 1.4), 0.41);
    }
    if (side === 1) e.shape([p(-0.31, -0.91), p(-0.135, -0.36), p(-0.47, -0.14)], times(sail, 0.75));
    e.line([p(-0.47, -0.12), p(-0.345, -1.05), p(0.42, -0.11)], 0.005, oak, 0.87);
    e.line([p(-0.345, -1.05), p(-0.002, -0.01)], 0.01, oak);
    e.line([p(-0.31, -0.96), p(0.11, -0.765)], 0.009, oak);
    e.line([p(-0.29, -0.91), p(-0.04, -0.16)], 0.012, c('#b7a48b'), 0.7);
    e.line([p(-0.44, -0.08), p(-0.04, -0.095), p(0.36, -0.19)], 0.018, c('#784837'));
    e.shape([p(-0.5, -0.1), p(-0.16, -0.06), p(0.35, -0.18), p(0.27, -0.054), p(-0.1, 0.03), p(-0.36, 0.015)], oak);
    e.dab(...p(-0.24, -0.134), 1, 0.14 * size, 0.085 * size, oak);
    e.oval(...p(-0.28, -0.21), size * 0.027, size * 0.033, oak);
    e.dab(...p(-0.259, -0.157), 0.68, 0.08 * size, 0.025 * size, c('#a05732'));
    e.line([p(-0.41, -0.037), p(-0.068, 0.014), p(0.26, -0.076)], 0.008, c('#775441'), 0.65);
    breaker(e, x - side * size * 0.26, y + 0.015, size * 0.34, size * 0.057, 0.09, 54);
  };
  boat(1.087, 0.346, 0.189, -1, c('#655c55'));
  boat(0.625, 0.565, 0.444, 1, c('#948775'));
  for (const [x, y, w, h, tilt] of [[0.12, 0.44, 0.181, 0.031, -0.16], [1.142, 0.5, 0.3, 0.029, -0.25],
    [0.276, 0.723, 0.411, 0.063, -0.34], [0.877, 0.583, 0.194, 0.05, -0.13], [0.335, 0.962, 0.29, 0.034, -0.25],
    [1.067, 0.842, 0.32, 0.063, -0.19], [1.189, 0.642, 0.124, 0.02, -0.11]] as const) {
    breaker(e, x, y, w, h, tilt, Math.round(370 * w));
  }
  e.brush(750, 0.055, 0.015, 0.048, 0.7);
}

/** The Parc Monceau, 59.142. Through the green canopy to the path, seated party and pale Paris façades beyond. */
export function monceau(e: Easel): void {
  const a = e.a, leaf = c('#68903e'), lime = c('#bbcd56'), fresh = c('#93b641'), green = c('#37634b');
  const shade = c('#344651'), deep = c('#213f37'), white = c('#fff3d3'), straw = c('#edce8b');
  const road = c('#efcf9b'), lilac = c('#928da1'), ivy = c('#527d42');
  sky(e, { top: '#98c2e2', low: '#f6ecd5', much: 0.35, cloud: '#fff9e6' }, 0.48);
  house(e, a * 0.21, 0.5, 0.35, 0.23, c('#f1dbb5'), c('#858398'), 6, 0.19);
  house(e, a * 0.44, 0.51, 0.14, 0.28, c('#f5e5c6'), c('#9e9fad'), 3, 0.16);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 7; i++) {
    const x = a * (0.244 + 0.06 * i);
    e.dab(x, 0.29 + 0.063 * j, 1.58, 0.04, 0.014, e.of([lilac, shade]), 0.68);
  }
  e.wash(c('#86a953'), lime, 0.1, 1.65, 0.42);
  // A turn in the path, with streaks of sun through the branches crossing the cool foreground.
  const path: V2[] = [[0.17, 0.44], [0.325, 0.5], [0.263, 0.576], [0.113, 0.693], [0.165, 0.79],
    [0.27, 0.888], [0.41, 1.04], [a + 0.04, 1.04], [a, 0.635], [0.477, 0.529], [0.373, 0.45]];
  e.shape(path, (x, y) => {
    const band = Math.sin(y * 25 - x * 6 + 2.8 * drift(x, y, 1.3));
    return mixed(road, lilac, held(0.11 + 0.5 * (y - 0.47) + 0.42 * band + 0.44 * drift(x, y, 2.3)));
  });
  e.dabs(620, e.in(0, 0.47, a, 1), (x, y) => e.about(e.seen(x, y), 0.087), 0.04, 0.013, -0.14);
  e.dabs(350, () => { const y = e.near(0.862, 0.177); return [e.r() * (y - 0.6) * 0.95, y]; },
    () => e.about(e.of([leaf, fresh, lime, c('#dedb73')]), 0.065), 0.031, 0.011, -0.66);
  for (const [x, y] of [[0.34, 0.51], [0.394, 0.54], [0.43, 0.55], [0.46, 0.555], [0.42, 0.616]] as const) {
    const h = 0.045 + (y - 0.5) * 0.44;
    walker(e, a * x, y, h, e.of([shade, lilac, white]), straw, x !== 0.43);
  }

  // Branches first, then patches of leaves that alternately let the house through and close over it.
  for (const [x, y, bend, wide] of [[0.28, 0.48, -0.03, 0.014], [0.68, 0.54, 0.036, 0.024],
    [0.09, 0.66, 0.06, 0.047], [0.847, 0.63, 0.046, 0.053], [0.984, 0.78, -0.013, 0.075]] as const) {
    const base = a * x, fork = base + bend;
    e.line([[base, y], [fork, y - 0.28], [base + 2 * bend, -0.06]], [wide, wide * 0.48], c('#423b3e'));
    e.line([[base - wide * 0.28, y], [fork - wide * 0.38, y - 0.27]], wide * 0.18, c('#a88764'));
    for (const s of [-1, 1]) e.line([[fork, y - 0.24], [fork + 0.11 * s, y - 0.41], [fork + 0.26 * s, y - 0.49]], [wide * 0.45, 0.006], deep);
  }
  const crown = (x: number, y: number, w: number, h: number, sun: boolean): void => {
    const colours = sun ? [leaf, lime, fresh, c('#cbd65c'), ivy] : [green, deep, c('#293f46'), ivy, c('#486142')];
    e.oval(x, y, w * 0.86, h * 0.81, sun ? leaf : deep, 0.83, 0, 0.48);
    e.dabs(Math.round(12000 * w * h), () => {
      const t = e.r() * 6.28, r = Math.sqrt(e.r());
      return [x + w * r * Math.cos(t), y + h * r * Math.sin(t)];
    }, () => e.about(e.of(colours), 0.055), 0.029, 0.014, () => e.near(0.8, 1.5));
  };
  for (const [x, y, w, h] of [[0.05, 0.447, 0.2, 0.1], [0.57, 0.435, 0.14, 0.073], [0.664, 0.325, 0.225, 0.136],
    [0.614, 0.105, 0.24, 0.159], [0.431, 0.018, 0.18, 0.11], [0.115, 0.203, 0.191, 0.19], [0, 0.082, 0.29, 0.17]] as const) {
    crown(x, y, w, h, false);
    for (let j = 0; j < 4; j++) crown(x + e.near(0, 0.78 * w), y + e.near(0, 0.75 * h), w * 0.38, h * 0.42, true);
  }
  e.dabs(88, e.in(0.045, 0.45, 0.21, 0.546), () => e.of([c('#df7658'), white, lime, fresh]), 0.015, 0.008, 0.45);

  // Cast the shadow of the canopy across the path, with flecks of light breaking up its edge.
  const pool = c('#686782'), sun = c('#f9e4ac');
  e.lay(0, 0.58, a, 1, (x, y) => {
    const v = y + 0.33 * x, fall = 0.08 * drift(x, v, 2.2) + 0.04 * drift(x, v, 5.8);
    return 0.76 * eased(0.905, 0.984, v + fall) + 0.43 * eased(0.077, 0.01, Math.abs(v + fall - 0.693));
  }, (x, y) => x < (y - 0.61) * 0.9 ? green : pool);
  for (const [x, y, w, h, lit] of [[0.637, 0.808, 0.106, 0.038, true], [0.5, 0.944, 0.123, 0.042, true],
    [0.363, 0.789, 0.197, 0.065, true], [0.655, 0.906, 0.129, 0.045, false], [0.18, 0.71, 0.095, 0.033, false]] as const) {
    e.dabs(90, () => {
      const dx = e.near(0, w);
      return [x + dx, y - 0.29 * dx + e.near(0, h) * (1 - (dx / w) ** 2)];
    }, () => e.about(lit ? e.of([sun, straw, white, road]) : e.of([lilac, pool, c('#787e94')]), 0.073), 0.046, 0.014, -0.21, 0.68);
  }
  e.dabs(180, () => { const y = e.near(0.864, 0.146); return [e.near(0.51, 0.49) * (y - 0.622) * 0.85, y]; },
    () => e.about(e.of([fresh, lime, c('#dedc6c'), ivy, leaf]), 0.056), 0.038, 0.012, -0.64);
  e.dabs(78, e.in(0.075, 0.23, 0.161, 0.57), () => e.of([green, deep, ivy]), 0.035, 0.014, -0.52);
  e.dabs(85, e.in(0.565, 0.32, a, 0.49), () => e.of([shade, deep, ivy]), 0.038, 0.02, 0.22);

  const parasol = (x: number, y: number, r: number, cloth: Rgb): void => {
    e.line([[x, y], [x + 0.017, y + 0.08]], 0.005, shade);
    e.oval(x, y, r, r * 0.47, cloth, 1, -0.23);
    e.dab(x + r * 0.15, y + r * 0.21, -0.27, r * 1.62, r * 0.33, times(cloth, 0.69));
    e.dab(x - r * 0.24, y - r * 0.22, -0.33, r * 1.1, 0.009, white, 0.78);
  };
  e.dab(0.216, 0.669, -0.19, 0.138, 0.026, pool, 0.59);
  walker(e, 0.252, 0.641, 0.124, c('#c87e66'), white, true);
  e.line([[0.25, 0.533], [0.236, 0.588], [0.225, 0.65]], [0.012, 0.021], c('#eec294'));
  parasol(0.23, 0.512, 0.047, c('#cf5537'));
  e.line([[0.455, 0.654], [0.702, 0.61]], 0.018, shade);
  e.dab(0.542, 0.7, -0.21, 0.382, 0.052, pool, 0.77);
  for (const [x, y, dress] of [[0.63, 0.653, lilac], [0.572, 0.676, white], [0.51, 0.692, c('#c4d7d4')], [0.457, 0.718, c('#f3d3a5')]] as const) {
    e.line([[x - 0.017, y], [x + 0.008, y - 0.063], [x + 0.041, y - 0.073], [x + 0.045, y - 0.134]], 0.009, deep);
    e.dab(x - 0.058, y + 0.011, -0.14, 0.047, 0.014, deep);
    e.line([[x + 0.019, y - 0.132], [x + 0.014, y - 0.06], [x - 0.025, y - 0.056], [x - 0.05, y]], [0.031, 0.053], dress);
    e.dab(x - 0.023, y - 0.029, -0.94, 0.064, 0.011, lilac);
    e.line([[x, y - 0.113], [x - 0.015, y - 0.084], [x - 0.04, y - 0.09]], 0.011, straw);
    e.oval(x + 0.012, y - 0.144, 0.013, 0.018, c('#916153'));
    e.dab(x + 0.006, y - 0.145, -1.6, 0.024, 0.012, c('#e5a673'));
    e.dab(x + 0.012, y - 0.164, -0.1, 0.05, 0.015, e.of([white, straw, shade]));
    e.dab(x + 0.014, y - 0.17, -0.1, 0.021, 0.014, c('#ac5748'));
    e.line([[x + 0.027, y - 0.075], [x + 0.036, y]], 0.009, shade);
  }
  parasol(0.475, 0.494, 0.075, c('#f6d8aa'));
  e.dab(0.625, 0.747, -0.2, 0.21, 0.036, pool, 0.81);
  walker(e, 0.697, 0.687, 0.194, c('#293347'), deep);
  e.line([[0.674, 0.588], [0.652, 0.732]], 0.007, shade);
  e.dab(0.694, 0.499, 0, 0.064, 0.019, shade);
  e.dab(0.674, 0.571, 1.33, 0.069, 0.019, pool);
  e.oval(0.664, 0.603, 0.009, 0.01, straw);
  for (const s of [-1, 1]) e.line([[0.698, 0.657], [0.699 + 0.018 * s, 0.728]], 0.016, c('#232d41'));
  e.brush(1300, 0.03, 0.012, 0.081, 0.82);
}

/** The Manneporte near Étretat, 31.67.11. The upright view of 1886, with a shaft of daylight through the lower left. */
export function manneporte(e: Easel): void {
  const a = e.a, horizon = 0.613, sea = c('#487e8b'), water = c('#699fa0'), dark = c('#354e6c');
  const rust = c('#bc7355'), ochre = c('#e1a768'), pink = c('#e6b596'), plum = c('#87677b'), violet = c('#61648a');
  sky(e, { top: '#679ace', low: '#f3dfc2', cloud: '#f4eee3', under: '#bcbdce', much: 0.358, size: 1.3 }, horizon);
  e.wash(c('#77a6be'), sea, 0.12, 1.9, horizon);
  e.dabs(760, e.in(0, horizon, a, 1), (x, y) => e.about(e.of([e.seen(x, y), water, sea, mist]), 0.07), 0.042, 0.012, -0.02);
  // The daylight edge and its dark return share the same crags.
  const rim: V2[] = [[0.177, 0.792], [0.188, 0.718], [0.235, 0.608], [0.266, 0.535], [0.325, 0.465], [0.371, 0.431],
    [0.437, 0.454], [0.489, 0.514], [0.525, 0.602], [0.54, 0.71], [0.569, 0.746], [0.59, 0.824]];
  const cliff: V2[] = [[-0.02, 0.842], [0.044, 0.744], [0.061, 0.59], [0.099, 0.425], [0.115, 0.339], [0.16, 0.235],
    [0.22, 0.192], [0.256, 0.127], [0.385, 0.109], [0.476, 0.065], [0.538, 0.076], [0.662, 0.033], [0.731, 0.043],
    [0.783, 0.004], [1.04, -0.05], [1.04, 0.897], [0.841, 0.882], [0.713, 0.855], ...[...rim].reverse()];
  const map = (arr: V2[]): V2[] => arr.map(([x, y]) => [x * a, y]);
  const plane = (x: number, y: number): number => {
    const u = x / a + 0.12 * y + 0.018 * Math.sin(11 * y);
    return held(0.58 + 0.26 * Math.sin(23 * u) + 0.44 * drift(u * 1.7, y * 0.23, 2.6) - 0.58 * y);
  };
  // Keep the broken strokes on the stone, even where a sunlit face has the same colour as a cloud.
  const rock = new Uint8Array(SIDE * SIDE);
  const cell = (x: number, y: number): number => Math.floor(y * SIDE) * SIDE + Math.floor(x * SIDE / a);
  e.shape(map(cliff), (x, y) => {
    rock[cell(x, y)] = 1;
    const lit = plane(x, y), bands = drift(x / a + 0.1 * y, y * 0.3, 2.3);
    const stone = mixed(plum, pink, held(lit + 0.25 * bands));
    return mixed(stone, violet, held(0.2 + 0.55 * y - 0.74 * lit));
  });
  const turn: V2[] = [[0.137, 0.662], [0.179, 0.494], [0.243, 0.383], [0.34, 0.307], [0.44, 0.339],
    [0.536, 0.422], [0.614, 0.568], [0.662, 0.711], [0.711, 0.838]];
  e.shape(map([...turn, ...[...rim].reverse()]), (x, y) => {
    rock[cell(x, y)] = 2;
    const skyLight = held(0.64 + drift(x, y, 1.6) + 0.12 * Math.cos((y - x * 0.33) * 48));
    return mixed(dark, violet, skyLight);
  }, 0.94);
  // Each seam carries a run of nearly vertical touches. Sun breaks onto the ridges of the chalk.
  for (let k = 0; k < 84; k++) {
    const start = e.near(0.59, 0.54), bend = e.near(0.12, 0.12);
    const tint = e.of([rust, ochre, violet, pink, c('#a8a1a5')]);
    for (let j = 0; j < 25; j++) {
      const y = e.near(0.397, 0.481);
      const x = (start - bend * y + 0.011 * Math.cos(y * 27) + e.near(0, 0.008)) * a;
      if (x < 0 || x >= a || !rock[cell(x, y)]) continue;
      const here = e.seen(x, y);
      if (rock[cell(x, y)] === 2) {
        e.dab(x, y, e.near(1.89, 0.32), 0.038, 0.013, e.about(e.of([dark, violet, plum]), 0.061), 0.62);
        continue;
      }
      const light = plane(x, y);
      const paint = light > 0.47 ? e.of([tint, pink, ochre, rust]) : e.of([violet, plum, here, tint]);
      e.dab(x, y, e.near(1.58 + bend, 0.24), e.near(0.046, 0.03), e.near(0.014, 0.006), e.about(paint, 0.071), e.near(0.64, 0.26));
    }
  }
  // Short shelves of chalk crossing the flutes. At the foot, their shadow falls back across the waves.
  for (let k = 0; k < 14; k++) {
    const x = e.near(0.627, 0.364) * a, y = e.near(0.443, 0.405);
    const colour = e.of([pink, plum, dark, c('#ab7f77')]);
    e.dabs(11, () => {
      const dx = e.near(0, 0.104), v = y + dx * 0.23 + e.near(0, 0.009);
      return x + dx < a && rock[cell(x + dx, v)] ? [x + dx, v] : null;
    }, () => e.about(colour, 0.045), 0.029, 0.008, 0.24, 0.46);
  }
  for (const [x, y, w] of [[0.072, 0.787, 0.121], [0.197, 0.817, 0.062], [0.543, 0.816, 0.084], [0.77, 0.856, 0.216]] as const) {
    e.dabs(100, e.in((x - w) * a, y - 0.05, (x + w) * a, y + 0.042), () => e.about(e.of([plum, dark, violet, c('#434e59')]), 0.07), 0.038, 0.017, -0.21);
    breaker(e, x * a, y + 0.055, w * 1.27, 0.044, -0.14, 90);
  }
  e.dabs(530, e.in(0, 0.862, a, 1), (x, y) => e.about(e.of([sea, water, mist, e.seen(x, y)]), 0.07), 0.052, 0.014, -0.23, 0.77);
  breaker(e, 0.27, 1.01, 0.325, 0.046, -0.21, 109);
  e.brush(1450, 0.036, 0.014, 0.065, 0.82);
}

/** The Four Trees, 29.100.110. Beyond the four trunks the poplar walk bends away along the Epte. */
export function fourTrees(e: Easel): void {
  const a = e.a, bank = 0.51, blue = c('#76b5c8'), pearl = c('#ecd9d5'), air = c('#b0d3d1'), lilac = c('#ada8cb');
  const sun = c('#ffd28a'), pink = c('#ec9a86'), gold = c('#f2af61'), rose = c('#b87178');
  const plum = c('#583c68'), indigo = c('#41426d'), shadow = c('#66588a'), violet = c('#7b729e'), fern = c('#587566');
  e.wash(blue, pearl, 0.09, 1.45, 0, bank);
  e.dabs(1420, e.in(0, 0, a, bank), (x, y) => mixed(e.seen(x, y), e.of([air, lilac, blue, pearl]), 0.56),
    0.034, 0.015, () => e.near(0, 1.57));
  for (let i = 0; i < 20; i++) {
    const x = i * 0.054, top = 0.171 - 0.104 * Math.sin(x * 6.8 + 0.43) + e.near(0, 0.037);
    const w = e.near(0.034, 0.011), h = 0.392 - top, base = 0.436;
    e.line([[x, base], [x - 0.006, top + 0.04]], [0.011, 0.004], violet, 0.77);
    e.oval(x, top + h / 2, w, h / 2, e.of([pink, sun, gold]), 0.62, -0.04, 0.5);
    e.dabs(Math.round(350 * h), () => {
      const t = e.r();
      return [x + w * e.near(0, 1.2) * Math.sin(2.5 * t + 0.36), top + h * t];
    }, (u, y) => e.about(u > x && y > 0.26 ? e.of([rose, shadow, lilac]) : e.of([sun, pink, gold, pearl, rose]), 0.062),
      0.024, 0.013, () => e.near(0.89, 0.85));
  }
  for (let i = 0; i < 26; i++) {
    const x = 0.04 * i, high = 0.394 + e.near(0, 0.037) + 0.025 * Math.sin(x * 9);
    e.oval(x, bank, 0.068, bank - high, e.of([plum, indigo, shadow, fern]), 0.9);
    e.dabs(48, e.in(x - 0.05, high, x + 0.05, bank), (u, y) => e.about(y < high + 0.04
      ? e.of([rose, fern, violet, shadow, pink]) : e.of([fern, indigo, plum, shadow, c('#396764')]), 0.08), 0.03, 0.013, -0.94);
  }
  // Four trunks disappear through the top of the picture. Small sprigs catch the light on their way up.
  for (const [x, lean, w] of [[0.105, 0.015, 0.037], [0.34, -0.011, 0.033], [0.575, 0.01, 0.029], [0.859, -0.019, 0.037]] as const) {
    const stem = (y: number): number => a * x + (1 - y / bank) * lean + 0.003 * Math.sin(32 * y);
    const line: V2[] = [bank, 0.41, 0.29, 0.19, 0.08, -0.04].map(y => [stem(y), y]);
    e.line(line, [w, w * 0.82], indigo);
    e.line(line.map(([u, y]) => [u - w * 0.3, y]), w * 0.31, violet);
    for (let i = 0; i < 18; i++) {
      const y = e.r() * bank, side = e.r() < 0.47 ? 1 : -1, reach = e.near(0.019, 0.012) * (1.4 - y);
      e.dab(stem(y), y, 1.61, 0.073, 0.013, e.of([plum, shadow, violet]), 0.76);
      e.dabs(8, () => [stem(y) + side * e.near(reach, 0.014), y + e.near(0, 0.027)],
        () => e.about(e.of([indigo, plum, violet, shadow, rose]), 0.06), 0.022, 0.012, -1.13 * side);
    }
  }
  // Pick up the actual paint on the far bank. The longer the reflection, the more the ripples carry it sideways.
  e.lay(0, bank, a, 1, () => 1, (x, y) => {
    const v = y - bank, dx = (0.01 + 0.04 * v) * drift(x, y * 8, 3.3);
    return mixed(e.seen(x + dx, bank - 0.97 * v - 0.007), c('#8698c0'), 0.13 + 0.31 * v);
  });
  e.dabs(1350, e.in(0, bank, a, 1), (x, y) => {
    const wash = e.seen(x, y);
    return mixed(e.about(wash, 0.085), e.of([air, pearl, blue, rose, violet]), 0.24);
  }, 0.037, 0.012, 0.02);
  e.dabs(97, e.in(0, bank - 0.015, a, bank + 0.018), () => e.of([indigo, fern, plum, violet, lilac]), 0.054, 0.009, 0);
  e.brush(1460, 0.024, 0.013, 0.082, 0.8);
}
