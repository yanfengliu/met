/**
 * The cresting of the Valladolid choir screen (./choir-screen.ts), read off docs/research/interior-images.md #29 and #P8, its forms on the first at full
 * size, a level view square to the screen, with a metre grid laid over it, its colours on the second: on dark plinths a middle group (a ring of tracery between leafy scrolls under a black
 * crown, an urn and a rayed cross), two side groups (an oval ring under a broken pediment and a burst of rays), black and gilt finials between them, and at
 * the ends an urn of flowers on a slab carried by scrolls. Metres: x from the screen's axis, y over the hall's floor. One half is drawn, x from 0 on, and
 * what stands on the axis with its front alone; the half turned about the axis is the other (./choir-screen.ts).
 */
import { Matrix4 } from 'three';

import type { P2, P3, Pen } from '../mmw/armor-mesh.js';
import { BLACK, flower, GILT, IRON, leaf, mark, scroll, strap, WORN } from './choir-metal.js';
import type { Leaf } from './choir-metal.js';

/** The top of the upper frieze, and of the plinths on it. */
export const CREST_FOOT = 11.15;
export const PLINTH = 11.29;

/** The plinths: black, with flared ends, and gilt strokes and lozenges in turn along both faces. */
export function plinth(pen: Pen, x0: number, x1: number): void {
  const flare = 0.05;
  const open = x0 <= 0;
  pen.use(BLACK);
  pen.board([[open ? 0 : x0 - flare, CREST_FOOT], [x1 + flare, CREST_FOOT], [x1 + flare, CREST_FOOT + 0.025], [x1, PLINTH - 0.02], [x1, PLINTH], [open ? 0 : x0, PLINTH], [open ? 0 : x0, PLINTH - 0.02], [open ? 0 : x0 - flare, CREST_FOOT + 0.025]], -0.1, 0.1);
  pen.use(GILT);
  const groups = Math.round((x1 - x0) / 0.47);
  const pitch = (x1 - x0) / groups;
  for (let k = 0; k < groups; k += 1) {
    for (const z of [-0.104, 0.104]) {
      for (const o of [-0.045, 0, 0.045]) mark(pen, x0 + (k + 0.5) * pitch + o, 11.215, 0.018, 0.075, z);
      if (k > 0 || !open) mark(pen, x0 + k * pitch + (open ? 0 : 0.03), 11.215, 0.1, 0.055, z, true);
    }
  }
}

/** A turned piece on the axis, drawn with its front half alone. */
const FRONT = [Math.PI, Math.PI] as const;

/** The middle ring's tracery: straps from its rosette to the ring, each with a curl to either side. */
function tracery(pen: Pen): void {
  const [cx, cy] = [0, 12.155];
  const curl: readonly P2[] = [[0.14, 0], [0.23, 0.03], [0.31, 0.1], [0.39, 0.095], [0.405, 0.045], [0.365, 0.03]];
  for (const deg of [90, 45, 0, -45, -90]) {
    const a = (deg * Math.PI) / 180;
    const place = ([u, v]: P2): P2 => [cx + u * Math.cos(a) - v * Math.sin(a), cy + u * Math.sin(a) + v * Math.cos(a)];
    const upright = Math.abs(deg) === 90;
    if (!upright) strap(pen, [[0.08, 0], [0.46, 0]].map(([u = 0, v = 0]) => place([u, v])), [0.018, 0.012], [], 0);
    // The two on the axis have no strap: their curls start at the rosette.
    for (const s of deg === 90 ? [-1] : deg === -90 ? [1] : [-1, 1]) strap(pen, (upright ? [[0.075, 0] as const, ...curl] : curl).map(([u, v]) => place([u, s * v])), [0.02, 0.014], [], 0, 0, 0.7);
  }
}

