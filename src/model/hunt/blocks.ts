/**
 * The uncarved blocks that wait on the main cornice, over the four pairs of columns, for sculpture that was never made: each a plain foot, a hollow moulding and
 * nine courses of stone that step back and up to the attic.
 * Epicgenius 2023 (exterior-images.md #84) gives every upright joint on the inner north block, which stones were dressed smooth and which split and left, and
 * the thin black beds under some of them. Marlith (exterior-images.md #23) shows the same block's south end, including the ends left pecked.
 * Schneider 2019 (front-axis, zoomed) for the south inner one, for the courses' heights over the cornice and the fronts'
 * distances from the wall (how far each course's two ends shift with its depth), and for the stain: the south one a half and the north one two thirds as light as the
 * attic's wall, in grey streaks down dressed stones and in dark mottling on split ones. The joints are tight, most of them drawn in pale mortar.
 * The outer two, which no photograph shows as near, are the inner two again, each beside the other kind and turned about: a guess.
 * Frame: X along the front, Y up from the main cornice's top, Z out from the wall.
 */
import * as THREE from 'three';

import { cached } from '../lib/cache.js';
import { ProfilePen } from '../lib/index.js';
import { seededRandom } from '../lib/organic.js';
import { CarvedBuilder } from './carve.js';
import { BLOCK } from './dims.js';
import { sweepSooted } from './hollow.js';

/** How a stone's face was left: dressed smooth, split and left, or knocked level with a point. */
type Cut = 'none' | 'split' | 'pecked';
const [DRESSED, SPLIT, PECKED] = ['none', 'split', 'pecked'] as const satisfies readonly Cut[];
/** The south end above the inner north pair, each joint measured from the front as a share of the depth. The last two stones run through. */
type End = readonly [near: Cut, joint: number, far: Cut] | readonly [near: Cut];
const SOUTH_END: readonly End[] = [
  [DRESSED, 0.485, DRESSED], [DRESSED, 0.7, DRESSED], [PECKED, 0.47, DRESSED], [PECKED, 0.49, DRESSED], [DRESSED, 0.56, PECKED], [DRESSED], [PECKED],
];
/** One stone: where it ends, from the pair's middle; its stain; how its face was left; how far its foot hangs clear of the course below; how far it stands out. */
type Stone = readonly [to: number, stain: number, cut?: Cut, open?: number, out?: number];
/** A course from its south end, or nothing where the next one's stone reaches down through it. */
type Course = readonly [from: number, ...stones: readonly Stone[]] | undefined;
/** A soft dark patch that lies across the courses: its middle, its half-sizes and how much darker it is. */
type Patch = readonly [x: number, y: number, rx: number, ry: number, more: number];
interface Pile {
  /** From the lowest up. */
  readonly courses: readonly Course[];
  readonly patches: readonly Patch[];
}

const NORTH: Pile = {
  courses: [
    [-2.92, [-0.97, 0.46, PECKED, 0.012], [0.97, 0.38, PECKED, 0.012], [2.9, 0.48, DRESSED, 0.012]],
    [-2.9, [-1.49, 0.56, SPLIT, 0.04], [-0.01, 0.38, DRESSED, 0.018], [1.44, 0.4, DRESSED, 0.018], [2.86, 0.58, SPLIT, 0.03]],
    [-2.34, [-0.7, 0.36], [0.66, 0.3, PECKED], [2.34, 0.42]],
    [-2.44, [-0.77, 0.36, DRESSED, 0.02], [0.69, 0.28, PECKED], [2.41, 0.4, DRESSED, 0.025]],
    [-2.42, [-1, 0.44], [0.95, 0.46, DRESSED, 0.015], [2.4, 0.38, SPLIT, 0.03]],
    [-1.69, [-0.57, 0.5, DRESSED, 0.02], [0.55, 0.56, DRESSED, 0.012], [1.68, 0.5]],
    [-1.68, [-0.67, 0.36, PECKED], [0.66, 0.54, DRESSED, 0, -0.02], [1.68, 0.34, PECKED]],
    [-0.69, [0.69, 0.34, PECKED]],
    [-0.73, [0.7, 0.4, DRESSED, 0.012]],
  ],
  patches: [[-2.02, 2.72, 0.36, 0.62, 0.28], [2.15, 2.6, 0.32, 0.3, 0.3], [-0.32, 1.58, 0.26, 0.34, 0.3], [1, 1.58, 0.3, 0.34, 0.3], [-2.5, 1.62, 0.4, 0.25, 0.15]],
};
const SOUTH: Pile = {
  courses: [
    [-2.92, [-0.97, 0.63, PECKED], [2.89, 0.51]],
    [-2.92, [-1.03, 0.61], [0.01, 0.69, SPLIT, 0.035], [1.47, 0.57, DRESSED, 0.02], [2.92, 0.76, SPLIT, 0.035]],
    [-2.4, [-0.76, 0.51, PECKED], [0.66, 0.43, DRESSED, 0, -0.03], [2.4, 0.63, PECKED]],
    [-2.39, [-0.76, 0.53], [0.67, 0.49, DRESSED, 0.03, 0.05], [2.41, 0.65]],
    [-2.4, [-0.98, 0.63, PECKED], [0.87, 0.61], [1.56, 0.71, SPLIT, 0.02], [2.4, 0.73, SPLIT, 0.025]],
    [-1.73, [-0.62, 0.65, SPLIT, 0.045], [0.54, 0.69, SPLIT, 0.04], [1.67, 0.67, PECKED]],
    [-1.73, [-0.66, 0.61], [0.67, 0.47, DRESSED, 0, -0.02], [1.73, 0.63]],
    undefined,
    [-0.62, [0.67, 0.53, PECKED]],
  ],
  patches: [[-2.08, 2.55, 0.24, 0.75, 0.24], [1.22, 2.5, 0.36, 0.7, 0.16], [-2.78, 1.54, 0.12, 0.3, 0.2], [-1.98, 1.54, 0.14, 0.32, 0.24], [-0.35, 3.02, 0.25, 0.2, 0.2]],
};

