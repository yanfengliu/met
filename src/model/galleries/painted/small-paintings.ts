/**
 * Two paintings without free samples. The Met's small public previews guide the subjects.
 * Colours, ornament and brushwork are estimates, in units of the picture's height.
 */
import { mixed, rgb, times } from './easel.js';
import type { Easel, Rgb, V2 } from './easel.js';

const c = rgb;

/** A long ribbon caught in the air, inked at both edges with a glint along the fold. */
function silk(e: Easel, path: readonly V2[], pigment: Rgb, width: number): void {
  // Cut the corners twice so broad strokes follow the turn of the fabric.
  for (let pass = 0; pass < 2; pass++) {
    const curve: V2[] = [];
    path.forEach(([x, y], i) => {
      const next = path[i + 1];
      if (!i || !next) curve.push([x, y]);
      if (!next) return;
      const [u, v] = next;
      curve.push([0.75 * x + 0.25 * u, 0.75 * y + 0.25 * v], [0.25 * x + 0.75 * u, 0.25 * y + 0.75 * v]);
    });
    path = curve;
  }
  e.line(path, [width + 0.016, 0.017], c('#412c35'));
  e.line(path, [width, 0.009], pigment);
  e.line(path, [width * 0.22, 0.006], mixed(pigment, c('#ffeaac'), 0.58), 0.87);
}

