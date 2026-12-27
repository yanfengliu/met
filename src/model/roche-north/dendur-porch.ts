/**
 * The porch of the Temple of Dendur behind its columns, and what its door shows of the rooms (dendur.md, The measured ruin). The wall across its back is read from DT563,
 * the ceiling from interior-images.md #41: slabs laid front to back on the architrave, where no photograph from outside shows them. The ends of the wall hidden
 * by the columns, the door's cavetto among them, are estimates, and so are the rooms but for their second door and their back wall.
 */
import { BEDS, NORTH, PORCH, PORCH_CEILING, ROOMS, SIDE_BATTER, SKIN, SOUTH, TORUS, WALL, cavetto, halfRound } from './dendur-frame.js';
import { bridging, stone, type Edge, type Point } from './dendur-outline.js';
import { FACE, type Plane, type Stones } from './dendur-stones.js';
import { TINT, tint } from './dendur-tints.js';
import { TEMPLE_WIDTH } from './plan.js';

const W = TEMPLE_WIDTH;
const MID = W / 2;
/**
 * The back wall's beds: four courses as high as the outer walls', a fifth to the door's head, the lintel, then torus and cavetto, and two courses more to the ceiling.
 * Sink the first into the paving, whose bevel would leave daylight underneath it from the inner rooms.
 */
const COURSES = [-0.01, 0.45, 0.935, 1.385, 1.86, 2.435] as const;
const LINTEL = { y0: 2.435, y1: 2.87, reach: 1.9 } as const;
const COVE = { foot: 2.975, head: 3.555, out: 0.2, reach: 1.35, split: 3.61 } as const;
const UPPER = 3.795;
/** The ceiling's slabs are no thicker than P4 and #39 allow, which show nothing of them over the torus. */
const SLAB = 0.11;
/** Where the granite of the porch's floor ends: metres in from the walls' outer feet, and behind the front. */
export const FLOOR = { side: 1.15, back: 3.6 } as const;
/** Half the width of the door into the rooms, and of the second one behind it with its head. */
const DOOR = 0.502;
const INNER = { half: 0.466, head: 2.31 } as const;

const plane: Plane = { place: (u, y, d) => [u, y, PORCH - d] };
/** The wall's ends run a little into the side walls. */
const [LEFT, RIGHT] = [WALL - 0.02, W - WALL + 0.02];
/** The faces of the plain lining inside the two rooms. */
const [SOUTH_FACE, NORTH_FACE] = [WALL + 0.05, W - WALL - 0.05];

/** One course of the back wall, its stones' ends in a row and a tint for each. */
function course(b: Stones, y0: number, y1: number, ends: readonly number[], keys: string, free: readonly number[] = []): void {
  const edge = (u: number): Edge => (free.includes(u) ? 'free' : 'joint');
  ends.slice(0, -1).forEach((from, i) => {
    const to = ends[i + 1] ?? from;
    const key = keys[i] ?? '';
    if (key.trim() !== '') b.block(plane, stone(from, to, y0, y1), { depth: 0.7, tint: tint(key, from * 1.7 + y0 * 3), edges: ['joint', edge(to), 'joint', edge(from)], simple: true, hidden: true });
  });
}

