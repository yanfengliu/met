/**
 * The little works in the curved wall case in 303 (docs/research/interior-images.md #180).
 * The photograph establishes their kinds. The mounts, bindings, poses, paint and marks of ink
 * are estimates at this scale. None identifies a particular work or transcribes a text.
 */
import { Matrix4, Vector3 } from '../collection/armour/vec.js';
import { onApse, RADIUS } from './building.js';
import { tone } from './pen.js';
import type { P2, Pen, Tone } from './pen.js';
import { FLOOR, stuff } from './tones.js';
import { boss, patch, plate, round } from './work-parts.js';

const OAK = stuff('#523120', 0.65, 'wood');
const INK = tone('#391f1a');
const VELLUM = tone('#f2daa0');
const EDGE = tone('#c28e4f');
const TRIM = tone('#9f662b', 0.48, 0.18);
const GOLD = tone('#eab84c', 0.45, 0.23);
const LIGHT = tone('#ffde85', 0.38, 0.22);
const LAC = tone('#a53324');
const LAPIS = tone('#203964');
const LEATHER = [tone('#67231e'), tone('#2a4439'), tone('#42251d')] as const;
const ROBES = [LAC, LAPIS, tone('#2f6660'), tone('#713044')] as const;
const FLESH = tone('#d18a56');
const CHEEK = tone('#f5c788');
const LINEN = tone('#f3e9d7');

