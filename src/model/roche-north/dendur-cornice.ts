/**
 * What is left of the temple's cavetto cornice over the torus (dendur.md, The measured ruin). At the south-east corner a ribbed length turns from the south side on to the
 * front, its lip broken off. Along the front only the backs of its stones are left, a third of a metre behind the wall's face, with three plain fills among them. On the
 * north side the cavetto is whole with its fillet, and its end shows its profile beside the last of them. Placed by points seen in two or three of P4, DT563 and #39.
 */
import { crag, lumps, profile, torn } from './dendur-crag.js';
import { FRONT, FRONT_BATTER, NORTH, SIDE_BATTER, SOUTH, TORUS } from './dendur-frame.js';
import type { Point } from './dendur-outline.js';
import { FACE, GAP, type Plane, type Stones } from './dendur-stones.js';
import { TINT, tint } from './dendur-tints.js';

const BED = TORUS.y1;
/** The cavetto as it was: upright, then a quarter round out and up under a fillet, its foot a little behind the wall's face. */
export const CURVE = { foot: 0.19, rise: 0.14, out: 0.17, fillet: 0.115, back: 0.035 } as const;
const HEAD = CURVE.foot + CURVE.rise;
const flare = (rise: number): number => {
  const t = Math.min(1, Math.max(0, (rise - CURVE.foot) / CURVE.rise));
  return CURVE.out * (1 - Math.sqrt(1 - t * t));
};

/** The stones' backs on the front, `u` and `y` as DT563 shows their outlines, from the south. Each stands broken on the torus's bed, its face upright and pocked (#14). */
const STUMPS: readonly { readonly top: readonly Point[]; readonly out: number }[] = [
  { top: [[0.76, 4.45], [0.82, 4.565], [0.93, 4.625], [1.01, 4.6]], out: -0.37 },
  { top: [[0.96, 4.615], [1.02, 4.653], [1.1, 4.702], [1.15, 4.754], [1.21, 4.819], [1.38, 4.829], [1.49, 4.819], [1.527, 4.77]], out: -0.31 },
  { top: [[2.468, 4.66], [2.503, 4.692], [2.604, 4.732], [2.754, 4.761], [2.864, 4.753], [3.045, 4.686], [3.17, 4.655]], out: -0.36 },
  { top: [[3.197, 4.69], [3.222, 4.795], [3.386, 4.825], [3.527, 4.842], [3.657, 4.819], [3.744, 4.734], [3.908, 4.72], [4.21, 4.693], [4.25, 4.655]], out: -0.39 },
  { top: [[4.274, 4.64], [4.29, 4.754], [4.361, 4.83], [4.634, 4.836], [4.694, 4.805], [4.905, 4.805], [4.995, 4.724], [5.012, 4.69]], out: -0.39 },
  { top: [[5.64, 4.699], [5.66, 4.749], [5.719, 4.79], [5.819, 4.804], [6.018, 4.8], [6.05, 4.735]], out: -0.3 },
];
/** Grains whose stones are pocked all over (./dendur-surface.ts draws from the grain how much). */
const POCKED = [0.0357, 0.1803, 0.3248, 0.4693, 0.6139, 0.7584] as const;
const FILLS: readonly (readonly [number, number, number])[] = [[1.53, 1.666, 4.795], [1.694, 2.456, 4.787], [5.018, 5.614, 4.77]];

/** The two walls at the south-east corner as one: `a` runs along the south wall up to the corner, at 0, and on along the front. What stands out of the one stands out of the other. */
const ROUND: Plane = {
  place: (a, y, d) => {
    const turn = Math.max(0, 1 - Math.abs(a) / 0.35);
    return a < 0 ? [SIDE_BATTER * y + d, y, -FRONT_BATTER * y + a - d * turn] : [SIDE_BATTER * y + a + d * turn, y, -FRONT_BATTER * y - d];
  },
};

