/**
 * Four American Wing subjects without free samples. The Met's records and small public previews guide the grouping.
 * These are estimates of the light, colours and marks, drawn from scratch. Coordinates are in picture heights.
 */
import { drift, eased, held, mixed, rgb, times } from './easel.js';
import type { Easel, Rgb, V2 } from './easel.js';
import { field, ridge, sky, water, wood } from './scenes.js';

const c = rgb;

/** A fir, with broken tiers of boughs either side of a fine leader. */
function fir(e: Easel, x: number, y: number, h: number, tone: Rgb): void {
  const lean = e.near(0, 0.07) * h;
  e.line([[x, y], [x + lean, y - h]], [0.055 * h, 0.003], times(tone, 0.8));
  for (let i = 0; i < 8 + h * 45; i++) {
    const t = e.r() * 0.88, side = i % 2 ? -1 : 1;
    const span = h * (0.03 + t * e.near(0.17, 0.07));
    const u = x + (1 - t) * lean, v = y - (1 - t) * h;
    e.line([[u, v], [u + side * span, v + span * e.near(0.34, 0.4)]], [0.1 * h, 0.003], e.about(tone, 0.052), 0.87);
  }
}

/** Duncanson, Lake Superior. Blue hills almost dissolve into the sky behind the boats. */
function superior(e: Easel): void {
  sky(e, { top: '#91949a', low: '#e5ccab', cloud: '#d6c7b9', under: '#82838c', much: 0.52, size: 1.15 }, 0.43);
  e.oval(0.84, 0.275, 0.56, 0.079, c('#f6d7b6'), 0.55, -0.03, 1.8);
  ridge(e, [0.3, 0.26, 0.293, 0.277, 0.31, 0.342, 0.305, 0.33, 0.32, 0.31, 0.33, 0.32], 0.48, c('#83808b'), c('#c3b4ad'), 0.012);
  ridge(e, [0.31, 0.333, 0.375, 0.365, 0.383, 0.41, 0.408, 0.401, 0.392, 0.36], 0.48, c('#646e7c'), c('#a4a3a0'));
  ridge(e, [0.38, 0.4, 0.408, 0.433, 0.453, 0.466, 0.46, 0.445, 0.442, 0.411], 0.473, c('#52606a'), c('#626e73'), 0.008);
  e.shape([[0, 0.37], [0.24, 0.418], [0.55, 0.463], [0.55, 0.475], [0, 0.475]], c('#3e463e'));
  for (let i = 0; i < 70; i++) {
    const x = e.r() * 0.54, h = e.near(0.13, 0.046) * (1 - x * 1.6);
    fir(e, x, 0.474, h, e.about(c('#3c443d'), 0.06));
  }
  water(e, 0.471, 1, c('#8b949d'), { mirror: 0.73, stir: 0.4, sparkle: c('#e3d2b5') });
  for (let i = 0; i < 95; i++) {
    const x = e.near(0.91, 0.56), y = e.near(0.652, 0.146);
    e.dab(x, y, e.near(0, 0.035), e.near(0.064, 0.043), 0.008, e.about(e.seen(x, y - 0.045), 0.11), 0.7);
  }
  // Little dark hulls on the bright band of water, each with its own broken reflection.
  for (const [x, y, s] of [[0.81, 0.564, 1], [1.06, 0.512, 0.49]] as const) {
    e.dab(x, y + 0.022 * s, -0.02, 0.134 * s, 0.014 * s, c('#595253'), 0.66);
    e.line([[x - 0.074 * s, y - 0.01 * s], [x - 0.054 * s, y], [x + 0.052 * s, y], [x + 0.072 * s, y - 0.011 * s]], [0.016 * s, 0.008 * s], c('#332f2b'));
    for (const q of [-0.037, -0.018, 0.029]) e.dab(x + q * s, y - 0.012 * s, 1.4, 0.026 * s, 0.012 * s, c('#342b26'));
    e.dab(x + s * 0.013, y - 0.006, 0, s * 0.04, 0.008, c('#d9c6ac'));
  }
  // Shallow pools between sedge beds, with a fallen limb projecting out across them.
  const sedge = (x: number, y: number): number => 0.644 + held(x / 0.91) * 0.192 + 0.14 * drift(x, 4.5 * y, 1.49);
  e.lay(0, 0.6, e.a, 1, (x, y) => eased(-0.026, 0.034, y - sedge(x, y)), (x, y) => times(c('#675336'), 1 + 0.59 * drift(x, y, 2.7)), 0.84);
  for (let i = 0; i < 1150; i++) {
    const x = e.r() * e.a, y = e.near(0.819, 0.187);
    if (y < sedge(x, y)) continue;
    const reed = e.r() < 0.49;
    const tone = mixed(c('#433626'), c('#b39361'), held(0.38 + drift(x, y, 2.3) + e.near(0, 0.26)));
    e.dab(x, y, reed ? e.near(1.4, 0.44) : e.near(0, 0.09), reed ? 0.044 : 0.068, reed ? 0.009 : 0.014, tone, 0.86);
  }
  for (const x of [0.062, 0.274, 1.19, 1.4]) {
    const y = x < 0.2 ? 0.994 : e.near(0.845, 0.04);
    e.line([[x, y], [x + 0.013, y - 0.064], [x + e.near(0.009, 0.044), y - e.near(0.134, 0.036)]], [0.023, 0.009], c('#3e3527'));
    e.dab(x, y + 0.033, 1.64, 0.065, 0.013, c('#494332'), 0.64);
  }
  e.line([[1.59, 0.76], [1.38, 0.792], [1.07, 0.829], [0.94, 0.867]], [0.039, 0.009], c('#392d23'));
  for (let i = 0; i < 86; i++) {
    const x = e.r() * 0.536, y = e.near(0.869, 0.11);
    e.dab(x, y, e.near(-1.25, 0.46), e.near(0.04, 0.03), 0.008, e.about(e.of([c('#cfa863'), c('#493722')])), 0.68);
  }
  e.brush(960, 0.049, 0.017, 0.035, 0.42);
}