/** A half figure in a folded mantle against a gold ground. Local units are the panel width. */
function miniature(pen: Pen, x: number, y: number, w: number, variant: number): void {
  const subject = variant % 4;
  const veiled = subject % 2 === 0;
  const turn = subject === 0 ? -0.09 : subject === 2 ? 0.046 : -0.015;
  const robe = ROBES[subject] ?? LAPIS;
  pen.with(new Matrix4().makeScale(w, w, w).setPosition(x, y, 0.0007), () => {
    const paint = (colour: Tone, d: number, shape: readonly P2[]): void => {
      pen.use(colour);
      patch(pen, subject === 1 || variant >= 4 ? shape.map(([u, v]): P2 => [-u, v]).reverse() : shape, d * 0.003);
    };
    pen.use(INK); plate(pen, -0.5, 0, 0.5, 1.25, 0);
    pen.use(subject === 1 ? LAPIS : subject === 2 ? LAC : TRIM); plate(pen, -0.47, 0.03, 0.47, 1.22, 0.003);
    paint(LIGHT, 2, round(turn, 0.86, 0.32, 0.32, 12));
    paint(GOLD, 3, round(turn, 0.86, 0.274, 0.274, 10));
    paint(INK, 4, [[-0.44, 0.04], [0.44, 0.04], [0.38, 0.5], [0.15, 0.66], [-0.14, 0.66], [-0.39, 0.5]]);
    paint(robe, 5, [[-0.4, 0.045], [0.36, 0.045], [0.34, 0.48], [0.1, 0.65], [-0.15, 0.6], [-0.34, 0.48]]);
    paint(veiled ? LAPIS : LAC, 6, [[-0.39, 0.06], [-0.1, 0.09], [0.2, 0.58], [0.06, 0.65], [-0.32, 0.42]]);
    paint(GOLD, 7, [[-0.34, 0.08], [-0.27, 0.1], [0.18, 0.57]]);
    paint(INK, 7, [[-0.32, 0.26], [-0.23, 0.29], [-0.05, 0.55]]);
    const face = turn * 1.33;
    const hair = subject === 1 ? VELLUM : INK;
    paint(hair, 7, round(turn, 0.808, veiled ? 0.205 : 0.175, 0.249, 10));
    if (veiled) paint(robe, 8, [[turn - 0.16, 0.646], [turn, 0.609], [turn + 0.161, 0.713], [turn + 0.17, 0.9], [turn, 1.026], [turn - 0.156, 0.9]]);
    paint(FLESH, 9, round(face, 0.806, 0.126, 0.173, 10));
    paint(CHEEK, 10, [[face, 0.69], [0.09 + face, 0.782], [0.065 + face, 0.945], [face - 0.042, 0.92]]);
    for (const s of [-1, 1]) {
      const cx = face + s * 0.064;
      paint(INK, 11, [[cx - 0.045, 0.845], [cx, 0.818], [cx + 0.043, 0.848], [cx + 0.005, 0.858]]);
      paint(INK, 11, [[cx - 0.052, 0.87], [cx + 0.042, 0.866], [cx, 0.889]]);
    }
    paint(TRIM, 11, [[face - 0.018, 0.76], [face + 0.034, 0.762], [face, 0.843]]);
    paint(LAC, 12, [[face - 0.045, 0.726], [face, 0.699], [face + 0.045, 0.73]]);
    if (!veiled) {
      const tip = subject === 1 ? 0.43 : 0.54;
      paint(hair, 11, [[face - 0.112, 0.745], [face - 0.084, 0.606], [face, tip], [face, 0.687]]);
      paint(hair, 11, [[face, tip], [face + 0.089, 0.635], [face + 0.111, 0.745], [face, 0.687]]);
      paint(TRIM, 12, [[face - 0.056, 0.677], [face - 0.019, 0.553], [face - 0.013, 0.644]]);
    }
    if (subject === 0) {
      // A second, smaller head sheltered by the mantle.
      paint(GOLD, 13, round(0.205, 0.616, 0.18, 0.18, 10));
      paint(INK, 14, round(0.205, 0.607, 0.103, 0.125, 8));
      paint(CHEEK, 15, round(0.185, 0.594, 0.081, 0.094, 8));
      paint(INK, 16, [[0.119, 0.619], [0.145, 0.59], [0.173, 0.617]]);
      paint(LIGHT, 14, [[-0.071, 0.243], [0.3, 0.225], [0.275, 0.479], [0.14, 0.514]]);
      paint(TRIM, 15, [[0.028, 0.291], [0.274, 0.353], [0.213, 0.394]]);
      paint(CHEEK, 16, [[-0.14, 0.225], [0.093, 0.174], [0.231, 0.262], [0.05, 0.278]]);
    } else if (subject === 2) {
      // Two hands folded across the breast.
      const hand: P2[] = [[-0.19, 0.257], [-0.128, 0.214], [0.097, 0.402], [0.112, 0.49], [0, 0.44]];
      paint(FLESH, 8, hand);
      paint(CHEEK, 9, hand.map(([a, b]): P2 => [-a, b]).reverse());
    } else {
      paint(LIGHT, 8, [[0.07, 0.14], [0.315, 0.2], [0.26, 0.51], [0.026, 0.45]]);
      paint(LAC, 9, [[0.1, 0.19], [0.27, 0.23], [0.228, 0.46], [0.069, 0.42]]);
      paint(GOLD, 10, [[0.132, 0.31], [0.184, 0.252], [0.215, 0.349], [0.154, 0.41]]);
      paint(FLESH, 11, [[-0.14, 0.17], [-0.04, 0.16], [0.157, 0.285], [0.055, 0.306], [-0.1, 0.25]]);
    }
  });
}

