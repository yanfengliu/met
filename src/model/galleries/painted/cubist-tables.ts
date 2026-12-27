/** Original still lifes for unsampled oils. Objects come from the Met records, their arrangements and colours are estimates. */
import { drift, held, rgb, times } from './easel.js';
import type { Easel, V2 } from './easel.js';

type Plane = (tone: string, corners: readonly [V2, V2, V2, ...V2[]], alpha?: number) => void;
type Picture = (e: Easel) => void;
const ink = rgb('#272421'), paper = rgb('#f5ebce');

/** Raking light through a room, with the objects picked out across the sloping planes. */
function table(top: string, floor: string, light: string, objects: (e: Easel, p: Plane) => void): Picture {
  return (e) => {
    const p: Plane = (tone, corners, alpha = 0.94) => {
      const colour = rgb(tone), [x, y] = corners[0], dx = corners[2][0] - x, dy = corners[2][1] - y;
      const scale = 1 / (dx * dx + dy * dy || 1);
      e.shape(corners, (u, v) => times(colour, 1.13 - 0.43 * held(((u - x) * dx + (v - y) * dy) * scale) + 0.1 * drift(u, 3 * v, 1.6)), alpha);
    };
    const a = e.a;
    e.wash(rgb(top), rgb(floor), 0.18, 1.2);
    for (let i = 0; i < 11; i++) {
      const x = a * e.r(), y = e.r(), w = e.near(0.21, 0.09) * (i % 2 ? -1 : 1);
      p(e.of([light, floor, top]), [[x, y - 0.37], [x + w, y - 0.12], [x - 0.3 * w, y + 0.28]], 0.68);
    }
    objects(e, p);
    p(light, [[0, e.near(0.62, 0.16)], [a * 0.73, e.near(0.34, 0.19)], [a * 0.5, 0.74]], 0.24);
    p(floor, [[a * 0.25, 0.94], [a, e.near(0.45, 0.22)], [a * 0.74, 1.07]], 0.31);
    e.dabs(650, e.in(0, 0, a, 1), (x, y) => e.about(e.seen(x, y), 0.13), 0.033, 0.012, -0.43, 0.7);
  };
}

/** A pear-shaped soundboard with the neck turned up from it. Positive turns lean right. */
function strings(e: Easel, p: Plane, x: number, y: number, size: number, turn: number, wood: string): void {
  const c = size * Math.cos(turn), s = size * Math.sin(turn);
  const at = (u: number, v: number): V2 => [x + c * u - s * v, y + s * u + c * v];
  e.oval(...at(0.02, 0.02), 0.19 * size, 0.16 * size, ink, 0.9, turn);
  p(wood, [at(-0.05, -0.24), at(0.06, -0.22), at(0.16, -0.07), at(0.16, 0.08), at(0, 0.17), at(-0.17, 0.08), at(-0.17, -0.05)]);
  e.oval(x, y, 0.17 * size, 0.15 * size, rgb(wood), 0.84, turn);
  p('#683c28', [at(0.04, -0.24), at(0.18, -0.01), at(0.07, 0.16)], 0.77);
  p('#f0d79e', [at(-0.17, -0.03), at(-0.02, -0.21), at(0, 0.14)], 0.6);
  e.line([at(0, -0.17), at(0, -0.61)], [0.08 * size, 0.047 * size], ink);
  e.line([at(-0.032, -0.54), at(0.037, -0.53)], 0.09 * size, rgb('#684128'));
  for (const v of [-0.58, -0.53, -0.48]) e.line([at(-0.084, v), at(0.076, v)], 0.017, ink);
  e.oval(...at(0, -0.054), 0.075 * size, 0.069 * size, paper, 0.85, turn);
  e.oval(...at(0, -0.054), 0.065 * size, 0.06 * size, ink, 1, turn);
  e.line([at(-0.092, 0.07), at(0.09, 0.07)], 0.026, ink);
  for (const u of [-0.029, -0.01, 0.01, 0.029]) e.line([at(u, 0.14), at(u * 0.63, -0.53)], 0.006, paper, 0.87);
}

