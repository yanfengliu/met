/**
 * Three pastels and two oils without free samples. New sketches from the subjects and broad
 * colour groupings in The Met's public records. Distances are in picture heights.
 */
import { mixed, rgb, times } from './easel.js';
import type { Easel, V2 } from './easel.js';

const c = rgb;

/** Planes of warm light, one cheek in shadow, a few sharp marks for the features. */
function face(e: Easel, x: number, y: number, h: number, look: number): void {
  const warm = c('#edab7e'), light = c('#ffd59f'), shade = c('#a75941'), dark = c('#3c2424');
  const mid = x + h * 0.144 * look;
  e.oval(x, y, h * 0.392, h * 0.495, shade);
  e.oval(x - h * 0.045, y - h * 0.018, h * 0.326, h * 0.461, warm);
  e.oval(x - h * 0.11, y - h * 0.202, h * 0.24, h * 0.15, light, 0.85, -0.24, 0.45);
  for (const side of [-1, 1]) {
    const u = mid + side * h * 0.147;
    e.oval(u, y + 0.139 * h, 0.134 * h, 0.087 * h, c('#e3694e'), 0.64, -0.38 * side, 0.65);
    e.dab(u, y, 0, 0.189 * h, 0.121 * h, shade, 0.61);
    e.dab(u, y - h * 0.074, -0.15 * side, 0.183 * h, 0.036 * h, dark, 0.85);
    e.dab(u, y + 0.021 * h, 0, h * 0.143, h * 0.054, light);
    e.dab(u + look * h * 0.018, y + 0.009 * h, 0, h * 0.093, h * 0.064, dark);
  }
  e.line([[mid, y], [mid + look * h * 0.058, y + h * 0.161]], [0.019 * h, 0.087 * h], light);
  e.dab(mid, y + 0.193 * h, 0, 0.101 * h, 0.031 * h, shade);
  e.dab(mid, y + 0.282 * h, -0.085, 0.207 * h, 0.051 * h, c('#913c35'));
  e.dab(mid, y + 0.387 * h, 0, 0.142 * h, 0.062 * h, light, 0.71);
}

/** Glackens. Three companions moving through the darker crowd under the shop awnings. */
function shops(e: Easel): void {
  const black = c('#26212a'), cream = c('#faf1d6'), rose = c('#dc6148');
  e.wash(c('#d7c198'), c('#817a77'), 0.16, 2);
  for (let i = 0; i < 16; i++) {
    const x = e.r() * e.a;
    e.dab(x, 0.145, 1.63, 0.38, 0.084, e.of([cream, black, rose, c('#556462')]), 0.46);
  }
  e.line([[0, 0.234], [0.48, 0.166], [1.07, 0.039]], [0.104, 0.035], c('#613f35'), 0.82);
  for (let i = 0; i < 26; i++) {
    const x = e.a * e.r(), y = e.near(0.29, 0.094), coat = e.about(black, 0.14);
    e.dab(x, y + 0.295, 1.63, 0.51, 0.132, coat);
    e.oval(x, y, 0.042, 0.061, e.about(c('#bd8666'), 0.15));
    e.dab(x, y - 0.045, e.near(0, 0.24), 0.149, 0.041, coat);
  }
  for (const [x, y, cloth, hat, plume, turn] of [
    [0.207, 0.346, '#583b3c', '#24222b', '#d1563b', 0.72],
    [0.86, 0.321, '#343443', '#553a33', '#dfae6c', -0.7],
    [0.543, 0.302, '#407165', '#ebcfa9', '#c44331', -0.44],
  ] as const) {
    const wool = c(cloth), brim = c(hat), lean = turn * 0.09;
    e.line([[x, y + 0.219], [x + lean, 1.06]], [0.293, 0.422], times(wool, 0.72));
    e.oval(x, y + 0.28, 0.174, 0.19, wool);
    for (let i = 0; i < 7; i++) {
      const u = x + e.near(0, 0.135);
      e.line([[u, y + 0.157], [x + (u - x) * 0.51, 0.729], [u + lean, 1]], [0.031, 0.066], e.about(wool, 0.14), 0.74);
    }
    e.line([[x - 0.092, y + 0.101], [x - 0.004, y + 0.236], [x + 0.08, y + 0.099]], [0.048, 0.017], cream);
    e.dab(x, y + 0.208, -0.24, 0.129, 0.054, rose);
    e.oval(x, y - 0.008, 0.129, 0.121, black);
    face(e, x + turn * 0.038, y + 0.014, 0.21, turn);
    e.oval(x - 0.016, y - 0.108, 0.119, 0.074, times(brim, 0.7));
    e.oval(x, y - 0.077, 0.195, 0.037, brim, 1, -0.23 * turn);
    for (let i = 0; i < 12; i++) e.dab(e.near(x - 0.043, 0.074), e.near(y - 0.153, 0.033), e.near(-1.33, 0.54), 0.082, 0.033, e.about(c(plume), 0.19));
    const glove = c('#e7ba8b');
    if (turn > 0) {
      e.line([[x - 0.106, 0.563], [x - 0.114, 0.72], [x + 0.066, 0.649]], [0.141, 0.074], times(wool, 0.66));
      e.dab(x + 0.038, 0.656, 1.14, 0.079, 0.018, cream);
      e.dab(x + 0.088, 0.622, -0.88, 0.104, 0.056, glove);
    } else {
      const v = 0.757 - 0.159 * turn;
      e.line([[x + 0.112, y + 0.229], [x + 0.153, 0.74], [x - 0.031, v]], [0.124, 0.065], times(wool, 0.64));
      e.dab(x + 0.018, v - 0.02, 1.09, 0.072, 0.014, cream);
      e.dab(x - 0.042, v, -0.23, 0.11, 0.056, glove);
    }
  }
  e.line([[0.398, 0.534], [0.355, 0.756], [0.62, 0.694]], [0.116, 0.07], c('#25463e'));
  e.dab(0.589, 0.698, 1.27, 0.077, 0.016, cream);
  e.dab(0.641, 0.681, -0.47, 0.107, 0.055, c('#f1be94'));
  e.brush(1410, 0.056, 0.012, 0.076, 0.55);
}

