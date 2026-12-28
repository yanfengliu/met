/**
 * Dimensions of the Great Hall's interior, read from three photographs whose cameras were solved together with the lenses their own data give: P1 (Daderot 2020,
 * from the north balcony), P2 (TheCatalyst31 2025, from the floor) and one of Epicgenius's of 2026, from the east balcony to the west (interior-images.md #P1,
 * #P2 and #150). They agree within a few pixels in 5,000. The photographs put the balcony 6.6 m over the main floor, where this model has 6.86
 * (src/model/frame.ts): what is over the balcony stands here at its height over the balcony's floor, and the storey under it keeps the model's heights. Plan
 * lines that the floor map gives stay in ./dims.ts. World metres, +X north, +Z east. "Behind" a wall line is away from the nave.
 */
import { MAIN_FLOOR_Y } from '../frame.js';
import { HALL_WEST_Z, HALL_X, NAVE_MID_Z, PIER_X, SECOND, WALL_BACK_Z } from './dims.js';

/** The line that every arch and vault of the hall is drawn about, 3.2 m over the balcony. */
export const SPRING = SECOND + 3.2;
/** The imposts' tops, on which each arch stands on a low plinth up to that line, and the imposts' feet. */
export const IMPOST_TOP = SECOND + 2.87;
export const PLINTH = SPRING - IMPOST_TOP;
export const IMPOST_FOOT = SECOND + 1.72;

/**
 * A pier's plan is a T: the arm along the long wall (half width `arm`, `depth` deep behind the wall line) carries the long walls' arches, and the arm
 * toward the nave (half width `nave`, `proud` of the wall line) carries the transverse arch.
 */
export const PIER = { arm: 2.5, depth: 1.5, nave: 1.465, proud: 0.96 } as const;

/** Half the nave between its wall lines, the faces of the piers' arms. The floor map's long lines (Z −9.37, −25.88) are those of the columns behind them. */
export const NAVE_HALF = 7.18;

/** One side of the nave: its wall line, the way out of the nave across it, and the outer wall's inner face behind it. */
export interface Side {
  readonly z: number;
  readonly out: 1 | -1;
  readonly back: number;
}
export const EAST: Side = { z: NAVE_MID_Z + NAVE_HALF, out: 1, back: WALL_BACK_Z };
export const WEST: Side = { z: NAVE_MID_Z - NAVE_HALF, out: -1, back: HALL_WEST_Z };
export const SIDES: readonly Side[] = [EAST, WEST];

/** The three bays from south to north: their centres, and half the width between the transverse arches' faces. */
export const BAYS: readonly { readonly x: number; readonly half: number }[] = [0, 1, 2].map((k) => {
  const a = (PIER_X[k] ?? 0) + PIER.nave;
  const b = (PIER_X[k + 1] ?? 0) - PIER.nave;
  return { x: (a + b) / 2, half: (b - a) / 2 };
});
/** The bay the shared parts are drawn for; the centre bay is 1% narrower and takes them scaled along X. */
export const BAY_HALF = BAYS[0]?.half ?? 7.24;

/** Half the nave between the transverse arches' piers. */
export const ARCH_R = NAVE_HALF - PIER.proud;
/** The arches rise alike, 6.17 m to the intrados and 7.2 m to the archivolts' outer edge: the band's width over the crown. */
export const CROWN = { inner: 6.17, outer: 7.2 } as const;
export const BAND = CROWN.outer - CROWN.inner;
/** The openings between the piers' arms, as a run along the wall, and the long walls' arches over them. */
export const RUN_HALF = BAY_HALF + PIER.nave - PIER.arm;
export const WALL_ARCH_HALF = RUN_HALF;
/** The barrel vault over the balcony behind each of those arches, as wide as the bay: half its span and its rise. */
export const VAULT = { half: BAY_HALF, rise: 7.23 } as const;
/** How far the middle of the way along the balcony, through the passages between those vaults, lies behind the wall line (interior-images.md #151). */
export const WAY = 4.277;

/**
 * The walls that part the rooms under the balcony, from each pier's back to the outer wall, as thick as those passages are long: half their thickness, and how deep
 * the arches in those of the middle bays go (./hall-cross.ts). The floor map walls off both corners at the south end, a little behind the piers' faces: there the
 * wall fills the whole corner. At the north end they are thinner toward the corners, whose door the map draws in the middle of a room 4.3 m wide. Each has its pier's
 * place on X, the side of the hall it is on, its ends on X and Z, and the passage's middle.
 */
