/**
 * Presentation sketches after the subjects and materials in The Met's Tiffany Studios records. The ornament, layout and washes
 * are estimates. Use grey washes for the photographic parts of the three collages. No inscriptions are guessed.
 */
import { drift, mixed, rgb, times, type Easel, type Rgb, type V2 } from './easel.js';

const ink = rgb('#443633'), light = rgb('#fff1ca'), gold = rgb('#d7a84f'), bronze = rgb('#805235');
const blue = rgb('#345684'), green = rgb('#3e776b'), rose = rgb('#a9463c'), stone = rgb('#ddd5ba');

function panel(e: Easel, x: number, y: number, w: number, h: number, wash: Rgb): void {
  const l = x - w / 2, r = x + w / 2;
  const path: V2[] = [[l, y], [r, y], [r, y + h], [l, y + h], [l, y]];
  e.shape(path, (u, v) => times(wash, 1.04 + 0.108 * drift(u, v, 4.6) + 0.15 * ((x - u) / w - (v - y) / h))).line(path, 0.007, ink, 0.84);
}

const arch = (x: number, y: number, w: number, h: number): V2[] => Array.from({ length: 25 }, (_, i): V2 =>
  [x - w * Math.cos(Math.PI * i / 24), y - h * Math.sin(Math.PI * i / 24)]);

function flower(e: Easel, x: number, y: number, r: number, wash: Rgb): void {
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * i / 3;
    e.oval(x + r * 0.65 * Math.cos(a), y + r * 0.65 * Math.sin(a), r * 0.48, r * 0.23, wash, 0.95, a);
  }
  e.oval(x, y, r * 0.28, r * 0.28, gold);
}

/** Emanu-El. The proposed bronze doors in colour, the sanctuary and its raised platform in silver tones. */
function doors(e: Easel): void {
  const c = e.a / 2, ash = rgb('#595856'), pale = rgb('#cac4b6');
  panel(e, c, 0.06, 0.82, 0.88, ash);
  for (let i = 0; i < 6; i++) e.line(arch(c, 0.42, 0.29 + 0.018 * i, 0.235 + 0.017 * i), 0.014, i % 2 ? pale : ink);
  for (const s of [-1, 1]) {
    for (const d of [0.29, 0.33, 0.37]) panel(e, c + s * d, 0.42, 0.023, 0.39, pale);
    panel(e, c + s * 0.33, 0.39, 0.13, 0.048, pale);
    for (let i = 0; i < 4; i++) e.dab(c + s * (0.28 + 0.03 * i), 0.79, Math.PI / 2, 0.15, 0.012, pale);
    panel(e, c + s * 0.333, 0.7, 0.145, 0.025, pale);
  }
  for (let i = 0; i < 5; i++) panel(e, c, 0.78 + 0.028 * i, 0.5 + 0.07 * i, 0.028, i % 2 ? pale : rgb('#9b968c'));
  e.shape(arch(c, 0.37, 0.24, 0.16), bronze).line(arch(c, 0.37, 0.24, 0.16), 0.014, gold);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const a = 0.24 * i;
      e.line([[c, 0.36], [c + s * 0.222 * Math.cos(a), 0.36 - 0.135 * Math.sin(a)]], 0.007, gold);
    }
  }
  e.oval(c, 0.311, 0.057, 0.057, ink);
  flower(e, c, 0.311, 0.042, gold);
  panel(e, c, 0.365, 0.48, 0.42, gold);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 20; i++) e.dab(c + s * 0.224, 0.385 + i * 0.02, 0, 0.02, 0.008, bronze);
    const x = c + s * 0.105;
    panel(e, x, 0.38, 0.208, 0.395, bronze);
    for (const y of [0.412, 0.594]) {
      panel(e, x, y, 0.158, 0.147, times(green, 0.58));
      e.line([[x, y], [x - 0.074, y + 0.073], [x, y + 0.147], [x + 0.074, y + 0.073], [x, y]], 0.011, gold);
      flower(e, x, y + 0.073, 0.046, gold);
      for (const side of [-1, 1]) {
        e.dab(x + side * 0.046, y + 0.028, side * 0.68, 0.04, 0.012, light, 0.66);
        e.dab(x + side * 0.046, y + 0.119, -side * 0.68, 0.04, 0.012, light, 0.66);
      }
    }
    e.oval(c + 0.028 * s, 0.574, 0.016, 0.022, light);
  }
}