/** The moulding under the lowest course: how far it runs out in front of the foot, and less at the sides. */
const HOLLOW = 0.64;

/** The foot and the shallow hollow that carries the courses' overhang, black at its lip, in the groove under it and where the foot stands in the wet behind the gutter. */
function footInto(b: CarvedBuilder): void {
  const { back, foot, courses } = BLOCK;
  const under = courses[0].y0;
  const section = new ProfilePen(-0.05, 0).to(0, 0).to(0, under - 0.13).to(-0.02, under - 0.125).to(-0.02, under - 0.1).to(0.045, under - 0.095).to(0.06, under - 0.08).to(0.17, under - 0.045).to(0.38, under - 0.018).to(0.57, under - 0.012).to(HOLLOW, under).to(-0.05, under).close();
  const side = (courses[0].half - 0.02 - foot.half) / HOLLOW;
  b.joints = 'upright';
  b.warp = (x, y, z) => [Math.abs(x) > foot.half ? Math.sign(x) * (foot.half + (Math.abs(x) - foot.half) * side) : x, y, z];
  b.soot = (_x, y) => (y > under - 0.013 ? 1 : y > under - 0.06 ? 0.3 : y > under - 0.09 ? 0.12 : y > under - 0.128 ? 0.9 : y < 0.01 ? 0.52 : 0.16);
  sweepSooted(b, section, [[-foot.half, 0, back], [-foot.half, 0, foot.front], [foot.half, 0, foot.front], [foot.half, 0, back]], { caps: false, omit: [-1], reach: 0.25 });
  b.warp = undefined;
}

