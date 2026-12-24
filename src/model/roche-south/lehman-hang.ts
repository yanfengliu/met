/**
 * Where the Lehman Wing's pictures hang: one row round the ring at the height #30 shows (interior-images.md #30: centres 1.61 to 1.68 m over the floor, about
 * 2.3 m apart, Renoir's girls at the piano before Cézanne's trees), and in each room a main work on the wall a visitor faces, with the others in the middle
 * of a stretch of wall between doors. Each work is in the gallery its record names; which wall of it, and which kind of frame, is a choice. The walls read
 * this list for the light round each frame, lehman-lamps.ts for a spot before each, the collection and the galleries for the works themselves. The spots that
 * light the rooms' bare walls are listed here too, since a wall and the lamps read them alike.
 */
import { MAIN_FLOOR_Y } from '../frame.js';
import type { FrameStyle } from './lehman-frames.js';
import { LEHMAN_INNER } from './lehman-plan.js';
import { RING_SIDES } from './lehman-ring-plan.js';
import { ROOM_CEILING_Y, ROOMS } from './lehman-room-plan.js';
import { Run, type Pool } from './lehman-run.js';
import type { P2 } from './poly.js';

/** Who hangs the work itself: the collection's step, the galleries' step, or nobody: the record is an old frame, shown empty. */
type By = 'collection' | 'gallery' | 'frame';

/** A hung work: its wall, how far right of that wall's middle its own middle is, its middle's height over the floor, its canvas and its framed size. */
export interface Hung {
  readonly id: number;
  readonly by: By;
  readonly wall: string;
  readonly at: number;
  readonly centre: number;
  readonly canvas: P2;
  readonly w: number;
  readonly h: number;
  /** Null for a tapestry. */
  readonly style: FrameStyle | null;
  /** The picture ends in a round arch. */
  readonly arched?: boolean;
  readonly round?: boolean;
}

const link = (i: number): Run => new Run(LEHMAN_INNER[i] ?? [0, 0], LEHMAN_INNER[i + 1] ?? [0, 0]).moved(0.03);
/** The link's walls between the ring's ends and the 1880 front, each with the front of its lining. */
export const LINK_WALLS = Object.freeze({ 'south-straight': link(1), 'south-slant': link(2), 'north-slant': link(10), 'north-straight': link(11) });

/** Every wall a work can hang on: `ring/<side>`, `link/<wall>` and `<gallery>/<what lies beyond>`. */
export const WALLS: ReadonlyMap<string, Run> = new Map([
  ...Object.entries(RING_SIDES).map(([key, run]) => [`ring/${key}`, run] as const),
  ...Object.entries(LINK_WALLS).map(([key, run]) => [`link/${key}`, run] as const),
  ...ROOMS.flatMap((room) => room.sides.map((side) => [`${room.id}/${side.key}`, side.run] as const)),
]);

/** Along a picture wall of the ring, from its left end, as an offset from its middle. */
const s = (v: number): number => v - RING_SIDES.southwest.length / 2;
/** Places of the two chests on the ring's picture walls, each under an old frame (../galleries/lehman.ts). */
export const RING_CHESTS = { southwest: s(17.4), northwest: s(3.5) } as const;
const EYE = 1.64;

const framed = (id: number, by: By, wall: string, at: number, centre: number, canvas: P2, frame: P2, style: FrameStyle, arched = false): Hung => ({ id, by, wall, at, centre, canvas, w: frame[0], h: frame[1], style, arched });
/** A picture whose record gives no framed size, in a frame this wide. */
const cut = (id: number, by: By, wall: string, at: number, centre: number, canvas: P2, border: number, style: FrameStyle, arched = false): Hung =>
  framed(id, by, wall, at, centre, canvas, [canvas[0] + 2 * border, canvas[1] + 2 * border], style, arched);
const bare = (id: number, wall: string, at: number, centre: number, size: P2): Hung => ({ id, by: 'gallery', wall, at, centre, canvas: size, w: size[0], h: size[1], style: null });
const empty = (id: number, wall: string, at: number, centre: number, frame: P2, border: number, style: FrameStyle): Hung =>
  framed(id, 'frame', wall, at, centre, [frame[0] - 2 * border, frame[1] - 2 * border], frame, style);