/** Two altar studies. Pencil columns and a monochrome mosaic in 17130, a mosaic pediment in the colour proposal. */
function chapel(e: Easel, colour: boolean): void {
  const c = e.a / 2, field = colour ? blue : rgb('#555452'), gilt = colour ? gold : rgb('#d0cbc2');
  panel(e, c, 0.245, 1.18, 0.56, stone);
  if (colour) {
    const peak: V2[] = [[c - 0.6, 0.25], [c, 0.055], [c + 0.6, 0.25], [c - 0.6, 0.25]];
    e.shape(peak, green).line(peak, 0.022, gold);
    for (let i = -3; i <= 3; i++) flower(e, c + i * 0.112, 0.185, 0.052 - 0.01 * Math.abs(i), light);
  } else panel(e, c, 0.185, 1.24, 0.065, light);
  panel(e, c, 0.275, 0.526, 0.44, field);
  for (const s of [-1, 1]) {
    panel(e, c + s * 0.47, 0.32, 0.182, 0.384, colour ? green : light);
    for (const d of [0.31, 0.568]) {
      const x = c + d * s;
      panel(e, x, 0.284, 0.063, 0.475, light);
      for (let i = 0; i < 8; i++) e.line([[x - 0.025, 0.326 + i * 0.05], [x + 0.025, 0.3 + i * 0.05]], 0.008, colour ? blue : ink, 0.55);
      for (const y of [0.265, 0.746]) panel(e, x, y, 0.102, 0.042, gilt);
    }
    const x = c + 0.126 * s;
    e.oval(x + s * 0.062, 0.47, 0.042, 0.131, gilt, 0.8, 0.33 * s);
    e.shape([[x, 0.438], [x + 0.052 * s, 0.619], [x - 0.071 * s, 0.619]], light);
    for (let i = 0; i < 5; i++) {
      e.dab(x + s * (0.031 + 0.009 * i), 0.47 + i * 0.01, -0.86 * s, 0.073, 0.007, field, 0.54);
      e.line([[x, 0.448], [x + s * (i - 2) * 0.021, 0.611]], 0.008, field, 0.34);
    }
    e.oval(x, 0.42, 0.038, 0.038, gilt).oval(x, 0.425, 0.022, 0.024, ink).oval(x - 0.011 * s, 0.431, 0.015, 0.018, stone);
    e.line([[x + 0.016 * s, 0.48], [x - 0.064 * s, 0.505], [x - 0.071 * s, 0.472]], 0.021, gilt);
  }
  e.line([[c, 0.326], [c, 0.55]], 0.018, gilt).line([[c - 0.061, 0.39], [c + 0.061, 0.39]], 0.018, gilt);
  panel(e, c, 0.625, 0.44, 0.168, light);
  panel(e, c, 0.606, 0.51, 0.035, gilt);
  for (let i = 0; i < 3; i++) panel(e, c, 0.795 + 0.036 * i, 0.76 + i * 0.21, 0.036, stone);
}

/** Te Deum. Three narrow lights under a rose, a conjectural arrangement of leaded glass. */
function windowStudy(e: Easel): void {
  const c = e.a / 2, crown = arch(c, 0.402, 0.26, 0.305);
  const frame: V2[] = [[c - 0.26, 0.887], ...crown, [c + 0.26, 0.887], [c - 0.26, 0.887]];
  e.shape(frame, rgb('#31303c')).line(frame, 0.036, bronze).line(frame, 0.01, gold);
  for (let i = 0; i < 500; i++) {
    const x = c + e.near(0, 0.224), y = e.near(0.565, 0.30);
    if (Math.hypot(x - c, y - 0.41) < 0.27 || y > 0.42) e.dab(x, y, e.r() * 3, 0.026, 0.012, e.of([bronze, green, blue, rose, gold]), 0.85);
  }
  for (let i = -1; i <= 1; i++) {
    const x = c + 0.153 * i, y = 0.344 + 0.108 * Math.abs(i);
    const path: V2[] = [[x - 0.063, 0.847], [x - 0.063, y + 0.082], [x, y], [x + 0.063, y + 0.082], [x + 0.063, 0.847]];
    e.shape(path, blue).line(path, 0.011, gold);
    for (let j = 0; j < 75; j++) e.dab(e.near(x, 0.048), y + 0.08 + e.r() * (0.75 - y), e.r() * 3, 0.033, 0.016, e.of([green, light, rose, blue]), 0.53);
    for (let j = 0; j < 6; j++) flower(e, x, y + 0.08 + (0.81 - y - 0.08) * j / 5, 0.036, j % 2 ? light : rose);
  }
  e.oval(c, 0.234, 0.092, 0.092, gold).oval(c, 0.234, 0.08, 0.08, blue);
  flower(e, c, 0.234, 0.069, light);
}