/** One course: its stones' faces, the joints between them, its bed, its black top and its two ends. The backs lie in the attic but for the top ones'. */
function courseInto(b: CarvedBuilder, [from, ...stones]: readonly [number, ...Stone[]], front: number, y0: number, y1: number, patches: readonly Patch[], next: () => number, south?: End): void {
  const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
  /** The face's upright lines, from the south end to the north one, each from the bed up. */
  const lines: THREE.Vector3[][] = [];
  let start = from;
  stones.forEach(([to, stain, cut = DRESSED, open = 0, out = 0], k) => {
    const split = cut === SPLIT;
    const [first, last] = [k === 0, k === stones.length - 1];
    const parts = Math.max(split ? 2 : 1, Math.round((to - start) / (split ? 0.48 : 0.62)));
    const plane = front + out + 0.02 * (next() - 0.5);
    const [x0, x1] = [start + (first ? 0 : 0.007), to - (last ? 0 : 0.007)];
    const face = Array.from({ length: parts + 1 }, (_, i) => {
      const edge = i === 0 || i === parts;
      const x = x0 + ((x1 - x0) * i) / parts + (edge ? 0 : (0.3 * (next() - 0.5) * (x1 - x0)) / parts);
      return [y0 + open, (y0 + y1) / 2, y1].map((y, j) => {
        const inner = j === 1 && !edge;
        // A split face swells and sinks, a pecked one half as much; its edges were knocked back to the joint.
        return v3(x, inner ? y + 0.12 * (next() - 0.5) : y, plane + (split ? 1 : cut === PECKED ? 0.5 : 0) * (inner ? 0.045 * next() : -0.022 * next()));
      });
    });
    b.joints = cut;
    b.soot = (x, y) => {
      const patch = patches.reduce((sum, [px, py, rx, ry, more]) => sum + more * Math.exp(-(((x - px) / rx) ** 2) - ((y - py) / ry) ** 2), 0);
      return Math.min(0.9, Math.max(0, stain + patch + 0.14 * (next() - 0.5) + (y > y1 - 0.02 ? 0.06 : 0)));
    };
    b.grid([0, 1, 2].map((j) => face.map((line) => line[j] ?? v3(0, 0, 0))), { flattest: true });
    const [before, after] = [lines.at(-1), face[0]];
    if (before !== undefined && after !== undefined) {
      b.joints = 'none';
      b.soot = next() < 0.65 ? 0.12 : 0.85;
      b.grid([0, 1, 2].map((j) => [before[j] ?? v3(0, 0, 0), after[j] ?? v3(0, 0, 0)]));
    }
    lines.push(...face);
    start = to;
  });
  b.joints = 'none';
  /** From an edge along the front back into the attic, where all that hangs clear in front has come to rest. */
  const strip = (j: number, soot: number): void => {
    const edge = lines.map((line) => line[j] ?? v3(0, 0, 0));
    if (j === 0) edge.reverse();
    b.soot = soot;
    b.grid([edge, edge.map((p) => v3(p.x, j === 0 ? y0 : p.y, BLOCK.back))], { flat: true });
  };
  strip(2, 0.95);
  strip(0, 1);
  // The two ends, a stone or two deep.
  for (const [end, edge] of [[1, lines.at(-1) ?? []], [-1, lines[0] ?? []]] as const) {
    const depth = front - BLOCK.back;
    const measured = end < 0 ? south : undefined;
    const count = measured === undefined ? Math.max(1, Math.round(depth / 1.45)) : measured.length === 1 ? 1 : 2;
    const at = (t: number): THREE.Vector3[] => edge.map((p, j) => v3(p.x, j === 0 ? p.y + (y0 - p.y) * t : p.y, p.z + (BLOCK.back - p.z) * t));
    const side = (t0: number, t1: number): void => {
      const [near, far] = [at(t0), at(t1)];
      b.grid([0, 1, 2].map((j) => (end > 0 ? [near, far] : [far, near]).map((line) => line[j] ?? v3(0, 0, 0))));
    };
    const cuts = Array.from({ length: count - 1 }, (_, k) => {
      const joint = (k + 1 + 0.5 * (next() - 0.5)) / count;
      return measured?.[1] ?? joint;
    });
    [...cuts, 1].forEach((to, k) => {
      const from = k === 0 ? 0 : (cuts[k - 1] ?? 0) + 0.007 / depth;
      const kind = next();
      b.joints = measured?.[k === 0 ? 0 : 2] ?? (kind < 0.4 ? DRESSED : kind < 0.75 ? PECKED : SPLIT);
      b.soot = 0.3 + 0.3 * next();
      side(from, to);
      if (to === 1) return;
      b.joints = 'none';
      b.soot = next() < 0.65 ? 0.12 : 0.85;
      side(to, to + 0.007 / depth);
    });
  }
}

/** The four blocks at `centres` (x), as one geometry. */
export function uncarvedBlocks(centres: readonly number[]): THREE.BufferGeometry {
  return cached('hunt-uncarved-blocks', { centres }, () => {
    const b = new CarvedBuilder();
    centres.forEach((centre, which) => {
      const mark = b.vertexCount;
      const next = seededRandom(1902 + which);
      const inner = which === 1 || which === 2;
      const pile = which % 2 === 1 ? SOUTH : NORTH;
      footInto(b);
      let foot: number | undefined;
      BLOCK.courses.forEach(({ front, y0, y1 }, k) => {
        const course = pile.courses[k];
        foot ??= y0;
        if (course === undefined) return;
        const patches = inner ? pile.patches : pile.patches.map(([x, ...rest]) => [-x, ...rest] as const);
        courseInto(b, inner ? course : turned(course), front, foot, y1, patches, next, which === 2 ? SOUTH_END[k] : undefined);
        foot = undefined;
      });
      b.transform(mark, new THREE.Matrix4().makeTranslation(centre, 0, 0));
    });
    return b.build();
  });
}

/** A course seen in a mirror. */
function turned([from, ...stones]: readonly [number, ...Stone[]]): readonly [number, ...Stone[]] {
  const starts = [from, ...stones.map(([to]) => to)];
  return [-(starts.at(-1) ?? 0), ...stones.map(([, ...rest], k): Stone => [-(starts[k] ?? 0), ...rest]).reverse()];
}
