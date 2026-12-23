/**
 * The granite at the Temple of Dendur's back and under its feet (P4; dendur.md, The measured ruin). A stepped bank half a metre thick stands for the cliff the temple
 * was built against: tall slabs, split in front and sawn at their ends, each step as high as the bed of the first old stone beside it. Grey granite makes the sill
 * between the antae and the porch's floor. The south side is P4's; the north side has the same heights and ends sooner (interior-images.md #39). Frame: ./dendur-frame.ts.
 */
import { seeded } from '../site/random.js';
import { crag, lumps } from './dendur-crag.js';
import { BEDS, ROOMS, WALL } from './dendur-frame.js';
import { FLOOR } from './dendur-porch.js';
import { CLIFF, PLATFORM_Y, TEMPLE_CORNER, TEMPLE_PLINTH, TEMPLE_WIDTH, TEMPLE_Y } from './plan.js';
import { stone } from './dendur-outline.js';
import { FACE, type Colour, type Plane, type Stones } from './dendur-stones.js';

/** How far past a step's sawn end the old stones of the course beside it begin, from the back forward (./temple.ts), less a joint's 5 mm: so far the slot is packed. */
const PACKED = [0.155, 0.065, 0.065, 0.045] as const;

/** Buff granite, split and sawn, and the grey of the sill and the porch's floor. */
const SPLIT: Colour = [0.345, 0.278, 0.216];
const SAWN: Colour = [0.39, 0.305, 0.225];
const GREY: Colour = [0.3, 0.288, 0.264];

/** The bank's steps from the back toward the front: the joints of the slabs of each, and its top over the temple's foot. */
type Steps = readonly { readonly joints: readonly number[]; readonly top: number }[];
const BACK = CLIFF.minZ - TEMPLE_CORNER.z;
const SOUTH_STEPS: Steps = [
  { joints: [BACK, -13.9, -12.66], top: 2.05 },
  { joints: [-12.66, -11.97, -11.24], top: BEDS[3] },
  { joints: [-11.24, -10.13, -9.2], top: BEDS[2] },
  { joints: [-9.2, -8.56, -7.98], top: BEDS[1] },
  { joints: [-7.98, -6.2, -4.86], top: -0.004 },
];
const NORTH_STEPS: Steps = [
  { joints: [BACK, -14.1, -12.66], top: 2.05 },
  { joints: [-12.66, -11.5, -10.65], top: BEDS[3] },
  { joints: [-10.65, -9.6, -8.67], top: BEDS[2] },
  { joints: [-8.67, -7.6, -6.98], top: BEDS[1] },
  { joints: [-6.98, -5.9, -4.86], top: -0.004 },
];

const upright = (x: number, facing: 1 | -1): Plane => ({ mirror: facing > 0, place: (v, y, d) => [x - facing * d, y, v] });

/** The split face of a slab: a smoother strip down its one side, where the drill went, rough beside it, and hollows broken out of its foot. */
function split(from: number, to: number, foot: number, seed: number): (a: number, y: number) => number {
  const [broad, small] = [lumps(seed), lumps(seed + 53)];
  return (a, y) => {
    const strip = from + 0.13 + 0.07 * broad(3.7, y * 1.3);
    const rough = Math.min(1, Math.max(0, (a - strip) / 0.07));
    const end = Math.min(1, Math.max(0, (to - 0.05 + 0.05 * small(9.1, y * 2.6) - a) / 0.09));
    const hollow = Math.max(0, 1 - (y - foot) / (0.17 + 0.12 * broad(a * 2.1, 5.5))) * Math.max(0, 0.35 + small(a * 2.4, 1.7));
    return -0.05 + rough * (0.03 + 0.035 * end + 0.062 * broad(a * 2.3, y * 1.4) + 0.052 * small(a * 4.9, y * 3.3)) + 0.012 * small(a * 7, y * 1.6) - 0.13 * hollow;
  };
}