/** The gridded skylight. Double curves meet at the point of each ogee. */
function skylight(e: Easel): void {
  const c = e.a / 2;
  panel(e, c, 0.076, 0.848, 0.848, green);
  panel(e, c, 0.12, 0.76, 0.76, gold);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const x = c + i * 0.244, y = 0.5 + j * 0.244;
    panel(e, x, y - 0.122, 0.244, 0.244, i === 0 ? blue : green);
    const ogee: V2[] = [];
    for (const s of [-1, 1]) for (let k = 0; k <= 16; k++) {
      const t = k / 8 - 1;
      ogee.push([x + s * 0.048 * (1 + Math.cos(Math.PI * t)), y + s * 0.118 * t]);
    }
    e.shape(ogee, e.about(blue, 0.08)).line(ogee, 0.012, gold);
    flower(e, x, y, 0.048, i === 0 ? light : gold);
    for (const s of [-1, 1]) for (const t of [-1, 1]) e.oval(x + s * 0.082, y + t * 0.085, 0.017, 0.029, gold, 0.85, -s * t * 0.68);
  }
}

/** Suspended cage with dragon heads, curling ornament and highlights on the glass. */
function lantern(e: Easel): void {
  const c = e.a / 2;
  for (let i = 0; i < 6; i++) e.oval(c, 0.07 + i * 0.034, 0.016, 0.026, ink).oval(c, 0.07 + i * 0.034, 0.007, 0.015, stone);
  for (const s of [-1, 1]) {
    e.shape([[c, 0.226], [c + s * 0.24, 0.411], [c, 0.452]], s > 0 ? bronze : gold);
    const x = c + s * 0.19;
    e.line([[x, 0.4], [x - s * 0.025, 0.319], [x + s * 0.035, 0.267], [x + s * 0.071, 0.291]], [0.035, 0.021], ink);
    e.line([[x, 0.294], [x + s * 0.004, 0.226], [x + s * 0.04, 0.261]], 0.014, bronze);
    e.oval(x + s * 0.032, 0.268, 0.008, 0.008, light);
  }
  panel(e, c, 0.397, 0.5, 0.045, bronze);
  for (let i = -1; i <= 1; i++) {
    const x = c + i * 0.148;
    panel(e, x, 0.444, 0.145, 0.282, i === 0 ? light : gold);
    e.line([[x - 0.064, 0.609], [x - 0.03, 0.509], [x, 0.471], [x + 0.03, 0.509], [x + 0.064, 0.609]], 0.015, bronze);
    e.dab(x - 0.023, 0.587, 1.78, 0.115, 0.016, rgb('#ffffff'));
    for (const s of [-1, 1]) e.line([[x, 0.551], [x + 0.021 * s, 0.538], [x + 0.034 * s, 0.557], [x + 0.014 * s, 0.606], [x + 0.033 * s, 0.621], [x + 0.041 * s, 0.609]], 0.009, ink);
    flower(e, x, 0.667, 0.053, green);
  }
  panel(e, c, 0.725, 0.476, 0.041, bronze);
  e.shape([[c - 0.21, 0.767], [c + 0.21, 0.767], [c, 0.862]], ink).oval(c, 0.865, 0.028, 0.055, bronze);
  flower(e, c, 0.799, 0.04, gold);
}

/** Kaufman mantel. Carved wood above the iridescent glass surround. */
function mantel(e: Easel): void {
  const c = e.a / 2, wood = rgb('#633425');
  panel(e, c, 0.83, 1.16, 0.056, stone);
  panel(e, c, 0.284, 0.971, 0.546, wood);
  for (let i = -7; i <= 7; i++) for (let j = 0; j < 9; j++) {
    const tile = e.about(e.of([blue, green, gold, rose, rgb('#9378a3')]), 0.09);
    panel(e, c + i * 0.055, 0.335 + j * 0.055, 0.055, 0.055, tile);
  }
  panel(e, c, 0.461, 0.565, 0.37, bronze);
  panel(e, c, 0.496, 0.49, 0.335, rgb('#312529'));
  for (const s of [-1, 1]) {
    panel(e, c + s * 0.469, 0.238, 0.114, 0.59, bronze);
    for (let i = 0; i < 4; i++) flower(e, c + s * 0.469, 0.36 + 0.12 * i, 0.039, gold);
    e.line([[c + s * 0.53, 0.31], [c + s * 0.558, 0.223], [c + s * 0.592, 0.204]], 0.047, wood);
  }
  panel(e, c, 0.16, 1.07, 0.13, wood);
  for (let i = -5; i <= 5; i++) flower(e, c + 0.089 * i, 0.229, 0.043, gold);
  panel(e, c, 0.13, 1.202, 0.051, bronze);
}

