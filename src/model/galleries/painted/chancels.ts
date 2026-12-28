/**
 * Tiffany proposals for Gallery 692, sketched from the subjects in The Met's records.
 * The proportions within each sheet, colours and decorative patterns are estimates.
 */
import { drift, mixed, rgb, times, type Easel, type Rgb, type V2 } from './easel.js';

type Drawing = (e: Easel) => void;
const ink = rgb('#30262b'), brown = rgb('#744429'), ivory = rgb('#fff0cf'), stone = rgb('#d5c3a5');
const gold = rgb('#e4aa47'), red = rgb('#af3735'), blue = rgb('#224987'), green = rgb('#227367');
const sky = rgb('#73c4c5'), violet = rgb('#65457f'), lemon = rgb('#ffdc7a');

function sheet(draw: Drawing): Drawing {
  return (e) => {
    e.wash(rgb('#f3e7ce'), rgb('#ded0b1'), 0.076, 1.8);
    draw(e);
    e.brush(310, 0.031, 0.013, 0.057, 0.4);
    e.ground((x, y) => times(e.seen(x, y), 1 + e.near(0, 0.022) + 0.064 * drift(x, y, 5)));
  };
}

/** An elevation measured from the centre of its top edge. */
function panel(e: Easel, x: number, y: number, w: number, h: number, wash: Rgb, edge = ink): void {
  const l = x - w / 2, r = x + w / 2;
  const path: V2[] = [[l, y], [r, y], [r, y + h], [l, y + h], [l, y]];
  e.shape(path, (u, v) => times(wash, 1.08 - 0.17 * (v - y) / h + 0.122 * drift(u, v, 2.7)));
  e.line(path, 0.009, edge, 0.92);
}

function arc(x: number, y: number, rx: number, ry: number): V2[] {
  return Array.from({ length: 25 }, (_, i): V2 => [x - rx * Math.cos(i * Math.PI / 24), y - ry * Math.sin(i * Math.PI / 24)]);
}

function lancet(e: Easel, x: number, top: number, w: number, foot: number, glass: Rgb): void {
  const r = w / 2, h = top + w;
  const path: V2[] = [[x - r, foot], [x - r, h], [x - r * 0.74, top + 0.43 * w], [x, top],
    [x + r * 0.74, top + 0.43 * w], [x + r, h], [x + r, foot], [x - r, foot]];
  e.shape(path, (_, v) => mixed(glass, green, (v - top) / (foot - top))).line(path, 0.023, ink).line(path, 0.009, gold);
  for (let i = 0; i < 49; i++) {
    e.dab(e.near(x, r * 0.68), h + e.r() * (foot - h - 0.018), e.r() * 3, 0.03, 0.012, e.of([lemon, sky, red, glass, ivory]), 0.67);
  }
}

function flower(e: Easel, x: number, y: number, r: number, n: number, colour: Rgb): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2 * Math.PI / n;
    e.oval(x + r * 0.59 * Math.cos(a), y + r * 0.59 * Math.sin(a), r * 0.42, r * 0.32, colour, 1, a);
  }
  e.oval(x, y, r * 0.29, r * 0.29, gold);
}

/** A few marks for a figure in glass or mosaic. A sliver of gold shows past the mantle. */
function figure(e: Easel, x: number, y: number, h: number, cloak: Rgb): void {
  const w = h * 0.213;
  const sign = x < e.a / 2 ? 1 : -1;
  const robe: V2[] = [[x, y + 0.09 * h], [x - w * 0.88, y + h * 0.23], [x - w, y + h * 0.5],
    [x - 0.66 * w, y + h * 0.56], [x - w, y + h], [x + w, y + h], [x + 0.83 * w, y + h * 0.25], [x, y + 0.09 * h]];
  e.shape(robe, cloak).line(robe, 0.009, ink);
  e.line([[x - sign * w * 0.5, y + h * 0.23], [x + sign * w * 0.2, y + h * 0.54], [x - sign * w * 0.2, y + h * 0.93]], [0.46 * w, 0.23 * w], mixed(cloak, lemon, 0.6));
  e.line([[x - sign * w * 0.65, y + 0.48 * h], [x + sign * w * 0.53, y + h * 0.39]], [0.37 * w, 0.21 * w], ivory);
  e.oval(x, y, w, w, gold).oval(x, y + h * 0.026, 0.78 * w, 0.88 * w, ink);
  e.oval(x + sign * w * 0.21, y + h * 0.048, w * 0.44, w * 0.56, ivory);
  if (h > 0.21) e.dab(x + sign * 0.38 * w, y + 0.032 * h, 0, 0.017, 0.009, brown);
}