/** Davies. A resting figure in a long ochre dress. The lifted knee interrupts the dark landscape band. */
function reclining(e: Easel): void {
  const umber = c('#4b3932'), gold = c('#dfa16d'), light = c('#ffe1b6'), plum = c('#82463e');
  e.wash(c('#969393'), c('#756965'), 0.11, 1.7);
  e.shape([[0, 0.409], [0.22, 0.339], [0.496, 0.45], [0.94, 0.282], [1.332, 0.34], [1.332, 0.633], [0, 0.681]], c('#405653'));
  e.dabs(370, e.in(0, 0.316, e.a, 0.758), (x, y) => e.about(e.seen(x, y), 0.106), 0.147, 0.027, -0.14);
  e.oval(0.701, 0.679, 0.614, 0.068, umber, 0.85, -0.031, 0.51);
  e.line([[0.078, 0.584], [0.306, 0.443], [0.592, 0.609]], [0.078, 0.197], plum);
  e.line([[0.112, 0.531], [0.29, 0.39], [0.546, 0.553]], [0.01, 0.071], gold);
  e.dab(0.073, 0.58, -0.44, 0.12, 0.049, umber);
  e.line([[0.027, 0.656], [0.091, 0.67], [0.214, 0.637]], [0.026, 0.092], umber);
  e.shape([[0.13, 0.591], [0.356, 0.557], [0.516, 0.474], [0.754, 0.506], [0.977, 0.421],
    [1.082, 0.512], [0.96, 0.596], [0.731, 0.612], [0.524, 0.697], [0.145, 0.683]], c('#bd7451'));
  for (let i = 0; i < 10; i++) {
    const d = 0.014 * i;
    e.line([[0.151, 0.592 + d * 0.66], [0.521, 0.475 + d * 1.43], [0.765, 0.513 + d * 0.65]], [0.034, 0.013], e.about(i % 3 ? gold : plum), 0.79);
  }
  e.dab(0.917, 0.507, -0.39, 0.315, 0.151, plum);
  e.dab(0.898, 0.468, -0.41, 0.164, 0.048, gold);
  e.line([[0.761, 0.487], [0.804, 0.613]], 0.034, c('#3a575d'));
  e.oval(1.078, 0.393, 0.114, 0.097, c('#372933'));
  e.oval(1.199, 0.415, 0.055, 0.057, umber);
  e.oval(1.026, 0.401, 0.07, 0.084, c('#f1ae7e'), 1, 0.42);
  e.dab(1.044, 0.336, 0.33, 0.136, 0.048, umber);
  e.dab(1.022, 0.473, 0.94, 0.095, 0.014, light);
  e.dab(1.004, 0.4, -0.27, 0.046, 0.016, umber);
  e.dab(0.988, 0.449, -0.18, 0.027, 0.011, plum);
  // The propped elbow and the sleeve of the arm laid across the folds.
  e.line([[0.997, 0.505], [1.169, 0.596], [1.094, 0.434]], [0.101, 0.038], plum);
  e.line([[1.181, 0.59], [1.095, 0.449]], [0.033, 0.016], gold);
  e.dab(1.092, 0.449, 1.45, 0.066, 0.035, light);
  e.line([[0.966, 0.517], [0.797, 0.592], [0.646, 0.56]], [0.094, 0.051], plum);
  e.line([[0.966, 0.504], [0.795, 0.58], [0.646, 0.542]], [0.048, 0.02], gold);
  e.dab(0.663, 0.559, 1.42, 0.069, 0.019, light);
  e.dab(0.625, 0.542, 0.11, 0.089, 0.035, c('#e9a47f'));
  e.brush(1250, 0.064, 0.011, 0.076, 0.57);
}

