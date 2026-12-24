/**
 * Plan and section of the Lila Acheson Wallace Wing (KRJDA, 1987) and the Iris and B. Gerald Cantor Roof Garden on it.
 * Plan: the Met floor map (floors G, 1, 1M, 2 and 4; blocks.ts MAP_Z) and the 2018 orthophoto (exterior-images.md #9): a glazed roof
 * strip along the park face (Z −158.8 to −150.2), two long roof monitors over the second-floor galleries and glazed strips west and south of the roof garden.
 * What stands on the roof is read on the architects' aerial photograph (exterior.md section 7) and drawn in ../roofscape/wallace-roofs.ts and roof-garden.ts.
 * Levels tagged E are estimates.
 */
import { MAIN_FLOOR_Y } from '../frame.js';
import { ROCHE_SECOND_FLOOR_Y } from './blocks.js';
import type { Room } from './rooms.js';

/** E: the mezzanine (map floor 1M) over the west galleries, about 4.3 m above the main floor. */
export const WALLACE_MEZZANINE_Y = MAIN_FLOOR_Y + 4.3;
export const WALLACE_SECOND_Y = ROCHE_SECOND_FLOOR_Y;
/** E: roof over the second-floor galleries (5 m galleries on the second floor); the raised deck, the Patrons Lounge (map floor 4) and the roof garden stand on it. */
export const WALLACE_ROOF_Y = 18.0;
/** Head of the wall toward the park, under the slope of glass that climbs from it to the roof (exterior.md section 7, ±0.7 m). */
export const WALLACE_FACADE_TOP_Y = 12.55;
/** The side walls climb with that glass: where they begin to and how high they are there, and the same where they reach the galleries' roof. */
export const WALLACE_SIDE_CLIMB = { foot: [-158.8, 12.85], head: [-152.1, 18.8] } as const;
/** Behind that climb a level strip of glass runs on along each side wall's head, to these Z; before it the wall goes on up as a course this thick. */
export const WALLACE_STRIPS = { north: -138.15, south: -104.75, course: 0.27 } as const;
/** Where the galleries' roof begins behind the slope. */
export const WALLACE_ROOF_WEST_Z = -150.2;
/** Both corners toward the park are cut off over a full stone foot: where the cut meets the side walls, and for each corner that wall's X and the X where it meets the park wall. */
export const WALLACE_CORNER_Z = -158.8;
export const WALLACE_CORNERS = [{ side: -88.2, park: -91.5 }, { side: -141.2, park: -138.4 }] as const;
export const WALLACE_CORNER_FOOT_Y = 5.6;
/** The slant walls' heads climb with the foot of the glass over them, from the park wall to the side wall; a cap as thick as `cap` lies on them. */
export const WALLACE_CORNER_HEAD = { park: 12.47, side: 12.87, cap: 0.15 } as const;

/** The tall gallery behind the park wall (map 1M gallery 915), open to the glass over it: the second floor's opening spans these X. */
export const TALL_GALLERY_X: readonly [number, number] = [-135.25, -93.94];

/** Openings in the roof over the second floor's laylights: under the two long monitors, and under the slopes round the roof garden (orthophoto). */
export const ROOF_LIGHTS: readonly Room[] = [
  [-137.4, -145.8, -93.3, -143.0],
  [-137.4, -138.2, -93.3, -135.3],
  [-129.2, -133.2, -89.8, -127.6],
  [-129.2, -127.0, -124.8, -118.8],
];

/** Main-floor galleries 900–913 (map, rectangular rooms). */
export const WALLACE_MAIN_ROOMS: readonly Room[] = [
  [-139.93, -148.04, -128.88, -138.23],
  [-139.93, -138.24, -123.1, -128.04],
  [-139.93, -128.05, -123.1, -117.71],
  [-139.93, -117.72, -123.09, -108.44],
  [-135.25, -158.98, -128.89, -148.04],
  [-128.89, -159.0, -117.22, -148.04],
  [-128.89, -148.05, -97.24, -138.24],
  [-123.11, -138.24, -106.12, -117.72],
  [-123.11, -117.72, -106.12, -108.43],
  [-117.24, -159.0, -105.59, -148.04],
  [-106.13, -138.25, -93.55, -128.04],
  [-106.13, -128.04, -93.55, -117.72],
  [-106.13, -117.73, -93.55, -108.43],
  [-105.59, -158.99, -93.94, -148.03],
  [-97.25, -148.06, -89.28, -138.24],
];
/** Second-floor galleries 917–925 and exhibition galleries 999 (map). */
export const WALLACE_UPPER_ROOMS: readonly Room[] = [
  [-139.93, -148.04, -132.13, -133.46],
  [-139.93, -133.48, -129.17, -117.71],
  [-139.93, -117.72, -129.17, -107.27],
  [-132.15, -148.05, -123.1, -133.46],
  [-128.02, -132.32, -89.28, -107.27],
  [-123.11, -148.05, -114.61, -133.46],
  [-114.62, -148.04, -106.12, -133.46],
  [-106.13, -148.05, -97.24, -133.48],
  [-97.26, -148.06, -89.28, -133.46],
];