/** Christ Church, Brooklyn. Star and three gifts converge on the blue-cloaked figure with the child. */
function adoration(e: Easel): void {
  const c = e.a / 2;
  panel(e, c, 0.061, 1.247, 0.874, green);
  for (let i = -7; i <= 7; i++) for (let j = 0; j < 10; j++) {
    const x = c + i * 0.078, y = 0.108 + j * 0.087;
    e.line([[x, y - 0.04], [x + 0.04, y], [x, y + 0.04], [x - 0.04, y], [x, y - 0.04]], 0.008, lemon, 0.56);
  }
  panel(e, c, 0.115, 0.921, 0.702, gold);
  panel(e, c, 0.144, 0.864, 0.644, ink);
  for (let i = -1; i <= 1; i++) {
    const x = c + 0.269 * i;
    panel(e, x, 0.162, 0.239, 0.596, blue, gold);
    for (let j = 0; j < 144; j++) {
      e.dab(e.near(x, 0.102), e.near(0.456, 0.274), e.r() * 3, 0.061, 0.024, e.of([blue, violet, sky, green, gold]), 0.77);
    }
  }
  for (const side of [-1, 1]) {
    for (const y of [0.213, 0.445, 0.677]) {
      const x = c + side * 0.54;
      e.oval(x, y, 0.063, 0.096, gold).oval(x, y, 0.054, 0.084, red);
      figure(e, x, y - 0.04, 0.103, green);
    }
  }
  for (let i = 0; i < 4; i++) e.dab(c, 0.272, i * Math.PI / 4, i % 2 ? 0.135 : 0.203, 0.018, lemon);
  e.oval(c, 0.272, 0.026, 0.026, ivory);
  figure(e, c - 0.017, 0.459, 0.253, rgb('#427dd6'));
  e.line([[c - 0.068, 0.601], [c - 0.024, 0.627], [c + 0.079, 0.623]], 0.024, lemon);
  figure(e, c + 0.039, 0.535, 0.097, ivory);
  for (const [u, y, robe] of [[-0.299, 0.394, violet], [-0.182, 0.536, red], [0.254, 0.418, green]] as const) {
    figure(e, c + u, y, 0.713 - y, robe);
    for (let i = -1; i <= 1; i++) e.dab(c + u + i * 0.024, y - 0.057, 1.57 - i * 0.32, 0.038, 0.013, lemon);
    const x = c + 0.69 * u;
    e.line([[c + u, y + 0.074], [x, y + 0.136]], 0.028, lemon);
    e.oval(x, y + 0.112, 0.03, 0.022, gold).dab(x, y + 0.093, 0, 0.069, 0.011, ivory);
  }
  panel(e, c, 0.807, 0.752, 0.101, ivory);
  panel(e, c, 0.779, 0.847, 0.038, gold);
  for (let i = -4; i <= 4; i++) flower(e, c + 0.079 * i, 0.861, 0.027, 4, brown);
}