/** Frazier. A close profile on a crumpled white pillow, drawn with soft-edged chalk. */
function asleep(e: Easel): void {
  const pillow = c('#f3ebd3'), lilac = c('#9693a1'), hair = c('#793725'), dark = c('#40272b'), light = c('#ffdaaa');
  e.wash(c('#98867e'), c('#beb6b3'), 0.155, 1.9);
  e.oval(0.816, 0.633, 0.885, 0.495, pillow, 0.96, 0.142, 0.28);
  for (let i = 0; i < 55; i++) {
    const x = e.r() * e.a;
    e.line([[0.788, 0.558], [x * 0.81, 0.73], [x, e.near(0.96, 0.1)]], [0.071, 0.012], e.about(e.of([pillow, lilac])), 0.41);
  }
  e.oval(0.714, 0.707, 0.396, 0.101, c('#8f695b'), 0.66, -0.011, 0.93);
  e.oval(0.873, 0.317, 0.531, 0.266, dark, 1, 0.189, 0.22);
  for (let i = 0; i < 210; i++) {
    const a = e.near(-1.347, 1.85);
    e.dab(0.868 + 0.463 * Math.cos(a), 0.373 + 0.211 * Math.sin(a), a + 1.24, 0.217, 0.049, e.about(hair, 0.158), 0.78);
  }
  e.dab(1.081, 0.556, 0.163, 0.596, 0.29, c('#be795b'));
  e.oval(0.79, 0.501, 0.332, 0.24, c('#df8e67'), 1, 0.241, 0.13);
  e.shape([[0.464, 0.368], [0.661, 0.295], [0.847, 0.457], [0.97, 0.506], [0.93, 0.631], [0.768, 0.748],
    [0.648, 0.726], [0.571, 0.656], [0.49, 0.631], [0.433, 0.64], [0.469, 0.542], [0.437, 0.459]], c('#f8c190'));
  e.oval(0.552, 0.418, 0.1, 0.09, light, 0.83, 0.24, 0.61);
  e.oval(0.75, 0.601, 0.138, 0.073, c('#e87661'), 0.78, -0.142, 0.95);
  e.oval(0.937, 0.483, 0.041, 0.07, c('#e49474'), 1, 0.51);
  e.line([[0.534, 0.523], [0.584, 0.471], [0.674, 0.452]], [0.014, 0.026], hair);
  e.line([[0.552, 0.563], [0.612, 0.566], [0.661, 0.531]], [0.023, 0.009], dark);
  e.line([[0.52, 0.536], [0.473, 0.618], [0.533, 0.614]], [0.014, 0.033], light);
  e.dab(0.549, 0.617, 0, 0.041, 0.016, hair);
  e.dab(0.598, 0.67, -0.38, 0.096, 0.026, c('#a6413e'));
  e.dab(0.702, 0.703, -0.24, 0.102, 0.044, light);
  e.oval(1.393, 0.666, 0.364, 0.343, c('#adc2cb'), 1, -0.54, 0.26);
  for (let i = 0; i < 26; i++) e.dab(e.near(1.178, 0.103), e.near(0.596, 0.143), e.near(0.672, 0.53), 0.184, 0.043, e.about(pillow), 0.83);
  e.brush(2020, 0.062, 0.017, 0.063, 0.56);
  e.dab(0.541, 0.606, -0.19, 0.069, 0.014, hair, 0.74);
  e.line([[0.492, 0.61], [0.536, 0.547], [0.586, 0.507]], [0.022, 0.009], light);
  e.line([[0.926, 0.508], [0.966, 0.446], [0.997, 0.483], [0.951, 0.529]], [0.009, 0.024], hair, 0.57);
  e.line([[0.717, 0.257], [0.854, 0.312], [0.912, 0.448]], [0.095, 0.013], hair, 0.67);
}

