/**
 * Two small pictures of public life without free samples. The motorcar follows the groups and
 * light in The Met's small preview. For the silver print only the subject and format are known.
 * Distances here are in picture heights. See docs/research/painted-works.md.
 */
import { drift, rgb, times } from './easel.js';
import type { Easel, Rgb } from './easel.js';

const c = rgb;

/** Daylight on faces against the dark coats, a suggestion of an eye and a turned profile. */
function rider(e: Easel, x: number, y: number, w: number, turn: number, lit: Rgb): void {
  e.oval(x, y, w, w * 1.25, c('#4b332f'));
  const cheek = x + turn * w * 0.35;
  e.oval(cheek, y + 0.25 * w, w * 0.76, w, lit);
  e.dab(cheek + turn * w * 0.58, y + 0.32 * w, 0.63 * turn, w * 1.03, w * 0.45, c('#f5c593'), 0.9);
  e.dab(cheek - turn * w * 0.22, y + w * 0.52, -0.3, 0.77 * w, 0.49 * w, c('#cb5241'), 0.82);
  e.dab(cheek + turn * w * 0.2, y, -0.16 * turn, 0.62 * w, 0.22 * w, c('#382320'));
  e.dab(cheek + turn * w * 0.41, y + w * 0.82, 0.15, 0.62 * w, 0.19 * w, c('#842830'));
}