/** The middle group's half. */
export function middle(pen: Pen): void {
  plinth(pen, 0, 1.42);
  pen.use(GILT);
  const ring = Array.from({ length: 11 }, (_, k): P2 => { const a = (Math.PI * (k - 5)) / 10; return [0.49 * Math.cos(a), 12.155 + 0.505 * Math.sin(a)]; });
  scroll(pen, ring, [0.072, 0.072], [], 0.3, 0, 0.4);
  tracery(pen);
  flower(pen, 0, 12.155, 0.085, 8, 0.05, 0.006);
  // The scallop shell between the ring and the crown, and the leaves that carry the ring.
  for (const a of [0.35, 0.85, 1.35, 1.8, 2.3, 2.8]) leaf(pen, 0, 12.69, a, 0.2, 0.09, 0, 0.01);
  for (const [a, l] of [[0.35, 0.24], [0.95, 0.27], [1.57, 0.32], [2.19, 0.27], [2.79, 0.24]] as const) leaf(pen, 0, 11.29, a, l, 0.12, 0, 0.03);
  flower(pen, 0, 11.47, 0.075, 5, 0.04, 0.06);
  strap(pen, [[0.257, 13.24], [0.224, 13.058], [0.263, 12.942], [0.336, 12.866], [0.425, 12.848], [0.515, 12.889], [0.61, 12.9], [0.694, 12.848], [0.744, 12.743], [0.733, 12.638], [0.671, 12.545], [0.57, 12.504], [0.459, 12.519], [0.391, 12.58], [0.38, 12.656], [0.431, 12.702], [0.498, 12.711], [0.537, 12.673], [0.503, 12.625]],
    [0.05, 0.062, 0.062, 0.055, 0.035], [[0.2, 1, 0.15], [0.3, -1, 0.1], [0.42, 1, 0.17, 0.6], [0.5, 1, 0.15, 0.6], [0.59, 1, 0.13, 0.6], [0.66, 1, 0.1]]);
  strap(pen, [[0.727, 12.333], [0.77, 12.294], [0.808, 12.335], [0.796, 12.399], [0.733, 12.422], [0.66, 12.402], [0.595, 12.341], [0.556, 12.241], [0.544, 12.125], [0.559, 12.008], [0.61, 11.903], [0.694, 11.833], [0.794, 11.821], [0.884, 11.833], [0.973, 11.781], [1.051, 11.705], [1.102, 11.6]],
    [0.034, 0.055, 0.062, 0.062, 0.05], [[0.16, 1, 0.17, 1.2], [0.27, -1, 0.09], [0.5, 1, 0.13], [0.66, 1, 0.16], [0.78, 1, 0.16], [0.86, -1, 0.14], [0.55, -1, 0.1]]);
  strap(pen, [[1.102, 11.5], [1.074, 11.39], [1.007, 11.31], [0.895, 11.262], [0.772, 11.265], [0.66, 11.32], [0.593, 11.425], [0.582, 11.495], [0.626, 11.565], [0.716, 11.588], [0.78, 11.56]], [0.05, 0.06, 0.055, 0.035], [[0.18, -1, 0.13], [0.35, -1, 0.14], [0.55, -1, 0.1]]);
  flower(pen, 0.828, 11.5, 0.09, 5);
  strap(pen, [[0.268, 11.693], [0.248, 11.6], [0.289, 11.518], [0.358, 11.477], [0.427, 11.495], [0.444, 11.539], [0.412, 11.571], [0.383, 11.547]], [0.045, 0.055, 0.04, 0.03], [[0.12, 1, 0.1], [0.45, 1, 0.08]]);
  strap(pen, [[0.35, 11.475], [0.431, 11.39], [0.459, 11.26]], [0.05, 0.04]);
  crown(pen);
  finial(pen, 1.278);
  // The scrolls beyond the plinth's end: a crook on the finial's slab, and a foot on the frieze.
  strap(pen, [[1.454, 11.57], [1.465, 11.658], [1.505, 11.71], [1.566, 11.728], [1.622, 11.699], [1.628, 11.646], [1.58, 11.635]], [0.055, 0.05, 0.03]);
  strap(pen, [[1.46, 11.51], [1.488, 11.401], [1.566, 11.32], [1.678, 11.268], [1.79, 11.275], [1.846, 11.343], [1.846, 11.425], [1.806, 11.46], [1.767, 11.43]], [0.055, 0.06, 0.05, 0.03], [[0.2, 1, 0.12], [0.36, 1, 0.14], [0.5, 1, 0.1]]);
  strap(pen, [[1.7, 11.27], [1.83, 11.25], [1.9, 11.16]], [0.05, 0.035], [[0.5, 1, 0.12]]);
}

