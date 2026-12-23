/**
 * The gate of the Temple of Dendur: 6.40 m high as it stands, 3.61 m wide and 3.51 m deep, on nine courses with a lintel course over the doorway (dendur.md, The gate).
 * Its sides are plumb and dressed with a pick, its front and back lean in and are carved. Over the lintels only the two outer leaves of the cavetto cornice are left,
 * front and rear, with the sky between them, and the front lintel's broken middle is made up with a plain fill (interior-images.md #13, #16 and #39).
 * Frame: the gate's own, `a` north from its axis, `y` up from its foot, `z` east from its middle. The south side's joints are read from #13; the north side's, but
 * for the course under the lintel, are estimates.
 */
import { lumps } from './dendur-crag.js';
import { bridging, stone, type Edge, type Point } from './dendur-outline.js';
import { FACE, type Colour, type Plane, type Stones } from './dendur-stones.js';
import { varied } from './dendur-tints.js';
import { GATE_DEPTH, GATE_WIDTH, GATE_Z, TEMPLE_CORNER } from './plan.js';

export const GATE_BATTER = 0.053;
const HX = GATE_WIDTH / 2;
const HZ = GATE_DEPTH / 2;
const DOOR = 0.78;
/** The beds of the piers' nine courses, the lintels' head, and the cornice over it. */
export const GATE_BEDS = [0, 0.481, 0.972, 1.453, 1.934, 2.411, 2.888, 3.374, 3.841, 4.327] as const;
const LINTEL = { y0: 4.327, y1: 5.068 } as const;
export const GATE_TORUS = { y: 5.27, radius: 0.092 } as const;
const COVE = { foot: 5.36, split: 5.71, head: 6.18, top: 6.4, out: 0.42, band: 0.5 } as const;
/** The photographs' joints are measured from the temple's corner; `z` here is from the gate's middle. */
const MIDDLE = GATE_Z - TEMPLE_CORNER.z;
const bed = (k: number): number => GATE_BEDS[k] ?? 0;
const pierce = (y: number): number => HZ - GATE_BATTER * y;

const front: Plane = { place: (a, y, d) => [a, y, pierce(y) - d] };
const rear: Plane = { mirror: true, place: (a, y, d) => [a, y, d - pierce(y)] };
const south: Plane = { place: (z, y, d) => [d - HX, y, z] };
const north: Plane = { mirror: true, place: (z, y, d) => [HX - d, y, z] };

const SOUTH_JOINTS: readonly (readonly number[])[] = [
  [9.44, 10.54, 11.61], [9.08, 10.05, 11.05], [9.65, 10.67, 11.65], [9.13, 10.46, 11.08], [9.73, 10.74, 11.57], [9.14, 10.18, 11.17], [9.65, 10.48, 11.53], [9.24, 10.29, 11.06], [9.56, 10.07, 10.58, 11.14],
];
const NORTH_JOINTS: readonly (readonly number[])[] = [
  [9.3, 10.4, 11.5], [9.55, 10.62, 11.2], [9.2, 10.25, 11.45], [9.62, 10.75, 11.3], [9.15, 10.3, 11.2], [9.7, 10.6, 11.55], [9.25, 10.35, 11.1], [9.6, 10.45, 11.35], [9.47, 10.05, 10.6, 11.1],
];
/** Joints on the front face, metres from the axis, by course; the rest of the front's stones run the whole width of their pier. */
const FRONT_JOINTS: Readonly<Record<number, number>> = { 0: 1.32, 1: -1.29, 2: 1.32, 5: -1.23, 7: -1.31 };
/**
 * The gate's stone is a paler and more even piece of the quarry than the temple's: its front stands 1.4 times as bright as the antae beside it and its south side a tenth
 * (#13 and #39 alike). It goes from grey-tan at the foot to a light red-brown under the lintels, course by course, and those and the cornice are the reddest (DP240336, #39).
 */
