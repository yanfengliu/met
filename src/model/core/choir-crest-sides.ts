/** The side and end groups of the choir screen's cresting, read and drawn as ./choir-crest.ts says. */
import type { P2, P3, Pen } from '../mmw/armor-mesh.js';
import { BLACK, flower, GILT, leaf, mark, mirrored, scroll, strap, turned, WORN } from './choir-metal.js';
import type { Leaf } from './choir-metal.js';
import { plinth, shift } from './choir-crest.js';

/** The side group's axis, and its two finials' either side of it. */
const SIDE_X = 3.5;
const SMALL = 0.962;
/** The end group's axis; the screen ends 0.45 m beyond it. */
const END_X = 6;
const END_REACH = 0.44;

type Strand = readonly [points: readonly P2[], widths: readonly number[], leaves?: readonly Leaf[]];

/** The side group's scrolls, outward of its axis; the other side is their mirror image. */
const SIDE: readonly Strand[] = [
  // The wing beside the ring, and its horn.
  [[[0.403, 12.6], [0.375, 12.575], [0.347, 12.6], [0.356, 12.659], [0.408, 12.688], [0.473, 12.688], [0.544, 12.639], [0.591, 12.556], [0.611, 12.463], [0.602, 12.37], [0.558, 12.291], [0.483, 12.25], [0.422, 12.26], [0.389, 12.311]], [0.026, 0.045, 0.05, 0.045, 0.03], [[0.35, 1, 0.09], [0.55, 1, 0.14], [0.68, 1, 0.13], [0.5, -1, 0.1]]],
  [[[0.575, 12.6], [0.549, 12.683], [0.525, 12.772], [0.516, 12.85], [0.539, 12.894], [0.577, 12.885]], [0.045, 0.035, 0.02], [[0.35, 1, 0.13, 0.4]]],
  // The bracket from the ring down to the finial.
  [[[0.502, 12.11], [0.47, 12.095], [0.446, 12.12], [0.47, 12.142], [0.42, 12.13], [0.38, 12.07], [0.363, 11.997], [0.365, 11.909], [0.394, 11.811], [0.455, 11.713], [0.539, 11.629], [0.633, 11.58], [0.727, 11.59], [0.802, 11.639], [0.849, 11.708], [0.873, 11.79]], [0.03, 0.045, 0.055, 0.058, 0.055, 0.05], [[0.42, -1, 0.12], [0.55, -1, 0.14], [0.66, -1, 0.12]]],
  // The scrolls under the ring.
  [[[0.14, 11.752], [0.112, 11.72], [0.077, 11.747], [0.093, 11.811], [0.145, 11.845], [0.22, 11.848], [0.29, 11.816], [0.328, 11.742], [0.335, 11.659], [0.309, 11.585], [0.253, 11.536], [0.182, 11.502], [0.135, 11.438], [0.14, 11.36], [0.187, 11.291], [0.276, 11.26]], [0.028, 0.045, 0.05, 0.05, 0.045], [[0.42, -1, 0.1], [0.55, -1, 0.09], [0.85, 1, 0.12]]],
  [[[0.492, 11.424], [0.459, 11.389], [0.419, 11.419], [0.431, 11.487], [0.483, 11.515], [0.558, 11.51], [0.622, 11.473], [0.654, 11.404], [0.647, 11.325], [0.605, 11.262], [0.5, 11.25]], [0.028, 0.045, 0.045, 0.04], [[0.75, -1, 0.11], [0.55, 1, 0.1]]],
  // The great scroll under the finial.
  [[[1.06, 11.785], [1.079, 11.708], [1.15, 11.644], [1.253, 11.61], [1.333, 11.561], [1.367, 11.473], [1.361, 11.375], [1.309, 11.291], [1.215, 11.245], [1.056, 11.235], [0.938, 11.276], [0.894, 11.36], [0.905, 11.433], [0.962, 11.482], [1.046, 11.495], [1.121, 11.463], [1.14, 11.409], [1.103, 11.381], [1.073, 11.41]], [0.05, 0.055, 0.055, 0.05, 0.045, 0.028], [[0.13, 1, 0.13], [0.21, 1, 0.15], [0.32, 1, 0.13], [0.42, -1, 0.1], [0.6, -1, 0.1]]],
  // From the ring's crown up to the pediment.
  [[[0.2, 12.85], [0.16, 12.92], [0.1, 13.01], [0.085, 13.1], [0.1, 13.21], [0.155, 13.31], [0.24, 13.335], [0.28, 13.28]], [0.035, 0.045, 0.035], [[0.25, 1, 0.13], [0.6, 1, 0.12]]],
];