/** The black crown over the ring, its two horned branches with their tassels, the urn on it, and the rayed cross. */
function crown(pen: Pen): void {
  const [a, b, sides] = [0.46, 0.2, 10];
  const skin = (from: P2, to: P2): void => {
    let last = -1;
    for (let k = 0; k <= sides; k += 1) {
      const t = (Math.PI * k) / sides;
      const [c, s] = [Math.cos(t), Math.sin(t)];
      const [nx, nz] = [c / a, s / b];
      const l = Math.hypot(nx, nz);
      const lean = (from[0] - to[0]) * a;
      const first = pen.vertex(from[0] * a * c, from[1], from[0] * b * s, ((to[1] - from[1]) * nx) / l, lean, ((to[1] - from[1]) * nz) / l);
      pen.vertex(to[0] * a * c, to[1], to[0] * b * s, ((to[1] - from[1]) * nx) / l, lean, ((to[1] - from[1]) * nz) / l);
      if (last >= 0) pen.quad(first, last, last + 1, first + 1);
      last = first;
    }
  };
  const drum: readonly (readonly [P2, P2, typeof GILT])[] = [
    [[0, 13.245], [0.8, 13.25], IRON], [[0.8, 13.25], [0.82, 13.285], BLACK], [[0.86, 13.285], [0.93, 13.315], GILT], [[0.93, 13.315], [1, 13.41], BLACK], [[1, 13.41], [1.03, 13.43], GILT], [[1.03, 13.43], [0.99, 13.458], GILT],
    [[0.99, 13.458], [0.66, 13.475], BLACK], [[0.64, 13.475], [0.64, 13.525], BLACK], [[0.66, 13.525], [0.6, 13.545], GILT], [[0.6, 13.545], [0, 13.545], BLACK],
  ];
  for (const [from, to, tone] of drum) {
    pen.use(tone);
    skin(from, to);
  }
  pen.use(GILT);
  // Its lozenges and strokes, on the drum's slope.
  const onDrum = (t: number, w: number, h: number, sharp: boolean): void => {
    const at = (u: number, v: number): P3 => {
      const [turn, s] = [t + u / 0.3, 0.965 + 0.7 * v + 0.012];
      return [s * a * Math.sin(turn), 13.362 + v, s * b * Math.cos(turn)];
    };
    pen.face(sharp ? [at(-w / 2, 0), at(0, -h / 2), at(w / 2, 0), at(0, h / 2)] : [at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2)]);
  };
  for (const t of [-0.62, 0, 0.62]) onDrum(t, 0.1, 0.06, true);
  for (const t of [-1, -0.36, -0.24, 0.24, 0.36, 1]) onDrum(t, 0.014, 0.06, false);
  strap(pen, [[0.4, 13.44], [0.47, 13.41], [0.51, 13.35], [0.49, 13.28], [0.44, 13.28], [0.43, 13.33], [0.465, 13.345]], [0.03, 0.04, 0.03], [], 0.35, 0.02);
  strap(pen, [[0.465, 13.42], [0.492, 13.537], [0.575, 13.652], [0.686, 13.724], [0.783, 13.869], [0.81, 14.04], [0.83, 14.12]], [0.06, 0.055, 0.05, 0.03], [[0.12, 1, 0.12, 0.35], [0.4, 1, 0.12, 0.6], [0.55, -1, 0.1, 0.8], [0.93, 1, 0.13, 0.7], [0.97, 1, 0.14, 0.05], [0.95, -1, 0.13, 0.6]]);
  for (const [x, turn] of [[0.735, -1.45], [0.75, -1.25]] as const) leaf(pen, x, 13.74, turn, 0.3, 0.09, 0.05);
  strap(pen, [[0.19, 14.09], [0.26, 14.07], [0.285, 14.12], [0.35, 14.1], [0.39, 14.04], [0.36, 13.94], [0.27, 13.87], [0.16, 13.86], [0.1, 13.9]], [0.016, 0.022, 0.022, 0.014], [[0.35, 1, 0.1], [0.55, 1, 0.09]], 0);
  const lathe = (points: readonly P2[], tone: typeof GILT, n = 6): void => { pen.use(tone).lathe(points, n, 50, ...FRONT); };
  lathe([[0.2, 13.545], [0.15, 13.6], [0.115, 13.65], [0.104, 13.696]], BLACK);
  lathe([[0.104, 13.697], [0.05, 13.78], [0.04, 13.87], [0.06, 13.93], [0.105, 13.955]], GILT);
  lathe([[0.11, 13.955], [0.17, 13.99], [0.195, 14.05], [0.196, 14.12]], BLACK);
  lathe([[0.2, 14.115], [0.2, 14.135], [0.1, 14.142]], GILT);
  lathe([[0.1, 14.14], [0.1, 14.165], [0.085, 14.18], [0.045, 14.26], [0.02, 14.36], [0.016, 14.44]], BLACK);
  lathe([[0.022, 14.44], [0.038, 14.55], [0.014, 14.6], [0.012, 14.86], [0.035, 14.95], [0.02, 15.02], [0.03, 15.09]], GILT, 4);
  pen.use(GILT);
  for (const t of [-1, -0.5, 0, 0.5, 1]) {
    const [s, c] = [Math.sin(t), Math.cos(t)];
    const at = (r: number, y: number, o: number): P3 => [r * s + o * c, y, r * c - o * s];
    pen.face([at(0.175, 13.98, -0.008), at(0.175, 13.98, 0.008), at(0.203, 14.09, 0.014), at(0.203, 14.09, -0.014)]);
  }
  cross(pen);
}