/** St John's, Allentown. Graphite at the left gives way to detailed colour and eight-pointed stars. */
function allentown(e: Easel): void {
  const c = e.a / 2, graphite = rgb('#786a5d'), rust = rgb('#b9583c');
  panel(e, c, 0.089, 1.19, 0.791, stone, graphite);
  panel(e, c + 0.269, 0.094, 0.642, 0.783, rust, gold);
  for (let i = -4; i <= 4; i++) {
    const x = c + i * 0.127, colour = i < 0 ? graphite : blue;
    const path: V2[] = Array.from({ length: 17 }, (_, k) => {
      const a = k * Math.PI / 8, r = k % 2 ? 0.029 : 0.056;
      return [x + r * Math.cos(a), 0.17 + r * Math.sin(a)];
    });
    if (i >= 0) e.shape(path, gold);
    e.line(path, 0.008, colour).oval(x, 0.17, 0.015, 0.015, colour);
  }
  for (const side of [-1, 1]) {
    const x = c + side * 0.477, line = side < 0 ? graphite : gold;
    if (side > 0) panel(e, x, 0.249, 0.196, 0.602, green, gold);
    for (const y of [0.348, 0.538, 0.728]) {
      e.line([[x, y - 0.094], [x + 0.057, y - 0.045], [x, y], [x - 0.058, y + 0.043], [x, y + 0.096]], 0.011, line);
      for (const s of [-1, 1]) e.oval(x + s * 0.049, y + s * 0.042, 0.03, 0.014, line, 0.85, 0.69);
      flower(e, x, y, 0.041, 6, side < 0 ? graphite : ivory);
    }
  }
  const round: V2[] = [[c - 0.303, 0.845], ...arc(c, 0.56, 0.303, 0.301), [c + 0.303, 0.845]];
  e.shape(round, blue).line(round, 0.091, ink).line(round, 0.072, gold).line(round, 0.048, green);
  for (let i = 0; i < 17; i++) {
    const a = i * Math.PI / 16;
    e.oval(c + 0.302 * Math.cos(a), 0.558 - 0.296 * Math.sin(a), 0.014, 0.014, i % 2 ? ivory : gold);
  }
  e.oval(c, 0.553, 0.181, 0.181, gold).oval(c, 0.553, 0.158, 0.158, red);
  e.dab(c, 0.552, 1.57, 0.255, 0.039, lemon).dab(c, 0.527, 0, 0.203, 0.04, lemon);
  for (let i = -3; i <= 3; i++) flower(e, c + 0.076 * i, 0.78, 0.031, 4, ivory);
}

/** St Bartholomew's. A luminous vision above a preaching figure in the narrow, shadowed arcade. */
function bartholomew(e: Easel): void {
  const c = e.a / 2, umber = rgb('#4c3531');
  panel(e, c, 0.053, 0.579, 0.867, umber);
  const vault = arc(c, 0.427, 0.248, 0.305);
  e.shape(vault, rgb('#ab663b')).line(vault, 0.049, gold).line(vault, 0.027, brown);
  for (let i = 0; i < 15; i++) {
    const a = i * Math.PI / 14;
    e.dab(c + 0.248 * Math.cos(a), 0.427 - 0.305 * Math.sin(a), 1.57 - a, 0.033, 0.013, lemon);
    e.line([[c, 0.419], [c + 0.212 * Math.cos(a), 0.419 - 0.263 * Math.sin(a)]], [0.023, 0.007], gold);
  }
  e.oval(c, 0.36, 0.108, 0.147, ivory, 1, 0, 0.41);
  for (const s of [-1, 1]) {
    const x = c + s * 0.136;
    e.oval(x + s * 0.032, 0.337, 0.029, 0.066, ivory, 0.96, s * 0.39);
    figure(e, x, 0.346, 0.103, lemon);
  }
  panel(e, c, 0.337, 0.114, 0.092, gold);
  figure(e, c, 0.287, 0.129, red);
  e.line([[c - 0.051, 0.316], [c, 0.343], [c + 0.057, 0.32]], 0.014, red);
  e.dab(c, 0.387, 0, 0.079, 0.019, ivory);
  for (let i = -2; i <= 2; i++) {
    const x = c + 0.097 * i;
    e.line(arc(x, 0.532, 0.0485, 0.064), 0.024, gold).line(arc(x, 0.532, 0.0485, 0.064), 0.009, brown);
    if (i !== 0) figure(e, x, 0.551, 0.122, i % 2 ? blue : green);
  }
  for (let i = -3; i < 3; i++) {
    const x = c + 0.097 * (i + 0.5);
    panel(e, x, 0.527, 0.028, 0.243, stone);
    panel(e, x, 0.519, 0.047, 0.026, gold);
  }
  figure(e, c, 0.506, 0.175, red);
  e.line([[c, 0.588], [c + 0.051, 0.571], [c + 0.092, 0.51]], [0.022, 0.014], ivory);
  panel(e, c, 0.691, 0.273, 0.082, ivory);
  panel(e, c, 0.685, 0.083, 0.085, violet);
  for (let i = 0; i < 4; i++) panel(e, c, 0.774 + 0.026 * i, 0.29 + 0.071 * i, 0.027, stone);
}