export const HUNG: readonly Hung[] = [
  // 961, the south half of the ring, from its south corner to the west.
  cut(459111, 'gallery', 'ring/southwest', s(2.55), EYE, [0.635, 0.514], 0.105, 'swept'),
  framed(459112, 'gallery', 'ring/southwest', s(4.8), EYE, [0.864, 1.118], [1.194, 1.457], 'swept'),
  framed(459092, 'gallery', 'ring/southwest', s(7.2), EYE, [0.921, 0.679], [1.213, 0.987], 'swept'),
  framed(459123, 'gallery', 'ring/southwest', s(9.5), EYE, [0.508, 0.635], [0.813, 0.949], 'swept'),
  framed(459100, 'gallery', 'ring/southwest', s(11.75), EYE, [0.895, 1.099], [1.18, 1.4], 'leaf'),
  framed(459158, 'gallery', 'ring/southwest', s(14), EYE, [0.8, 0.647], [1.026, 0.865], 'leaf'),
  empty(461695, 'ring/southwest', RING_CHESTS.southwest, 1.98, [1.342, 1.648], 0.19, 'pierced'),
  empty(459252, 'link/south-slant', 0, 1.62, [0.723, 0.788], 0.12, 'cassetta'),
  cut(436492, 'gallery', 'link/south-straight', 0, 1.95, [1.499, 2.845], 0.1, 'cassetta'),
  empty(461313, 'ring/south', -2.99, EYE, [0.77, 0.95], 0.13, 'cassetta'),
  // 962, the north half, from the west to its north corner. The two small Seurats hang one over the other, as #30 shows a pair.
  empty(460904, 'ring/west', 2.55, EYE, [0.72, 0.592], 0.11, 'cassetta'),
  framed(459159, 'gallery', 'ring/northwest', RING_CHESTS.northwest, 1.79, [0.711, 0.902], [0.956, 1.149], 'leaf'),
  cut(459094, 'gallery', 'ring/northwest', s(6.9), EYE, [0.902, 0.737], 0.105, 'swept'),
  framed(459116, 'gallery', 'ring/northwest', s(9.3), 1.9, [0.251, 0.165], [0.454, 0.365], 'swept'),
  framed(459117, 'gallery', 'ring/northwest', s(9.3), 1.39, [0.241, 0.156], [0.432, 0.333], 'swept'),
  framed(459108, 'gallery', 'ring/northwest', s(11.6), EYE, [0.552, 0.46], [0.811, 0.721], 'swept'),
  framed(459095, 'gallery', 'ring/northwest', s(14), EYE, [0.654, 0.543], [0.876, 0.768], 'swept'),
  framed(461689, 'gallery', 'ring/northwest', RING_CHESTS.southwest, 1.72, [0.543, 0.648], [0.806, 0.965], 'cassetta'),
  { ...bare(459204, 'link/north-slant', 0, 1.62, [0.37, 0.75]), by: 'frame' },
  cut(459118, 'gallery', 'link/north-straight', 0, EYE, [0.8, 0.629], 0.12, 'leaf'),
  // 952, fourteenth- and fifteenth-century Italian: Daddi over a chest, Botticelli's small Annunciation by the door to 953.
  cut(458998, 'collection', '952/outer', 0, 1.95, [1.368, 1.08], 0.1, 'leaf'),
  cut(459016, 'collection', '952/953', 2.12, 1.55, [0.314, 0.191], 0.085, 'cassetta'),
  // 953, Northern Renaissance.
  cut(459052, 'collection', '953/outer', 0, 1.65, [0.858, 1], 0.12, 'black'),
  cut(459055, 'collection', '953/954', 1.25, 1.6, [0.546, 0.765], 0.105, 'cassetta'),
  cut(459080, 'collection', '953/952', -2.05, 1.55, [0.142, 0.184], 0.085, 'black'),
  // 954: the Crucifixion between two cases of glass, three small panels together, the enthroned Saint Anne by the door to 955.
  cut(437242, 'gallery', '954/outer', 0, 1.72, [1.353, 2.159], 0.13, 'cassetta'),
  cut(459049, 'gallery', '954/955', 1.2, 1.65, [0.689, 1.203], 0.09, 'leaf'),
  cut(459024, 'gallery', '954/953', -1.25, 1.6, [0.457, 0.584], 0.08, 'leaf'),
  cut(459046, 'gallery', '954/953', -2.2, 1.6, [0.229, 0.476], 0.055, 'cassetta'),
  cut(459012, 'gallery', '954/953', -0.4, 1.6, [0.127, 0.483], 0.055, 'cassetta'),
  // A round mirror's frame: the record's three sizes read as 0.545 m over all and 0.38 m for the glass.
  { ...bare(461607, '954/ring', 0, 1.8, [0.545, 0.545]), by: 'frame', round: true },
  // 955, special exhibitions: Balthus.
  framed(459182, 'gallery', '955/outer', -3.55, 1.75, [1.638, 1.905], [1.803, 1.975], 'slim'),
  framed(482598, 'gallery', '955/outer', 0, 1.85, [3.658, 2.489], [3.738, 2.569], 'slim'),
  framed(489977, 'gallery', '955/outer', 3.45, 1.75, [1.295, 1.499], [1.435, 1.645], 'slim'),
  framed(484717, 'gallery', '955/southwest', 0, 1.65, [0.813, 1.003], [0.927, 1.118], 'slim'),
  // 956, fifteenth-century Sienese: the main picture over the black chest, as #170 has it.
  cut(458978, 'collection', '956/outer', 0, 2.1, [1.314, 1.794], 0.14, 'leaf', true),
  // 957, eighteenth and nineteenth centuries.
  framed(459106, 'collection', '957/outer', 0, 1.85, [0.908, 1.213], [1.29, 1.6], 'swept'),
  cut(459093, 'collection', '957/958', 2.13, 1.85, [1.127, 1.565], 0.145, 'swept'),
  // 958, seventeenth century.
  cut(459087, 'collection', '958/outer', -1.95, 1.65, [0.79, 1.05], 0.115, 'cassetta'),
  cut(459090, 'collection', '958/outer', 0, 1.75, [1.15, 1.95], 0.135, 'swept'),
  cut(459088, 'collection', '958/outer', 1.95, 1.65, [0.89, 1.08], 0.12, 'cassetta'),
  cut(459082, 'collection', '958/959', -1.35, 1.65, [0.876, 1.127], 0.13, 'black'),
  // 959: the tapestries.
  bare(459205, '959/outer', 0, 2.2, [3.5, 3.35]),
  bare(459227, '959/958', 1.35, 2.2, [3.429, 3.442]),
  // The photographs of these two show a pale edge round the cloth: a woven border and a frame lap 50 mm over it.
  framed(459953, 'gallery', '959/960', -0.67, 2, [2.391, 2.655], [2.531, 2.795], 'galloon'),
  framed(459954, 'gallery', '959/ring', 0, 1.7, [1.095, 0.935], [1.235, 1.075], 'slim'),
];