/** John Sloan, Gray and Brass. It is the occupants and the gleam of the open car that fill the frame. */
export function motorcar(e: Easel): void {
  const coat = c('#273339'), shadow = c('#1d1d20'), russet = c('#75432b'), peach = c('#e6a273');
  const enamel = c('#5c7881'), brass = c('#b7863b'), straw = c('#fbd985'), flash = c('#fff5c9');
  // The stone frontage and people on foot, well behind the passengers.
  e.wash(c('#888780'), c('#d1bc96'), 0.14, 1.8);
  for (let i = 0; i < 13; i++) {
    const x = 0.11 * i;
    e.line([[x, 0], [x - 0.018, 0.25]], e.near(0.066, 0.024), e.about(c('#676965'), 0.155), 0.56);
  }
  e.line([[0, 0.12], [e.a, 0.077]], 0.035, c('#e5d3ae'), 0.58);
  for (let i = 0; i < 20; i++) {
    const x = i * 0.066, y = e.near(0.261, 0.039), cloth = e.about(coat, 0.12);
    e.line([[x, y + 0.056], [x + e.near(0.018, 0.05), 0.61]], [0.069, 0.097], cloth);
    e.oval(x, y, 0.025, 0.04, e.about(c('#b27753'), 0.13));
    e.dab(x, y - 0.022, e.near(0.08, 0.32), 0.086, 0.03, i % 5 ? cloth : straw);
  }
  e.line([[0.831, -0.05], [0.82, 0.36]], 0.024, c('#e7dfba'));
  e.brush(620, 0.084, 0.021, 0.08, 0.78);

  // A tall hat at left, a spray of flowers and a fur stole in the middle, the driver's peaked cap at right.
  e.oval(0.31, 0.733, 0.25, 0.32, coat);
  e.shape([[0.3, 0.477], [0.405, 0.458], [0.418, 0.676]], c('#ead9ae'));
  e.dab(0.364, 0.529, 0, 0.077, 0.037, shadow);
  rider(e, 0.338, 0.402, 0.074, 1, c('#d58c5b'));
  e.shape([[0.236, 0.34], [0.214, 0.192], [0.369, 0.185], [0.383, 0.334]], shadow);
  e.dab(0.313, 0.333, -0.07, 0.288, 0.046, c('#10161b'));
  e.line([[0.236, 0.218], [0.254, 0.312]], 0.032, enamel, 0.53);
  e.dab(0.393, 0.438, -0.1, 0.09, 0.022, c('#4b362c'));

  e.oval(0.64, 0.65, 0.226, 0.24, russet);
  e.oval(0.659, 0.464, 0.105, 0.148, c('#e5b287'));
  rider(e, 0.652, 0.363, 0.092, -1, c('#f2b88d'));
  e.oval(0.651, 0.243, 0.131, 0.099, shadow);
  e.dab(0.635, 0.285, -0.132, 0.427, 0.072, c('#101b1f'));
  for (let i = 0; i < 29; i++) {
    e.dab(e.near(0.718, 0.073), e.near(0.198, 0.052), e.near(-1.05, 1.1), 0.081, 0.031,
      e.about(e.of([c('#ecdad5'), c('#c09285'), c('#8a6766'), c('#ece4bb')])));
  }
  for (let i = 0; i < 132; i++) {
    const t = e.near(0, 1);
    e.dab(0.65 + 0.188 * t, e.near(0.567 - 0.105 * t * t, 0.058), e.near(0.65 * t, 0.51),
      0.1, 0.033, e.about(e.of([russet, c('#462c23'), c('#ae5726')]), 0.119));
  }
  e.oval(1.108, 0.687, 0.285, 0.329, c('#364047'));
  e.line([[0.985, 0.47], [0.787, 0.742]], [0.143, 0.098], coat);
  e.dab(1.099, 0.516, 1.117, 0.331, 0.075, c('#49606a'));
  rider(e, 0.993, 0.313, 0.085, -1, c('#ba764f'));
  e.dab(0.994, 0.218, 0.094, 0.268, 0.117, coat);
  e.dab(0.946, 0.268, -0.077, 0.236, 0.042, shadow);
  e.dab(1.004, 0.248, 0.086, 0.14, 0.016, straw);
  e.dab(0.986, 0.43, -0.24, 0.199, 0.078, shadow);
  e.dab(0.893, 0.702, -0.57, 0.341, 0.058, c('#111a1b'));

  // The high blue-grey side sweeps across the lap robes, with brass strips, a horn and the running light.
  e.shape([[-0.1, 0.566], [0.214, 0.575], [0.312, 0.658], [0.932, 0.768], [1.3, 0.716], [1.3, 1.1], [-0.1, 1.1]], enamel);
  e.shape([[0, 0.828], [0.331, 0.757], [0.915, 0.852], [1.3, 0.788], [1.3, 1.1], [0, 1.1]], c('#2a484f'));
  e.line([[0.015, 0.589], [0.193, 0.59], [0.294, 0.669], [0.927, 0.788], [1.27, 0.737]], 0.029, brass);
  e.line([[0.262, 0.674], [0.91, 0.79]], [0.026, 0.009], straw);
  e.line([[0.442, 0.731], [0.439, 0.919], [0.844, 1.017]], 0.019, c('#bd9c59'));
  e.line([[0.679, 0.666], [0.826, 0.664], [0.947, 0.579]], 0.034, brass);
  e.oval(0.718, 0.663, 0.072, 0.042, c('#313337'));
  e.line([[0.944, 0.58], [0.709, 0.552]], [0.023, 0.123], brass);
  e.oval(0.708, 0.553, 0.034, 0.078, straw);
  e.oval(0.703, 0.553, 0.023, 0.063, c('#4c311a'));
  e.dab(0.804, 0.55, 0.099, 0.145, 0.02, flash);
  e.oval(0.144, 0.754, 0.119, 0.137, shadow);
  e.oval(0.126, 0.75, 0.094, 0.124, brass);
  e.oval(0.114, 0.754, 0.069, 0.092, straw);
  e.dab(0.093, 0.728, -0.92, 0.096, 0.053, flash);
  e.dab(0.749, 0.722, 0.202, 0.165, 0.062, peach);
  e.dab(0.366, 0.783, 0.162, 0.329, 0.041, c('#98acac'), 0.85);
  e.brush(1740, 0.047, 0.018, 0.069, 0.57);
}

