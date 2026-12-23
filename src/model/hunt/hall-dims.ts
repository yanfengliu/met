/**
 * Dimensions of the Great Hall's interior, read from the two photographs the hall is matched to: P1 (Daderot 2020, from the north balcony,
 * interior-images.md #P1) and P2 (TheCatalyst31 2025, from the floor, interior-images.md #P2). Both cameras were solved together against the floor map's
 * walls and columns, to within a pixel at 1024 px. The solution lies 0.70 m higher than the levels in src/model/frame.ts from the balcony up, so heights
 * here are the photographs' less that, and the storey under the balcony is as much lower. Plan lines that the floor map gives stay in ./dims.ts.
 * World metres, +X north, +Z east. "Behind" a wall line is away from the nave.
 */
import { HALL_WEST_Z, HALL_X, NAVE_EAST_Z, NAVE_MID_Z, NAVE_WEST_Z, PIER_X, WALL_BACK_Z } from './dims.js';

/** The tops of the piers' imposts, from which every arch springs. */
export const SPRING = 14.32;
/** The imposts' feet. */
export const IMPOST_FOOT = 12.96;

/**
 * A pier's plan is a T: the arm along the long wall (half width `arm`, `depth` deep behind the wall line) carries the long walls' arches, and the arm
 * toward the nave (half width `nave`, `proud` of the wall line) carries the transverse arch.
 */
export const PIER = { arm: 2.41, depth: 1.62, nave: 1.455, proud: 1.16 } as const;

/** One side of the nave: its wall line, the way out of the nave across it, and the outer wall's inner face behind it. */
export interface Side {
  readonly z: number;
  readonly out: 1 | -1;
  readonly back: number;
}
export const EAST: Side = { z: NAVE_EAST_Z, out: 1, back: WALL_BACK_Z };
export const WEST: Side = { z: NAVE_WEST_Z, out: -1, back: HALL_WEST_Z };
export const SIDES: readonly Side[] = [EAST, WEST];

/** The three bays from south to north: their centres, and half the width between the transverse arches' faces. */
export const BAYS: readonly { readonly x: number; readonly half: number }[] = [0, 1, 2].map((k) => {
  const a = (PIER_X[k] ?? 0) + PIER.nave;
  const b = (PIER_X[k + 1] ?? 0) - PIER.nave;
  return { x: (a + b) / 2, half: (b - a) / 2 };
});
/** The bay the shared parts are drawn for; the centre bay is 1% narrower and takes them scaled along X. */
export const BAY_HALF = 7.25;

/** Half the nave between its wall lines, and between the transverse arches' piers. */
export const NAVE_HALF = (NAVE_EAST_Z - NAVE_WEST_Z) / 2;
export const ARCH_R = NAVE_HALF - PIER.proud;
/** The archivolts' width over the crown. On the long walls it narrows toward the springing, where the arch is the pier's arm wide. */
export const BAND = PIER.proud;
/** The long walls' arches: half the opening at the springing. They rise as high as the transverse arches, so they are a little taller than round. */
export const WALL_ARCH_HALF = BAY_HALF + PIER.nave - PIER.arm;

/**
 * The second arch, on the outer wall round each lunette: its inner and outer lines as half span and rise over the springing, its band, and how far its face
 * and its back stand out from the wall. P2 shows it at the back of a recess as wide as the vault, a metre deep, which the shell (./walls.ts) does not
 * have. On the wall's face it is as much smaller as it has to be to look the same from the floor, with a metre of plain plaster between it and the vault.
 * On the east it is `east` times as wide, clear of the facade's windows.
 */
export const SECOND_ARCH = { inner: [4.2, 5.25], outer: [5.26, 6.31], band: 1.06, face: 0.35, back: 0.004, east: 1.11 } as const;
/** How far the lunettes' plaster stands out from the outer wall, and the top of the cornice under them over the springing. */
export const LUNETTE = 0.05;
export const SILL_TOP = 0.65;

/** The balcony's edge: the plane of its frieze and of the balustrade's dies, behind the long walls' lines and across the ends. */
export const EDGE_SET = 0.6;
export const END_EDGE_X = 25.3;
/** The Ionic columns that carry it, a little behind that plane. */
export const COLUMN_SET = 0.82;
export const END_COLUMN_X = 25.62;
export const COLUMN_TOP = 9.67;
/** The columns' axes across an end of the hall and along the long walls' centre openings (P2: 2.77 m and 2.39 m apart). */
export const END_COLUMNS: readonly number[] = [-1.5, -0.5, 0.5, 1.5].map((k) => NAVE_MID_Z + k * 2.77);
export const CENTRE_COLUMNS: readonly number[] = [-1.5, -0.5, 0.5, 1.5].map((k) => k * 2.4);
/** The balustrade's dies stand over the columns, and at the same spacing where there are none. */
export const DIE = { side: { pitch: 2.4, width: 0.45 }, end: { pitch: 2.77, width: 0.5 } } as const;

/** The openings between the piers' arms, as a run along the wall. */
export const RUN_HALF = BAY_HALF + PIER.nave - PIER.arm;

/**
 * The end bays, as distances along |X| (P1 and P2 rectified to the end wall agree on them within 0.1 m): the back of the last transverse arch, which is half as
 * thick as the others, the face of the cases on the balcony, the wall that carries the second arch, and the back of the shallow recess inside that arch.
 */
export const END_BAY = { arch: PIER_X[3], cases: 29.4, wall: 30.1, recess: 30.37, back: HALL_X } as const;