export function side(pen: Pen): void {
  plinth(pen, SIDE_X - 1.15, SIDE_X + 1.15);
  pen.with(shift(SIDE_X), () => {
    pen.use(GILT);
    const oval = Array.from({ length: 17 }, (_, k): P2 => { const a = (Math.PI * k) / 8; return [0.357 * Math.cos(a), 12.325 + 0.52 * Math.sin(a)]; });
    scroll(pen, oval, [0.055, 0.055], [], 0.35, 0, 0.4);
    // The oval's tracery: curls all round that leave its middle open, with a trefoil's point between each pair.
    const curl: readonly P2[] = [[0.99, 0.02], [0.84, 0.03], [0.75, 0.12], [0.8, 0.22], [0.9, 0.2], [0.87, 0.13]];
    const petal = (a: number): void => { leaf(pen, 0.285 * Math.cos(a), 12.325 + 0.42 * Math.sin(a), a + Math.PI, 0.1, 0.075); };
    pen.twin(() => {
      for (const [a, ways] of [[Math.PI / 6, [-1, 1]], [-Math.PI / 6, [-1, 1]], [Math.PI / 2, [1]], [-Math.PI / 2, [1]]] as const) {
        for (const s of ways) strap(pen, curl.map(([r, t]): P2 => [0.335 * r * Math.cos(a + s * t * 2), 12.325 + 0.5 * r * Math.sin(a + s * t * 2)]), [0.018, 0.013], [], 0, 0, 0.8);
        if (ways.length > 1) petal(a);
      }
      for (const [points, widths, leaves = []] of SIDE) strap(pen, points, widths, leaves);
      pediment(pen);
      small(pen, SMALL);
    });
    pen.use(GILT);
    for (const a of [Math.PI / 2, -Math.PI / 2]) petal(a);
    stem(pen);
  });
}

/** What stands on the side group's axis: a vase and a flower under the ring, another between ring and pediment, and the burst of rays. */
function stem(pen: Pen): void {
  pen.use(GILT);
  pen.lathe([[0.03, 11.29], [0.03, 11.42], [0.022, 11.5], [0.045, 11.56], [0.065, 11.62], [0.028, 11.66], [0.045, 11.75], [0.03, 11.8]], 5);
  pen.lathe([[0.025, 12.85], [0.045, 12.92], [0.018, 13.02], [0.02, 13.3], [0.055, 13.37], [0.03, 13.46], [0.045, 13.55]], 5);
  leaf(pen, 0, 11.42, 0.5, 0.15, 0.09, 0, 0.02);
  leaf(pen, 0, 11.42, Math.PI - 0.5, 0.15, 0.09, 0, 0.02);
  // The rays, two skins back to back being needless: each is a splinter, longest in the middle.
  const rays: readonly (readonly [number, number])[] = [[-57, 0.33], [-46, 0.4], [-35, 0.56], [-24, 0.42], [-13, 0.6], [-6, 0.45], [1, 0.74], [8, 0.5], [15, 0.57], [27, 0.44], [36, 0.53], [47, 0.38], [58, 0.32]];
  for (const [deg, long] of rays) {
    const a = (deg * Math.PI) / 180;
    const [s, c, z] = [Math.sin(a), Math.cos(a), deg % 2 === 0 ? 0.012 : -0.012];
    const at = (r: number, o: number): P3 => [r * s + o * c, 13.53 + r * c - o * s, z];
    pen.face([at(0.03, -0.008), at(0.03, 0.008), at(long - 0.05, 0.018), at(long, -0.012)]);
  }
  pen.use(WORN);
  for (const z of [-0.025, 0.025]) flower(pen, 0, 13.18, 0.09, 6, Math.sign(z) * 0.03, z);
  for (const z of [-0.04, 0.04]) flower(pen, 0, 11.36, 0.1, 6, Math.sign(z) * 0.03, z);
}

/** One half of the broken pediment: a black sloping bar with a lozenge and strokes under a gilt cornice, and the gilt strap below it that ends in a curl. */
function pediment(pen: Pen): void {
  pen.use(BLACK);
  pen.board([[0.17, 13.49], [0.33, 13.31], [0.39, 13.325], [0.47, 13.32], [0.195, 13.6], [0.205, 13.55]], -0.06, 0.06);
  pen.use(GILT);
  pen.board([[0.47, 13.315], [0.53, 13.3], [0.54, 13.325], [0.185, 13.655], [0.165, 13.63]], -0.085, 0.085);
  const band: readonly P2[] = [[0.02, 13.482], [0.135, 13.482], [0.235, 13.385], [0.327, 13.296], [0.322, 13.235], [0.285, 13.21], [0.26, 13.24], [0.281, 13.262]];
  strap(pen, band, [0.036, 0.036, 0.036, 0.028], [], 0.3, 0, 0.8);
  for (const z of [-0.063, 0.063]) {
    pen.face((z > 0 ? [[-0.06, -0.058], [0.022, -0.028], [0.06, 0.058], [-0.022, 0.028]] : [[-0.022, 0.028], [0.06, 0.058], [0.022, -0.028], [-0.06, -0.058]]).map(([a = 0, b = 0]): P3 => [0.303 - a, 13.437 + b, z]));
  }
}