/** Luks. Broad flat patches of blue against olive, with both hands cupped around the baseball. */
function baseball(e: Easel): void {
  const navy = c('#172840'), blue = c('#335896'), sky = c('#759fc6'), hair = c('#40281d');
  const peach = c('#eba374'), ochre = c('#ebaf51'), cream = c('#fff2c5');
  e.wash(c('#182a28'), c('#4a533e'), 0.22, 2.2);
  e.dabs(125, e.in(0, 0, e.a, 1), (x, y) => e.about(e.seen(x, y), 0.088), 0.183, 0.063, -0.92, 0.5);
  e.oval(0.436, 1.029, 0.446, 0.208, c('#82634c'));
  e.shape([[0.174, 0.434], [0.325, 0.357], [0.524, 0.358], [0.703, 0.433], [0.649, 0.889], [0.18, 0.861]], blue);
  for (let i = 0; i < 9; i++) {
    const x = 0.242 + i * 0.044;
    e.line([[x, 0.466], [x - 0.037, 0.591], [x + 0.012, 0.781]], [0.053, 0.024], e.about(i % 3 ? navy : sky), 0.75);
  }
  e.dab(0.413, 0.378, 1.54, 0.209, 0.177, c('#c3784d'));
  e.shape([[0.296, 0.334], [0.429, 0.467], [0.267, 0.411]], ochre);
  e.shape([[0.565, 0.331], [0.429, 0.467], [0.59, 0.409]], cream);
  e.line([[0.425, 0.462], [0.437, 0.671]], [0.039, 0.017], navy);
  for (const y of [0.499, 0.562, 0.625]) e.oval(0.431, y, 0.011, 0.01, ochre);
  e.oval(0.41, 0.181, 0.168, 0.12, hair);
  for (const x of [0.275, 0.549]) e.oval(x, 0.27, 0.025, 0.048, peach);
  face(e, 0.411, 0.25, 0.341, -0.26);
  for (let i = 0; i < 82; i++) {
    const a = e.near(-1.59, 1.414), x = 0.412 + 0.141 * Math.cos(a), y = 0.233 + 0.131 * Math.sin(a);
    e.dab(x, y + 0.03 * e.r(), e.near(1.03, 0.691), 0.103, 0.047, e.about(i % 3 ? hair : c('#985930'), 0.123));
  }
  for (const side of [-1, 1]) {
    const arm: V2[] = [[0.419 + side * 0.244, 0.499], [0.415 + side * 0.293, 0.731], [0.424 + side * 0.172, 0.842]];
    e.line(arm, [0.192, 0.142], navy);
    e.line(arm, [0.176, 0.087], blue);
    e.dab(0.394 + side * 0.28, 0.59, 1.6 - side * 0.18, 0.262, 0.064, sky, 0.67);
    e.line([[0.409 + side * 0.335, 0.642], [0.42 + side * 0.245, 0.717], [0.432 + side * 0.313, 0.695]], [0.011, 0.033], navy, 0.7);
    e.dab(0.417 + side * 0.163, 0.83, 1.6 + side * 0.33, 0.153, 0.043, ochre);
    e.dab(0.429 + side * 0.1, 0.861, -side * 0.248, 0.174, 0.096, peach);
  }
  e.brush(655, 0.056, 0.022, 0.046, 0.48);
  e.oval(0.428, 0.827, 0.094, 0.093, c('#65433a'));
  e.oval(0.426, 0.819, 0.088, 0.089, (x, y) => mixed(cream, c('#9e917e'), 0.51 + 2.9 * (x + y - 1.25)));
  for (const side of [-1, 1]) {
    e.line([[0.425 + side * 0.058, 0.756], [0.425 + side * 0.03, 0.808], [0.425 + side * 0.052, 0.883]], 0.006, c('#aa4438'));
    for (let i = 0; i < 5; i++) e.dab(0.425 + side * (0.033 + 0.005 * (i - 2) ** 2), 0.766 + i * 0.025, side * 0.26, 0.019, 0.008, c('#a14033'));
    for (let i = 0; i < 3; i++) e.dab(0.426 + side * (0.099 - 0.019 * i), 0.853 + 0.024 * i, side * 0.24, 0.093, 0.021, c('#ffc18f'));
  }
}

