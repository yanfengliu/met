/**
 * The Leon Levy and Shelby White Court in numbers: its column grid, its section and its floor. Plan positions are the floor map's (./plan-data.ts, ./wings.ts).
 * Heights and the floor's bands were measured in a photograph taken on the court's long axis, "New York. Metropolitan Museum of Art (2738122267)"
 * (docs/research/interior-images.md #113), whose camera was solved from 29 points of the colonnade to a mean error of 3 pixels: about 1 cm on the near
 * columns and 5 cm on the far wall. Heights here are over the court's floor unless a name ends in `_Y`, which is a world height.
 */
import { LEVEL_1 } from './dims.js';
import { ROMAN_COURT } from './wings.js';
import type { Rect } from './wings.js';

/** The polished floor, one plane 4 cm over the building's main floor. */
export const FLOOR_Y = LEVEL_1 + 0.04;

/** Column axes: the long rows run along x at ROW_Z, the short rows add two columns each at SHORT_Z; two more stand in each end opening. */
export const ROW_X = [-131.52, -126.75, -121.8, -116.86, -111.91, -107.15] as const;
export const ROW_Z = [-24.93, -10.27] as const;
export const SHORT_Z = [-20.1, -15.1] as const;
export const BAY_Z = [ROW_Z[0], SHORT_Z[0], SHORT_Z[1], ROW_Z[1]] as const;
export const END_X = [-139.25, -99.37] as const;
export const COLUMN_LINE: Rect = [ROW_X[0], ROW_Z[0], ROW_X[5], ROW_Z[1]];
export const PERISTYLE: readonly (readonly [number, number])[] = [
  ...ROW_Z.flatMap((z) => ROW_X.map((x) => [x, z] as const)),
  ...[ROW_X[0], ROW_X[5]].flatMap((x) => SHORT_Z.map((z) => [x, z] as const)),
];

/** The rectangle grown by `d`, away from its middle. */
export const grown = ([x0, z0, x1, z1]: Rect, d: number): Rect => [x0 - d, z0 - d, x1 + d, z1 + d];

/** The lower order, a Roman Doric of limestone: foot of the shaft, height with plinth and abacus, and the plinth's half side. */
export const DORIC = { diameter: 0.81, height: 6.55, plinth: 0.58 } as const;
export const DORIC_Y = FLOOR_Y + DORIC.height;
/** Its entablature, and how far the frieze stands inside the column axes. */
export const LOWER_ENTABLATURE = 1.6;
export const LOWER_FACE = 0.4;
export const LOWER_TOP_Y = DORIC_Y + LOWER_ENTABLATURE;
/** The ambulatory's flat ceiling. Estimate from photograph P6: it meets the entablature's back in the frieze. */
export const CEILING_Y = FLOOR_Y + 7.4;

/** The upper order, an Ionic over the Doric. Its foot is hidden by the cornice's lip; the capital's top is measured. */
export const IONIC = { diameter: 0.56, height: 5.11 } as const;
export const IONIC_Y = LOWER_TOP_Y + IONIC.height;
export const UPPER_ENTABLATURE = 1.39;
export const UPPER_FACE = 0.24;
export const UPPER_TOP_Y = IONIC_Y + UPPER_ENTABLATURE;
/** The wall behind it stands this far outside the column axes, on the line of the light well's own lining (./roofs.ts). */
export const WALL_FACE = 0.42;

/** The glass barrel over the court: a segment of a circle in the cross section, springing from behind the upper cornice. */
export const VAULT = { z: -17.6, half: 6.96, spring: FLOOR_Y + 15.23, crown: FLOOR_Y + 17.4 } as const;

/** The fountain, on the crossing of the axes. The bowl's width is the map's circle. */
export const FOUNTAIN = { x: -119.32, z: -17.6, radius: 1.42 } as const;

/** Inner faces of the ambulatory's walls: south, west, north and east. */
export const WALLS = { south: ROMAN_COURT[0] + 0.225, west: ROMAN_COURT[1] + 0.225, north: ROMAN_COURT[2] - 0.225, east: ROMAN_COURT[3] - 0.225 } as const;

/** Doorways in those walls (the floor map's gaps), low and high along the wall. */
export const EAST_DOORS = [[-135.95, -134.2], [-120.2, -118.45], [-104.5, -102.65]] as const;
export const NORTH_DOORS = [[-7.55, -5.8]] as const;
export const WEST_DOORS = [[-136.8, -134.2]] as const;
/** The wide openings at the ends, which the two columns of END_X divide. */
export const SOUTH_OPENING = [-24.4, -10.8] as const;
export const NORTH_OPENING = [-22.15, -13.85] as const;
/** Clear height of the doorways. Estimate: no photograph viewed shows one whole. */
export const DOOR_HEAD = 3.3;