/** Curtis Publishing. A marble table with a glass inlay, seen from just above the top. */
function table(e: Easel): void {
  const c = e.a / 2;
  e.oval(c, 0.83, 0.716, 0.059, ink, 0.28, 0, 0.36);
  panel(e, c, 0.637, 0.965, 0.091, green);
  for (const s of [-1, 1]) {
    const x = c + 0.438 * s;
    panel(e, x, 0.752, 0.355, 0.072, stone);
    panel(e, x, 0.402, 0.25, 0.348, light);
    for (const k of [-1, 1]) panel(e, x + k * 0.078, 0.421, 0.028, 0.305, stone);
    e.oval(x, 0.56, 0.035, 0.11, green);
    panel(e, x, 0.381, 0.341, 0.066, stone);
  }
  panel(e, c, 0.33, 1.353, 0.072, stone);
  const top: V2[] = [[c - 0.677, 0.33], [c - 0.546, 0.156], [c + 0.546, 0.156], [c + 0.677, 0.33], [c - 0.677, 0.33]];
  e.shape(top, light).line(top, 0.01, ink);
  for (let i = -4; i <= 4; i++) {
    const x = c + 0.122 * i;
    e.oval(x, 0.244, 0.065, 0.044, gold).oval(x, 0.244, 0.052, 0.032, i % 2 ? blue : green);
    flower(e, x, 0.244, 0.025, light);
  }
}

/** Separate elevations of the cypress letter holder, inkstand, match safe and letter scale. */
function desk(e: Easel): void {
  const c = e.a / 2;
  // A letter slips out of the cypress holder. The little brass scale carries a second one.
  const letter = (x: number, y: number, width: number): void => {
    const h = 0.58 * width;
    panel(e, x, y, width, h, light);
    e.line([[x - width / 2, y], [x, y + h * 0.67], [x + width / 2, y]], 0.011, ink);
    e.oval(x, y + h * 0.64, width * 0.058, width * 0.059, rose);
  };
  letter(c + 0.099, 0.04, 0.38);
  panel(e, c, 0.154, 0.773, 0.258, gold);
  panel(e, c, 0.18, 0.71, 0.203, stone);
  for (let i = -3; i <= 3; i++) {
    const x = c + i * 0.093;
    e.line([[x, 0.399], [x, 0.222]], 0.013, bronze).oval(x, 0.282, 0.027, e.near(0.06, 0.028), green);
  }
  panel(e, c, 0.802, 0.794, 0.054, bronze);
  for (const s of [-1, 1]) {
    const x = c + s * 0.228;
    panel(e, x, 0.631, 0.164, 0.171, green);
    panel(e, x, 0.61, 0.199, 0.041, gold);
    e.oval(x, 0.594, 0.036, 0.026, bronze);
  }
  const safe = c - 0.589;
  panel(e, safe, 0.389, 0.172, 0.32, bronze);
  panel(e, safe, 0.42, 0.127, 0.259, gold);
  e.line([[safe + 0.03, 0.46], [safe - 0.036, 0.5], [safe + 0.037, 0.55], [safe - 0.034, 0.634]], [0.044, 0.01], green);
  e.line([[safe - 0.002, 0.45], [safe + 0.005, 0.429], [safe + 0.028, 0.453]], 0.016, green);
  e.oval(safe + 0.025, 0.454, 0.04, 0.022, green).oval(safe + 0.035, 0.448, 0.008, 0.007, light);
  const scale = c + 0.551;
  panel(e, scale, 0.694, 0.304, 0.036, bronze);
  panel(e, scale, 0.51, 0.027, 0.189, gold);
  e.oval(scale, 0.606, 0.119, 0.093, ink).oval(scale, 0.605, 0.097, 0.074, light);
  for (let k = -3; k <= 3; k++) e.dab(scale + Math.sin(k * 0.45) * 0.076, 0.605 - Math.cos(k * 0.45) * 0.056, 0, 0.011, 0.012, bronze);
  e.line([[scale, 0.643], [scale + 0.037, 0.552]], 0.014, rose);
  e.line([[scale - 0.141, 0.526], [scale - 0.108, 0.591], [scale - 0.15, 0.674], [scale - 0.08, 0.646]], [0.026, 0.009], green);
  e.oval(scale - 0.144, 0.539, 0.026, 0.016, green).oval(scale - 0.148, 0.535, 0.005, 0.005, light);
  letter(scale, 0.361, 0.247);
  panel(e, scale, 0.495, 0.359, 0.027, bronze);
  e.oval(c - 0.031, 0.466, 0.027, 0.025, ink).oval(c, 0.529, 0.063, 0.066, ink).oval(c + 0.014, 0.547, 0.036, 0.045, light);
  e.dab(c + 0.028, 0.544, 0.08, 0.016, 0.007, ink);
  e.shape([[c - 0.052, 0.586], [c + 0.052, 0.586], [c + 0.119, 0.756], [c - 0.111, 0.756]], rose);
  e.oval(c, 0.76, 0.146, 0.044, rose).oval(c, 0.732, 0.092, 0.027, gold);
  e.line([[c - 0.043, 0.602], [c + 0.031, 0.654], [c + 0.056, 0.598]], 0.016, gold);
  e.line([[c - 0.063, 0.624], [c - 0.087, 0.697], [c + 0.032, 0.708]], [0.053, 0.018], bronze);
  // A pen laid across the foreground gives scale to the ink wells.
  e.line([[c - 0.31, 0.929], [c + 0.228, 0.883]], [0.019, 0.036], ink);
  e.line([[c - 0.21, 0.913], [c + 0.221, 0.877]], 0.009, green);
  e.shape([[c + 0.218, 0.865], [c + 0.288, 0.856], [c + 0.384, 0.868], [c + 0.291, 0.896], [c + 0.22, 0.901]], bronze);
  e.line([[c + 0.258, 0.883], [c + 0.334, 0.873]], 0.012, gold);
}