/** Seated musician, after a mural from Dunhuang Mogao Cave 327. */
function musician(e: Easel): void {
  const ink = c('#292331'), jade = c('#43aa95'), lapis = c('#30578b'), red = c('#df5b36');
  const ivory = c('#ffebbc'), gold = c('#efb54e'), skin = c('#ffcf9c'), umber = c('#833f32');
  e.wash(c('#26334a'), c('#1e4b58'), 0.11, 1.8);
  e.dabs(430, e.in(0, 0, e.a, 1), (x, y) => e.about(e.seen(x, y), 0.1), 0.049, 0.015, -0.8, 0.55);
  e.line([[0.034, 0], [0.034, 1]], 0.075, c('#d0bc94'));
  for (let i = 0; i < 13; i++) {
    const y = 0.058 + i * 0.052;
    e.dab(e.near(0.034, 0.009), y, e.near(1.7, 0.6), 0.037, 0.008, ink);
    e.dab(0.036, y, e.near(0, 0.52), 0.036, 0.008, ink);
    e.dab(e.near(0.034, 0.01), y - 0.012, e.near(0.7, 0.7), 0.02, 0.007, ink);
  }
  // Flecks and rosettes between the loops of the stole.
  for (const [x, y] of [[0.26, 0.18], [0.44, 0.38], [0.14, 0.57], [1.04, 0.17], [1.35, 0.43], [1.21, 0.86]] as const) {
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * i / 3;
      e.dab(x + 0.028 * Math.cos(a), y + 0.028 * Math.sin(a), a, 0.035, 0.018, i % 2 ? red : ivory, 0.89);
    }
    e.oval(x, y, 0.014, 0.014, gold);
  }
  silk(e, [[0.76, 0.68], [0.45, 0.62], [0.3, 0.53], [0.24, 0.39], [0.28, 0.29], [0.36, 0.29], [0.38, 0.37], [0.3, 0.43], [0.17, 0.39], [0.1, 0.24]], red, 0.078);
  silk(e, [[0.81, 0.57], [1.1, 0.52], [1.24, 0.41], [1.24, 0.3], [1.17, 0.26], [1.1, 0.31], [1.15, 0.39], [1.29, 0.35], [1.37, 0.22], [1.39, 0.09]], jade, 0.064);
  silk(e, [[0.75, 0.21], [0.59, 0.18], [0.48, 0.09], [0.36, 0.06], [0.21, 0.09]], jade, 0.05);
  silk(e, [[0.84, 0.2], [0.93, 0.1], [1.03, 0.08], [1.16, 0.16], [1.29, 0.1]], red, 0.045);
  e.oval(0.75, 0.902, 0.56, 0.072, ink);
  e.oval(0.75, 0.89, 0.545, 0.066, c('#d98742'));
  e.oval(0.75, 0.88, 0.52, 0.057, gold);
  for (let i = -11; i <= 11; i++) {
    const x = 0.75 + i * 0.042, y = 0.931 - 0.00021 * i * i;
    e.dab(x, y, 0.5, 0.035, 0.017, red);
    e.oval(x, y, 0.008, 0.008, ivory);
  }
  // Legs folded under the billowing lap. Two bands of silk cross at the ankles.
  for (const side of [-1, 1]) {
    const x = 0.76 + side * 0.174;
    e.oval(x, 0.77, 0.245, 0.134, ink, 1, -0.19 * side);
    e.oval(x, 0.767, 0.232, 0.123, (u, v) => times(lapis, 1 + 0.26 * Math.sin(48 * u - side * 28 * v)), 1, -0.19 * side);
    for (let i = 0; i < 4; i++) {
      const u = x + side * (0.23 - i * 0.045);
      e.line([[u, 0.744 - i * 0.012], [u - side * 0.067, 0.811], [x - side * 0.089, 0.868]], [0.029, 0.007], i % 2 ? jade : c('#76bebe'));
    }
  }
  silk(e, [[0.48, 0.676], [0.64, 0.78], [0.92, 0.855], [1.06, 0.852]], ivory, 0.067);
  silk(e, [[1.06, 0.687], [0.93, 0.775], [0.64, 0.858], [0.49, 0.839]], red, 0.06);
  e.shape([[0.69, 0.303], [0.58, 0.4], [0.56, 0.497], [0.65, 0.6], [0.61, 0.688], [0.89, 0.687], [0.904, 0.471], [0.8, 0.337]], skin);
  e.line([[0.61, 0.449], [0.648, 0.544], [0.823, 0.62], [0.899, 0.575]], 0.088, jade);
  e.line([[0.596, 0.428], [0.684, 0.554], [0.87, 0.597]], [0.036, 0.015], ivory);
  silk(e, [[0.92, 0.626], [0.758, 0.669], [0.52, 0.689], [0.351, 0.633], [0.23, 0.664], [0.182, 0.77], [0.26, 0.79], [0.319, 0.732]], jade, 0.078);
  silk(e, [[0.61, 0.59], [0.74, 0.649], [1.046, 0.672], [1.22, 0.55], [1.31, 0.591], [1.32, 0.683], [1.253, 0.748], [1.2, 0.711]], red, 0.066);
  for (let i = -2; i <= 2; i++) {
    e.dab(0.759 + 0.04 * i, 0.695, 1.57 - 0.25 * i, 0.164 - 0.012 * i * i, 0.038, i % 2 ? c('#ed883c') : c('#bb3f32'));
    e.dab(0.759 + 0.047 * i, 0.731, 1.57 - 0.25 * i, 0.062, 0.011, gold);
  }
  e.oval(0.764, 0.648, 0.052, 0.034, gold);
  e.oval(0.764, 0.648, 0.032, 0.022, jade);
  // A high coil of hair, a circlet and a turned face above the pipes.
  e.oval(0.716, 0.182, 0.152, 0.137, ink);
  e.oval(0.715, 0.094, 0.083, 0.076, c('#191823'));
  e.line([[0.658, 0.091], [0.697, 0.042], [0.747, 0.073]], 0.018, lapis);
  e.oval(0.768, 0.251, 0.096, 0.116, umber, 1, -0.27);
  e.oval(0.773, 0.25, 0.09, 0.11, ivory, 1, -0.27);
  for (let i = -3; i <= 3; i++) {
    const x = 0.748 + i * 0.04, y = 0.122 + 0.007 * i * i;
    e.oval(x, y, 0.027, 0.045, gold, 1, i * 0.27);
    e.oval(x, y, 0.016, 0.028, i % 2 ? red : jade);
    e.oval(x, y - 0.012, 0.008, 0.01, ivory);
  }
  e.line([[0.657, 0.227], [0.631, 0.36], [0.702, 0.424], [0.77, 0.442], [0.833, 0.395]], 0.019, gold);
  for (let i = 0; i < 6; i++) e.oval(0.646 + i * 0.023, 0.381 + Math.sin(0.27 * i) * 0.064, 0.01, 0.01, ivory);
  e.oval(0.65, 0.302, 0.021, 0.035, jade);
  e.oval(0.731, 0.28, 0.04, 0.019, red, 0.44, 0, 1);
  for (const x of [0.757, 0.831]) {
    e.line([[x - 0.026, 0.231], [x - 0.008, 0.22], [x + 0.019, 0.226]], [0.006, 0.01], umber);
    e.line([[x - 0.023, 0.245], [x - 0.007, 0.255], [x + 0.016, 0.255]], [0.01, 0.007], ink);
  }
  e.dab(0.809, 0.271, 1.21, 0.03, 0.007, umber, 0.8);
  e.dab(0.808, 0.311, 0.15, 0.037, 0.016, c('#c73732'));
  // The paired hands and bracelets leave the graduated panpipes visible at centre.
  e.line([[0.88, 0.431], [0.957, 0.553], [0.99, 0.383]], [0.11, 0.049], umber);
  e.line([[0.88, 0.431], [0.957, 0.553], [0.99, 0.383]], [0.088, 0.034], skin);
  for (let i = 0; i < 7; i++) {
    const x = 0.821 + 0.023 * i, y = 0.316 + 0.005 * i;
    const pipe: V2[] = [[x, y], [x + 0.012, 0.454 + 0.016 * i]];
    e.line(pipe, 0.028, ink);
    e.line(pipe, 0.016, i % 2 ? jade : ivory);
  }
  e.line([[0.825, 0.374], [0.976, 0.405]], 0.016, red);
  e.line([[0.832, 0.424], [0.974, 0.464]], 0.015, gold);
  const arm: V2[] = [[0.616, 0.423], [0.6, 0.552], [0.657, 0.582], [0.787, 0.415]];
  e.line(arm, [0.111, 0.062], umber);
  e.line(arm, [0.094, 0.044], skin);
  e.line([[0.598, 0.433], [0.582, 0.544], [0.644, 0.588], [0.766, 0.426]], [0.028, 0.01], ivory);
  for (const [x, y, a] of [[0.606, 0.489, 0.12], [0.756, 0.459, 0.7], [0.982, 0.437, 0.23]] as const) {
    e.dab(x, y, a, 0.087, 0.03, umber);
    e.dab(x, y, a, 0.081, 0.017, gold);
  }
  for (const side of [-1, 1]) {
    const x = 0.89 + side * 0.09, y = 0.394 - side * 0.01;
    e.oval(x, y, 0.036, 0.048, umber);
    e.oval(x, y, 0.029, 0.043, skin);
    for (let i = 0; i < 3; i++) e.dab(x - side * 0.018, y - i * 0.017, 0.68 * side, 0.069, 0.012, ivory);
  }
  e.brush(550, 0.022, 0.01, 0.042, 0.42);
}