/** A small finial of the side group at `x` from its axis. */
function small(pen: Pen, x: number): void {
  pen.use(BLACK);
  pen.box(x - 0.15, 11.78, -0.085, x + 0.15, 11.83, 0.085);
  pen.box(x - 0.136, 11.872, -0.07, x + 0.136, 11.93, 0.07, 'yY');
  pen.use(GILT);
  pen.box(x - 0.172, 11.83, -0.1, x + 0.172, 11.872, 0.1);
  pen.box(x - 0.14, 11.93, -0.074, x + 0.14, 11.94, 0.074, 'y');
  leaf(pen, x, 11.79, -Math.PI / 2, 0.19, 0.12, 0, 0.02);
  pen.with(shift(x), () => {
    pen.use(BLACK).lathe([[0.1, 11.94], [0.06, 11.98], [0.04, 12.04]], 6);
    pen.use(GILT).lathe([[0.046, 12.035], [0.028, 12.11], [0.05, 12.175]], 6);
    pen.use(BLACK).lathe([[0.05, 12.175], [0.1, 12.228]], 6);
    pen.use(GILT).lathe([[0.105, 12.228], [0.105, 12.266], [0.047, 12.274]], 6);
    pen.use(BLACK).lathe([[0.047, 12.274], [0.013, 12.5]], 6);
    pen.use(GILT);
    const way: readonly P2[] = [[0.122, 12.276], [0.089, 12.291], [0.103, 12.33], [0.15, 12.34], [0.202, 12.3], [0.221, 12.242], [0.197, 12.183], [0.141, 12.159], [0.075, 12.15]];
    const leaves: readonly Leaf[] = [[0.3, -1, 0.1], [0.68, -1, 0.09, 0.4]];
    pen.twin(() => { strap(pen, way, [0.026, 0.034, 0.024], leaves, 0.35, 0, 0.75); });
    strap(pen, [[0, 12.49], [0, 12.76]], [0.016, 0.01], [[0.6, 1, 0.07], [0.6, -1, 0.07]], 0);
    pen.use(WORN);
    flower(pen, 0, 12.78, 0.105, 5);
  });
}