/** Gothic proposal. Six lobes above the brass organ, with three pointed windows at either side. */
function organ(e: Easel): void {
  const c = e.a / 2;
  const gable: V2[] = [[c - 0.44, 0.876], [c - 0.44, 0.32], [c, 0.055], [c + 0.44, 0.32], [c + 0.44, 0.876], [c - 0.44, 0.876]];
  e.shape(gable, (x, y) => times(rgb('#ae2334'), 1 + 0.28 * drift(x, y, 2))).line(gable, 0.032, brown).line(gable, 0.009, gold);
  e.oval(c, 0.262, 0.127, 0.127, gold).oval(c, 0.262, 0.114, 0.114, ink);
  flower(e, c, 0.262, 0.102, 6, sky);
  flower(e, c, 0.262, 0.064, 6, blue);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = c + s * (0.21 + i * 0.082);
      lancet(e, x, 0.307 + 0.045 * i, 0.062, 0.664, blue);
      for (let k = 0; k < 3; k++) e.dab(x, 0.505 + k * 0.051, 0, 0.061, 0.009, ink);
    }
    panel(e, c + s * 0.295, 0.701, 0.265, 0.159, brown);
    for (let j = 0; j < 6; j++) e.dab(c + s * (0.193 + j * 0.042), 0.782, 1.57, 0.122, 0.013, gold);
  }
  panel(e, c, 0.424, 0.328, 0.425, ink);
  for (let i = -6; i <= 6; i++) {
    const x = c + 0.023 * i, y = 0.393 + Math.abs(i) * 0.026;
    panel(e, x, y, 0.024, 0.709 - y, gold);
    e.line([[x - 0.005, y + 0.008], [x - 0.005, 0.662]], 0.008, ivory);
    e.dab(x, 0.649 + Math.abs(i) * 0.006, 0, 0.017, 0.014, brown);
  }
  panel(e, c, 0.704, 0.381, 0.046, gold);
  panel(e, c, 0.752, 0.317, 0.12, brown);
  for (let i = -1; i <= 1; i++) flower(e, c + 0.093 * i, 0.803, 0.039, 4, lemon);
  panel(e, c, 0.869, 0.918, 0.029, stone);
}

/** All Saints', Atlanta. The two Peters memorial windows stand apart, each in three lights. */
function atlanta(e: Easel): void {
  const c = e.a / 2, limestone = rgb('#e6d7ba');
  panel(e, c, 0.073, 0.713, 0.825, limestone, brown);
  for (let i = 0; i < 13; i++) {
    const y = 0.132 + i * 0.056;
    e.line([[c - 0.347, y], [c + 0.347, y]], 0.005, brown, 0.42);
    for (let j = -2; j <= 2; j++) {
      const x = c + 0.135 * j + 0.063 * (i % 2);
      e.line([[x, y], [x, y + 0.056]], 0.005, brown, 0.36);
    }
  }
  for (const s of [-1, 1]) {
    const x = c + s * 0.217;
    panel(e, c + s * 0.344, 0.088, 0.032, 0.754, stone, brown);
    const surround: V2[] = [[x - 0.11, 0.675], [x - 0.11, 0.302], [x - 0.079, 0.207], [x, 0.122],
      [x + 0.079, 0.207], [x + 0.11, 0.302], [x + 0.11, 0.675]];
    e.shape(surround, ink).line(surround, 0.021, brown).line(surround, 0.008, ivory);
    for (let i = -1; i <= 1; i++) {
      const u = x + 0.066 * i;
      lancet(e, u, 0.206 + 0.084 * Math.abs(i), 0.054, 0.649, s < 0 ? blue : green);
      if (i !== 0) figure(e, u, i > 0 ? 0.518 : 0.483, 0.105, i > 0 ? red : violet);
    }
    if (s < 0) {
      e.oval(x, 0.365, 0.044, 0.106, lemon, 0.76, 0, 0.47);
      figure(e, x, 0.338, 0.134, ivory);
      e.line([[x - 0.058, 0.337], [x, 0.378], [x + 0.058, 0.337]], 0.016, ivory);
    } else {
      e.oval(x + 0.023, 0.438, 0.035, 0.074, ivory, 1, 0.38);
      figure(e, x, 0.435, 0.123, ivory);
      e.dab(x, 0.575, 0.03, 0.11, 0.037, stone);
    }
    panel(e, x, 0.667, 0.245, 0.038, stone);
  }
  e.dab(c, 0.493, 1.57, 0.396, 0.035, brown).dab(c, 0.4, 0, 0.173, 0.034, brown);
  e.dab(c, 0.493, 1.57, 0.381, 0.013, gold).dab(c, 0.4, 0, 0.163, 0.013, gold);
  panel(e, c, 0.694, 0.273, 0.116, green);
  panel(e, c, 0.682, 0.311, 0.041, ivory);
  flower(e, c, 0.764, 0.036, 4, ivory);
  for (let i = 0; i < 3; i++) panel(e, c, 0.811 + i * 0.034, 0.392 + i * 0.125, 0.034, stone);
}