/** Belcher. A child stepping forward in a checked coat and brilliant red mittens. */
function mitts(e: Easel): void {
  const black = c('#252329'), russet = c('#80432b'), green = c('#577955'), mint = c('#99b48b'), linen = c('#f9ddb0');
  e.wash(c('#43382f'), c('#a46646'), 0.204, 2.6);
  e.wash(c('#d29059'), c('#603824'), 0.202, 1.88, 0.797, 1);
  e.oval(0.363, 0.924, 0.267, 0.039, c('#391f1d'), 0.81, -0.076, 0.44);
  for (const [x, y] of [[0.389, 0.854], [0.238, 0.934]] as const) {
    e.dab(x, 0.778, 1.52, 0.257, 0.079, c('#a79276'));
    e.line([[x, y - 0.112], [x, y], [x - 0.058, y + 0.002]], [0.085, 0.048], black);
    e.dab(x - 0.021, y - 0.063, 1.58, 0.083, 0.018, c('#735346'));
  }
  e.shape([[0.177, 0.43], [0.437, 0.433], [0.521, 0.723], [0.431, 0.75], [0.247, 0.741], [0.091, 0.706]], c('#3b3041'));
  for (let i = 0; i < 8; i++) e.line([[0.216 + 0.027 * i, 0.496], [0.12 + 0.047 * i, 0.711]], [0.05, 0.019], e.about(black, 0.107));
  e.shape([[0.144, 0.281], [0.327, 0.209], [0.454, 0.282], [0.422, 0.461], [0.477, 0.599], [0.318, 0.641], [0.126, 0.585]], green);
  for (let i = 0; i < 7; i++) {
    e.dab(0.178 + 0.04 * i, 0.442, 1.476, 0.299, 0.016, mint, 0.64);
    e.dab(0.301, 0.318 + i * 0.041, 0.078, 0.267, 0.018, black, 0.49);
  }
  e.line([[0.222, 0.243], [0.321, 0.544], [0.381, 0.249]], [0.062, 0.079], linen);
  e.oval(0.297, 0.157, 0.123, 0.119, c('#442420'));
  face(e, 0.292, 0.174, 0.203, -0.38);
  for (let i = 0; i < 42; i++) {
    const a = e.near(-1.462, 1.955);
    e.dab(0.298 + 0.105 * Math.cos(a), 0.158 + 0.075 * Math.sin(a), a + 0.66, 0.093, 0.041, e.about(i % 2 ? russet : black, 0.1));
  }
  for (const side of [-1, 1]) {
    const x = 0.302 + side * 0.19, y = 0.524 - side * 0.054;
    e.line([[0.301 + side * 0.124, 0.31], [x, 0.413], [x, y]], [0.141, 0.094], c('#29392c'));
    e.line([[0.301 + side * 0.124, 0.31], [x, 0.413], [x, y]], [0.124, 0.078], green);
    e.dab(x - 0.014, 0.388, 1.54 - side * 0.31, 0.134, 0.03, mint);
    e.dab(x, y, 0, 0.111, 0.057, c('#952423'));
    e.oval(x, y + 0.046, 0.054, 0.07, c('#e52c21'), 1, side * 0.192);
    e.dab(x - side * 0.056, y + 0.031, -side * 0.92, 0.077, 0.038, c('#fa4431'));
    e.dab(x - 0.016, y + 0.044, 1.42, 0.067, 0.018, c('#ff7950'));
  }
  e.brush(760, 0.048, 0.013, 0.048, 0.49);
}

export const AMERICAN_FIGURES: Readonly<Record<number, (e: Easel) => void>> = {
  19265: shops, 10688: reclining, 10906: asleep, 19316: baseball, 843724: mitts,
};
