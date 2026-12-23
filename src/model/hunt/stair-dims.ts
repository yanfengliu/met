/**
 * The Grand Staircase's sizes (1901–1902): P3 and interior-images.md #8, #89 and #150, whose cameras were solved together with their lenses' true focal
 * lengths, tied to the floor map by the hall's columns and by the Triumph of Marius, whose size The Met gives (docs/research/interior.md, The Grand Staircase).
 * Heights are over the second floor, whose level the shelves on both side walls keep; `X` is the distance from the axis. Everything on that floor is alike on
 * both sides and about the room's middle, so a part drawn once serves four places.
 */
import { MAIN, SECOND, STAIR_EAST_Z, STAIR_HALF, STAIR_OUTER_X, STAIR_RISERS, STAIR_WEST_Z } from './dims.js';

export const RISE = (SECOND - MAIN) / (STAIR_RISERS.lower + STAIR_RISERS.upper);
/** The room's middle and half its length. */
export const MID_Z = (STAIR_EAST_Z + STAIR_WEST_Z) / 2;
export const HALF_LENGTH = (STAIR_EAST_Z - STAIR_WEST_Z) / 2;
/** The main floor and the landing, over the second floor. */
export const FOOT = MAIN - SECOND;

/** The side walls: the ashlar's face and the wall behind its joints, the shelf's edge, and the shelf's mouldings under it, also over the way in. */
export const WALL = { face: STAIR_HALF, joint: 0.03, shelf: 2.8, back: STAIR_OUTER_X } as const;
export const SHELF = { cap: -0.12, corona: -0.3, bed: -0.5, frieze: -0.92, foot: -1.11 } as const;
/** Raised discs on the shelf's frieze, 1.155 m apart. */
export const DISC = { pitch: 1.155, y: -0.71, r: 0.17 } as const;

/**
 * The benefactors' tablets let into the ashlar, all of one size, three courses of either height, their heads on joint lines: a pair over the landing on both
 * walls (P3), three that step down beside the lower flight on the south wall (interior-images.md #83), and three on the north (#8). `x` is a tablet's middle,
 * east of the room's.
 */
export const TABLET = { width: 0.86, height: 1.815 } as const;
export const TABLETS = {
  both: [[-1.96, SHELF.foot], [-2.82, SHELF.foot]],
  south: [[3.87, -1.53], [5.36, -2.135], [6.75, -2.925]],
  north: [[4.57, -2.925], [6.4, -4.135], [11.95, -3.95]],
} as const satisfies Record<string, readonly (readonly [x: number, head: number])[]>;
/** One more on either wall of the passage behind the arch at the stair's foot, from the corner in (#8): its head. */
export const PASSAGE_TABLET = -4.04;

/** The arch through each side wall at the foot of the stair, into the galleries under those of the second floor. */
export const LOW_ARCH = { z: -37.17, half: 1.09, spring: -3.1, impost: -3.55, ring: 1.48 } as const;
/** The way in from the hall under the bridge: half its width, and the edge of the pilasters beside it. */
export const WAY_IN = { half: 2.53, head: SHELF.foot } as const;

/** The columns before the arcades: their axis, the size of the shaft at its foot, their height with base and capital, and their places from the middle. */
export const COLUMN = { x: 3.44, d: 0.6, height: 6.05, along: [1.91, 5.75, 6.87, 10.82] } as const;
/** The fluted pilasters in the corners. */
export const CORNER_ALONG = HALF_LENGTH - 0.31;

/** The arcade wall behind them: its face, and five arches, whose middles stand between the columns. */
export const ARCADE = { face: 3.85, half: 1.31, spring: 3.83, impost: 3.06, along: [-8.845, -3.83, 0, 3.83, 8.845] } as const;

/** The great arch toward the hall and the one toward the cross hall. */
export const EAST_ARCH = { half: 2.58, spring: 3.22, band: 0.64 } as const;
export const WEST_ARCH = { half: 2.11, spring: 3.94, impost: 3.24, band: 0.53 } as const;

/**
 * The same wall toward the hall (./stair-bay.ts): its arch, whose centre lies under the stair's own, and on each floor a doorway either side, `x` off the axis, into the
 * galleries beside the stair; `head` is that of the ones on the balcony and `low` of the ones under it (interior-images.md #150, #155 and #156).
 */
export const HALL_ARCH = { half: 2.6, spring: 2.96 } as const;
export const HALL_DOOR = { x: 5.48, half: 0.955, head: 3, low: FOOT + 3.76 } as const;
/** The caps of the pilasters it stands on: their top, and how far they stand out. */
export const HALL_CAP = { top: 2.95, out: 0.265 } as const;
/** The openings the shell has for them (./walls.ts): how much wider than the doorways, the arch, wide enough for both ends of the lining through it, and how thick a floor lies in each. */
export const LINING = 0.03;
export const SHELL_ARCH = { half: 2.72, spring: 3.12 } as const;
export const FLOORING = 0.012;

/** The order over the columns: its frieze's face, and the vault that springs from the arcade walls' planes behind its cornice. */
export const ORDER = { face: 3.24, foot: 6.06, frieze: 6.4, bed: 6.76, dentil: 6.82, modillion: 6.96, corona: 7.16, top: 7.44, out: 0.58 } as const;
export const VAULT = { half: 3.9, spring: 7.5, ribs: [6.31, HALF_LENGTH - 0.3] } as const;