export const CROSS = { half: 1.5, recess: 1.2, corner: 0.945, north: 0.5 } as const;
export interface Cross {
  readonly x: number;
  readonly out: 1 | -1;
  readonly corner: boolean;
  readonly ends: readonly [number, number];
  readonly z: readonly [number, number];
  readonly middle: number;
}
export const CROSSES: readonly Cross[] = SIDES.flatMap(({ z, out, back }) => PIER_X.map((x): Cross => {
  const corner = x < -20;
  const near = z + out * (corner ? CROSS.corner : PIER.depth);
  return { x, out, corner, ends: [corner ? -HALL_X - 0.01 : x - CROSS.half, x + (x > 20 ? CROSS.north : CROSS.half)], z: near < back ? [near, back] : [back, near], middle: z + out * WAY };
}));

/** The curtain that shuts off the north-east corner, from the wall just past the last way out, round behind the fourth column, to the pier (P2, its camera solved): 2.95 m high. */
export const CURTAIN = { x: 26.19, z: -14.07, end: EAST.z - PIER.proud, height: 2.95 } as const;

/**
 * The balcony's edge: the plane of its frieze and of the architrave's face under it, half a metre behind the long walls' lines and behind the end piers' faces
 * alike (P1 on both sides, P2 at the north end).
 */
export const EDGE_SET = 0.51;
/** The five kiosks along the west wall. The glass leans back by five centimetres in ninety. */
const base = WEST.z + WEST.out * EDGE_SET + .62, slope = .05 / .9, centre = 1.42;
export const TICKETS = {
  first: 13.65, spacing: .84, count: 5, line: WEST.z + .78, base, centre, slope, width: .352, height: .626,
  y: MAIN_FLOOR_Y + centre, z: base + .12 - (centre - .93) * slope + .0095,
} as const;
export const kioskX = (i: number): number => TICKETS.first + i * TICKETS.spacing;
export const kioskAt = (x: number): number => Math.round((x - TICKETS.first) / TICKETS.spacing);
export const END_EDGE_X = 25.07;
/** The Ionic columns that carry it: their axes behind the long walls' lines and across the ends, and their tops. */
export const COLUMN_SET = 0.94;
export const END_COLUMN_X = 25.55;
export const COLUMN_TOP = 9.67;
/** How far apart they stand across an end of the hall and along the long walls' centre openings (P1, P2). The balustrade's dies stand over them, and at the same spacing where there are none. */
export const COLUMN_PITCH = { end: 2.515, side: 2.42 } as const;
const row = (pitch: number): readonly number[] => [-1.5, -0.5, 0.5, 1.5].map((k) => k * pitch);
export const END_COLUMNS: readonly number[] = row(COLUMN_PITCH.end).map((v) => NAVE_MID_Z + v);
export const CENTRE_COLUMNS: readonly number[] = row(COLUMN_PITCH.side);

/**
 * The end bays, as distances along |X|: the back of the last transverse arch, which is half as thick as the others, the face of the cases on the balcony, the
 * wall that carries the second arch, and the back of the shallow recess inside that arch. P1 and P2 together put that arch 0.26 m further back, in the wall itself
 * (./walls.ts), with a recess 0.4 m deep and an opening 0.09 m wider; before that wall as it stands there is only this much room.
 */
export const END_BAY = { arch: PIER_X[3], cases: 29.4, wall: 30.1, recess: 30.37, back: HALL_X } as const;

/**
 * The lit cases on the balcony (./hall-cases.ts): half a front's length and half that of its panes, and heights over the balcony's floor of the panes' feet and heads, of the
 * frieze's top and of the cornice's. Across the ends (P1, P2), and under the outer walls' arches (interior-images.md #151 and #160), where the west fronts are
 * lower and stand nearer the wall by these shares; `plane` is how far out from the wall their panes stand.
 */
export const END_CASES = { half: 6.06, lit: 5.72, pane: [0.92, 2.24], frieze: 2.7, top: 3 } as const;
export const SIDE_CASES = { half: 5.93, lit: 5.6, plane: 0.88, pane: [0.9, 2.17], frieze: 2.62, top: 2.85, west: { high: 0.93, deep: 0.77 } } as const;

/** The seated king on the nave's axis north of the desk (./hall-pharaoh.ts), who faces south: the X of the plane behind him, the two ends of his platform and half its width (P1). */
export const KING = { back: 13.88, south: 11.37, north: 14.51, half: 1.125 } as const;