/** Brown, Snoqualmie Falls. Draw the two rocky banks around the river before taking the water over the lip. */
function snoqualmie(e: Easel): void {
  sky(e, { top: '#c5beb1', low: '#fff1d1', cloud: '#ede1cd', under: '#b2a59a', much: 0.38 }, 0.4);
  ridge(e, [0.08, 0.14, 0.21, 0.225, 0.24, 0.255, 0.229, 0.21, 0.16], 0.39, c('#998e79'), c('#d3bb94'), 0.031);
  for (let i = 0; i < 76; i++) {
    const x = e.r() * e.a, t = held(Math.abs(x - 0.77) * 1.5);
    fir(e, x, 0.38, (0.104 + t * 0.17) * e.near(1, 0.21), mixed(c('#a28b67'), c('#53482f'), t));
  }
  // A still sunny stretch of river above a dark, cut face of rock.
  water(e, 0.35, 0.441, c('#b3b59e'), { mirror: 0.38, stir: 0.35, n: 145 });
  ridge(e, [0.35, 0.37, 0.403, 0.42, 0.44, 0.44, 0.403, 0.34], 1, c('#423328'), c('#72644f'), 0.02);
  for (let i = 0; i < 450; i++) {
    const x = e.r() * e.a, y = e.near(0.654, 0.216) + (x > 0.46 && x < 0.875 ? 0.075 : 0);
    const tone = mixed(c('#271d17'), c('#be9568'), held(0.42 + drift(x * 2.7, y, 1.4) + e.near(0, 0.21)));
    e.dab(x, y, e.near(-1.4, 0.31), e.near(0.108, 0.076), e.near(0.037, 0.017), tone, 0.75);
    e.dab(x, y - 0.036, -0.18, 0.057, 0.012, times(tone, 1.18), 0.68);
  }
  e.shape([[0, 0.15], [0.21, 0.235], [0.38, 0.366], [0.47, 0.443], [0.335, 0.536], [0, 0.545]], c('#45361e'));
  e.shape([[0.854, 0.409], [0.95, 0.339], [1.21, 0.2], [1.3, 0.47], [1.01, 0.415]], c('#625128'));
  for (let i = 0; i < 44; i++) {
    const x = i % 3 ? e.r() * 0.45 : 0.88 + e.r() * 0.4;
    const h = 0.09 + Math.abs(x - 0.67) ** 2 * e.near(0.79, 0.18);
    fir(e, x, e.near(0.421, 0.018), h, e.about(x < 0.5 ? c('#332d19') : c('#57421e'), 0.11));
  }
  for (let i = 0; i < 380; i++) {
    const x = e.r() * e.a, y = e.near(0.41, 0.054);
    if (x > 0.48 && x < 0.872) continue;
    e.dab(x, y + drift(x, 0, 1.5) * 0.09, -0.8, 0.032, 0.017, e.about(e.of([c('#615a20'), c('#a8852e'), c('#39381a')]), 0.075), 0.72);
  }
  water(e, 0.867, 1, c('#777766'), { mirror: 0.37, stir: 0.42, n: 195 });
  // Columns of water fan apart as they fall. Reflected light shows through the thinner outer streams.
  e.dab(0.668, 0.416, 0.015, 0.36, 0.043, c('#e4ddc3'), 0.95);
  for (let i = 0; i < 88; i++) {
    const t = i / 87, x = 0.491 + t * 0.355, y = 0.413 + 0.027 * Math.sin(t * 3.1) + e.near(0, 0.005);
    const u = 0.468 + t * 0.423 + e.near(0, 0.01), v = e.near(0.842, 0.054);
    const shade = c('#9fa090'), light = c('#fffceb');
    const weight = e.near(0.72, 0.22) + 0.19 * Math.cos(20 * t) - (t > 0.88 || t < 0.09 ? 0.4 : 0);
    e.line([[x, y], [x - 0.009, y + 0.032], [u, 0.61], [u + e.near(0, 0.016), v]], [0.016, 0.026], mixed(shade, light, held(weight)), t > 0.92 ? 0.5 : 0.85);
    e.dab(x, y + 0.005, 0.07, 0.031, 0.022, light, 0.77);
  }
  e.oval(0.692, 0.826, 0.362, 0.107, c('#eee4cf'), 0.78, -0.04, 1.93);
  for (let i = 0; i < 185; i++) {
    const x = e.near(0.676, 0.291), y = 0.874 - 0.164 * e.r() ** 2;
    e.dab(x, y, e.near(0, 0.53), 0.058, 0.027, e.about(c('#efe8d5')), 0.38);
  }
  // A dark outcrop, picked out in ochre planes, overlaps the spray from the left.
  e.shape([[0, 0.395], [0.179, 0.427], [0.335, 0.562], [0.403, 0.718], [0.47, 0.804], [0.42, 0.887], [0.18, 0.946], [0, 0.93]], c('#352820'));
  for (let i = 0; i < 110; i++) {
    const y = e.near(0.69, 0.2), x = e.r() * (y * 0.71 - 0.124);
    e.dab(x, y, e.near(0.85, 0.49), e.near(0.091, 0.058), 0.04, e.about(e.of([c('#735033'), c('#322420'), c('#99653c')]), 0.06), 0.56);
  }
  for (let i = 0; i < 55; i++) {
    const x = e.near(0.647, 0.31), y = e.near(0.905, 0.033);
    e.dab(x, y, e.near(-0.07, 0.14), e.near(0.068, 0.044), 0.012, e.about(c('#e5dcc5')), 0.53);
  }
  e.line([[0, 1.015], [0.205, 0.93], [0.34, 0.906], [0.413, 0.854]], [0.047, 0.009], c('#392b1a'));
  e.line([[0.154, 0.946], [0.203, 0.896], [0.212, 0.842]], [0.017, 0.004], c('#48341f'));
  e.brush(1550, 0.054, 0.017, 0.055, 0.64);
}

