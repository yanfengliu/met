/**
 * The walls that part the rooms under the balcony, one from each pier to the outer wall, as the floor map draws them. They stand right under the passages of the
 * balcony (./hall-arches.ts) and are as thick. The middle bays are of stone: on the stair's side each wall holds a moulded round arch, 1.2 m deep and walled up
 * behind, its middle under the passage's (interior-images.md #156); beside the entrance it holds a square recess (#158), and a cornice with dentils runs round. The
 * rooms at either side, for coats and for the shop, and the ends are painted like the outer walls (P1 and #158 show it through the openings). At the south end the
 * walls behind the piers close the corners.
 *
 * A face is drawn on a frame of its own: x to the right as one faces it from under the passage's middle, y from the main floor, +z out of the wall.
 */
import type { MeshBuilder, V2, V3 } from '../lib/index.js';
import { sweepInto } from '../lib/sweep.js';
import { HALL_X, MAIN, SECOND, SLAB } from './dims.js';
import { arc, plate } from './hall-build.js';
import { CROSS, CROSSES, PIER, type Cross } from './hall-dims.js';
import { BASE_PROFILE } from './hall-niche.js';
import { BAND, BAND_AT, BASE, CROWN } from './hall-ways.js';
import { at } from './shapes.js';

/** The arch beside the stair, to its arris, and the recess beside the entrance: half as wide as they are clear, where the arch springs, and how high the recess is. */
const ARCH = { half: 1.3, spring: 3.75 } as const;
const RECESS = { half: 1.35, head: 5.1 } as const;
/** The mouldings round both: two fasciae, a bead and a round edge (#156), 0.52 m wide in all. */
const FRAME: readonly V2[] = [
  [0.52, -0.01], [0.52, 0.105], [0.49, 0.115], [0.45, 0.1], [0.42, 0.07], [0.4, 0.05], [0.39, 0.062], [0.34, 0.062], [0.33, 0.045], [0.18, 0.045], [0.17, 0.03], [0, 0.03], [0, -0.01],
];
const FRAME_WIDE = 0.52;

const CEILING = SECOND - SLAB - MAIN;
const FOOT: readonly V2[] = BASE_PROFILE.map(([d, y]): V2 => [d * 0.7, y]);
/** The paint lies as far off the moulding's own line as on the outer walls (./hall-linings.ts). */
const FACE = 0.02;
/** Where the terracotta gives way to the tan, behind the band. */
const TURNS = BAND_AT.foot + 0.17;

type Span = readonly [number, number];
/** The side of a wall that a middle bay lies on, where it is of stone, and 0 if none does. */
const inward = ({ x }: Cross): number => (Math.abs(x) < 20 ? -Math.sign(x) : 0);

/** Draws on the face of a wall that looks along X to `way`, `set` behind that face; `draw` gets the wall's ends in the face's own x. */
function onFace(b: MeshBuilder, cross: Cross, way: number, set: number, draw: (span: Span) => void): void {
  const mark = b.vertexCount;
  const ends = cross.z.map((z) => -way * (z - cross.middle)).sort((p, q) => p - q);
  draw([ends[0] ?? 0, ends[1] ?? 0]);
  b.transform(mark, at((way < 0 ? cross.ends[0] : cross.ends[1]) - way * set, MAIN, cross.middle, (way * Math.PI) / 2));
}
/** Every painted face, a closed corner's toward the end bay among them, and every stone one. */
function painted(b: MeshBuilder, draw: (span: Span) => void): void {
  for (const cross of CROSSES) {
    for (const way of [-1, 1]) if (way !== inward(cross) && !(cross.corner && way < 0)) onFace(b, cross, way, FACE, draw);
    if (!cross.corner) continue;
    const mark = b.vertexCount;
    const [wall, pier] = [0.0205, HALL_X + cross.x - PIER.arm + 0.02];
    draw(cross.out > 0 ? [-pier, -wall] : [wall, pier]);
    b.transform(mark, at(-HALL_X, MAIN, cross.out > 0 ? cross.z[0] + FACE : cross.z[1] - FACE, cross.out > 0 ? Math.PI : 0));
  }
}
function stone(b: MeshBuilder, draw: (span: Span, arched: boolean) => void): void {
  for (const cross of CROSSES) if (inward(cross) !== 0) onFace(b, cross, inward(cross), 0, (span) => { draw(span, cross.out < 0); });
}

const run = ([x0, x1]: Span): V3[] => [[x0, 0, 0], [x1, 0, 0]];

/** The painted walls themselves from `y0` to `y1`: whole between two rooms, and behind the stone of a middle bay what is left of the thickness. */
function core(b: MeshBuilder, y0: number, y1: number): void {
  for (const cross of CROSSES) {
    const way = inward(cross);
    const [x0, x1] = cross.ends;
    b.box([x0 + (way < 0 ? CROSS.recess : 0), MAIN + y0, cross.z[0]], [x1 - (way > 0 ? CROSS.recess : 0), MAIN + y1, cross.z[1]]);
  }
}
export function crossTerracottaInto(b: MeshBuilder): void {
  core(b, 0, TURNS);
}
export function crossTanInto(b: MeshBuilder): void {
  core(b, TURNS, CEILING + 0.01);
  painted(b, (span) => { for (const profile of [BAND, CROWN]) sweepInto(b, profile, run(span)); });
}
export function crossSlateInto(b: MeshBuilder): void {
  painted(b, (span) => { sweepInto(b, BASE, run(span)); });
}

/** The line of an opening from its foot at the right over its head to its foot at the left. */
const jambs = (arched: boolean): V2[] => {
  if (!arched) return [[RECESS.half, 0], [RECESS.half, RECESS.head], [-RECESS.half, RECESS.head], [-RECESS.half, 0]];
  const r = ARCH.half;
  return [[r, 0], ...arc(0, ARCH.spring, r, r, 0, Math.PI, 24), [-r, 0]];
};

/** Coursed stone round the middle bays: a skin as thick as its openings are deep. */
export function crossStoneInto(b: MeshBuilder): void {
  stone(b, ([x0, x1], arched) => {
    plate(b, [[x0, 0], ...jambs(arched).reverse(), [x1, 0], [x1, CEILING + 0.01], [x0, CEILING + 0.01]], [], -CROSS.recess, 0, false);
  });
}
/** Its mouldings: the openings' frames and the walls' foot. */
export function crossTrimInto(b: MeshBuilder): void {
  stone(b, ([x0, x1], arched) => {
    sweepInto(b, { points: FRAME, closed: true }, jambs(arched).map(([x, y]): V3 => [x, y, 0]), { up: [0, 0, 1] });
    const half = (arched ? ARCH.half : RECESS.half) + FRAME_WIDE;
    for (const span of [[x0, -half], [half, x1]] as const) footInto(b, span);
  });
}
/** Its cornice, whose dentils are a matter of paint like those of the painted rooms. */
export function crossCrownInto(b: MeshBuilder): void {
  stone(b, (span) => { sweepInto(b, CROWN, run(span)); });
}
/** A stone wall's moulded foot. */
export function footInto(b: MeshBuilder, span: Span): void {
  sweepInto(b, { points: [[-0.02, 0], ...FOOT, [-0.02, FOOT.at(-1)?.[1] ?? 0]], closed: true }, run(span));
}