/** Poughkeepsie. Tiered pews wrap around the distant dais beneath a ribbed dome. */
function auditorium(e: Easel): void {
  const c = e.a / 2, dark = rgb('#193342'), walnut = rgb('#60332b');
  panel(e, c, 0.066, 1.29, 0.856, dark);
  for (const s of [-1, 1]) {
    const x = c + s * 0.459;
    e.shape(arc(x, 0.568, 0.162, 0.211), green);
    e.line(arc(x, 0.568, 0.162, 0.211), 0.039, brown).line(arc(x, 0.568, 0.162, 0.211), 0.012, lemon);
    for (let i = -1; i <= 1; i++) {
      const u = x + 0.066 * i;
      panel(e, u, 0.491 + 0.023 * Math.abs(i), 0.049, 0.177, sky);
      for (const y of [0.536, 0.583, 0.631]) flower(e, u, y + 0.023 * Math.abs(i), 0.022, 4, blue);
    }
  }
  const rear = arc(c, 0.626, 0.226, 0.212);
  e.shape(rear, blue).line(rear, 0.055, green).line(rear, 0.019, gold);
  for (let i = -6; i <= 6; i++) {
    const h = 0.075 + 0.078 * Math.cos(i * 0.251);
    panel(e, c + 0.024 * i, 0.644 - h, 0.016, h, gold);
  }
  panel(e, c, 0.632, 0.366, 0.073, walnut);
  panel(e, c, 0.604, 0.127, 0.114, gold);
  panel(e, c, 0.627, 0.093, 0.091, green);
  for (const s of [-1, 1]) {
    for (const d of [0.285, 0.589]) {
      const x = c + s * d;
      for (let i = -1; i <= 1; i++) {
        const u = x + i * 0.024;
        panel(e, u, 0.38, 0.024, 0.347, i ? green : blue, gold);
        for (let j = 0; j < 9; j++) e.dab(u, 0.419 + 0.032 * j, i ? -0.75 : 0.75, 0.022, 0.009, lemon);
      }
      for (const y of [0.352, 0.707]) panel(e, x, y, 0.103, 0.04, gold);
    }
  }
  for (const s of [-1, 1]) {
    const beam: V2[] = [[c + s * 0.59, 0.367], [c + s * 0.565, 0.265], [c + s * 0.383, 0.146]];
    e.line(beam, 0.071, green).line(beam, 0.014, gold);
  }
  const dome = arc(c, 0.321, 0.504, 0.223);
  e.shape(dome, (x, y) => mixed(blue, sky, 1 - 1.67 * Math.hypot(x - c, y - 0.144))).line(dome, 0.017, gold);
  e.oval(c, 0.318, 0.517, 0.061, gold).oval(c, 0.318, 0.503, 0.044, green);
  for (let i = -6; i <= 6; i++) {
    const x = c + 0.489 * Math.sin(i * 0.231);
    e.line([[c, 0.109], [c + (x - c) * 0.75, 0.184 + 0.0019 * i * i], [x, 0.287 + 0.0007 * i * i]], 0.009, gold);
    flower(e, c + 0.073 * i, 0.315, 0.021, 4, ivory);
  }
  for (const i of [-2, -1, 0, 1, 2]) {
    const x = c + 0.198 * i, y = 0.42 + 0.039 * Math.abs(i);
    e.line([[x, 0.356], [x, y]], 0.008, gold);
    e.oval(x, y, 0.042, 0.031, lemon, 0.47, 0, 1.47).oval(x, y, 0.024, 0.017, ivory);
  }
  // The aisles open out towards the bottom of the drawing.
  for (let i = 0; i < 5; i++) {
    const y = 0.743 + 0.031 * i;
    for (const s of [-1, 1]) {
      const pew: V2[] = [[c + s * (0.038 + i * 0.022), y], [c + s * 0.411, y - 0.014], [c + s * 0.625, y - 0.059]];
      e.line(pew, 0.043, walnut).line(pew, 0.009, gold);
    }
  }
}