/** Hassam, Peach Blossoms. Fruit spurs break out all along the old tree, leaving small windows of sky. */
function orchard(e: Easel): void {
  sky(e, { top: '#adc1c4', low: '#f5e7ca', cloud: '#e9e0c9', under: '#b5b3a3', much: 0.46 }, 0.59);
  wood(e, 0.584, 0.133, [c('#827447'), c('#987647'), c('#af9159'), c('#918854')]);
  e.shape([[0, 0.539], [0.56, 0.478], [e.a, 0.41], [e.a, 0.7], [0, 0.715]], (x, y) => times(c('#b98842'), 0.96 + 0.41 * drift(x, y, 1.5)));
  e.line([[0.53, 0.49], [0.686, 0.405], [e.a, 0.391]], 0.028, c('#946037'));
  e.shape([[0.627, 0.461], [e.a, 0.412], [e.a, 0.548], [0.594, 0.575]], c('#ead198'), 0.89);
  field(e, 0.622, 1, ['#bd9449', '#e1b875', '#ad7347', '#935c3b', '#967634'].map(c), { way: -0.24, n: 510, long: 0.068, wide: 0.023 });
  // Between rows of warm earth, violet shadows and the pale edges of new leaves.
  for (let k = 0; k < 8; k++) {
    const base = k * 0.174 - 0.28, far = 0.47 + (base - 0.47) * 0.52;
    e.line([[far, 0.704], [base, 1.06]], [0.009, 0.064], c('#604432'), 0.55);
    for (let i = 0; i < 44; i++) {
      const t = e.r(), x = far + t * (base - far) + e.near(0, 0.016 + 0.02 * t);
      const y = 0.689 + t * 0.366 + e.near(0, 0.018);
      const tone = e.of([c('#778885'), c('#b4a358'), c('#8f9559'), c('#484534'), c('#d2aa70')]);
      e.dab(x, y, e.near(-0.87, 0.71), 0.02 + 0.024 * t, 0.012 + 0.006 * t, e.about(tone), 0.92);
    }
  }
  wood(e, 0.67, 0.099, [c('#b48939'), c('#7c8445'), c('#c2a04f')]);
  e.line([[0.443, 0.715], [0.311, 0.73], [0.058, 0.758]], [0.054, 0.017], c('#63482e'), 0.69);
  e.line([[0.418, 0.726], [0.454, 0.634], [0.397, 0.553], [0.368, 0.453], [0.387, 0.292]], [0.051, 0.014], c('#523626'));
  e.line([[0.441, 0.725], [0.461, 0.642], [0.414, 0.559], [0.382, 0.451]], [0.015, 0.007], c('#b27c42'));
  const branch = (path: readonly V2[], width: number): void => {
    e.line(path, [width, 0.005], c('#623826'));
    path.forEach(([x, y], k) => {
      if (!k) return;
      const [u, v] = path[k - 1] ?? [x, y];
      for (const side of [-1, 1]) {
        const q = e.r(), ox = u + (x - u) * q, oy = v + (y - v) * q;
        const bx = ox + e.near(0.061, 0.035) * side, by = oy - e.near(0.071, 0.054);
        e.line([[ox, oy], [bx, by], [bx + 0.013 * side, by - 0.061]], [0.01, 0.003], c('#694131'), 0.88);
        const rose = e.of([c('#ba5746'), c('#d07156'), c('#e08c70'), c('#d3584e')]);
        e.oval(bx, by, 0.064, 0.047, rose, 0.29, -side * 0.49, 1.3);
        for (let j = 0; j < 27; j++) {
          const t = e.near(0.97, 0.81), px = ox + t * (bx - ox) + e.near(0, 0.037), py = oy + t * (by - oy) + e.near(0, 0.027);
          const petal = j < 13 ? rose : mixed(rose, c('#ffefcc'), e.near(0.63, 0.36));
          e.dab(px, py, e.near(-0.6, 0.8), e.near(0.024, 0.012), e.near(0.013, 0.005), e.about(petal), 0.86);
        }
      }
    });
  };
  branch([[0.4, 0.556], [0.486, 0.466], [0.602, 0.401], [0.686, 0.302], [0.843, 0.278]], 0.028);
  branch([[0.37, 0.456], [0.281, 0.378], [0.149, 0.352], [0.032, 0.272], [-0.02, 0.187]], 0.025);
  branch([[0.438, 0.619], [0.341, 0.531], [0.198, 0.489], [0.11, 0.4]], 0.018);
  branch([[0.385, 0.513], [0.355, 0.334], [0.298, 0.261], [0.228, 0.117], [0.192, 0.06]], 0.024);
  branch([[0.379, 0.401], [0.455, 0.285], [0.579, 0.212], [0.702, 0.118]], 0.019);
  branch([[0.384, 0.36], [0.388, 0.239], [0.47, 0.12], [0.447, 0.013]], 0.017);
  branch([[0.513, 0.461], [0.602, 0.477], [0.741, 0.421]], 0.013);
  branch([[0.233, 0.496], [0.155, 0.519], [0.075, 0.487], [-0.015, 0.39]], 0.011);
  e.line([[0.432, 0.695], [0.449, 0.622], [0.397, 0.552], [0.373, 0.453]], [0.023, 0.006], c('#503026'), 0.79);
  e.line([[0.398, 0.558], [0.476, 0.451], [0.595, 0.39]], [0.014, 0.005], c('#723829'), 0.79);
  e.brush(1680, 0.036, 0.015, 0.068, 0.76);
}