/** Blue Canton porcelain. Keep the pot's handle open beneath her fingers. */
function service(e: Easel): void {
  const white = c('#fff5dc'), china = c('#d0dfde'), blue = c('#255285'), shadow = c('#393443'), gold = c('#d19445');
  e.shape([[0.163, 0.666], [0.61, 0.697], [0.822, 0.912], [0.128, 0.879]], c('#765338'));
  e.shape([[0.167, 0.678], [0.6, 0.702], [0.777, 0.88], [0.144, 0.849]], c('#9394a2'));
  e.line([[0.135, 0.86], [0.814, 0.901]], 0.013, gold);
  e.line([[0.133, 0.87], [0.819, 0.91]], 0.009, shadow);
  // Handle, thumb, fingers and the light along the spout.
  const handle: V2[] = [[0.245, 0.638], [0.193, 0.628], [0.19, 0.678], [0.243, 0.71]];
  e.line(handle, 0.031, blue);
  e.line(handle, 0.015, white);
  e.line([[0.161, 0.611], [0.206, 0.598], [0.234, 0.621]], [0.068, 0.033], c('#d48563'));
  for (let i = 0; i < 3; i++) {
    const x = 0.177 + i * 0.021;
    e.dab(x, 0.62 - i * 0.004, 1.19, 0.06, 0.017, c('#ffc497'));
  }
  const spout: V2[] = [[0.36, 0.696], [0.416, 0.666], [0.431, 0.634], [0.454, 0.629]];
  e.line(spout, [0.055, 0.012], blue);
  e.line(spout, [0.03, 0.009], white);
  // The repeated cobalt shoulder and foot bands tie the cups and bowls to the teapot.
  for (const [x, y, r, h, cup] of [[0.3, 0.68, 0.089, 0.078, false], [0.54, 0.693, 0.055, 0.069, false], [0.073, 0.743, 0.05, 0.042, true],
    [0.24, 0.796, 0.048, 0.036, true], [0.437, 0.79, 0.077, 0.055, false], [0.659, 0.813, 0.059, 0.045, true]] as const) {
    e.oval(x + 0.014, y + h, r * 1.32, 0.025, shadow, 0.7);
    e.oval(x, y + h * 0.86, r * 1.26, 0.019, china);
    e.oval(x, y + h * 0.9, r * 0.85, 0.012, blue);
    if (cup) {
      e.oval(x + r, y, 0.031, 0.025, white);
      e.oval(x + r, y, 0.02, 0.015, c('#787486'));
    }
    e.oval(x, y, r, h, china);
    e.oval(x - 0.28 * r, y, 0.59 * r, h * 0.93, white);
    e.oval(x, y - 0.63 * h, 0.95 * r, 0.015, blue);
    e.oval(x, y - 0.7 * h, 0.89 * r, 0.01, gold);
    e.oval(x, y - 0.73 * h, 0.81 * r, 0.009, cup ? c('#79472d') : white);
    for (let i = -3; i <= 3; i++) {
      const u = x + i * r * 0.26;
      e.dab(u, y + 0.009, e.near(1.51, 0.65), e.near(0.031, 0.014), 0.011, blue, 0.9);
      e.dab(u, y + 0.49 * h, e.near(0, 0.55), 0.019, 0.01, blue);
    }
  }
  e.dab(0.469, 0.724, -0.87, 0.118, 0.009, white);
  e.oval(0.506, 0.68, 0.009, 0.012, gold);
  e.oval(0.301, 0.612, 0.062, 0.024, white);
  e.dab(0.301, 0.607, 0, 0.102, 0.011, blue);
  e.oval(0.301, 0.584, 0.016, 0.012, gold);
  e.dab(0.299, 0.579, 0, 0.017, 0.008, white);
}