/** Rochester. A fragment of the supper mosaic above a course of carved quatrefoils. */
function rochester(e: Easel): void {
  const c = e.a / 2, marble = rgb('#e8d9b9');
  panel(e, c, 0.081, 1.33, 0.798, brown);
  panel(e, c, 0.096, 1.292, 0.295, gold);
  for (let i = -7; i <= 7; i++) {
    for (let j = 0; j < 6; j++) e.dab(c + i * 0.083, 0.12 + 0.042 * j, e.near(0, 0.4), 0.074, 0.031, e.about(gold, 0.18));
  }
  for (let i = -1; i <= 1; i++) panel(e, c + i * 0.162, 0.108, 0.135, 0.154, sky);
  for (let i = -6; i <= 6; i++) {
    const x = c + 0.094 * i, y = i === 0 ? 0.168 : e.near(0.208, 0.041);
    figure(e, x, y, 0.363 - y, i === 0 ? red : e.of([green, violet, blue, brown]));
    e.line([[x, y + 0.062], [x + e.near(0, 0.074), 0.322]], 0.017, stone);
  }
  e.line([[c - 0.076, 0.307], [c, 0.218], [c + 0.079, 0.306]], 0.019, red);
  panel(e, c, 0.311, 1.219, 0.064, ivory);
  for (let i = -5; i <= 5; i++) e.oval(c + i * 0.112, 0.317, 0.025, 0.009, brown);
  panel(e, c, 0.396, 1.294, 0.127, marble);
  for (let i = -5; i <= 5; i++) {
    const x = c + i * 0.114;
    e.oval(x, 0.461, 0.052, 0.052, brown);
    flower(e, x, 0.461, 0.048, 4, ivory);
  }
  for (const s of [-1, 1]) {
    panel(e, c + s * 0.557, 0.534, 0.171, 0.312, green);
    for (let i = 0; i < 3; i++) {
      const x = c + s * (0.208 + 0.082 * i);
      e.dab(x, 0.599, 1.57, 0.114, 0.018, ivory).oval(x, 0.535, 0.012, 0.025, lemon);
    }
  }
  panel(e, c, 0.648, 0.927, 0.228, marble);
  panel(e, c, 0.614, 0.984, 0.051, ivory);
  for (let i = -2; i <= 2; i++) {
    const x = c + i * 0.173;
    panel(e, x, 0.689, 0.142, 0.14, i ? green : red, gold);
    flower(e, x, 0.759, 0.057, 4, stone);
  }
  panel(e, c, 0.873, 1.176, 0.043, stone);
}

/** Allentown. Work up one side of the pencil elevation in stars and scrolling foliage. */
function sideWall(e: Easel): void {
  const c = e.a / 2, pencil = rgb('#827569');
  panel(e, c, 0.07, 0.582, 0.86, stone, pencil);
  panel(e, c + 0.144, 0.07, 0.291, 0.86, green, brown);
  for (let j = 0; j < 4; j++) {
    const y = 0.185 + j * 0.21;
    for (const s of [-1, 1]) {
      const x = c + s * 0.129, line = s < 0 ? pencil : lemon;
      const star = Array.from({ length: 17 }, (_, i): V2 => {
        const a = i * Math.PI / 8, r = i % 2 ? 0.05 : 0.097;
        return [x + r * Math.cos(a), y + r * Math.sin(a)];
      });
      if (s > 0) e.shape(star, j % 2 ? red : blue);
      e.line(star, 0.01, line);
      flower(e, x, y, 0.033, 4, s > 0 ? ivory : pencil);
      const u = c + s * 0.254;
      e.line([[u, y - 0.106], [u + s * 0.018, y - 0.05], [u - s * 0.022, y + 0.053], [u, y + 0.106]], 0.009, line);
      e.oval(u + s * 0.01, y, 0.014, 0.033, line, 0.88, -s * 0.52);
    }
  }
}

