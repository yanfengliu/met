/**
 * The front of the Tomb of Perneb (Met 543937, gallery 100), about 2381 to 2323 BC: battered walls of limestone blocks round a deep recess, a weathered
 * lintel over it, a narrow door with its drum in the back of the recess, a painted man at each side of the door, and the slot of the serdab at the left.
 * Block by block from The Met's photograph of it before the screen wall was built, and the recess from the one of 2003 (docs/research/interior-images.md
 * #131, #132). The record gives the height; lengths are read against it, to about 5 cm, and the lowest courses' joints by eye. What lies behind the door's
 * passage is the room's (src/model/egypt/entrance.ts).
 */
import type { BufferGeometry } from 'three';

import { DOORWAY, FRONT, RECESS } from '../egypt/dims.js';
import { Masonry, type Block } from '../egypt/masonry.js';
import { STONE } from '../egypt/stone.js';
import { MeshBuilder } from '../lib/index.js';

export const PERNEB = 543937;

const WIDTH = FRONT.z1 - FRONT.z0;
/** What the front takes up: along the wall, up, and from its foot to the end of the door's passage. */
export const TOMB = { w: WIDTH, h: FRONT.height, d: FRONT.deep } as const;

const AXIS = FRONT.axis - FRONT.z0;
/** The corners lean in as the front leans back; the recess narrows a little. */
const corner = { l: (y: number): number => 0.045 * y, r: (y: number): number => WIDTH - 0.0436 * y };
const jamb = { l: (y: number): number => AXIS - RECESS.half + 0.025 * y, r: (y: number): number => AXIS + RECESS.half - 0.025 * y };
const door = { l: (): number => AXIS - DOORWAY.half, r: (): number => AXIS + DOORWAY.half };

type Line = (y: number) => number;
/** A course: its bed and its top, and its joints between the two lines it runs between. */
type Course = readonly [y0: number, y1: number, ...joints: number[]];