/** Mrs Riddle's profile turns out of the shadow of her cap. */
function riddle(e: Easel): void {
  const hair = c('#534241'), shade = c('#a56759'), rose = c('#de9179'), light = c('#ffd8af'), lace = c('#ece3d3');
  e.oval(0.478, 0.218, 0.134, 0.154, hair, 1, 0.29);
  e.oval(0.573, 0.236, 0.065, 0.078, c('#423438'));
  for (let i = 0; i < 70; i++) {
    const a = e.near(-0.92, 1.48);
    e.dab(0.47 + 0.137 * Math.cos(a), 0.241 + 0.155 * Math.sin(a), a + 1.16, 0.058, 0.021, e.about(e.of([hair, c('#92918a'), lace])), 0.82);
  }
  e.line([[0.477, 0.313], [0.487, 0.414]], [0.149, 0.109], shade);
  e.oval(0.443, 0.257, 0.103, 0.135, rose, 1, 0.3);
  e.shape([[0.365, 0.159], [0.432, 0.137], [0.493, 0.191], [0.484, 0.256], [0.522, 0.277], [0.482, 0.358],
    [0.43, 0.393], [0.384, 0.389], [0.351, 0.362], [0.348, 0.308], [0.322, 0.296], [0.351, 0.249], [0.344, 0.211]], c('#f2b994'));
  e.oval(0.393, 0.204, 0.044, 0.049, light, 0.75, 0, 0.79);
  e.oval(0.457, 0.291, 0.051, 0.032, c('#e4765f'), 0.62, -0.42, 0.72);
  e.line([[0.414, 0.134], [0.492, 0.161], [0.532, 0.26]], [0.048, 0.017], hair);
  e.dab(0.479, 0.155, 0.62, 0.103, 0.027, c('#887467'));
  for (const x of [0.366, 0.435]) {
    e.dab(x, 0.246, -0.05, 0.048, 0.029, shade, 0.52);
    e.dab(x, 0.224, -0.07, 0.04, 0.009, hair);
    e.dab(x, 0.267, -0.09, 0.032, 0.006, shade, 0.77);
  }
  e.line([[0.385, 0.249], [0.365, 0.294], [0.39, 0.299]], [0.011, 0.006], shade);
  e.dab(0.367, 0.278, -1.11, 0.046, 0.012, light);
  e.dab(0.387, 0.327, 0.08, 0.061, 0.012, c('#963b3a'));
  e.dab(0.39, 0.34, 0.08, 0.041, 0.013, rose);
  e.dab(0.403, 0.368, -0.02, 0.054, 0.018, light);
  e.oval(0.534, 0.274, 0.019, 0.031, rose, 1, 0.29);
  e.dab(0.536, 0.316, 1.57, 0.048, 0.015, lace);
  e.oval(0.54, 0.333, 0.01, 0.013, c('#fff4d6'));
}