const FOOT: Colour = [0.431, 0.356, 0.327];
const HEAD: Colour = [0.479, 0.347, 0.28];
const TOP: Colour = [0.463, 0.319, 0.249];
/** A stone's colour `up` metres over the gate's foot, `by` as bright. */
const pale = (up: number, seed: number, by = 1): Colour => {
  const at = Math.min(2, up / LINTEL.y0 + (up < LINTEL.y0 ? 0 : 0.8));
  const [from, to, t] = at < 1 ? [FOOT, HEAD, at] : [HEAD, TOP, at - 1];
  const mean = (k: 0 | 1 | 2): number => (from[k] + (to[k] - from[k]) * t) * by;
  return varied([mean(0), mean(1), mean(2)], seed, 0.07, 0.025);
};

function piers(b: Stones): void {
  for (const [side, sign, joints] of [[south, -1, SOUTH_JOINTS], [north, 1, NORTH_JOINTS]] as const) {
    joints.forEach((course, k) => {
      const [y0, y1] = [bed(k), bed(k + 1)];
      const middle = (y0 + y1) / 2;
      const z = course.map((v) => v - MIDDLE);
      z.slice(0, -1).forEach((from, i) => {
        b.block(side, stone(from, z[i + 1] ?? from, y0, y1), { depth: HX - DOOR, tint: pale(middle, from * 2 + k * sign, sign < 0 ? 0.88 : 1), face: FACE.picked, wear: 0.017 });
      });
      // The corner stones stand across the pier, their joint with the side's stones square to it.
      for (const [plane, reach] of [[front, pierce(middle) - (z[z.length - 1] ?? 0)], [rear, (z[0] ?? 0) + pierce(middle)]] as const) {
        const at = plane === front ? FRONT_JOINTS[k] : undefined;
        const split = at !== undefined && Math.sign(at) === sign ? at : null;
        // The jambs' arrises are torn wide under the lintel.
        const inner = sign * (DOOR + (plane === front ? [0, 0, 0, 0, 0.01, 0, 0.02, 0.03, 0.08][k] ?? 0 : 0));
        const outer = sign * HX;
        const cuts = split === null ? [[outer, inner]] : [[outer, split], [split, inner]];
        for (const [p = 0, q = 0] of cuts) {
          const [lo, hi] = [Math.min(p, q), Math.max(p, q)];
          const open = (a: number): Edge => (Math.abs(a) > HX - 0.01 ? 'free' : a === inner ? 'torn' : 'joint');
          b.block(plane, stone(lo, hi, y0, y1), { depth: reach, tint: pale(middle, lo + k * 1.7), edges: ['joint', open(hi), 'joint', open(lo)], hidden: true, wear: 0.017 });
        }
      }
    });
  }
}