/** The south side (P4): a course dressed back with a pick, a ribbed length whose head is broken off, then the corner, ribbed on both walls, its lip broken away along the top. */
function southSide(b: Stones): void {
  const ragged = lumps(33);
  const over = (points: readonly Point[]): ((a: number) => number) => { const line = profile(points.map(([a, y]): Point => [a, BED + y])); return (a) => line(a) + 0.014 * ragged(a * 9.1, 2.7) + 0.02 * Math.max(-0.4, ragged(a * 23, 7.7)); };
  const shared = { foot: () => BED + GAP, tint: tint('k', 1), joints: [true, false, false, false] } as const;
  const back = over([[-3.68, 0.2], [-3.63, 0.27], [-3.45, 0.29], [-3.2, 0.265], [-2.9, 0.285], [-2.6, 0.275], [-2.3, 0.26], [-2.05, 0.265], [-1.77, 0.24]]);
  const dressed = torn(-0.02, 0.018, 14);
  crag(b, SOUTH.wall, -3.68, -1.771, { ...shared, head: back, rise: dressed, along: 14, up: 3, depth: 0.5, wear: 0.01, face: FACE.picked, grain: 0.21 });
  // The cavetto as far as it is left: less at the corner, where hardly a finger's breadth of it stands past the arris (DT563), and broken back over its ribs in lumps.
  const ribbed = (head: (a: number) => number, seed: number): ((a: number, y: number) => number) => {
    const loss = lumps(seed);
    return (a, y) => {
      const share = a < 0 ? Math.min(1, 0.3 - 2 * a) : Math.min(0.55, 0.3 + 0.8 * a);
      const lip = BED + 0.29;
      const gone = Math.max(0, (y - lip) / Math.max(0.06, head(a) - lip));
      return share * flare(y - BED) - 0.13 * (0.7 + 0.6 * loss(a * 5.3, y * 6)) * gone;
    };
  };
  const short = over([[-1.77, 0.33], [-1.71, 0.375], [-1.6, 0.387], [-1.48, 0.38], [-1.4, 0.385], [-1.312, 0.4]]);
  crag(b, SOUTH.wall, -1.77, -1.312, { ...shared, tint: tint('k', 4), head: short, rise: ribbed(short, 81), along: 8, up: 5, depth: 0.5, wear: 0.014, face: FACE.ribbed, grain: 0.47, joints: [true, true, false, false] });
  const top = over([
    [-1.311, 0.36], [-1.28, 0.42], [-1.23, 0.47], [-1.14, 0.5], [-1.06, 0.51], [-0.98, 0.505], [-0.92, 0.485], [-0.87, 0.455], [-0.83, 0.5], [-0.77, 0.515], [-0.58, 0.495], [-0.48, 0.485], [-0.38, 0.455],
    [-0.28, 0.43], [-0.23, 0.45], [-0.18, 0.465], [-0.02, 0.462], [0.03, 0.48], [0.156, 0.495], [0.3, 0.475], [0.427, 0.455], [0.447, 0.416], [0.544, 0.4], [0.583, 0.33],
  ]);
  crag(b, ROUND, -1.311, 0.583, {
    ...shared, head: top, rise: ribbed(top, 83), depth: 0.45, up: 7, wear: 0.014, face: FACE.ribbed, grain: 0.47,
    along: [-1.23, -1.14, -1.06, -0.98, -0.92, -0.87, -0.83, -0.77, -0.68, -0.58, -0.48, -0.38, -0.28, -0.23, -0.18, -0.11, -0.035, 0.03, 0.09, 0.156, 0.23, 0.3, 0.37, 0.427, 0.447, 0.544],
  });
}

export function addCornice(b: Stones): void {
  southSide(b);
  STUMPS.forEach(({ top, out }, k) => {
    const [from, to] = [top[0]?.[0] ?? 0, top[top.length - 1]?.[0] ?? 0];
    const [outline, front, worn] = [profile(top), torn(out, 0.026, 40 + k), lumps(60 + k)];
    // A block with an upright front, its head broken in small steps and its upper arris gone here and there.
    const head = (a: number): number => outline(a) + 0.01 * worn(a * 13, 4.1);
    const rise = (a: number, y: number): number => front(a, y) - 0.05 * Math.max(0, 0.35 + worn(a * 6, 1.3)) * Math.max(0, 1 - (head(a) - y) / 0.09);
    crag(b, FRONT, from, to, { foot: () => BED + GAP, head, rise, along: Math.max(4, Math.round((to - from) / 0.075)), up: 4, depth: 0.8, wear: 0.011, face: FACE.picked, tint: tint('k', top.length + 3 * out), grain: POCKED[k] ?? 0, joints: [true, k > 0 && k < 5, false, k > 1] });
  });
  for (const [from, to, top] of FILLS) b.block(FRONT, [[from, BED], [to, BED], [to, top], [from, top]], { depth: 0.8, out: -0.305, tint: TINT.d, face: FACE.fill, wear: 0.008, edges: ['joint', 'joint', 'free', 'joint'] });
  // The north side, `loss` of its height gone, its head `lower` farther in. Its west end is broken down in steps (#39); its east end is cut square and shows the profile (DT563).
  const cavetto = (loss: number, lower = 0): Point[] => {
    const keep = 1 - loss;
    const at = (rise: number): Point => [flare(rise * keep) - CURVE.back, BED + rise * keep];
    const [lip, head] = at(HEAD);
    const top = BED + (HEAD + CURVE.fillet) * keep;
    return [[-0.5, BED], at(0), at(CURVE.foot), ...[0.5, 0.82, 0.97].map((s) => at(CURVE.foot + CURVE.rise * s)), [lip, head], [lip + 0.012, head + 0.004], [lip + 0.012, top], [-0.09, top], [-0.5, top - lower]];
  };
  b.run(NORTH.wall, [[-3.47, 0.8], [-3.42, 0.67], [-3.26, 0.46], [-3.01, 0.41], [-2.83, 0.3], [-2.5, 0.24], [-2.46, 0.02], [-1.96, 0]].map(([a = 0, loss = 0]) => ({ a, shape: cavetto(loss) })), { tint: tint('g', 7), face: FACE.ribbed, ends: ['torn', 'joint'] });
  b.run(NORTH.wall, [{ a: -1.96, shape: cavetto(0) }, { a: -0.9, shape: cavetto(0) }, { a: -0.565, shape: cavetto(0, 0.08) }], { tint: tint('g', 8), face: FACE.ribbed, ends: ['joint', 'free'] });
}