/** A glass or pottery bottle. Widen the foot and let the light through for the carafe. */
function bottle(e: Easel, p: Plane, x: number, foot: number, w: number, h: number, tone: string, clear = false): void {
  const at = (u: number, v: number): V2 => [x + w * u, foot - h * v];
  const rim = clear ? 0.5 : 0.3;
  p(tone, [at(-rim, 1), at(rim, 1), at(0.32, 0.69), at(0.95, 0.59), at(1, 0.03), at(-0.53, -0.03), at(-1, 0.08), at(-0.88, 0.57), at(-0.32, 0.69)], clear ? 0.63 : 1);
  p('#272623', [at(0.92, 0.59), at(1, 0.02), at(0.16, -0.01)], clear ? 0.42 : 0.81);
  p('#ede5bb', [at(-0.33, 0.68), at(-0.83, 0.55), at(-0.63, 0.07)], 0.68);
  e.line([at(-rim, 1), at(-0.32, 0.69), at(-0.88, 0.57), at(-1, 0.08), at(-0.5, 0)], [0.018, 0.009], ink);
  e.line([at(0.18, 0.96), at(0.2, 0.67), at(0.8, 0.59)], [0.015, 0.004], paper, 0.86);
  e.oval(...at(0, 1), w * (rim + 0.09), w * 0.18, ink, 1, -0.09);
  e.oval(...at(0, 1), w * rim, w * 0.1, paper, 0.8, -0.09);
  e.oval(x, foot, w, 0.17 * w, ink, 0.69, -0.05);
}

function glass(e: Easel, p: Plane, x: number, y: number, h: number): void {
  const w = 0.3 * h;
  e.oval(x, y, w * 0.88, 0.023, paper, 0.84, -0.11);
  e.line([[x - 0.01, y], [x, y - 0.4 * h]], 0.022, ink);
  p('#e8e2c6', [[x - w, y - h], [x + w, y - h], [x + w * 0.7, y - h * 0.52], [x, y - h * 0.39], [x - w * 0.74, y - h * 0.5]], 0.81);
  p('#716144', [[x - w * 0.85, y - h * 0.77], [x + w * 0.8, y - h * 0.74], [x + 0.015, y - h * 0.43]], 0.67);
  e.oval(x, y - h, w + 0.01, w * 0.42, ink, 0.86, 0.06).oval(x, y - h, w, w * 0.27, paper, 0.84, 0.06);
  e.line([[x - w, y - h], [x - w * 0.64, y - 0.51 * h], [x, y - 0.4 * h]], 0.014, ink);
}

function tumbler(e: Easel, p: Plane, x: number, y: number, w: number, h: number): void {
  p('#dce2d7', [[x - w, y], [x + w, y], [x + w * 0.71, y + h], [x - w * 0.71, y + h]], 0.74);
  e.oval(x, y, w, w * 0.35, ink, 1, -0.09).oval(x, y, 0.87 * w, w * 0.23, paper, 0.82, -0.09);
  e.line([[x - w, y], [x - w * 0.71, y + h], [x + w * 0.71, y + h], [x + w, y]], [0.017, 0.007], ink);
  p('#c38c45', [[x - w * 0.72, y + h * 0.36], [x + 0.79 * w, y + h * 0.43], [x + w * 0.62, y + h * 0.9], [x - 0.51 * w, y + h * 0.92]], 0.86);
}

function pear(e: Easel, p: Plane, x: number, y: number, tone: string): void {
  e.oval(x + 0.025, y + 0.051, 0.101, 0.035, ink, 0.52);
  e.oval(x, y, 0.084, 0.086, rgb(tone));
  p(tone, [[x - 0.065, y], [x + 0.01, y - 0.14], [x + 0.055, y - 0.14], [x + 0.08, y + 0.025]]);
  e.dab(x + 0.04, y - 0.154, -1.13, 0.074, 0.016, ink);
  e.dab(x - 0.033, y - 0.034, -0.98, 0.055, 0.021, paper, 0.74);
}