/** The end group: scrolls that carry a dentilled slab, and on it an urn of roses and lilies. The outer scrolls stop at the screen's end. */
export function end(pen: Pen): void {
  plinth(pen, END_X - 0.85, END_X + 0.42);
  pen.with(shift(END_X), () => {
    const lathe = (points: readonly P2[], tone: typeof GILT): void => { pen.use(tone).lathe(points, 7); };
    // Toward the screen's middle x falls: what is drawn here at −x is the inner side.
    const inner: readonly Strand[] = [
      [[[-0.176, 12.068], [-0.144, 12.101], [-0.091, 12.073], [-0.0715, 11.984], [-0.077, 11.851], [-0.101, 11.739], [-0.16, 11.661], [-0.23, 11.583], [-0.315, 11.561], [-0.4, 11.527], [-0.454, 11.45], [-0.464, 11.36], [-0.432, 11.294], [-0.36, 11.262]], [0.022, 0.03, 0.03, 0.03, 0.025], [[0.72, -1, 0.12], [0.78, 1, 0.12]]],
      [[[-0.294, 12.12], [-0.267, 12.029], [-0.261, 11.895], [-0.283, 11.784], [-0.336, 11.684], [-0.422, 11.606], [-0.528, 11.583], [-0.624, 11.611], [-0.688, 11.68]], [0.045, 0.052, 0.055, 0.05], [[0.2, -1, 0.14], [0.32, -1, 0.13], [0.55, 1, 0.13], [0.62, 1, 0.14]]],
      [[[-0.678, 11.639], [-0.774, 11.633], [-0.87, 11.583], [-0.945, 11.494], [-0.955, 11.394], [-0.923, 11.305], [-0.848, 11.25], [-0.73, 11.24], [-0.646, 11.28], [-0.619, 11.36], [-0.656, 11.427], [-0.742, 11.45], [-0.79, 11.405], [-0.755, 11.38]], [0.045, 0.052, 0.05, 0.045, 0.028], [[0.2, -1, 0.14], [0.13, 1, 0.12], [0.3, -1, 0.1]]],
      [[[-0.25, 11.47], [-0.215, 11.5], [-0.24, 11.55], [-0.3, 11.565]], [0.02, 0.026], []],
    ];
    pen.use(GILT);
    for (const [points, widths, leaves = []] of inner) {
      strap(pen, points, widths, leaves);
      const cut = points.findIndex(([x]) => -x > END_REACH);
      const outer = cut < 0 ? points : points.slice(0, cut);
      if (outer.length > 2 && (outer[0]?.[0] ?? -1) > -END_REACH) strap(pen, mirrored(outer), widths, turned(leaves.filter(([t]) => t < 0.6)));
    }
    // The bud on the inner scroll's bend.
    pen.with(shift(-0.688), () => { pen.lathe([[0.045, 11.69], [0.045, 11.745], [0.02, 11.77], [0.03, 11.81], [0.085, 11.9], [0.045, 11.94], [0.05, 11.99], [0, 12.07]], 5); });
    // The post in the middle: a cross bar, a bud and a spread of acanthus.
    pen.box(-0.013, 11.29, -0.013, 0.013, 12.11, 0.013, 'yY');
    pen.box(-0.117, 11.915, -0.03, 0.117, 11.95, 0.03);
    for (const [a, l] of [[0.25, 0.17], [0.75, 0.2], [1.25, 0.22], [1.57, 0.36], [1.89, 0.22], [2.39, 0.2], [2.89, 0.17]] as const) leaf(pen, 0, 11.38, a, l, 0.1, 0, 0.02);
    leaf(pen, 0, 11.93, Math.PI / 2, 0.2, 0.13, 0, 0.02);
    leaf(pen, 0, 11.7, Math.PI / 2, 0.17, 0.15, 0, 0.02);
    // The slab.
    pen.use(BLACK).box(-0.374, 12.105, -0.13, 0.374, 12.2, 0.13);
    pen.use(GILT);
    pen.box(-0.44, 12.2, -0.19, 0.44, 12.235, 0.19);
    pen.box(-0.465, 12.235, -0.215, 0.445, 12.283, 0.215);
    for (let k = 0; k < 15; k += 1) for (const z of [-0.132, 0.132]) mark(pen, -0.322 + 0.046 * k, 12.178, 0.022, 0.025, z);
    // The urn.
    pen.use(BLACK).box(-0.215, 12.283, -0.14, 0.215, 12.383, 0.14, 'y');
    pen.use(GILT);
    for (const x of [-0.17, -0.12, -0.03, 0.03, 0.12, 0.17]) for (const z of [-0.143, 0.143]) mark(pen, x, 12.333, 0.018, 0.06, z);
    lathe([[0.155, 12.383], [0.11, 12.43], [0.075, 12.49]], BLACK);
    lathe([[0.075, 12.485], [0.045, 12.58], [0.035, 12.67], [0.05, 12.675], [0.05, 12.7]], GILT);
    lathe([[0.052, 12.7], [0.078, 12.755], [0.092, 12.85], [0.14, 12.88]], BLACK);
    lathe([[0.143, 12.88], [0.15, 12.905]], GILT);
    lathe([[0.15, 12.905], [0.2, 12.94], [0.2, 12.98], [0, 12.96]], BLACK);
    pen.use(GILT);
    for (const s of [-1, 1]) {
      for (const u of [-0.05, 0, 0.05]) mark(pen, u, 12.8, 0.014, 0.075, s * (0.09 - 0.4 * Math.abs(u)));
      strap(pen, [[s * 0.03, 12.96], [s * 0.1, 13.12], [s * 0.2, 13.21], [s * 0.36, 13.24]], [0.016, 0.014], [[0.98, 1, 0.13, 0.25], [0.98, -1, 0.13, 0.25], [0.6, s > 0 ? -1 : 1, 0.1]], 0);
      strap(pen, [[s * 0.02, 12.96], [s * 0.11, 13.27]], [0.014, 0.012], [], 0);
    }
    strap(pen, [[0, 12.96], [0.015, 13.2], [-0.01, 13.45]], [0.016, 0.014], [[0.98, 1, 0.13, 0.6], [0.98, -1, 0.13, 0.6], [0.98, 1, 0.15, 0.05]], 0);
    pen.use(WORN);
    for (const [x, y] of [[-0.123, 13.275], [0.144, 13.3], [0.016, 13.076]] as const) flower(pen, x, y, 0.066, 8);
  });
}
