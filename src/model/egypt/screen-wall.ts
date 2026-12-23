/**
 * The mastaba's outer walls round the Tomb of Perneb in gallery 100: the screen of casing blocks before its court, broken away in the middle so that one
 * looks through to the tomb's door, the faces the mastaba turns to galleries 138 and 101, and the two walls of the court. The screen's courses, joints and
 * broken ends are read block by block from the photograph of 2003 (docs/research/interior-images.md #131); the other faces follow its courses with joints
 * of our own.
 */
import type { BufferGeometry } from 'three';

import { MeshBuilder } from '../lib/index.js';
import { seededRandom } from '../lib/organic.js';
import { FLOOR, FRONT, ROOM, SCREEN } from './dims.js';
import { Masonry, type Block } from './masonry.js';

/** The heights of the courses from the top down, then for each course its joints from the wall's cut end, where its face breaks off, and how much farther its back reaches. */
const SOUTH_LINES = [4.79, 4.66, 4.42, 4.08, 3.84, 3.57, 3.28, 3, 2.69, 2.42, 2.13, 1.85, 1.59, 1.27, 0.97, 0.67, 0.35, 0] as const;
const SOUTH: readonly (readonly number[])[] = [
  [0.38, 0.83, 1.51, 1.63, 0.13],
  [0.59, 1.09, 2.05, 0.31],
  [0.36, 0.9, 1.89, 2.41, 0.14],
  [1.05, 2.13, 2.67, 0.2],
  [0.46, 0.99, 1.67, 2.38, 2.78, 0.21],
  [0.35, 1.27, 1.85, 2.77, 0.23],
  [0.5, 1.38, 1.97, 2.57, 2.91, 0.23],
  [0.89, 1.76, 2.09, 3.04, 0.25],
  [0.49, 1.89, 2.69, 3.89, 0.2],
  [1.04, 1.63, 2.31, 3.09, 3.67, 4.32, 0.17],
  [0.78, 1.52, 2.38, 2.95, 3.45, 4.59, 0.12],
  [1.73, 2.26, 3.24, 4.04, 4.74, 0.16],
  [0.41, 2.13, 3.04, 3.57, 4.9, 0.14],
  [2.24, 3.15, 4.05, 4.79, 5.07, 0.24],
  [0.35, 2.03, 2.87, 3.58, 4.21, 5.14, 0.15],
  [0.48, 2.35, 3.24, 4.49, 5.17, 0.12],
  [1.98, 3.42, 4.72, 5.14, 0.13],
];
/** The same for the wall's northern part: how much farther each course's back reaches, where its face breaks off, its joints, and its dressed end. */
const NORTH_LINES = [5.01, 4.9, 4.6, 4.32, 4.08, 3.77, 3.45, 3.12, 2.81, 2.49, 2.22, 1.91, 1.61, 1.29, 0.97, 0.67, 0.37, 0] as const;
const NORTH: readonly (readonly number[])[] = [
  [0.12, 0.93, 1.54, 2.1, 3.48],
  [0.15, 0.94, 1.66, 2.44, 3.6],
  [0.16, 0.98, 1.92, 2.45, 3.41, 3.75],
  [0.26, 0.88, 1.43, 2.13, 2.78, 3.87],
  [0.13, 0.37, 1.1, 1.66, 2.67, 3.47, 4.04],
  [0.17, 0.17, 0.85, 1.48, 2.3, 2.86, 3.76, 4.01],
  [0.3, -0.04, 0.39, 1.65, 2.15, 3.04, 3.96],
  [0.32, -0.07, 0.19, 1.48, 2.55, 3.45, 4.05],
  [0.18, -0.37, 0.66, 1.66, 2.95, 4.04],
  [0.13, -0.52, 0.71, 1.84, 3.12, 4.22],
  [0.18, -0.69, 0.49, 1.63, 2.28, 3.6, 4.42],
  [0.24, -0.75, -0.01, 1.18, 2.33, 3.01, 3.57, 4.57],
  [0.08, -1.05, -0.21, 0.45, 1.33, 2.08, 2.73, 3.4, 4.29, 4.62],
  [0.11, -1.07, 1.11, 3.18, 3.61, 4.65],
  [0.13, -1.07, 0.46, 1.32, 4.64],
  [0.2, -1.05, 1.05, 2.93, 4.64],
  [0.12, -1.07, 0.16, 1.5, 3.36, 4.64],
];
const THICK = SCREEN.back - SCREEN.face;
/** The faces one passes at the side are worn in longer steps than the screen itself (./masonry.ts). */
const FAR = 0.95;
/** The court's walls take the tomb front's own courses (src/model/galleries/perneb.ts). */
const COURT_LINES = [0, 0.23, 0.7, 1.24, 1.52, 2.01, 2.3, 2.7, 2.95, 3.54, 3.77, 4.1, 4.33, 4.55, 4.82] as const;

/** A doorway through a coursed wall: its two sides along the wall and its head, which has to be one of the courses. */
interface Gap {
  readonly from: number;
  readonly to: number;
  readonly head: number;
}

interface Courses {
  readonly lines: readonly number[];
  readonly length: number;
  readonly deep: number;
  readonly gap?: Gap;
  /** How far each course stands out from the wall's foot (negative: back from it), by the height of its bed. */
  readonly out?: (y: number) => number;
  /** The least and the most a block is long. */
  readonly long: readonly [number, number];
}