const FULL: readonly Course[] = [
  [4.55, 4.82, 0.59, 0.97, 1.45, 1.95, 2.6, 3.14, 3.63, 4.18, 4.57, 5.06, 5.71, 6.18, 6.51, 7.02],
  [4.33, 4.55, 0.66, 1.3, 2.28, 2.81, 3.52, 4.06, 4.64, 5.01, 5.58, 6.11, 6.81],
  [4.1, 4.33, 0.75, 1.4, 1.95, 2.41, 2.94, 3.29, 3.62, 4.01, 4.37, 4.72, 5.16, 5.64, 6.01, 6.45, 7],
];
const LEFT: readonly Course[] = [
  [2.17, 2.7, 1.03, 1.48],
  [2.01, 2.17, 0.48, 1.52, 2.27],
  [1.52, 2.01, 0.19, 1.39],
  [1.25, 1.52, 0.49, 1.14, 2.3],
  [0.86, 1.25, 0.75, 1.62],
  [0.7, 0.86, 0.62, 1.55],
  [0.23, 0.7, 0.28, 0.81, 1.81],
  [0, 0.23, 0.46, 1.54, 2.37],
];
const RIGHT: readonly Course[] = [
  [3.53, 3.77, 5.48, 5.93, 6.35, 6.77],
  [2.91, 3.53, 5.8, 6.67],
  [2.66, 2.91, 5.23, 6.19, 6.56],
  [2.15, 2.66, 6.02],
  [2, 2.15, 5.25, 5.83, 5.97, 6.65],
  [1.48, 2, 6.16],
  [1.2, 1.48, 5.29, 5.8, 6.32, 6.8],
  [0.82, 1.2, 5.6, 6.3, 6.98],
  [0.65, 0.82, 5.37, 6.09, 6.94],
  [0.22, 0.65, 6.24],
  [0, 0.22, 5.44, 6.23, 6.92],
];
/** Round the serdab's slot no course runs through: ends and beds of the single stones. */
const SLOT = { from: 0.4, to: 1.34, foot: 2.95, head: 3.545 } as const;
const ROUND_SLOT: readonly Block[] = [
  { ends: [corner.l(2.7), 0.32], y: [2.7, 2.95], deep: 0.62 },
  { ends: [0.32, 1.08], y: [2.7, 2.785], deep: 0.62 },
  { ends: [1.08, 1.83], y: [2.7, 2.785], deep: 0.62 },
  { ends: [0.32, 1.63], y: [2.785, 2.95], deep: 0.62, over: true },
  { ends: [1.63, 1.83], y: [2.785, 2.95], deep: 0.62 },
  { ends: [1.83, 2.37], y: [2.7, 2.95], deep: 0.62 },
  { ends: [2.37, jamb.l(2.8)], y: [2.7, 2.95], deep: 0.62, right: 'dressed' },
  { ends: [corner.l(3), SLOT.from, corner.l(3.5), SLOT.from], y: [SLOT.foot, SLOT.head], deep: 0.62, right: 'dressed' },
  { ends: [SLOT.to, 1.58], y: [SLOT.foot, SLOT.head], deep: 0.62, left: 'dressed' },
  { ends: [1.58, jamb.l(2.95), 1.58, jamb.l(3.625)], y: [2.95, 3.625], deep: 0.62, right: 'dressed' },
  { ends: [corner.l(3.6), 0.26], y: [SLOT.head, 3.985], deep: 0.62 },
  { ends: [0.26, 1.58], y: [SLOT.head, 3.985], deep: 0.62, under: true },
  { ends: [1.58, 1.93], y: [3.625, 3.77], deep: 0.62 },
  { ends: [1.93, 2.06], y: [3.625, 3.77], deep: 0.62 },
  { ends: [2.06, jamb.l(3.7)], y: [3.625, 3.77], deep: 0.62, right: 'dressed' },
  { ends: [corner.l(4), 0.46], y: [3.985, 4.1], deep: 0.62 },
  { ends: [0.46, 0.85], y: [3.985, 4.1], deep: 0.62 },
  { ends: [0.85, 1.58], y: [3.985, 4.1], deep: 0.62 },
  { ends: [1.58, 2.21], y: [3.77, 4.1], deep: 0.62, kind: STONE.weathered },
  // The old lintel stands a little out and is darker than all the rest.
  { ends: [2.21, 5.35], y: [3.77, 4.1], deep: 0.62, under: true, kind: STONE.weathered, proud: 0.012 },
  { ends: [5.35, 6.39], y: [3.77, 4.1], deep: 0.62 },
  { ends: [6.39, corner.r(3.77), 6.39, corner.r(4.1)], y: [3.77, 4.1], deep: 0.62 },
];

/** The back of the recess, over the door and at each side of it. */
const OVER_DOOR: readonly Course[] = [
  [3.27, 3.77, 4.79],
  [2.69, 3.27, 2.97, 4.35],
];
const DOOR_LEFT: readonly Course[] = [
  [2.37, 2.69, 2.78],
  [2.09, 2.37, 2.62, 3.21],
  [1.72, 2.09, 2.72],
  [1.51, 1.72, 2.8],
  [1.14, 1.51, 3.22],
  [0.87, 1.14, 2.63],
  [0.7, 0.87, 2.74],
  [0.48, 0.7, 2.96],
  [0.23, 0.48, 3.06],
  [0, 0.23, 2.98],
];
const DOOR_RIGHT: readonly Course[] = [
  [2.37, 2.69, 4.9],
  [2.05, 2.37, 4.3],
  [1.64, 2.05, 4.3],
  [1.21, 1.64, 4.3],
  [0.87, 1.21, 4.74],
  [0.7, 0.87, 4.3, 4.82],
  [0.48, 0.7, 4.68],
  [0.23, 0.48, 4.82],
  [0, 0.23, 4.73],
];