/** A few stencil letters on the bottles and newspapers. */
const LETTERS: Readonly<Record<string, readonly V2[]>> = {
  A: [[0, 1], [0.45, 0], [1, 1], [0.8, 0.6], [0.2, 0.6]],
  B: [[0, 0], [0, 1], [0.8, 1], [1, 0.7], [0.75, 0.45], [0, 0.45], [0.82, 0.45], [0.9, 0.12], [0, 0]],
  C: [[1, 0.09], [0.3, 0], [0, 0.2], [0, 0.8], [0.26, 1], [1, 0.92]],
  D: [[0, 0], [0, 1], [0.7, 1], [1, 0.72], [1, 0.23], [0.7, 0], [0, 0]],
  I: [[0, 0], [1, 0], [0.5, 0], [0.5, 1], [0, 1], [1, 1]],
  M: [[0, 1], [0, 0], [0.5, 0.58], [1, 0], [1, 1]],
  N: [[0, 1], [0, 0], [1, 1], [1, 0]],
  R: [[0, 1], [0, 0], [0.89, 0.04], [1, 0.42], [0, 0.5], [0.4, 0.5], [1, 1]],
  S: [[1, 0.05], [0.3, 0], [0, 0.21], [0.1, 0.41], [0.9, 0.53], [1, 0.82], [0.8, 1], [0, 0.93]],
  3: [[0, 0], [0.85, 0], [1, 0.26], [0.5, 0.49], [0.95, 0.64], [0.89, 0.95], [0, 1]],
  0: [[0.5, 0], [1, 0.22], [1, 0.74], [0.5, 1], [0, 0.78], [0, 0.18], [0.5, 0]],
};
function stencil(e: Easel, word: string, x: number, y: number, h: number, slope: number): void {
  for (const letter of word) {
    const path = LETTERS[letter];
    if (path) e.line(path.map(([u, v]): V2 => [x + h * 0.69 * u, y + h * (v + 0.69 * u * slope)]), h * 0.16, ink);
    x += h;
    y += h * slope;
  }
}

function sheet(e: Easel, p: Plane, x: number, y: number, w: number, title = ''): void {
  p('#ede4ca', [[x, y], [x + w, y - 0.064], [x + w + 0.03, y + 0.13], [x + 0.02, y + 0.19]]);
  for (let j = 0; j < 5; j++) {
    const v = y + 0.092 + 0.017 * j;
    e.line([[x + 0.03, v], [x + w, v - 0.063]], 0.006, ink, 0.72);
    if (!title) e.dab(x + w * (0.22 + j * 0.14), v - 0.016 - j * 0.009, -0.4, 0.029, 0.02, ink);
  }
  if (title) stencil(e, title, x + 0.035, y + 0.009, 0.063, -0.064 / w);
}