function lintels(b: Stones): void {
  const { y0, y1 } = LINTEL;
  const deep = pierce((y0 + y1) / 2) - (11.09 - MIDDLE);
  const old = { depth: deep, tint: pale(y1, 21), grain: 0.41, wear: 0.016 } as const;
  // The front lintel: two old pieces with their scenes, the split between them, and the fill let in under it.
  b.block(front, stone(-HX, -1.03, y0, y1), { ...old, edges: ['joint', 'seam', 'free', 'free'] });
  b.block(front, [[-1.03, 4.57], [-0.6, 4.62], [-0.3, 4.68], [0.13, 4.86], [0.06, y1], [-1.03, y1]], { ...old, face: FACE.broken, out: -0.025, rough: 0.025, edges: ['joint', 'joint', 'joint', 'torn', 'free', 'seam'] });
  b.block(front, stone(1.05, HX, y0, y1), { ...old, edges: ['joint', 'free', 'free', 'seam'] });
  b.block(front, [[0.165, 4.87], [0.5, 4.62], [1.05, 4.55], [1.05, y1], [0.1, y1]], { ...old, edges: ['joint', 'joint', 'seam', 'free', 'torn'] });
  const { outline, edges } = bridging(-1.03, 1.05, y0, 4.55, [[-DOOR, DOOR]], ['joint', 'joint', 'joint']);
  b.block(front, [...outline.slice(0, -1), [0.5, 4.62], [0.13, 4.86], [-0.3, 4.68], [-0.6, 4.62], [-1.03, 4.57]], { depth: deep, tint: pale(y0, 27, 0.98), face: FACE.fill, out: -0.012, wear: 0.006, edges: [...edges, 'joint', 'joint', 'joint', 'joint'] });
  const behind = bridging(-HX, HX, y0, y1, [[-DOOR, DOOR]], ['free', 'free', 'free']);
  b.block(rear, behind.outline, { ...old, depth: 9.6 - MIDDLE + pierce(4.7), edges: behind.edges });
  // Between them the south side keeps its stones, with a gap; the north side has one standing alone and one with a stepped head. They reach over the passage, so
  // their feet are open.
  const plain = { tint: pale(y1, 23, 0.94), face: FACE.picked, wear: 0.02 } as const;
  const z = (v: number): number => v - MIDDLE;
  b.block(south, stone(z(9.6), z(9.9), y0, y1 - 0.03), { ...plain, depth: 1.5, out: -0.2, edges: ['free', 'joint', 'free', 'joint'] });
  b.block(south, stone(z(9.9), z(11.09), y0, y1), { ...plain, depth: 1.85, edges: ['free', 'joint', 'free', 'free'] });
  b.block(north, stone(z(9.66), z(10.15), y0, 4.99), { ...plain, depth: 1.4, tint: pale(y1, 29), edges: ['free', 'free', 'free', 'free'] });
  b.block(north, stone(z(10.45), z(10.78), y0, 4.86), { ...plain, depth: 1.4, tint: pale(y0, 30), edges: ['free', 'joint', 'free', 'free'] });
  b.block(north, stone(z(10.78), z(11.09), y0, 5.02), { ...plain, depth: 1.4, tint: pale(y1, 31), edges: ['free', 'joint', 'free', 'free'] });
}

/** How far the cornice stands out of the wall at height `y`: nothing to the foot of the cavetto, its curve, then the band. */
const cove = (y: number): number => COVE.out * Math.max(0, (y - COVE.foot) / (COVE.head - COVE.foot)) ** 2.1;

/**
 * One leaf of the cornice, front (`way` 1) or rear (−1), from `y0` to `y1`: carved in front and at its two ends, which go out with the curve, and dressed flat
 * behind. Rings go round it from above, from its head down.
 */
function leaf(b: Stones, way: 1 | -1, heights: readonly number[], thick: number, seed: number): void {
  const broken = (k: number): number => 0.028 * Math.sin(seed * 7 + k * 2.3) + 0.018 * Math.sin(seed * 3 + k * 5.1);
  const worn = lumps(seed);
  // Along the front, close enough together for the band's broken edges.
  const along = [-1.45, -0.98, -0.62, -0.4, -0.27, -0.12, 0.06, 0.4, 0.62, 0.95, 1.4];
  const rings = heights.map((y, j) => {
    const edge = j === 0 || j === heights.length - 1 ? 0.018 : 0;
    const out = y > COVE.head ? COVE.band : cove(y);
    const [x, z] = [HX + 0.01 + out * 0.92 - edge, pierce(y) + out - edge];
    const back = pierce(COVE.foot) - thick + edge;
    const wear = 0.02;
    // Counter-clockwise from above: down the south end to the front, along the front, up the north end, and home along the back.
    const plan: Point[] = [
      [-x + 0.05 + broken(j), back], [-x + broken(j + 1), back + 0.1], [-x + broken(j + 2) * 0.6, z - 0.2], [-x + 0.006, z - wear], [-x + wear, z],
      ...along.map((a): Point => [a, z - (y > COVE.head ? 0.035 * Math.max(0, worn(a * 2.7, 1 + j * 0.4)) : 0)]), [x - wear, z], [x - 0.006, z - wear], [x - broken(j + 3) * 0.6, z - 0.2], [x - broken(j + 4), back + 0.1], [x - 0.05 - broken(j + 5), back],
    ];
    // The band's lower edge is broken away here and there, most beside the disk, and its top is worn uneven (#13).
    const lift = (a: number): number => {
      if (y > COVE.head + 0.05) return j < 2 ? 0.018 * worn(a * 1.9, 5.5) : 0;
      return y > COVE.head - 0.005 && y < COVE.head + 0.05 ? 0.05 * Math.max(0, worn(a * 2.3, 8.5) - 0.1) + 0.09 * Math.exp(-(((a + 0.33) / 0.12) ** 2)) : 0;
    };
    return plan.map(([px, pz], i): readonly [number, number, number] => [px, y + (i > 4 && i < 16 ? lift(px) : 0), way * pz]);
  });
  const depths = heights.map((_, j) => (j === heights.length - 1 ? 0.9 : 0));
  b.loft(rings, depths, { tint: pale(COVE.head, seed, 1.08), face: FACE.ribbed, grain: (seed * 0.31) % 1 }, way < 0);
}