/** Lady at the Tea Table. A glint on the gilt wall frame above the almost black silhouette. */
function tea(e: Easel): void {
  const black = c('#181921'), blue = c('#42435a'), linen = c('#eae8dd'), lilac = c('#9694a9'), gilt = c('#d8a75d');
  e.wash(c('#b8c9b9'), c('#7ba5ab'), 0.16, 2.2);
  e.dabs(380, e.in(0, 0, e.a, 0.68), (x, y) => e.about(e.seen(x, y), 0.088), 0.093, 0.036, -1.17, 0.47);
  const frame: V2[] = [[0.097, 0], [0.093, 0.129], [e.a, 0.106]];
  e.line(frame, 0.031, c('#836341'));
  e.line(frame, 0.022, gilt);
  e.line(frame, 0.007, c('#ffdea0'));
  e.line([[0.141, 0], [0.139, 0.096], [e.a, 0.071]], 0.009, c('#92734f'));
  e.shape([[0.037, 0.676], [0.111, 0.567], [0.181, 0.461], [0.384, 0.391], [0.415, 0.358], [0.537, 0.338], [0.602, 0.39],
    [0.73, 0.426], [0.806, 0.51], [e.a, 0.758], [0.159, 0.772]], black);
  for (let i = 0; i < 22; i++) {
    const x = e.near(0.446, 0.233), u = 0.47 + 0.69 * (x - 0.47);
    e.line([[x, 0.46], [u, 0.531], [u + e.near(0, 0.064), 0.68]], [0.026, 0.007], e.about(blue), 0.42);
  }
  e.line([[0.719, 0.453], [0.754, 0.536], [0.684, 0.704]], [0.057, 0.016], blue, 0.61);
  riddle(e);
  // Loose, interrupted strokes of white lace at the throat and cuff.
  for (let i = 0; i < 64; i++) {
    const x = e.near(0.47, 0.084), y = e.near(0.436, 0.023) - 6.2 * (x - 0.458) ** 2;
    e.dab(x, y, e.near(1.4, 0.68), 0.054, 0.017, e.about(e.of([linen, linen, lilac])), 0.86);
  }
  e.dab(0.458, 0.453, 1.59, 0.041, 0.022, gilt);
  e.dab(0.459, 0.459, 1.45, 0.023, 0.016, linen);
  e.shape([[0, 0.641], [e.a, 0.71], [e.a, 1], [0, 1]], c('#c3c3ce'));
  e.dabs(220, e.in(0, 0.719, e.a, 1), (x, y) => e.about(e.seen(x, y), 0.19), 0.123, 0.043, 0.18, 0.59);
  e.line([[0.232, 0.512], [0.102, 0.607], [0.166, 0.637]], [0.145, 0.086], black);
  e.line([[0.19, 0.515], [0.117, 0.543], [0.069, 0.602]], [0.035, 0.012], blue, 0.78);
  for (let i = 0; i < 18; i++) e.dab(e.near(0.147, 0.027), e.near(0.62, 0.041), e.near(0, 0.52), 0.048, 0.019, e.of([linen, lilac]));
  service(e);
  e.brush(1180, 0.049, 0.016, 0.052, 0.54);
  // A few sharp accents over the broad, wet marks.
  for (const x of [0.366, 0.435]) {
    e.dab(x, 0.252, -0.12, 0.035, 0.013, linen, 0.88);
    e.dab(x - 0.007, 0.249, -0.09, 0.015, 0.013, c('#352b34'));
    e.line([[x - 0.018, 0.248], [x - 0.006, 0.242], [x + 0.019, 0.247]], [0.006, 0.008], black, 0.79);
  }
  e.dab(0.538, 0.334, 1.56, 0.026, 0.014, c('#fff6df'));
}

export const SMALL_PAINTINGS: Readonly<Record<number, (e: Easel) => void>> = { 920555: musician, 10391: tea };