function backWall(b: Stones): void {
  const [jamb, other] = [MID - DOOR, MID + DOOR];
  COURSES.slice(0, -1).forEach((y0, k) => {
    const [near, far] = k % 2 === 0 ? [1.76, 4.64] : [1.4, 4.98];
    // On the south it runs on as the side of the passage from the side door.
    course(b, y0, COURSES[k + 1] ?? y0, [k < 4 ? 0.5 : LEFT, near, jamb, other, far, RIGHT], 'tt tt', [jamb, other]);
  });
  // The lintel, whose lost middle is made up with a plain fill that rises to a point (DT563).
  const { y0, y1, reach } = LINTEL;
  const [west, east] = [2.545, 3.85];
  course(b, y0, y1, [LEFT, MID - reach], 't');
  course(b, y0, y1, [MID + reach, RIGHT], 't');
  const old = { depth: 0.7, tint: tint('t', 21), grain: 0.63, simple: true, hidden: true, wear: 0.008 } as const;
  const [rise, fall]: readonly Point[][] = [[[west, 2.48], [2.79, 2.505], [2.92, 2.54], [3.04, 2.685], [3.133, 2.765]], [[3.133, 2.765], [3.19, 2.73], [3.258, 2.571], [3.45, 2.5], [east, 2.48]]];
  if (!rise || !fall) return;
  b.block(plane, stone(MID - reach, west, y0, y1), { ...old, edges: ['joint', 'seam', 'joint', 'joint'] });
  b.block(plane, [...rise, [3.133, y1], [west, y1]], { ...old, edges: ['joint', 'joint', 'joint', 'joint', 'seam', 'joint', 'seam'] });
  b.block(plane, [...fall, [east, y1], [3.133, y1]], { ...old, edges: ['joint', 'joint', 'joint', 'joint', 'seam', 'joint', 'seam'] });
  b.block(plane, stone(east, MID + reach, y0, y1), { ...old, edges: ['joint', 'joint', 'joint', 'seam'] });
  const under = bridging(west, east, y0, 2.48, [[jamb, other]], ['joint', 'joint', 'joint']);
  b.block(plane, [...under.outline.slice(0, -2), ...[...fall].reverse(), ...[...rise].reverse().slice(1)], { ...old, tint: TINT.f, face: FACE.fill, out: -0.008, edges: [...under.edges.slice(0, -2), ...Array.from({ length: 9 }, (): Edge => 'joint')] });
  // The torus and the cavetto over it, in two stones (./relief.ts lays the winged disk on it).
  const [from, to] = [MID - COVE.reach, MID + COVE.reach];
  const roll = halfRound(y1, COVE.foot, 0.052);
  b.run(plane, [{ a: from, shape: roll }, { a: to, shape: roll }], { tint: tint('t', 9), ends: ['free', 'free'] });
  const cove = cavetto(COVE.foot, COVE.head, COVE.out, 0.04);
  b.run(plane, [{ a: from, shape: cove }, { a: COVE.split, shape: cove }], { tint: tint('t', 4), ends: ['free', 'joint'] });
  b.run(plane, [{ a: COVE.split, shape: cove }, { a: to, shape: cove }], { tint: tint('t', 6), ends: ['joint', 'free'] });
  // Beside them two courses, and over them two that carry no scenes: small stones, some of them dark red, then large ones.
  const middle = (y1 + COVE.head) / 2;
  course(b, y1, middle, [LEFT, 1.5, from + 0.1, to - 0.1, 5.05, RIGHT], 'bb bb');
  course(b, middle, COVE.head, [LEFT, 1.1, from + 0.1, to - 0.1, 5.3, RIGHT], 'bb bb');
  course(b, COVE.head, UPPER, [LEFT, 1.45, 2.04, 2.66, 3.19, 3.73, 4.4, 4.95, RIGHT], 'btbrtbtb');
  course(b, UPPER, PORCH_CEILING, [LEFT, 1.6, 2.52, 3.35, 4.3, 5, RIGHT], 'bbbbbb');
}

/** The ceiling: slabs 0.745 m wide with a joint near the axis (DT563, #41), and what they rest on beside the architrave: one more course of the side walls' inner skin. */
function ceiling(b: Stones): void {
  const under: Plane = { place: (u, v, d) => [u, PORCH_CEILING + d, v] };
  const joints = [WALL - 0.1, 1.67, 2.415, 3.16, 3.905, 4.65, W - WALL + 0.1];
  joints.slice(0, -1).forEach((from, i) => {
    b.block(under, stone(from, joints[i + 1] ?? from, PORCH - 0.08, -0.64), { depth: SLAB, tint: tint(i % 2 === 0 ? 'b' : 'r', from), face: FACE.fill, simple: true, hidden: true });
  });
  const foot = BEDS[8];
  for (const [{ inner }, cuts] of [[SOUTH, [PORCH - 0.3, -2.8, -1.7, -0.64]], [NORTH, [PORCH - 0.3, -3, -1.8, -0.64]]] as const) {
    cuts.slice(0, -1).forEach((from, i) => {
      b.block(inner, stone(from, cuts[i + 1] ?? from, foot, PORCH_CEILING), { depth: WALL - SKIN - SIDE_BATTER * TORUS.y1 - 0.002, tint: tint('b', from + 8), hidden: true, simple: true });
    });
  }
}

/**
 * The wall between the rooms. DT563 gives the second door's size. Its jambs reach almost exactly to the fifth bed of the outer walls,
 * so use those courses, with a single stone spanning the opening. The lengths and the bond are estimates.
 */