/** An empty midway booth. The Met has no image for this record. Treat the print like the other silver prints. */
export function booth(e: Easel): void {
  const black = c('#272929'), stripe = c('#565454'), white = c('#e3ded4');
  e.wash(c('#c9d2d3'), c('#585351'), 0.18);
  // A canvas back in shade and a run of light bulbs below the awning.
  e.shape([[0.162, 0.08], [1.13, 0.046], [1.239, 0.917], [0.083, 0.894]],
    (x, y) => times(stripe, 0.84 + 0.24 * Math.sin(x * 44) + 0.21 * drift(x, y, 1.5) - 0.33 * y));
  e.line([[0.102, 0.296], [1.152, 0.253]], 0.062, black);
  for (let i = 0; i < 15; i++) {
    e.oval(0.144 + i * 0.071, 0.298 - i * 0.003, 0.013, 0.013, white, e.near(0.78, 0.21));
  }
  for (let i = 0; i < 12; i++) {
    const x = 0.145 + i * 0.081;
    e.shape([[x, 0.09], [x + 0.086, 0.086], [x + 0.083 + 0.012 * i, 0.251], [x - 0.009 + 0.012 * i, 0.259]], (u, v) =>
      times(i % 2 ? white : stripe, 1.25 - 1.9 * v + 0.14 * Math.sin(u * 80 + v * 4)));
  }
  e.line([[0.114, 0.28], [0.077, 0.9]], 0.055, black);
  e.line([[0.092, 0.28], [0.059, 0.9]], 0.014, white);
  e.line([[1.13, 0.226], [1.206, 0.874]], 0.065, black);
  e.line([[1.121, 0.226], [1.197, 0.874]], 0.015, white);
  e.line([[0.278, 0.687], [0.347, 0.451], [0.604, 0.462]], 0.031, black);
  e.line([[0.46, 0.77], [0.505, 0.39], [0.607, 0.388]], 0.026, white);
  for (let i = 0; i < 4; i++) e.line([[0.49, 0.474 + i * 0.06], [0.663, 0.474 + i * 0.06]], 0.02, stripe);
  e.line([[0.483, 0.71], [0.63, 0.382]], 0.026, white);
  e.line([[0.44, 0.436], [0.656, 0.432], [0.91, 0.484]], 0.019, c('#979490'));
  e.line([[0.432, 0.428], [0.674, 0.429]], 0.04, white);
  e.oval(0.96, 0.49, 0.155, 0.178, black);
  for (let i = 0; i < 5; i++) {
    e.oval(0.927, 0.465, 0.149 - 0.029 * i, 0.166 - 0.032 * i, (x, y) => times(i % 2 ? black : white, 1.58 - 0.4 * x - 0.64 * y));
  }
  // Wire screen in front of the seat.
  for (let i = 0; i < 14; i++) {
    const x = 0.139 + i * 0.045;
    e.line([[x + 0.024, 0.332], [x, 0.728]], 0.007, white, 0.32);
    if (i < 8) e.line([[0.138, 0.353 + 0.047 * i], [0.759, 0.333 + 0.047 * i]], 0.006, white, 0.23);
  }
  e.oval(0.437, 0.687, 0.354, 0.071, white);
  e.oval(0.438, 0.693, 0.327, 0.055, c('#757576'));
  e.shape([[0.086, 0.688], [0.245, 0.749], [0.595, 0.752], [0.787, 0.699], [0.753, 0.915], [0.111, 0.929]],
    (x, y) => times(c('#9e9e9c'), 0.93 + 0.45 * Math.cos((x - 0.32) * 9) - 1.6 * (y - 0.69) + 0.2 * drift(x, y, 1.3)));
  for (let i = 0; i < 7; i++) e.dab(e.near(0.426, 0.236), e.near(0.686, 0.03), 0, 0.102, 0.008, white);
  for (const y of [0.726, 0.829]) {
    e.line([[0.097, y], [0.21, y + 0.03], [0.453, y + 0.043], [0.606, y + 0.04], [0.758, y + 0.01]], 0.014, black, 0.68);
  }
  e.shape([[0, 0.869], [e.a, 0.767], [e.a, 1], [0, 1]], c('#827970'));
  e.line([[0, 0.911], [e.a, 0.823]], 0.009, white, 0.72);
  e.line([[0, 0.971], [e.a, 0.887]], 0.023, black);
  for (const [x, y] of [[0.838, 0.842], [0.934, 0.834], [1.035, 0.852]] as const) {
    e.oval(x + 0.033, y + 0.042, 0.069, 0.016, black, 0.89);
    e.oval(x, y, 0.05, 0.05, (u, v) =>
      times(white, 1.16 - 145 * ((u - x + 0.019) ** 2 + (v - y + 0.024) ** 2)));
  }
}