export function cliffStones(b: Stones): void {
  const rand = seeded(97);
  const floor = PLATFORM_Y - TEMPLE_Y;
  const [south, north] = [CLIFF.minX - TEMPLE_CORNER.x, CLIFF.maxX - TEMPLE_CORNER.x];
  const tone = (): Colour => {
    const shade = 0.93 + 0.14 * rand();
    return [SPLIT[0] * shade, SPLIT[1] * shade, SPLIT[2] * shade * (0.96 + 0.08 * rand())];
  };
  const slab = (plane: Plane, from: number, to: number, top: number, depth: number, last: boolean): void => {
    const tint = tone();
    crag(b, plane, from + 0.001, to - 0.001, {
      foot: () => floor, head: () => top, rise: split(from, to, floor, Math.round(1000 * rand())), depth, tint, face: FACE.broken, grain: rand(), wear: 0.016,
      along: Math.max(4, Math.round((to - from) / 0.15)), up: Math.max(3, Math.round((top - floor) / 0.21)), joints: [false, !last, false, true], sawn: { tint: SAWN, face: FACE.fill },
    });
  };
  for (const [side, steps] of [[upright(south, -1), SOUTH_STEPS], [upright(north, 1), NORTH_STEPS]] as const) {
    for (const { joints, top } of steps) joints.slice(0, -1).forEach((from, k) => { slab(side, from, joints[k + 1] ?? from, top, 0.62, k === joints.length - 2); });
    // Behind the slabs, under the old stones: across the temple's back, and beside its rooms no farther in than its walls are thick.
    steps.slice(0, 4).forEach(({ joints, top }, k) => {
      const reach = top > 2 ? TEMPLE_WIDTH / 2 : WALL - 0.05;
      const [near, far] = steps === SOUTH_STEPS ? [south + 0.62, reach] : [TEMPLE_WIDTH - reach, north - 0.62];
      const end = joints[joints.length - 1] ?? 0;
      b.box([near, floor, (joints[0] ?? 0) + (top > 2 ? 0.62 : 0)], [far, top - 0.004, end - 0.02], { tint: SPLIT, face: FACE.fill });
      b.box([near, (steps[k + 1]?.top ?? 0) + 0.003, end - 0.015], [far, top - 0.004, end + (PACKED[k] ?? 0)], { tint: SPLIT, face: FACE.fill });
    });
  }
  // The bank's back, across the temple's.
  const across8 = 8;
  const wide = north - south - 2 * 0.62;
  const back: Plane = { mirror: true, place: (u, y, d) => [u, y, BACK + d] };
  for (let k = 0; k < across8; k++) slab(back, south + 0.62 + (wide * k) / across8, south + 0.62 + (wide * (k + 1)) / across8, 2.05, 0.62, false);
  // On the north side sawn blocks carry on the plinth's line as far as the bank. They go down into the dais, whose worn edge would leave a slit under them.
  const low: Plane = { mirror: true, place: (v, y, d) => [TEMPLE_WIDTH + TEMPLE_PLINTH.out - 0.03 - d, y, v] };
  for (const [from, to] of [[-4.86, -4.3], [-4.3, -3.42], [-3.42, -2.45]] as const) b.block(low, stone(from, to, -TEMPLE_PLINTH.height - 0.05, 0), { depth: 0.4, tint: GREY, face: FACE.fill, wear: 0.006, edges: ['joint', 'joint', 'free', 'joint'], hidden: true, simple: true });
  // The sill between the antae's plinths and the porch's floor, picked and flat.
  const sill: Plane = { place: (u, y, d) => [u, y, -d] };
  for (const [from, to] of [[2.38, 2.94], [2.94, 3.5], [3.5, 4.05]] as const) b.block(sill, stone(from, to, -TEMPLE_PLINTH.height, 0), { depth: 0.5, out: TEMPLE_PLINTH.out, tint: [GREY[0] * 1.05, GREY[1] * 1.03, GREY[2]], face: FACE.picked, wear: 0.016, edges: ['joint', 'joint', 'free', 'joint'] });
  const flat: Plane = { place: (u, v, d) => [u, -d, -v] };
  // Between the antae it reaches them; behind them it leaves the old stones along the walls (./dendur-porch.ts), and in the door it runs on into the rooms.
  const across = [FLOOR.side, 2.05, 3.3, 4.5, TEMPLE_WIDTH - FLOOR.side];
  const along = [0.345, 1.75, FLOOR.back];
  along.slice(0, -1).forEach((from, j) => {
    across.slice(0, -1).forEach((left, i) => {
      const right = across[i + 1] ?? left;
      const shade = 0.94 + 0.12 * rand();
      b.block(flat, stone(left, right, from, along[j + 1] ?? from), { depth: TEMPLE_PLINTH.height, tint: [GREY[0] * shade, GREY[1] * shade, GREY[2] * shade], face: FACE.fill, wear: 0.003, hidden: true, simple: true });
    });
  });
  b.block(flat, stone(2.6, 3.8, FLOOR.back, -ROOMS.first), { depth: TEMPLE_PLINTH.height, tint: GREY, face: FACE.fill, wear: 0.003, hidden: true, simple: true });
  b.block(flat, stone(WALL - 0.2, TEMPLE_WIDTH - WALL + 0.2, -ROOMS.first, 12), { depth: TEMPLE_PLINTH.height, tint: GREY, face: FACE.fill, wear: 0.003, hidden: true, simple: true });
}