/** Charleston. Gilded dome above dark joinery and a small winged figure with a lance. */
function charleston(e: Easel): void {
  const c = e.a / 2, dome = arc(c, 0.385, 0.292, 0.278);
  panel(e, c, 0.08, 0.638, 0.836, rgb('#592f2c'));
  e.shape(dome, blue).line(dome, 0.031, red).line(dome, 0.01, lemon);
  for (let i = -4; i <= 4; i++) {
    const x = c + i * 0.066;
    e.line([[c, 0.113], [c + 0.85 * (x - c), 0.243], [x, 0.384]], 0.011, gold);
    if (i < 4) flower(e, x + 0.033, 0.334, 0.026, 4, i % 2 ? red : ivory);
  }
  for (const s of [-1, 1]) {
    panel(e, c + s * 0.245, 0.414, 0.061, 0.41, brown, gold);
    panel(e, c + s * 0.245, 0.421, 0.089, 0.038, gold);
  }
  panel(e, c, 0.379, 0.627, 0.037, gold);
  panel(e, c, 0.446, 0.301, 0.36, sky, gold);
  for (const s of [-1, 1]) e.oval(c + s * 0.064, 0.546, 0.035, 0.098, ivory, 1, s * 0.64);
  figure(e, c, 0.537, 0.192, red);
  e.oval(c + 0.043, 0.754, 0.08, 0.029, ink).line([[c - 0.11, 0.481], [c + 0.101, 0.757]], 0.014, lemon);
  panel(e, c, 0.808, 0.567, 0.059, brown, gold);
}

/** Gothic study. Leaded glass shines between gathered velvet curtains. */
function velvet(e: Easel): void {
  const c = e.a / 2;
  panel(e, c, 0.07, 0.586, 0.857, ink);
  lancet(e, c, 0.111, 0.176, 0.601, sky);
  for (const s of [-1, 1]) {
    lancet(e, c + s * 0.153, 0.237, 0.106, 0.601, blue);
    for (let i = 0; i < 6; i++) {
      const x = c + s * (0.056 + 0.041 * i);
      e.line([[x, 0.1], [c + s * (0.201 + i * 0.013), 0.36], [c + s * 0.242, 0.523], [x, 0.866]],
        [0.061, 0.039], times(red, i % 2 ? 0.61 : 1.11));
    }
    e.dab(c + s * 0.242, 0.523, s * 0.22, 0.117, 0.027, gold);
  }
  panel(e, c, 0.63, 0.356, 0.219, blue, gold);
  panel(e, c, 0.609, 0.41, 0.045, ivory);
  for (let i = -1; i <= 1; i++) flower(e, c + i * 0.106, 0.748, 0.041, 6, lemon);
}

/** Brooklyn. Coffers recede above a garland frieze and pale marble pilasters. */
function mercy(e: Easel): void {
  const c = e.a / 2, dome = arc(c, 0.412, 0.342, 0.32);
  e.shape(dome, rgb('#649991')).line(dome, 0.024, gold);
  for (let i = -4; i <= 4; i++) e.line([[c, 0.091], [c + 0.068 * i, 0.222], [c + 0.079 * i, 0.412]], 0.01, ivory);
  for (const t of [0.25, 0.53, 0.79]) {
    const r = 0.342 * Math.sqrt(1 - t * t);
    e.line(arc(c, 0.412 - 0.32 * t, r, 0.031), 0.013, lemon);
  }
  panel(e, c, 0.414, 0.716, 0.449, rgb('#d69a89'));
  panel(e, c, 0.416, 0.718, 0.083, brown, gold);
  for (let i = -2; i <= 2; i++) {
    const x = c + i * 0.152;
    e.oval(x, 0.447, 0.022, 0.026, ivory);
    if (i < 2) e.line([[x, 0.448], [x + 0.076, 0.485], [x + 0.152, 0.448]], 0.019, lemon);
    panel(e, x, 0.497, 0.052, 0.336, ivory, brown);
    for (const y of [0.572, 0.709]) e.line([[x - 0.02, y], [x + 0.013, y + 0.028], [x, y + 0.046]], 0.008, violet, 0.48);
    panel(e, x, 0.794, 0.088, 0.087, stone);
  }
}