/** A spot that washes a wall: it aims at the wall this high over the floor, from this far out and this much higher, with this half angle. */
export const WASH = { aim: 2, out: 1.75, up: ROOM_CEILING_Y - 0.24 - (MAIN_FLOOR_Y + 2), angle: 0.62 } as const;
/**
 * The walls lit so, where no picture has a spot of its own: where along each from its middle, and the lumens. Two on one wall stand a whole number of the
 * traced field's steps apart (1.25 m, or 1.768 m along a 45° wall), so that its probes meet both beams alike.
 */
export const WASHES: readonly { readonly wall: string; readonly at: number; readonly lumens: number }[] = (
  [
    ['950/corridor-n', [-1.95, 1.8], 1800],
    ['952/ring', [-1.768, 1.768], 2000], ['952/outer', [-1.768, 1.768], 2400],
    ['953/ring', [-0.884, 0.884], 2000], ['953/outer', [-1.768, 1.768], 2800],
    ['955/ring', [-2.5, 2.5], 1800], ['955/956', [1.2], 1800], ['955/954', [-1.2], 1800],
    ['957/outer', [-1.768, 1.768], 3600], ['957/ring', [-1.768, 1.768], 3600], ['957/956', [-2.2], 3600],
    ['958/ring', [-1.768, 1.768], 1400],
    ['960/outer', [-1.875, 1.875], 2800], ['960/east', [0], 2800], ['960/959', [-2.2], 2800], ['960/corridor-s', [-1.6], 2800],
  ] as const
).flatMap(([wall, places, lumens]) => places.map((at) => ({ wall, at, lumens })));

/** Where a hung work stands in the world: the point of the wall's face behind its middle, and the way it faces. */
export function hungAt(id: number): { readonly id: number; readonly x: number; readonly z: number; readonly floor: number; readonly facing: number; readonly centre: number } {
  const work = HUNG.find((h) => h.id === id);
  const run = work && WALLS.get(work.wall);
  if (!run) throw new Error(`lehman-hang.ts: work ${String(id)} hangs on no wall of the wing`);
  const [x, z] = run.plan(run.length / 2 + work.at, 0);
  return { id, x, z, floor: MAIN_FLOOR_Y, facing: run.facing, centre: work.centre };
}

const ON_WALL = new Map<string, Hung[]>([...WALLS.keys()].map((wall) => [wall, []]));
for (const h of HUNG) ON_WALL.get(h.wall)?.push(h);

/** The pictures on a wall, for the light round them, and the spots on its bare parts. One picture over another count as one tall one. */
export function poolsOn(wall: string): Pool[] {
  const run = WALLS.get(wall);
  if (!run) return [];
  const out: Pool[] = [];
  for (const h of ON_WALL.get(wall) ?? []) {
    const next = { s: run.length / 2 + h.at, y: MAIN_FLOOR_Y + h.centre, w: h.w, h: h.h, round: h.round ?? false };
    const same = out.findIndex((p) => Math.abs(p.s - next.s) < 0.01);
    const other = out[same];
    if (!other) {
      out.push(next);
      continue;
    }
    const lo = Math.min(other.y - other.h / 2, next.y - next.h / 2);
    const hi = Math.max(other.y + other.h / 2, next.y + next.h / 2);
    out[same] = { s: next.s, y: (lo + hi) / 2, w: Math.max(other.w, next.w), h: hi - lo, round: false };
  }
  const w = out.length > 0 ? 2 : 1;
  for (const wash of WASHES) if (wash.wall === wall) out.push({ s: run.length / 2 + wash.at, y: MAIN_FLOOR_Y + WASH.aim, w, h: 0, round: false });
  return out;
}