/** Pools and fine tails of a reed pen. Irregular groups with a few accents in red, no letters. */
function leaf(pen: Pen, x: number, y: number, w: number, h: number, key: number, painted: boolean): void {
  pen.use(VELLUM); plate(pen, x, y, x + w, y + h, 0);
  if (painted && key === 7) {
    // Gilded rosette with four petals on blue.
    const [cx, cy] = [x + 0.5 * w, y + 0.62 * h];
    pen.use(GOLD); patch(pen, round(cx, cy, 0.35 * w, 0.35 * w, 12), 0.0006);
    pen.use(LAPIS); patch(pen, round(cx, cy, 0.31 * w, 0.31 * w, 12), 0.0009);
    pen.use(LIGHT);
    for (const s of [-1, 1]) {
      const [u, v] = [cx + s * w * 0.144, cy + s * w * 0.144];
      patch(pen, round(u, cy, 0.123 * w, 0.062 * w, 6), 0.0012);
      patch(pen, round(cx, v, 0.062 * w, 0.123 * w, 6), 0.0012);
    }
    pen.use(LAC); patch(pen, round(cx, cy, 0.067 * w, 0.067 * w, 7), 0.0016);
  } else if (painted) miniature(pen, x + w * 0.5, y + h * 0.335, w * 0.62, key);
  const rows = painted ? 2 : 8;
  for (let i = 0; i < rows; i++) {
    const b = y + h * (0.112 + i * 0.106);
    const count = i === 0 ? 3 + key % 3 : 5;
    for (let j = 0; j < count; j++) {
      const seed = 31 * i + 19 * key + 7 * j + 3 * i * j;
      const t = (seed % 13) / 12;
      const a = x + w * (0.082 + 0.166 * j + 0.042 * t);
      const d = w * (0.072 + 0.093 * ((seed * 17) % 11) / 10);
      const y0 = b + h * 0.025 * (t - 0.5);
      pen.use((j === 0 && (i + key) % 3 === 0) || i === rows - 1 ? LAC : INK);
      const slope = h * (0.035 - t * 0.058);
      const point = (u: number, v: number): P2 => [a + u * d, y0 + u * slope + v * h];
      const nib = seed % 2 === 0
        ? [point(0, 0), point(0.18, -0.017), point(0.72, -0.009), point(1, 0), point(0.27, 0.018)]
        : [point(0, 0), point(0.55, -0.015), point(1, 0), point(0.75, 0.013)];
      patch(pen, nib, 0.0005);
      if (seed % 3 === 0) patch(pen, [point(0.52, 0), point(0.81, 0.006), point(0.47, 0.049)], 0.00078);
      if (seed % 5 === 1) patch(pen, [point(0, 0), point(-0.21, -0.041), point(0.23, 0)], 0.00078);
    }
  }
  if (!painted) {
    pen.use(GOLD);
    const [cx, cy] = [x + w * 0.48, y + h * 0.933];
    for (const s of [-1, 1]) {
      const u = cx + s * 0.194 * w;
      patch(pen, [[u - w * 0.16, cy], [u, cy - h * 0.033], [u + w * 0.16, cy], [u, cy + h * 0.033]], 0.0005);
    }
    pen.use(LAC); patch(pen, round(cx, cy, w * 0.058, h * 0.042, 6), 0.00095);
  }
}

/** A bound volume on an inclined cradle. Each board and its book block turn about the sewn spine. */
function book(pen: Pen, w: number, index: number): void {
  const h = w * (index === 2 ? 1.22 : 1.37);
  const leather = LEATHER[index % 3] ?? OAK;
  const slope = new Matrix4().makeRotationX(-0.64).setPosition(0, 0.044, 0.079);
  pen.use(OAK).box(-w * 0.56, 0, -w * 0.35, w * 0.56, 0.016, 0.083, 'y');
  pen.with(slope, () => { pen.use(leather).box(-0.009, -0.004, -0.026, 0.009, h + 0.004, -0.005); });
  for (const s of [-1, 1]) {
    const face = slope.clone().multiply(new Matrix4().makeRotationY(-s * (0.21 + 0.027 * index)));
    for (const v of [0.1, 0.76]) {
      const p = new Vector3(s * 0.38 * w, v * h, -0.018).applyMatrix4(face);
      pen.use(TRIM).tube([[p.x, 0.01, p.z], [p.x, p.y, p.z]], 0.008, 4);
    }
    pen.with(face, () => {
      const [l, r] = s < 0 ? [-w, -0.009] : [0.009, w];
      pen.use(leather).box(l - 0.006, -0.005, -0.022, r + 0.006, h + 0.005, -0.014);
      pen.use(EDGE).box(l, 0, -0.014, r, h, 0, 'zZ');
      const painted = s === (index % 2 === 0 ? -1 : 1);
      const illumination = [7, 3, 0, 2, 1][index] ?? 0;
      leaf(pen, l, 0, r - l, h, painted ? illumination : index + 1, painted);
      // The parchment curves down into the gutter between the two boards.
      pen.use(VELLUM).skin(3, 1, (i, j) => [s * 0.009 * i / 3, j * h, -0.004 * (1 - i / 3) ** 2], s < 0);
    });
  }
}