function cross(pen: Pen): void {
  const eye = Array.from({ length: 13 }, (_, k): P2 => { const a = (Math.PI * k) / 6; return [0.087 * Math.cos(a), 15.166 + 0.09 * Math.sin(a)]; });
  scroll(pen, eye, [0.036, 0.036], [], 0.4, 0.01, 1);
  strap(pen, [[0.1, 15.17], [0.22, 15.17], [0.32, 15.17], [0.46, 15.17], [0.6, 15.17], [0.645, 15.17]], [0.045, 0.075, 0.05, 0.05, 0.035, 0.09, 0.05], [[0.3, 1, 0.12, 1.3], [0.3, -1, 0.12, 1.3], [0.5, 1, 0.13, 0.5], [0.5, -1, 0.13, 0.5]]);
  for (const [a, l] of [[0.95, 0.22], [1.57, 0.28], [2.19, 0.22]] as const) leaf(pen, 0, 15.272, a, l, 0.12, 0, 0.014);
  leaf(pen, 0, 15.5, 1.57, 0.35, 0.13, 0, 0.025);
  for (const deg of [30, 41, 52, -32, -44, -55]) {
    const a = (deg * Math.PI) / 180;
    const [c, s, long] = [Math.cos(a), Math.sin(a), deg % 2 === 0 ? 0.44 : 0.5];
    pen.face([[0.103 * c + 0.012 * s, 15.166 + 0.103 * s - 0.012 * c, 0.005], [long * c, 15.166 + long * s, 0.005], [0.103 * c - 0.012 * s, 15.166 + 0.103 * s + 0.012 * c, 0.005]]);
  }
  pen.use(WORN);
  for (const a of [0.15, Math.PI - 0.15]) leaf(pen, 0, 14.88, a, 0.16, 0.1, a < 1 ? -0.3 : 0.3, 0.01);
  strap(pen, [[0.02, 14.8], [0.085, 14.79], [0.1, 14.73], [0.06, 14.71], [0.05, 14.74]], [0.014, 0.014], [], 0);
}