export const CUBIST_TABLES: Readonly<Record<number, Picture>> = {
  // A metronome marked off in beats, beside a mandola.
  490581: table('#9ba797', '#3e4341', '#e7d8ae', (e, p) => {
    p('#48504b', [[0, 0.46], [0.23, 0.97], [0.06, 1]]);
    p('#524434', [[0.14, 0.09], [0.25, 0.07], [0.39, 0.49], [0.04, 0.54]]);
    p('#ceb47c', [[0.14, 0.09], [0.19, 0.09], [0.28, 0.48], [0.06, 0.49]]);
    e.line([[0.05, 0.5], [0.35, 0.48]], 0.036, ink);
    for (let j = 0; j < 10; j++) e.dab(0.168, 0.16 + 0.025 * j, 0, j % 3 ? 0.037 : 0.068, 0.009, ink);
    e.line([[0.16, 0.44], [0.035, 0.1]], 0.015, ink);
    e.dab(0.082, 0.23, -0.34, 0.077, 0.045, ink);
    sheet(e, p, 0.23, 0.75, 0.4);
    strings(e, p, 0.29, 0.7, 1.03, 0.48, '#b49256');
    p('#ead098', [[0.06, 0.71], [0.34, 0.46], [0.19, 0.86]], 0.42);
  }),

  // A compote with two pears, a lemon, straws and a mandolin.
  500391: table('#8f9782', '#58452d', '#efe2c4', (e, p) => {
    p('#ebdcb5', [[0.64, 0.01], [1.14, 0.72], [0.17, 1.1]]);
    tumbler(e, p, 0.16, 0.22, 0.097, 0.27);
    for (const x of [0.05, 0.3]) e.line([[0.18, 0.31], [x, 0.05]], 0.013, ink);
    strings(e, p, 0.29, 0.65, 1.06, 0.69, '#c68c44');
    e.line([[0.9, 0.74], [0.93, 0.52]], [0.081, 0.04], ink);
    e.oval(0.9, 0.72, 0.16, 0.043, paper).oval(0.91, 0.43, 0.246, 0.075, ink);
    pear(e, p, 0.82, 0.36, '#d5aa49');
    pear(e, p, 0.995, 0.32, '#a7a449');
    p('#eeead4', [[0.65, 0.41], [1.15, 0.45], [1, 0.57], [0.82, 0.57]]);
    e.line([[0.65, 0.41], [0.81, 0.56], [0.96, 0.58]], [0.018, 0.006], ink);
    sheet(e, p, 0.33, 0.78, 0.44);
    e.oval(1, 0.8, 0.13, 0.078, rgb('#eac048'), 1, -0.23);
  }),

  // Looking down into the carafe and up under the spreading lip of the candle holder.
  490561: table('#e3d6b6', '#907354', '#ffedc2', (e, p) => {
    p('#6e6650', [[0, 0.48], [1.06, 0.72], [1.18, 1], [0, 0.85]]);
    bottle(e, p, 0.59, 0.78, 0.24, 0.62, '#96b3af', true);
    e.oval(0.58, 0.58, 0.205, 0.07, paper, 0.5, 0.08);
    glass(e, p, 0.26, 0.65, 0.39);
    pear(e, p, 0.18, 0.72, '#b7a14f');
    pear(e, p, 0.34, 0.8, '#d3aa49');
    p('#777458', [[1.28, 0], [0.88, 0], [1.07, 0.57]]);
    e.line([[1.04, 0.32], [1.025, 0.08]], 0.076, paper);
    e.line([[1.026, 0.06], [1.022, 0.032]], 0.011, ink);
    e.line([[1.04, 0.33], [1, 0.73]], [0.055, 0.11], ink);
    e.oval(1.04, 0.33, 0.168, 0.057, ink, 1, -0.09).oval(1.03, 0.51, 0.086, 0.07, rgb('#775432'));
    p('#b28449', [[0.99, 0.57], [1.074, 0.69], [1.22, 0.81], [0.77, 0.78]]);
    p('#deb157', [[1.07, 0.46], [0.92, 0.63], [1.07, 0.74]], 0.68);
    e.line([[0.91, 0.31], [1.17, 0.28]], 0.018, paper);
    e.line([[0.8, 0.79], [1.18, 0.82]], 0.03, ink);
  }),

  // Second Study. Newsprint and a white clay pipe across a slab of veined marble.
  490567: table('#b8a077', '#715132', '#dedbd2', (e, p) => {
    p('#43474a', [[0.05, -0.02], [0.6, 0.17], [0.72, 0.78], [0.21, 0.82]]);
    p('#d6cab2', [[0.02, 0.41], [0.48, 0.8], [0, 1]]);
    for (let i = 0; i < 9; i++) {
      const y = 0.5 + 0.047 * i;
      e.line([[0, y], [0.084, y + 0.057], [0.12, e.near(y, 0.05)], [0.29, y + 0.16]], 0.008, ink, 0.38);
    }
    bottle(e, p, 0.45, 0.65, 0.12, 0.54, '#34322d');
    strings(e, p, 0.189, 0.505, 0.72, -0.21, '#daaf60');
    glass(e, p, 0.59, 0.69, 0.35);
    p('#342d2a', [[0.18, 0.98], [0.61, 0.61], [0.712, 0.84]]);
    sheet(e, p, 0.19, 0.68, 0.34, 'MIDI');
    // A pale rim keeps the hollow of the bowl clear of the dark ground.
    e.line([[0.21, 0.928], [0.58, 0.801]], [0.02, 0.042], paper);
    p('#bfa07b', [[0.558, 0.813], [0.544, 0.693], [0.671, 0.672], [0.65, 0.789], [0.617, 0.835]]);
    e.oval(0.602, 0.756, 0.052, 0.074, paper, 1, 0.08);
    e.oval(0.61, 0.679, 0.072, 0.04, paper, 1, -0.13).oval(0.61, 0.68, 0.05, 0.024, ink, 1, -0.13);
  }),

  // The Met identifies the "clarinet" as a Catalan tenora. A spreading bell and silver keys run across the tilted table.
  500392: table('#969f92', '#474d43', '#f2dda9', (e, p) => {
    p('#c2ae86', [[0.56, 0.18], [0.83, 0.62], [0.19, 0.91], [-0.02, 0.34]]);
    e.line([[0, 0.38], [0.18, 0.92], [0.81, 0.65]], 0.014, ink);
    e.line([[0.18, 0.95], [0.75, 0.72]], 0.011, paper);
    e.oval(0.47, 0.908, 0.041, 0.036, ink).oval(0.46, 0.898, 0.017, 0.014, paper);
    bottle(e, p, 0.2, 0.57, 0.098, 0.49, '#59583b');
    glass(e, p, 0.587, 0.705, 0.33);
    p('#675c47', [[0.18, 0.81], [0.68, 0.08], [0.315, 0.76]], 0.68);
    e.line([[0.66, 0.09], [0.23, 0.65]], [0.039, 0.09], ink);
    for (let i = 0; i < 10; i++) {
      const x = 0.594 - 0.038 * i, y = 0.18 + 0.0493 * i;
      if (i % 4 === 0) e.dab(x, y, 0.66, 0.102, 0.016, paper);
      else e.oval(x - 0.012, y - 0.009, 0.016, 0.016, paper);
    }
    p('#b7954d', [[0.21, 0.6], [0.298, 0.66], [0.23, 0.862], [0.025, 0.69]]);
    e.oval(0.127, 0.77, 0.137, 0.05, paper, 1, 0.66).oval(0.123, 0.77, 0.115, 0.038, ink, 1, 0.66);
  }),

  // A folded paper at the foot of a fan. A five-petal flower rises out of the greys.
  500443: table('#b0b6b0', '#665841', '#f5d99f', (e, p) => {
    e.oval(0.42, 0.68, 0.4, 0.27, rgb('#746346'), 0.78, -0.32);
    bottle(e, p, 0.51, 0.64, 0.11, 0.54, '#595950');
    e.line([[0.58, 0.49], [0.69, 0.36], [0.66, 0.26], [0.61, 0.21]], 0.016, ink);
    for (let i = 0; i < 5; i++) {
      const t = i * 2 * Math.PI / 5;
      e.dab(0.62 + 0.06 * Math.cos(t), 0.19 + 0.06 * Math.sin(t), t, 0.108, 0.052, paper);
    }
    e.oval(0.62, 0.19, 0.034, 0.034, ink);
    const rib = (i: number, r: number): V2 => [0.36 + r * Math.sin(i * 0.137 - 1.02), 0.68 - r * Math.cos(i * 0.137 - 1.02)];
    for (let i = 0; i < 11; i++) {
      p(i % 2 ? '#958262' : '#f7deb0', [rib(i, 0.42), rib(i + 1, 0.42), rib(i + 1, 0.14), rib(i, 0.14)]);
      e.line([rib(0, 0), rib(i, 0.4)], [0.018, 0.007], ink);
      e.line([rib(i, 0.36), rib(i + 1, 0.36)], 0.021, ink);
    }
    tumbler(e, p, 0.64, 0.49, 0.104, 0.255);
    sheet(e, p, 0.175, 0.73, 0.363, 'IND');
  }),

  // A pedestal table. Cups and glasses make a broken chain of overlapping circles on the fringed cloth.
  490562: table('#96988f', '#48423b', '#dfceb6', (e, p) => {
    e.line([[0.37, 0.68], [0.42, 0.94]], [0.14, 0.065], ink);
    e.oval(0.43, 0.955, 0.195, 0.04, ink).oval(0.4, 0.56, 0.45, 0.245, rgb('#857560'));
    for (let j = 0; j < 31; j++) {
      const x = 0.4 - 0.448 * Math.cos(0.1 * j), y = 0.596 + 0.245 * Math.sin(0.1 * j);
      e.dab(x, y, 1.64, e.near(0.108, 0.033), 0.013, j % 3 ? ink : paper);
    }
    glass(e, p, 0.123, 0.58, 0.248);
    glass(e, p, 0.66, 0.5, 0.31);
    strings(e, p, 0.412, 0.448, 0.746, -0.73, '#bea679');
    p('#847562', [[0.51, 0.37], [0.77, 0.58], [0.04, 0.65]], 0.46);
    for (const [x, y, r] of [[0.212, 0.68, 0.092], [0.525, 0.705, 0.129]] as const) {
      e.oval(x, y, r * 1.45, 0.04, paper, 0.83, -0.09);
      e.oval(x + r, y - 0.08, 0.053, 0.05, paper).oval(x + r, y - 0.08, 0.035, 0.031, ink);
      p('#f7edce', [[x - r, y - 0.135], [x + r, y - 0.149], [x + r * 0.6, y], [x - 0.64 * r, y]]);
      e.oval(x, y - 0.14, r, 0.042, paper, 1, -0.07).oval(x, y - 0.135, 0.83 * r, 0.028, ink, 1, -0.07);
    }
  }),

  // Marc Vieux. An oval ground, an etched mirror and part of a café price sign behind the bottle.
  698757: table('#ad8b59', '#473729', '#e3c896', (e, p) => {
    e.oval(0.416, 0.5, 0.409, 0.494, rgb('#d1b083'), 0.84);
    p('#ede3c7', [[0.12, 0.17], [0.67, 0.13], [0.18, 0.8]]);
    p('#766248', [[0.12, 0.43], [0.8, 0.62], [0.34, 0.97]]);
    e.line([[0.53, 0.49], [0.55, 0.13], [0.7, 0.16], [0.73, 0.5]], 0.016, paper);
    stencil(e, '30', 0.115, 0.236, 0.104, -0.16);
    bottle(e, p, 0.402, 0.84, 0.165, 0.72, '#7b5129');
    p('#f5d799', [[0.23, 0.51], [0.564, 0.47], [0.58, 0.62], [0.218, 0.67]]);
    stencil(e, 'MARC', 0.265, 0.548, 0.073, -0.14);
    glass(e, p, 0.668, 0.81, 0.34);
    p('#e4ce9c', [[0.14, 0.42], [0.54, 0.32], [0.28, 0.93]], 0.27);
    e.line([[0.069, 0.68], [0.14, 0.81], [0.44, 0.914]], [0.006, 0.023], ink, 0.78);
  }),

  // Bass ale, a glass and a diamond ace. Brighter planes for enamel.
  500451: table('#587c81', '#4f3930', '#efc78b', (e, p) => {
    p('#ce763f', [[0.08, 0], [0.7, 0.29], [0.51, 0.76], [0, 0.65]]);
    p('#eee5c5', [[0.74, 0.18], [0.74, 0.74], [0.02, 0.94]]);
    bottle(e, p, 0.225, 0.81, 0.155, 0.73, '#223f39');
    tumbler(e, p, 0.558, 0.251, 0.137, 0.381);
    p('#f5d391', [[0.054, 0.45], [0.475, 0.355], [0.423, 0.585], [0.077, 0.647]]);
    stencil(e, 'BAS', 0.107, 0.485, 0.104, -0.21);
    p('#fef6dc', [[0.411, 0.63], [0.616, 0.676], [0.545, 0.95], [0.347, 0.905]]);
    p('#be3429', [[0.5, 0.695], [0.546, 0.803], [0.453, 0.876], [0.428, 0.782]]);
  }),

  // Gris. A black knife and a tipped goblet bracket a napkin, folded newspaper, pears and grapes.
  500382: table('#557e68', '#443247', '#efc16a', (e, p) => {
    p('#2a424d', [[0.24, 0.02], [0.53, 0.08], [0.7, 0.76], [0, 0.52]]);
    p('#bb4d34', [[0.09, 0.13], [0.56, -0.04], [0.28, 0.73], [0.16, 0.51]]);
    p('#eb8f44', [[0.22, 0.09], [0.37, 0.02], [0.16, 0.53]]);
    p('#804569', [[0.31, 0.24], [0.38, 0], [0.48, 0.44]]);
    p('#bb8339', [[1.28, 0.18], [1.41, 0.77], [0.53, 1.02], [0.04, 0.57]]);
    p('#456059', [[0.12, 0.63], [1.29, 0.3], [1.17, 0.76], [0.5, 0.88]]);
    p('#efdeae', [[0.35, 0.21], [0.86, 0.1], [0.93, 0.41], [0.44, 0.53]]);
    for (let i = 0; i < 9; i++) {
      const y = 0.22 + i * 0.026;
      e.line([[0.4 + i * 0.007, y], [0.82, y - 0.08]], i === 0 ? 0.036 : 0.009, ink, 0.78);
    }
    p('#b69462', [[0.6, 0.16], [0.71, 0.46], [0.81, 0.14]], 0.63);
    p('#f0eadc', [[0.39, 0.42], [0.74, 0.29], [1.16, 0.83], [0.48, 0.93], [0.16, 0.61]]);
    p('#819ca8', [[0.18, 0.61], [0.82, 0.62], [0.5, 0.85]]);
    p('#ebe9c5', [[0.38, 0.66], [0.25, 0.78], [0.5, 0.86]]);
    e.line([[0.09, 0.87], [0.26, 0.64]], 0.063, ink);
    p('#24232a', [[0.217, 0.657], [0.4, 0.39], [0.325, 0.63], [0.275, 0.686]]);
    e.line([[0.223, 0.654], [0.392, 0.419]], 0.014, paper);
    e.oval(1, 0.63, 0.144, 0.042, paper, 0.92, 0.38);
    for (let k = -2; k <= 2; k++) e.line([[1, 0.612], [0.984 + k * 0.048, 0.657 + k * 0.016]], 0.012, ink, 0.66);
    e.line([[1, 0.63], [1.09, 0.42]], 0.036, ink);
    p('#b6d5c4', [[0.99, 0.14], [1.29, 0.27], [1.086, 0.46], [1.01, 0.37]], 0.84);
    p('#7d354a', [[1.01, 0.27], [1.2, 0.314], [1.086, 0.433]]);
    e.oval(1.14, 0.206, 0.174, 0.048, ink, 1, 0.4).oval(1.14, 0.206, 0.155, 0.026, paper, 1, 0.4);
    p('#cd983c', [[0.72, 0.27], [0.28, 0.71], [0.72, 0.539]], 0.32);
    pear(e, p, 0.484, 0.625, '#e0a92f');
    pear(e, p, 0.64, 0.556, '#a7ab32');
    p('#58844c', [[0.935, 0.492], [0.834, 0.576], [0.76, 0.518], [0.79, 0.423]]);
    e.line([[0.78, 0.61], [0.852, 0.504], [0.803, 0.467]], 0.019, ink);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5 - i; j++) {
      const x = e.near(0.645 + 0.077 * j + 0.017 * i, 0.015), y = e.near(0.642 - 0.016 * j + 0.049 * i, 0.018);
      e.oval(x, y, 0.051, 0.045, e.about(rgb('#533259'), 0.078));
      e.dab(x - 0.018, y - 0.017, -0.44, 0.037, 0.019, rgb('#d4abcd'), 0.77);
    }
  }),
};