/** A cast cross with spreading ends, a raised rim and coloured settings. */
function cross(pen: Pen, key: number): void {
  const arm = key === 1 ? 0.074 : key === 2 ? 0.053 : 0.062;
  const foot = key === 0 ? -0.081 : -0.104;
  const flare = key === 2 ? 0.013 : 0.02;
  const outline: P2[] = [[-flare, foot], [flare, foot], [0.009, 0.018], [arm, 0.03 - flare], [arm, 0.03 + flare], [0.009, 0.042],
    [flare, 0.1], [-flare, 0.1], [-0.009, 0.042], [-arm, 0.03 + flare], [-arm, 0.03 - flare], [-0.009, 0.018]];
  pen.use(TRIM).board(round(0, 0.108, 0.012, 0.013, 8), -0.014, 0.004, 'fs', [round(0, 0.109, 0.006, 0.007, 6).reverse()]);
  pen.use(TRIM).board(outline, -0.014, 0.006, 'fs');
  pen.use(GOLD).board(outline.map(([x, y]): P2 => [x * 0.86, 0.03 + (y - 0.03) * 0.91]), 0.006, 0.008, 'fs');
  for (const [x, y] of [[0, 0.03], [0.71 * arm, 0.03], [-0.71 * arm, 0.03], [0, 0.082], [0, foot + 0.022]] as const) {
    const centre = x === 0 && y === 0.03;
    const r = centre ? 0.014 : 0.008;
    pen.use(centre ? (key === 1 ? LAC : LAPIS) : LIGHT);
    boss(pen, x, y, 0.008, r, r, 0.005, 7);
  }
}

/** One row of small mounted works above five open volumes, all within the curved case. */
export function smallThings(pen: Pen): void {
  const hung = (a: number, y: number, draw: () => void, r = RADIUS - 0.112): void => {
    const angle = a * 1.35;
    const [x, z] = onApse(angle, r);
    pen.with(new Matrix4().makeRotationY(Math.PI + angle).setPosition(x, FLOOR + y, z), draw);
  };
  for (let k = 0; k < 4; k++) hung(-0.105 + 0.07 * k, 1.7, () => {
    pen.use(OAK).box(-0.063, -0.079, -0.015, 0.063, 0.079, 0, 'z');
    miniature(pen, 0, -0.07, 0.112, k);
  });
  for (const [k, [a, y]] of ([[-0.38, 1.68], [0.22, 1.72], [0.45, 1.66]] as const).entries()) hung(a, y, () => {
    pen.use(LINEN).box(-0.1, -0.13, -0.015, 0.1, 0.13, -0.003, 'z');
    pen.use(OAK).box(-0.081, -0.108, -0.003, 0.081, 0.108, -0.001, 'z');
    pen.use(VELLUM).box(-0.077, -0.104, -0.001, 0.077, 0.104, 0, 'zZ');
    leaf(pen, -0.077, -0.104, 0.154, 0.208, k + 2, k !== 1);
  });
  hung(-0.24, 1.66, () => {
    pen.use(VELLUM).box(-0.085, -0.15, -0.015, 0.085, 0.15, 0, 'z');
    for (let k = 0; k < 8; k++) {
      const [x, y] = [k % 2 === 0 ? -0.04 : 0.04, -0.1 + 0.066 * Math.floor(k / 2)];
      pen.use(k % 3 === 0 ? TRIM : INK); boss(pen, x, y, 0, 0.023, 0.024, 0.005, 9);
      pen.use(k % 2 === 0 ? LIGHT : VELLUM);
      patch(pen, round(x, y + 0.004, 0.007, 0.009, 7), 0.0052);
      patch(pen, [[x - 0.013, y - 0.01], [x + 0.013, y - 0.01], [x + 0.006, y - 0.003], [x - 0.006, y - 0.003]], 0.0055);
    }
  });
  for (const [i, a] of [-0.52, 0.34, 0.55].entries()) hung(a, 1.64, () => { cross(pen, i); });
  for (const [i, [a, w]] of ([[-0.45, 0.13], [-0.17, 0.12], [0.02, 0.2], [0.29, 0.13], [0.5, 0.12]] as const).entries()) {
    hung(a, 1, () => { book(pen, w, i); }, RADIUS - 0.315);
  }
}