/** The bank's mosaic lunette with its cornucopia. */
function lunette(e: Easel): void {
  const c = e.a / 2, arc = arch(c, 0.767, 0.645, 0.57);
  e.shape(arc, (_, y) => mixed(blue, green, y)).line(arc, 0.05, gold).line(arc, 0.013, ink);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const a = i * 0.181;
    flower(e, c + s * 0.556 * Math.cos(a), 0.749 - 0.477 * Math.sin(a), 0.041, stone);
  }
  const horn: V2[] = [[c - 0.39, 0.527], [c - 0.359, 0.602], [c - 0.281, 0.66], [c - 0.164, 0.65], [c - 0.071, 0.591], [c - 0.018, 0.47]];
  e.line(horn, [0.018, 0.245], bronze).line(horn, [0.009, 0.212], gold);
  for (let i = 0; i < 5; i++) e.dab(c - 0.274 + 0.044 * i, 0.656 - 0.006 * i * i, -1.53 + 0.21 * i, 0.083 + 0.023 * i, 0.012, bronze);
  e.oval(c + 0.008, 0.458, 0.085, 0.139, bronze, 1, -0.56);
  for (let i = 0; i < 23; i++) {
    const x = 0.037 + 0.015 * i, y = 0.41 + e.near(0, 0.075) + 0.246 * (i / 23) ** 2;
    e.oval(c + x, y, 0.042, 0.045, e.of([gold, green, rose, bronze]));
    e.oval(c + x - 0.012, y - 0.012, 0.011, 0.012, light, 0.74);
  }
  for (let i = 0; i < 9; i++) e.oval(c + 0.14 + 0.018 * (i % 3), 0.565 + 0.017 * i, 0.022, 0.021, e.about(rgb('#432940'), 0.09));
  panel(e, c, 0.76, 1.343, 0.049, gold);
}

const drawings: Readonly<Record<number, (e: Easel) => void>> = {
  17313: doors, 17130: (e) => { chapel(e, false); }, 17289: (e) => { chapel(e, true); }, 17187: windowStudy,
  16758: skylight, 17363: lantern, 16386: mantel, 17098: table, 17061: desk, 16468: lunette,
};

export function tiffanyDrawing(e: Easel, id: number): boolean {
  const draw = drawings[id];
  if (!draw) return false;
  e.wash(rgb('#eee2c7'), rgb('#d3c4a6'), 0.05, 1.7);
  draw(e);
  e.brush(340, 0.041, 0.014, 0.05, 0.42);
  const grain = e.r();
  e.ground((x, y) => times(e.seen(x, y), 1 + e.near(0, 0.025) + 0.046 * drift(x + grain, y, 3.7)));
  return true;
}