function lay(wall: Masonry, courses: readonly Course[], from: Line, to: Line, more: (first: boolean, last: boolean, y0: number) => Omit<Block, 'ends' | 'y'>): void {
  for (const [y0, y1, ...joints] of courses) {
    const at = [from, ...joints.map((j): Line => () => j), to];
    at.slice(1).forEach((end, i) => {
      const start = at[i] ?? from;
      wall.block({ ends: [start(y0), end(y0), start(y1), end(y1)], y: [y0, y1], ...more(i === 0, i === at.length - 2, y0) });
    });
  }
}

let built: BufferGeometry | undefined;
/** The front in a box one unit wide, high and deep, its face toward +Z. */
export function facade(): BufferGeometry {
  if (built) return built;
  const b = new MeshBuilder();
  const face = FRONT.deep / 2;
  const front = new Masonry(b, { x: -WIDTH / 2, foot: 0, z: face, ux: 1, uz: 0, lean: FRONT.lean }, 2381);
  const deep = 0.62;
  lay(front, FULL, corner.l, corner.r, () => ({ deep }));
  lay(front, LEFT, corner.l, jamb.l, (_, last) => ({ deep, ...(last ? { right: 'dressed' as const } : {}) }));
  lay(front, RIGHT, jamb.r, corner.r, (first) => ({ deep, ...(first ? { left: 'dressed' as const } : {}) }));
  for (const block of ROUND_SLOT) front.block(block);
  // The corners lean away from the court's walls, and stones set a little back in the gaps close them.
  for (const [y0, y1] of [[1.25, 2.17], [2.17, 3.1], [3.1, 4.1], [4.1, FRONT.height]] as const) {
    const gap = { y: [y0, y1], deep: 0.4, set: -0.02 } as const;
    front.block({ ends: [0, corner.l(y0), 0, corner.l(y1)], ...gap });
    front.block({ ends: [corner.r(y0), WIDTH, corner.r(y1), WIDTH], ...gap });
  }
  const recess = new Masonry(b, { x: -WIDTH / 2, foot: 0, z: face - RECESS.deep, ux: 1, uz: 0 }, 2323);
  const passage = FRONT.deep - RECESS.deep;
  // The recess's back runs on a centimetre behind the front's blocks, along their leaning edge.
  const side = { l: (y: number): number => jamb.l(y) - 0.01, r: (y: number): number => jamb.r(y) + 0.01 };
  const panel = (y0: number): number => (y0 > 0.85 ? STONE.painted : STONE.wall);
  lay(recess, OVER_DOOR, side.l, side.r, (_, __, y0) => ({ deep: passage, kind: y0 > 3 ? STONE.weathered : STONE.wall, ...(y0 < 3 ? { under: true } : {}) }));
  lay(recess, DOOR_LEFT, side.l, door.l, (_, last, y0) => ({ deep: passage, kind: panel(y0), ...(last ? { right: 'dressed' as const } : {}) }));
  lay(recess, DOOR_RIGHT, door.r, side.r, (first, _, y0) => ({ deep: passage, kind: panel(y0), ...(first ? { left: 'dressed' as const } : {}) }));
  // The dark back of the serdab's slot, and the drum across the far end of the door's passage.
  new Masonry(b, { x: -WIDTH / 2, foot: 0, z: face - 0.62, ux: 1, uz: 0 }, 7).block({ ends: [SLOT.from - 0.05, SLOT.to + 0.05], y: [SLOT.foot - 0.05, SLOT.head + 0.05], deep: 0.12, kind: STONE.weathered });
  recess.drum([door.l() - 0.02, door.r() + 0.02], DOORWAY.head - 0.16, 0.3 - passage, 0.16);
  const geometry = b.build();
  geometry.scale(1 / TOMB.w, 1 / TOMB.h, 1 / TOMB.d);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  built = geometry;
  return built;
}