function cornice(b: Stones): void {
  const { foot, split, head, top } = COVE;
  for (const way of [1, -1] as const) {
    leaf(b, way, [split - 0.001, split - 0.014, 5.6, 5.48, foot, 5.2, LINTEL.y1 + 0.014, LINTEL.y1 + 0.001], 0.62, way + 2);
    leaf(b, way, [top, top - 0.018, 6.3, head + 0.012, head + 0.001, head, 6.1, 6.0, 5.88, 5.78, split + 0.014, split + 0.001], 0.6, way + 5);
    // The torus stands clear of the leaf's ends as two broken stubs.
    const { y, radius } = GATE_TORUS;
    const roll = Array.from({ length: 10 }, (_, k): Point => [0.028 + radius * Math.sin((2 * Math.PI * k) / 10), y - radius * Math.cos((2 * Math.PI * k) / 10)]);
    b.run(way > 0 ? front : rear, [{ a: -1.96, shape: roll }, { a: 1.95, shape: roll }], { tint: pale(y, 8 + way, 1.08), wear: 0.02, ends: ['torn', 'torn'] });
    // The sun's disk between two cobras, on the axis across the joint of the leaf's two courses, all worn to lumps.
    const plane = way > 0 ? front : rear;
    const lost = lumps(90 + way);
    const boss = (a: number, at: number, r: number, rise: number, wide: number, wear: number): void => {
      const n = 14;
      const seat = cove(at) - 0.05;
      const rings = [0.25, 0.7, 0.95, 1, 0.96].map((s, j) => Array.from({ length: n }, (_, i) => {
        const t = (2 * Math.PI * i) / n;
        const rough = 1 + wear * lost(2.2 * Math.cos(t) + a * 9 + 3, 2.2 * Math.sin(t) + at * 7);
        const up = at + r * s * rough * Math.sin(t);
        return plane.place(a + r * s * rough * wide * Math.cos(t), up, -seat - rise * rough * ([1, 0.86, 0.55, 0.16, -0.4][j] ?? 0));
      }));
      b.loft(rings, [], { tint: pale(at, a + at) }, plane.mirror ?? false);
    };
    boss(0, 5.79, 0.205, 0.15, 1, 0.07);
    for (const s of [-1, 1]) {
      boss(s * 0.285, 5.94, 0.13, 0.12, 0.4, 0.42);
      boss(s * 0.27, 5.68, 0.085, 0.1, 0.75, 0.5);
    }
  }
}

/** All the gate's sandstone, one geometry in its own frame. */
export function gateStones(b: Stones): void {
  piers(b);
  lintels(b);
  cornice(b);
}