/** The two small figures on the stage. Broken streaks follow the sweep of the dancer's skirt. */
function performers(e: Easel): void {
  const dark = c('#22171a'), pale = c('#fff2c3'), skin = c('#ee9850');
  // The musician's crossed light trousers, short jacket and guitar.
  e.line([[0.474, 0.365], [0.414, 0.483], [0.398, 0.578]], [0.063, 0.027], c('#e1b771'));
  e.line([[0.51, 0.367], [0.482, 0.478], [0.495, 0.552]], [0.058, 0.029], c('#ffe099'));
  e.line([[0.477, 0.391], [0.443, 0.47], [0.413, 0.572]], [0.024, 0.013], pale);
  for (const [x, y] of [[0.398, 0.58], [0.495, 0.557]] as const) e.dab(x - 0.011, y, -0.31, 0.058, 0.019, dark);
  e.shape([[0.426, 0.225], [0.505, 0.214], [0.542, 0.25], [0.528, 0.38], [0.456, 0.403], [0.449, 0.322], [0.399, 0.27]], c('#c17b24'));
  e.line([[0.47, 0.222], [0.5, 0.303], [0.508, 0.386]], [0.049, 0.028], pale);
  e.dab(0.475, 0.239, 0.12, 0.046, 0.014, dark);
  e.oval(0.463, 0.19, 0.03, 0.037, c('#8f4721'));
  e.oval(0.471, 0.204, 0.021, 0.023, c('#f9b462'));
  e.oval(0.456, 0.158, 0.037, 0.026, dark, 1, -0.15);
  e.dab(0.456, 0.176, -0.15, 0.113, 0.018, c('#1c1611'));
  e.dab(0.475, 0.2, -0.1, 0.02, 0.008, dark);
  e.line([[0.534, 0.32], [0.65, 0.192]], [0.024, 0.012], dark);
  e.oval(0.532, 0.322, 0.061, 0.048, dark, 1, -0.57);
  e.oval(0.571, 0.278, 0.036, 0.041, c('#5f2917'));
  e.line([[0.427, 0.252], [0.403, 0.316], [0.49, 0.339]], [0.044, 0.027], c('#fabe4e'));
  e.line([[0.422, 0.262], [0.397, 0.319], [0.482, 0.345]], 0.011, pale);
  e.dab(0.557, 0.309, -0.88, 0.065, 0.011, c('#c5934b'));
  e.dab(0.511, 0.34, 0.15, 0.046, 0.022, skin);
  e.dab(0.61, 0.237, 1.26, 0.036, 0.022, skin);
  // The dancer turns from the waist, one arm flung out, the other crooked at the hip.
  e.line([[0.27, 0.572], [0.303, 0.657], [0.274, 0.674]], [0.029, 0.015], dark);
  e.shape([[0.187, 0.414], [0.261, 0.411], [0.301, 0.496], [0.431, 0.601], [0.354, 0.632], [0.25, 0.632], [0.15, 0.684], [0.058, 0.666], [0.12, 0.597]], c('#431d1d'));
  for (let i = 0; i < 28; i++) {
    const t = i / 27, x = 0.062 + 0.352 * t, y = 0.671 - 0.074 * t + e.near(0, 0.019);
    const tone = e.of([dark, c('#7d201d'), c('#ab2d25'), c('#3b1718')]);
    e.line([[0.18 + 0.082 * t, 0.417], [0.146 + 0.153 * t, 0.543], [x, y]], [0.012, 0.03], tone, 0.62);
    e.dab(x, y - 0.03, e.near(-0.25, 0.34), 0.038, 0.02, e.about(c('#d03f2a')), 0.72);
  }
  e.line([[0.184, 0.336], [0.108, 0.263], [0.049, 0.248]], [0.031, 0.014], skin);
  e.line([[0.236, 0.322], [0.316, 0.354], [0.334, 0.421], [0.27, 0.427]], [0.039, 0.017], skin);
  e.shape([[0.122, 0.309], [0.155, 0.266], [0.19, 0.316], [0.247, 0.292], [0.313, 0.335], [0.285, 0.395], [0.255, 0.367], [0.243, 0.439], [0.183, 0.444], [0.17, 0.362]], c('#eddab0'));
  e.dab(0.184, 0.355, 0.86, 0.077, 0.028, c('#fff3dc'));
  e.line([[0.255, 0.335], [0.202, 0.375], [0.255, 0.425]], [0.031, 0.022], c('#dab07d'));
  e.line([[0.172, 0.357], [0.218, 0.395], [0.249, 0.491]], [0.033, 0.014], c('#ed6547'));
  e.dab(0.214, 0.428, -0.13, 0.098, 0.035, c('#8c1d21'));
  e.oval(0.204, 0.279, 0.036, 0.043, dark, 1, 0.38);
  e.oval(0.226, 0.285, 0.024, 0.029, skin, 1, 0.41);
  e.dab(0.235, 0.286, -0.4, 0.024, 0.008, c('#53251c'));
  e.dab(0.231, 0.302, -0.38, 0.022, 0.009, c('#ffdd99'));
  e.dab(0.193, 0.262, -0.51, 0.044, 0.025, c('#ce4628'));
}