/** A wall in courses with joints of our own, each clear of the joints under it, round a doorway if there is one. */
function coursed(wall: Masonry, seed: number, { lines, length, deep, gap, out, long }: Courses): void {
  const random = seededRandom(seed);
  let under: number[] = [];
  lines.slice(0, -1).forEach((y0, k) => {
    const y1 = lines[k + 1] ?? y0;
    const joints: number[] = [];
    const run = (from: number, to: number, left?: 'dressed', right?: 'dressed'): void => {
      let a = from;
      while (to - a > 1e-6) {
        let b = a + long[0] + (long[1] - long[0]) * random();
        if (under.some((j) => Math.abs(j - b) < 0.12)) b += 0.2;
        if (to - b < long[0] * 0.75) b = to;
        const block: Block = {
          ends: [a, b], y: [y0, y1], deep,
          ...(out ? { set: out(y0) } : {}),
          ...(a === from && left ? { left } : {}),
          ...(b === to && right ? { right } : {}),
        };
        wall.block(block);
        joints.push(b);
        a = b;
      }
    };
    if (gap === undefined || y0 >= gap.head) {
      if (gap !== undefined && y0 === gap.head) {
        // One stone spans the doorway.
        run(0, gap.from - 0.28);
        wall.block({ ends: [gap.from - 0.28, gap.to + 0.28], y: [y0, y1], deep, set: out?.(y0) ?? 0, under: true });
        run(gap.to + 0.28, length);
      } else run(0, length);
    } else {
      run(0, gap.from, undefined, 'dressed');
      run(gap.to, length, 'dressed');
    }
    under = joints;
  });
}

const up = (lines: readonly number[]): number[] => [...lines].reverse();

let built: BufferGeometry | undefined;
/** All of it in one piece, in world metres. */
export function screenWall(): BufferGeometry {
  if (built) return built;
  const b = new MeshBuilder();
  const south = new Masonry(b, { x: SCREEN.face, foot: FLOOR, z: SCREEN.south, ux: 0, uz: 1 }, 5431);
  SOUTH.forEach((row, k) => {
    const y: readonly [number, number] = [SOUTH_LINES[k + 1] ?? 0, SOUTH_LINES[k] ?? 0];
    const ends = [0, ...row.slice(0, -1)];
    ends.slice(1).forEach((to, i) => {
      south.block({ ends: [ends[i] ?? 0, to], y, deep: THICK, through: true, over: i === ends.length - 2, ...(i === 0 ? { left: 'dressed' } : {}), ...(i === ends.length - 2 ? { right: row.at(-1) ?? 0.1 } : {}) });
    });
  });
  const north = new Masonry(b, { x: SCREEN.face, foot: FLOOR, z: SCREEN.north, ux: 0, uz: 1 }, 5432);
  NORTH.forEach((row, k) => {
    const y: readonly [number, number] = [NORTH_LINES[k + 1] ?? 0, NORTH_LINES[k] ?? 0];
    const ends = row.slice(1);
    ends.slice(1).forEach((to, i) => {
      north.block({ ends: [ends[i] ?? 0, to], y, deep: THICK, through: true, over: i === 0, ...(i === 0 ? { left: row[0] ?? 0.1 } : {}), ...(i === ends.length - 2 ? { right: 'dressed' } : {}) });
    });
  });
  // The mastaba's side toward gallery 138, and the one toward 101 with the way in from there; each course of that one lies farther back than the one under it.
  const side = ROOM.x1 - SCREEN.back;
  coursed(new Masonry(b, { x: ROOM.x1, foot: FLOOR, z: SCREEN.south, ux: -1, uz: 0 }, 5433, FAR), 11, { lines: up(SOUTH_LINES), length: side, deep: 0.4, long: [1, 2.2] });
  const step = (y: number): number => (NORTH[NORTH_LINES.findIndex((line) => line === y) - 1]?.at(-1) ?? 4.64) - 4.64;
  coursed(new Masonry(b, { x: SCREEN.back, foot: FLOOR, z: SCREEN.foot, ux: 1, uz: 0 }, 5434, FAR), 12, { lines: up(NORTH_LINES), length: side, deep: 0.4, long: [0.9, 2.1], gap: { from: 0.68, to: 2.5, head: 2.49 }, out: step });
  // The court between the screen and the tomb's front, a doorway in each of its walls.
  // Both run on past the tomb's front, whose corners lean away from them, a joint's breadth clear of it.
  const clear = 0.012;
  const court = FRONT.x + 0.6 - SCREEN.back;
  coursed(new Masonry(b, { x: SCREEN.back, foot: FLOOR, z: FRONT.z0 - clear, ux: 1, uz: 0 }, 5435, FAR), 13, { lines: COURT_LINES, length: court, deep: 0.4, long: [0.7, 1.6], gap: { from: 1.15, to: 1.95, head: 2.3 } });
  coursed(new Masonry(b, { x: FRONT.x + 0.6, foot: FLOOR, z: FRONT.z1 + clear, ux: -1, uz: 0 }, 5436, FAR), 14, { lines: COURT_LINES, length: court, deep: 0.4, long: [0.7, 1.6], gap: { from: 1.6, to: 2.4, head: 2.3 } });
  built = b.build();
  return built;
}