/** The Lyon Memorial. A blue and violet angel between two narrower lights. */
function faith(e: Easel): void {
  const c = e.a / 2;
  lancet(e, c, 0.07, 0.282, 0.892, sky);
  for (const s of [-1, 1]) {
    const x = c + s * 0.253;
    lancet(e, x, 0.238, 0.181, 0.892, violet);
    for (let i = 0; i < 5; i++) {
      const y = 0.318 + i * 0.036;
      e.line([[c + s * 0.116, y - 0.083], [c + s * 0.079, y], [c, y + 0.1]], [0.011, 0.047], i % 2 ? lemon : ivory);
    }
    for (let i = 0; i < 3; i++) flower(e, x, 0.584 + i * 0.112, 0.04, 5, i % 2 ? red : ivory);
  }
  figure(e, c, 0.381, 0.459, blue);
  e.line([[c + 0.055, 0.496], [c + 0.009, 0.623], [c - 0.058, 0.817]], [0.038, 0.067], violet);
}

/** Chartres tracery in grey and yellow. Twelve six-lobed medallions round a radiant centre. */
function roseWindow(e: Easel): void {
  const c = e.a / 2, lead = rgb('#575767');
  e.oval(c, 0.5, 0.343, 0.343, lead).oval(c, 0.5, 0.329, 0.329, stone);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, x = Math.cos(a), y = Math.sin(a);
    const u = c + 0.258 * x, v = 0.5 + 0.258 * y;
    e.oval(c + 0.15 * x, 0.5 + 0.15 * y, 0.105, 0.039, lead, 1, a);
    e.oval(c + 0.15 * x, 0.5 + 0.15 * y, 0.089, 0.025, i % 2 ? lemon : ivory, 1, a);
    flower(e, u, v, 0.068, 6, lead);
    flower(e, u, v, 0.045, 6, i % 2 ? ivory : lemon);
  }
  flower(e, c, 0.5, 0.123, 12, gold);
  e.oval(c, 0.5, 0.089, 0.089, ivory);
  figure(e, c, 0.456, 0.099, lemon);
}

/** St Louis. Compass guides surround trial grounds for the mosaic ornament. */
function stLouis(e: Easel): void {
  const c = e.a / 2, pencil = rgb('#867865');
  for (const r of [0.442, 0.396, 0.319]) {
    e.oval(c, 0.5, r, r, pencil).oval(c, 0.5, r - 0.009, r - 0.009, ivory);
  }
  for (let i = 0; i < 12; i++) e.dab(c, 0.5, i * Math.PI / 12, 0.854, 0.007, pencil, 0.76);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, x = c + 0.213 * Math.cos(a), y = 0.5 + 0.213 * Math.sin(a);
    e.oval(x, y, 0.081, 0.081, gold).oval(x, y, 0.07, 0.07, i % 2 ? green : blue);
    if (i % 2) flower(e, x, y, 0.059, 5, ivory);
    else e.dab(x, y, 0, 0.097, 0.025, lemon).dab(x, y, 1.57, 0.097, 0.025, lemon);
  }
  flower(e, c, 0.5, 0.128, 8, red);
}

export const CHANCELS: Readonly<Record<number, Drawing>> = {
  16762: sheet(adoration), 16400: sheet(allentown), 20417: sheet(bartholomew), 17131: sheet(organ),
  17288: sheet(atlanta), 17065: sheet(auditorium), 16980: sheet(rochester),
  16401: sheet(sideWall), 17120: sheet(charleston), 17108: sheet(velvet), 17411: sheet(mercy),
  17412: sheet(faith), 17499: sheet(roseWindow), 17115: sheet(stLouis),
};