/** A tall finial of the middle group at `x`: a slab on a leafed console, a black and gilt urn between two scrolls, and a spray of flowers. */
function finial(pen: Pen, x: number): void {
  const lathe = (points: readonly P2[]): void => { pen.lathe(points.map(([r, y]): P2 => [r, y]), 7); };
  const at = (points: readonly P2[]): P2[] => points.map(([u, y]): P2 => [x + u, y]);
  pen.use(GILT);
  pen.box(x - 0.035, 11.285, -0.035, x + 0.035, 11.5, 0.035, 'yY');
  for (const [u, a] of [[0.05, -1.9], [-0.05, -1.25], [0, -1.57]] as const) for (const z of [-0.04, 0.04]) leaf(pen, x + u * 1.6, 11.5, a, 0.21, 0.13, 0, z);
  pen.box(x - 0.274, 11.545, -0.13, x + 0.274, 11.578, 0.13, 'y');
  pen.use(BLACK).box(x - 0.26, 11.5, -0.12, x + 0.26, 11.545, 0.12);
  pen.box(x - 0.14, 11.578, -0.1, x + 0.14, 11.628, 0.1, 'y');
  pen.use(GILT).box(x - 0.145, 11.628, -0.105, x + 0.145, 11.64, 0.105);
  pen.with(shift(x), () => {
    pen.use(BLACK);
    lathe([[0.095, 11.64], [0.07, 11.69], [0.05, 11.77]]);
    pen.use(GILT);
    lathe([[0.052, 11.77], [0.032, 11.88], [0.047, 11.935], [0.067, 11.972]]);
    pen.use(BLACK);
    lathe([[0.067, 11.972], [0.1, 12.04], [0.112, 12.1], [0.153, 12.112], [0.153, 12.146]]);
    pen.use(GILT);
    lathe([[0.155, 12.146], [0.13, 12.212], [0.078, 12.22]]);
    pen.use(BLACK);
    lathe([[0.078, 12.22], [0.045, 12.33], [0.027, 12.465], [0.064, 12.47], [0.064, 12.505], [0, 12.505]]);
  });
  pen.use(GILT);
  for (const u of [-0.045, 0, 0.045]) for (const z of [-1, 1]) mark(pen, x + u, 12.045, 0.014, 0.09, z * (0.106 - 0.5 * Math.abs(u)));
  pen.twin(() => {
    const way: readonly P2[] = [[0.111, 12.345], [0.103, 12.31], [0.165, 12.277], [0.243, 12.23], [0.271, 12.16], [0.254, 12.09], [0.187, 12.055], [0.095, 12.05]];
    const leaves: readonly Leaf[] = [[0.15, 1, 0.09], [0.4, 1, 0.09], [0.72, 1, 0.1, 0.5]];
    strap(pen, at(way), [0.03, 0.045, 0.035, 0.025], leaves, 0.35, 0, 0.7);
    strap(pen, at([[0.02, 12.5], [0.05, 12.66], [0.11, 12.79], [0.18, 12.83], [0.24, 12.76]]), [0.016, 0.012], [[0.98, 1, 0.1, 0.4], [0.98, -1, 0.09, 0.4], [0.45, -1, 0.07]], 0);
  }, 'x', x);
  strap(pen, at([[0, 12.5], [-0.005, 12.95]]), [0.018, 0.012], [], 0);
  pen.use(WORN);
  flower(pen, x - 0.008, 12.99, 0.1, 5);
}

export const shift = (x: number): Matrix4 => new Matrix4().makeTranslation(x, 0, 0);