/** Shinn, Spanish Music Hall. The line of footlights separates the bright performance from the heads in front of us. */
function musicHall(e: Easel): void {
  const black = c('#171610'), gold = c('#dc8627');
  e.ground((x, y) => times(mixed(c('#26301d'), c('#82733c'), held(x + y * 0.71)), 1 + drift(x, y, 1.62) * 0.52));
  e.oval(0.28, 0.304, 0.404, 0.238, c('#557365'), 0.95, -0.44, 1.27);
  for (let i = 0; i < 215; i++) {
    const x = e.r() * 0.87, y = e.r() * 0.47;
    const tone = e.of([c('#82722d'), c('#3a4020'), c('#597975'), c('#694925')]);
    e.dab(x, y, e.near(-0.52, 0.8), 0.082, 0.039, e.about(tone), 0.55);
  }
  for (const x of [0.73, 1.04, 1.256]) {
    e.line([[x, -0.06], [x + 0.032, 0.369]], [0.153, 0.11], c('#382813'));
    e.dab(x - 0.047, 0.124, 1.49, 0.502, 0.026, gold);
    e.dab(x + 0.03, 0.108, 1.49, 0.487, 0.021, c('#c14a16'));
  }
  // Heads above the gilded rail of the boxes.
  for (let k = 0; k < 9; k++) {
    const x = 0.861 + k * 0.053, y = 0.17 - 0.084 * (x - 0.8) + e.near(0, 0.026);
    e.dab(x, y + 0.042, 1.3, 0.113, 0.054, black);
    e.oval(x - 0.004, y, 0.018, 0.024, e.about(c('#cf7b3b')));
    e.dab(x, y - 0.018, -0.5, 0.039, 0.018, black);
    e.dab(x - 0.012, y + 0.045, 1.4, 0.029, 0.013, c('#ead4aa'));
  }
  e.line([[0.82, 0.267], [1.36, 0.213]], 0.045, c('#90330e'));
  e.line([[0.82, 0.249], [1.36, 0.194]], 0.014, gold);
  // Light across the boards runs back towards the wings.
  const edge = (x: number): number => 0.942 - 0.776 * x + 0.19 * x * x;
  e.lay(0, 0.3, 1.11, 1, (x, y) => eased(0.516, 0.556, y + 0.198 * x), (x, y) => times(mixed(c('#cc701a'), c('#ffe39b'), held((y - 0.373) * 2)), 1 + drift(x, 5 * y, 0.98) * 0.25));
  e.dab(0.315, 0.605, -0.33, 0.58, 0.042, c('#803916'), 0.58);
  performers(e);
  e.lay(0, 0.17, e.a, 1, (x, y) => eased(-0.01, 0.01, y - edge(x)), (x, y) => mixed(c('#52291a'), black, held(0.68 + drift(x, y, 2))));
  for (let i = 0; i < 90; i++) {
    const x = i / 78;
    e.dab(x, edge(x) + 0.024, 1.29, 0.095 - 0.038 * x, 0.02, e.about(i % 4 ? c('#e8a744') : c('#9d4a11')), 0.83);
  }
  for (let i = 0; i < 18; i++) {
    const x = 0.055 + 0.094 * i - 0.00186 * i * i, y = edge(x);
    e.oval(x, y - 0.012, 0.04 - x * 0.021, 0.023, c('#402518'), 0.93, -0.46);
    e.oval(x, y - 0.026, 0.058 - 0.026 * x, 0.042, c('#fdbb4b'), 0.37, -0.46, 1.5);
    e.dab(x, y - 0.029, -0.46, 0.053 - x * 0.021, 0.018, c('#ffe9b2'));
  }
  for (let k = 0; k < 19; k++) {
    const x = e.near(0.779, 0.532), y = edge(x) + e.near(0.262, 0.16);
    e.dab(x - 0.054, y + 0.031, e.near(-0.55, 0.43), 0.094, 0.068, e.about(c('#d0b691')));
    e.oval(x, y + 0.122, 0.091, 0.123, c('#231910'));
    e.oval(x, y, 0.044, 0.057, c('#ae5421'), 1, -0.24);
    e.oval(x + 0.015, y - 0.011, 0.045, 0.054, c('#271a12'));
    e.dab(x - 0.027, y + 0.069, -0.73, 0.051, 0.019, c('#f7d8a2'));
  }
  // One nearest patron, cut off by the right and lower edges.
  e.shape([[0.72, 1], [0.787, 0.818], [0.971, 0.672], [1.153, 0.62], [1.3, 0.708], [1.3, 1]], black);
  e.oval(1.069, 0.532, 0.124, 0.16, c('#934316'), 1, -0.13);
  e.oval(1.112, 0.483, 0.142, 0.152, c('#1d1912'), 1, 0.25);
  e.dab(1.047, 0.361, -0.17, 0.41, 0.076, c('#171617'));
  e.dab(1.081, 0.313, -0.12, 0.239, 0.114, c('#1d1913'));
  e.line([[0.867, 0.384], [0.927, 0.359], [1.048, 0.344]], [0.012, 0.004], gold);
  e.dab(0.965, 0.515, -1.07, 0.076, 0.025, c('#c4712e'));
  e.oval(1.007, 0.553, 0.026, 0.036, c('#a15529'));
  e.line([[0.985, 0.539], [1.012, 0.521], [1.025, 0.548]], [0.008, 0.013], c('#f5a150'));
  e.line([[0.733, 0.976], [0.851, 0.79], [0.991, 0.696]], [0.054, 0.013], c('#422c22'));
  e.line([[0.954, 0.581], [1.015, 0.663], [1.16, 0.621]], [0.021, 0.042], c('#f0d298'));
  e.brush(1970, 0.045, 0.018, 0.059, 0.73);
}

export const AMERICAN_PICTURES: Readonly<Record<number, (e: Easel) => void>> = {
  838178: superior,
  838176: snoqualmie,
  11036: orchard,
  19339: musicHall,
};