function partition(b: Stones): void {
  const face: Plane = { place: (u, y, d) => [u, y, ROOMS.second - d] };
  const [jamb, other] = [MID - INNER.half, MID + INNER.half];
  const beds = BEDS.map((y, k) => k === 5 ? INNER.head : y);
  beds.slice(0, -1).forEach((y0, k) => {
    const y1 = beds[k + 1] ?? y0;
    const reach = k % 2 === 0 ? 1.57 : 1.06;
    const through = y0 < INNER.head;
    const middle = through ? [jamb, other] : k === 6 ? [MID] : [];
    const cuts = [SOUTH_FACE, MID - reach, ...middle, MID + reach, NORTH_FACE];
    cuts.slice(0, -1).forEach((from, i) => {
      if (through && from === jamb) return;
      const to = cuts[i + 1] ?? from;
      const { outline, edges } = bridging(from, to, y0, y1, y0 === INNER.head ? [[jamb, other]] : [], [to === jamb ? 'free' : 'joint', 'joint', from === other ? 'free' : 'joint']);
      b.block(face, outline, { depth: 0.5, tint: tint('t', from * 1.7 + y0 * 3), edges, simple: true });
    });
  });
}

/** The two rooms, seen through the door alone (DT563): plain side walls, the second door, and at the back old stones over a plain foot, under a plain roof. */
function rooms(b: Stones): void {
  const { first: near, end } = ROOMS;
  const top = BEDS[8];
  const side = (from: number, to: number, seed: number): void => {
    b.box([from, 0, end - 0.03], [to, top, near], { tint: tint('t', seed), grain: (seed * 0.37) % 1 });
  };
  side(WALL, SOUTH_FACE, 1);
  side(NORTH_FACE, W - WALL, 2);
  partition(b);
  // DT563 gives the lower courses over the foot. Continue their bond to the side walls and the ceiling, where the door hides it.
  const back: Plane = { place: (u, y, d) => [u, y, end - d] };
  const foot = 1.1;
  const [south, north] = [SOUTH_FACE - 0.02, NORTH_FACE + 0.02];
  b.box([south, 0, end - 0.4], [north, foot, end + 0.01], { tint: TINT.f, face: FACE.fill });
  const joints = [[-1.5, -0.2, 1.35], [-1.18, -0.45, 0.3, 1.5], [-1.5, 0.1, 1.19], [-0.64, 0.9], [-1.27, -0.15, 1.27], [-0.67, 0.85]];
  for (const [k, row] of joints.entries()) {
    const cuts = [south, ...row.map((x) => MID + x), north];
    const y = foot + 0.47 * k;
    cuts.slice(0, -1).forEach((from, i) => { b.block(back, stone(from, cuts[i + 1] ?? from, y, Math.min(top, y + 0.47)), { depth: 0.4, tint: tint('t', from + k), hidden: true, simple: true }); });
  }
  b.box([WALL - 0.1, top - 0.01, end - 0.5], [W - WALL + 0.1, 4.12, PORCH - 0.6], { tint: TINT.b, face: FACE.fill, grain: 0.3 });
}

/** The margins of the porch's floor: old stones along its walls, which the granite slabs leave a hand or two wide (DT563; the slabs are in ./dendur-cliff.ts). */
function margins(b: Stones): void {
  const flat: Plane = { place: (u, v, d) => [u, -d, -v] };
  const lay = (u0: number, u1: number, v0: number, v1: number): void => { b.block(flat, stone(u0, u1, v0, v1), { depth: 0.2, tint: tint('t', u0 * 3 + v0), hidden: true, simple: true, wear: 0.012 }); };
  const back = -PORCH;
  const [near, far] = [FLOOR.side, W - FLOOR.side];
  for (const [from, to] of [[0.5, 1.35], [1.35, 2.3], [2.3, back + 0.05]] as const) {
    lay(from > 2 ? 0.3 : WALL - 0.1, near, from, to);
    lay(far, W - WALL + 0.1, from, to);
  }
  for (const [from, to] of [[near, 2.3], [2.3, MID - DOOR], [MID + DOOR, 4.6], [4.6, far]] as const) lay(from, to, FLOOR.back, back + 0.05);
}

export function addPorch(b: Stones): void {
  backWall(b);
  ceiling(b);
  margins(b);
  rooms(b);
}
