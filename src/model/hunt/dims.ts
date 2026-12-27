/**
 * Derived dimensions of the Hunt wing (block hunt-d), shared by the builders in this folder. Data only: every number another area depends on lives in
 * src/model/frame.ts; the ones here are this area's own reading of the photographs and the floor map, each with its source.
 * The heights of the courses come from the view on axis (exterior-images.md #1). The capital, the rings of the archivolt and medallions,
 * and the mouldings of the breaks use the closer view of the inner north pair (exterior-images.md #84).
 * World frame: metres, +X north, +Z east toward Fifth Avenue, +Y up; origin on the entrance axis at sidewalk grade in the plane of the pavilion's main wall face.
 * Plan positions from the floor map are taken in the canonical frame (map Z − 3.1 m, coordinator's frame correction of 2026-10-11).
 */
import {
  EAST_FACE_Z_CORE,
  GROUND_FLOOR_Y,
  HUNT_ARCH_CROWN_Y,
  HUNT_ARCH_SPAN,
  HUNT_ARCH_SPRING_Y,
  HUNT_BAY,
  HUNT_CAPITAL_TOP_Y,
  HUNT_COLUMN_AXIS_Z,
  HUNT_COLUMN_BASE_Y,
  HUNT_CORNICE_TOP_Y,
  HUNT_EXTENSION_CORNICE_Y,
  HUNT_EXTENSION_FACE_Z,
  HUNT_PAIR_AXIS_SPACING,
  HUNT_PAIR_CENTRE_X_INNER,
  HUNT_PAIR_CENTRE_X_OUTER,
  LANDING_Y,
  MAIN_FLOOR_Y,
  HUNT_EXTENSION_PARAPET_Y,
  HUNT_MEDALLION_CENTRE_Y,
  MMW_CORNICE_Y,
  SECOND_FLOOR_Y,
} from '../frame.js';

// --- Block outline (exterior.md section 2, hunt-d) -------------------------------------------
/** The pavilion's corners on the block line. */
export const PAVILION_HALF = 30.4;
/** The flanking extensions' far ends: X −49.7 (south) and +49.4 (north), where the McKim, Mead & White links begin. */
export const EXT_SOUTH_X = -49.7;
export const EXT_NORTH_X = 49.4;
export const EXT_FACE_Z = HUNT_EXTENSION_FACE_Z;
/** The block's back line, where the 1880–1894 core begins (the core builds the wall on it): frame.ts EAST_FACE_Z_CORE, the floor map's line. */
export const BACK_Z = EAST_FACE_Z_CORE;
/** The pavilion's front elements (piers, pedestals, columns, breaks) may project to here (coordinator, 2026-10-11). */
export const FRONT_LIMIT_Z = 3.5;

// --- Facade plan ------------------------------------------------------------------------------
/** Main wall face of the pavilion (frame.ts origin, exterior.md F4). */
export const WALL_Z = 0;
/**
 * The pavilion's wall runs on past the outer pairs to these corners, banded with deep channels on its front and round its side. Front-axis puts the corner
 * 1.777 bays from the axis (31.27 m at this model's bay); solving Hałun 2023's camera (fountain) from points known in both puts it on the wall's own plane,
 * and the bands' inner edge at the outer pilaster. It stands forward of the block line (PAVILION_HALF), over the first 0.85 m of each flank.
 */
export const WALL_END_X = 31.25;
/** How far the banded part reaches from the corner, along the front and along the side alike. */
export const WALL_END_W = 2.1;
/** Its channels: 0.476 m apart (front-axis: 25 of them in 215 px), 8 cm high, stopping short of the corner; the highest is at 18.1. */
export const WALL_END_BAND = { pitch: 0.476, top: 18.1, high: 0.08, deep: 0.09, margin: 0.1 } as const;
/** Inner face of the facade wall: the floor map's plate edge in the arched bays (Z 0 in its frame, −3.1 canonical). */
export const WALL_BACK_Z = -3.1;
/** The arched bays' centres. */
export const BAY_X = [-HUNT_BAY, 0, HUNT_BAY] as const;
/** Column-pair centres, south to north. */
export const PAIR_X = [-HUNT_PAIR_CENTRE_X_OUTER, -HUNT_PAIR_CENTRE_X_INNER, HUNT_PAIR_CENTRE_X_INNER, HUNT_PAIR_CENTRE_X_OUTER] as const;
/** The eight column axes, south to north. */
export const COLUMN_X: readonly number[] = PAIR_X.flatMap((x) => [x - HUNT_PAIR_AXIS_SPACING / 2, x + HUNT_PAIR_AXIS_SPACING / 2]);
export const COLUMN_Z = HUNT_COLUMN_AXIS_Z;

// --- The order ----------------------------------------------------------------------------------
export const PEDESTAL_TOP_Y = HUNT_COLUMN_BASE_Y;
/** Pedestal die and base course (front-axis zoomed, read on the die's own plane: 6.3 m and 6.94 m wide). */
export const PEDESTAL_DIE_W = 6.3;
export const PEDESTAL_BASE_W = 6.94;
export const PEDESTAL_DIE_FRONT_Z = 3.15;
export const COLUMN_TOP_Y = HUNT_CAPITAL_TOP_Y;
/** Pilasters behind the columns: face width and projection from the wall (S7 parallax: pilaster face about 2.0 m behind the column axes). */
export const PILASTER_W = 1.4;
export const PILASTER_P = 0.25;
/** The niches in the piers between the columns of each pair: round-headed, half a drum deep (front-axis zoomed: floor at Y 6.05, crown at 10.07). */
export const NICHE = { width: 1.6, sill: 6.05, top: 10.07 } as const;

// --- Entablature and attic (S7 at 1:1, depth-corrected) ---------------------------------------
export const ARCHITRAVE_TOP_Y = COLUMN_TOP_Y + 0.95;
/**
 * The two carved runs of a break's architrave, each from its foot to its top over the capitals: long beads parted by pairs of thin reels under the upper band, and
 * looped leaves under the cap. Both count in the same measure along the break, fourteen to its half, with a dart, and a bead under it, at the middle (Epicgenius
 * 2023, frame 31, at full size). Their mouldings are in ./cornice-parts.ts, the soot in their grooves in ../finish-carving.ts.
 */
export const BREAK_RUNS = { bead: [0.213, 0.285], leaf: [0.672, 0.858], pitch: 0.1986 } as const;
export const FRIEZE_TOP_Y = ARCHITRAVE_TOP_Y + 0.95;
export const CORNICE_TOP_Y = HUNT_CORNICE_TOP_Y;
export const CORNICE_H = CORNICE_TOP_Y - FRIEZE_TOP_Y;
/** Cornice projection beyond the frieze (front-axis zoomed, both ends of a break: 1.37 and 1.46 m to the gutter's lip, 1.18 and 1.25 m to the corona's face). */
export const CORNICE_P = 1.43;
export const CORONA_P = 1.22;
/** The breaks' architrave face sits over the columns' upper face. */
export const BREAK_FACE_Z = COLUMN_Z + 0.66;
/** Half-width of a break over a pair: flush with the columns' upper faces, so the capitals stand out beyond the architrave (front-axis: 2.65 m at all four). */
export const BREAK_HALF = HUNT_PAIR_AXIS_SPACING / 2 + 0.66;
/**
 * The attic: it steps forward over each pair of columns, and its cornice with it. The cresting stands near the cornice's edge, not over the wall: at the
 * breaks' corners its course ends 0.1 m inside the cornice's top fillet. Each height is corrected to its own depth (front-axis zoomed).
 */
export const ATTIC_BREAK_Z = 0.45;
export const ATTIC_BREAK_HALF = 2.5;
/** The attic's corners, a little inside the wall's (front-axis: 30.75 m at the wall's plane, 30.87 from the cornice's tip). */
export const ATTIC_END_X = 30.8;
export const ATTIC_CORNICE_BOTTOM_Y = 24.99;
export const ATTIC_CORNICE_TOP_Y = 25.92;
/** The course under the cresting: its top, and how far its face stands out from the attic's wall. */
export const CREST_FOOT_Y = 26.23;
export const CREST_D = 0.42;
/** Top of the coping on the low parapet behind the crescents, 0.16 to 0.18 m over them as the avenue sees it (Schneider 2019, zoomed; Haklai 2012, square on). */
export const CREST_PARAPET_Y = 27.16;
/**
 * The uncarved blocks: half-widths, heights over the main cornice and front faces out from the wall, from the lowest course up (front-axis zoomed: the same within
 * 5 cm on both inner blocks; the fronts from how far each course's two ends shift with its depth). Their stones are in ./blocks.ts.
 */
export const BLOCK = {
  back: 0.2,
  foot: { half: 2.7, front: 2.7 },
  courses: [
    { half: 2.93, front: 3.42, y0: 0.9, y1: 1.32 },
    { half: 2.92, front: 3.4, y0: 1.32, y1: 1.78 },
    { half: 2.4, front: 2.52, y0: 1.78, y1: 2.33 },
    { half: 2.43, front: 2.56, y0: 2.33, y1: 2.81 },
    { half: 2.42, front: 2.52, y0: 2.81, y1: 3.29 },
    { half: 1.73, front: 2.44, y0: 3.29, y1: 3.83 },
    { half: 1.73, front: 2.2, y0: 3.83, y1: 4.09 },
    { half: 0.69, front: 2.04, y0: 4.09, y1: 4.54 },
    { half: 0.72, front: 2.06, y0: 4.54, y1: 4.98 },
  ],
} as const;
/** The attic wall's back face (the hall's roof meets it), and how far back it runs along the hall's flanks: the orthophoto shows its crest on both, and the architects' aerial photograph its coping within 3 px (exterior.md section 7). */
export const ATTIC_BACK_Z = -1.2;
export const FLANK_BACK_Z = -33.4;

// --- Arches (S7 at 1:1, depth-corrected) --------------------------------------------------------
export const ARCH_SPRING_Y = HUNT_ARCH_SPRING_Y;
/** Inner order: the opening the screen fills. */
export const ARCH_INNER_SPAN = HUNT_ARCH_SPAN;
export const ARCH_CROWN_Y = HUNT_ARCH_CROWN_Y;
/** Outer order: the stepped jamb and ring round the inner opening, its face set back from the wall face. */
export const ARCH_OUTER_SPAN = 10.2;
export const ARCH_SKIN = 0.35;
/**
 * The archivolt round it, outward from that opening's edge: two lines, a string of beads, and leaves under the outer fillet, which ends at `edge`. A leaf looped at
 * its head stands over each bead and a split one over each pair of reels, `turn` of each to a radian from the crown down, 105.5 to the half circle (Epicgenius
 * 2023, frame 31, counted over 41 degrees; Schneider 2019, zoomed, for how far off the axis each lies). The moulding is in ./arch-parts.ts, the soot in its cuts in ../finish-carving.ts.
 */
export const ARCH_RUNS = { lines: [0.106, 0.546], bead: [0.25, 0.327], leaf: [0.604, 0.748], edge: 0.825, turn: 105.5 / Math.PI } as const;
/** The three lines cut round the inner order's ring, outward from its opening: a faint one, a black one, and one under the outer fillet; where that ends; and how far over the springing all three stop, on plain jambs (Epicgenius 2023, frame 31, at the central arch's north foot). */
export const RING_RUNS = { lines: [0.18, 0.222, 0.333], edge: 0.408, foot: 0.49 } as const;
/** The six portraits in the spandrels: their middles, off each arch's axis (front-axis zoomed) and over the ground; the radius of their string of beads and the foot and head of the ring of hearts round it (Epicgenius 2023, frames 31 and 45). */
export const PORTRAIT = { off: 4.92, y: HUNT_MEDALLION_CENTRE_Y, string: 0.7, beads: 58, ring: [0.734, 0.877], hearts: 28 } as const;
/** Half the clear width inside the inner order: its moulded ring and the reveal behind it stand 8 cm in from the wall's own opening. */
export const ARCH_CLEAR_X = HUNT_ARCH_SPAN / 2 - 0.08;
/** Doorway and window screens stand in the inner opening at this depth (floor map: piers 1.15 m proud of the bays). */
export const SCREEN_Z = -1.2;
export const SCREEN_HEAD_Y = 8.9;
export const SCREEN_ENTABLATURE_TOP_Y = 10.6;
/** The moulded sill under each lunette, foot and top: 0.34 m of small mouldings just over the banners' heads (front-axis zoomed, corrected to the screen's plane). */
export const SILL_FOOT_Y = 12.53;
export const LUNETTE_SILL_Y = 12.93;
/** The impost blocks reach from the arch's edge to the flanks of the pilasters behind the columns, 1.25 m tall (front-axis: Y 12.0 to 13.2 as read at the wall's plane). */
export const IMPOST_H = 1.25;
export const IMPOST_REACH_X = 6.13;
/** Width of the pilasters at each side of a screen (front-axis at 1:1). */
export const SCREEN_PILASTER = 0.85;

// --- Levels -------------------------------------------------------------------------------------
export const LANDING = LANDING_Y;
export const MAIN = MAIN_FLOOR_Y;
export const SECOND = SECOND_FLOOR_Y;
export const GROUND = GROUND_FLOOR_Y;
export const FOOTING_Y = GROUND_FLOOR_Y - 1.6;
export const SLAB = 0.45;

// --- Flanking extensions --------------------------------------------------------------------------
export const EXT_CORNICE_Y = HUNT_EXTENSION_CORNICE_Y;
export const EXT_PARAPET_Y = HUNT_EXTENSION_PARAPET_Y;
export const EXT_WALL_T = 1.2;
/** Their rusticated base and the string course over it. */
export const EXT_BASE_TOP_Y = 4.7;
/**
 * The dentilled cornice the caryatids carry (S7, S9) starts on the McKim, Mead & White links' cornice top, so the links' cornice runs into the extensions just
 * under their dentil course (E43, E41: dentils from about 18.0; mmw/dims.ts); an architrave band under it rests on the caryatids.
 */
export const EXT_ORDER_BOTTOM_Y = MMW_CORNICE_Y;
export const EXT_ORDER_CORNICE_H = 0.9;
export const EXT_ORDER_TOP_Y = EXT_ORDER_BOTTOM_Y + EXT_ORDER_CORNICE_H;
export const EXT_ARCHITRAVE_H = 0.45;
/** The crowning cornice under the extensions' parapet: plain, no modillions under its corona (E43). */
export const EXT_CROWN_H = 0.9;

// --- Great Hall (interior.md, The Great Hall; map Z − 3.1) ------------------------------------------
export const HALL_X = 30.43;
export const HALL_END_WALL_X = 31.6;
/** Nave long-wall lines, east and west. */
export const NAVE_EAST_Z = -9.37;
export const NAVE_WEST_Z = -25.88;
export const NAVE_MID_Z = (NAVE_EAST_Z + NAVE_WEST_Z) / 2;
/**
 * The three ways out of each end of the hall on the main floor: their middles, from the hall's axis outward, half their width and their heads over the floor.
 * Square piers 1.02 m wide stand between them. Read within 0.05 m in interior-images.md #157, from the floor, and there alike in P1 and P2; the floor map draws the
 * three doors in the same places, on narrower piers, and none in the corners beside them. `lining` is the thickness of what lines them (./hall-ways.ts).
 */
export const END_WAYS = { at: [-2.625, 0, 2.625], half: 0.805, head: 5.41, lining: 0.03 } as const;
/** The balcony's doors at each end, in line with the ways along it (the floor map; #151): middle, half width, head over the balcony. */
export const END_UPPER_WAYS = [{ z: -29.05, half: 1.1, head: 3.6 }, { z: -6.2, half: 1.1, head: 3.6 }] as const;
/** West zone back wall (stair bay to −33.23). */
export const HALL_WEST_Z = -32.06;
export const HALL_WEST_WALL_Z = -33.2;
/** Pier lines across the nave. */
export const PIER_X = [-26.05, -8.64, 8.64, 26.05] as const;
export const PIER_W = 2.6;
/** How far the piers stand proud of the long-wall lines into the nave. */
export const PIER_PROUD = 1.2;
/** End-bay screens: four Ionic columns on X = ±26.05. */
export const END_SCREEN_Z = [-21.43, -18.9, -16.36, -13.82] as const;
/** Central openings of the long walls: four Ionic columns each, plus two in the entrance recess. */
export const CENTRE_COLUMN_X = [-3.79, -1.26, 1.28, 3.82] as const;
/** The great arches spring from the piers' imposts here (P1 at 1:1: the transverse arch at X −8.64 springs at Y 14.0 and crowns at 22.3). */
export const HALL_ARCH_SPRING_Y = 14.0;
export const BALCONY_RAIL_H = 1.05;

// --- Grand Staircase (interior.md, The Grand Staircase; ./stair-dims.ts has the rest of its sizes) ---
/** Half the clear width between the side walls. */
export const STAIR_HALF = 3.1;
/** The back of the side walls and of the arcades over them: where the galleries beside the stair begin. */
export const STAIR_OUTER_X = 4.32;
/** The stair hall's outside face above the galleries, where their flat roofs meet its side walls. */
export const STAIR_HALL_OUTER_X = 5.15;
/** Risers of the two flights: the photographer of interior-images.md #8 stands on the landing 22 risers under the second floor. */
export const STAIR_RISERS = { lower: 24, upper: 22 } as const;
/**
 * The landing's two edges and the edge of the topmost step, as the floor map draws them; the treads between are alike. P3's steps, and the post on which its
 * handrail ends, fit these lines within 0.1 m on the building's own storey, which is 0.43 m lower than the model's.
 */
export const STAIR_MID_FRONT_Z = -46.87;
export const STAIR_MID_BACK_Z = -49.88;
export const STAIR_TOP_Z = -56.89;
/** The crypt below the landing and upper flight (floor map, gallery 302). The two doorways have the same centre and different widths.
 * The bare soffit is estimated, 17 cm under the landing. The brick finish stands just inside the cut. */
export const CRYPT = {
  east: STAIR_MID_FRONT_Z, west: -56.13, x: 3.66, roof: MAIN + 3.41, lining: -47.28,
  z: -50.335, south: 0.885, north: 0.835, spring: 1.75,
} as const;
/** One tread's depth, in both flights. */
export const STAIR_GOING = (STAIR_MID_BACK_Z - STAIR_TOP_Z) / (STAIR_RISERS.upper - 1);
export const STAIR_FOOT_Z = STAIR_MID_FRONT_Z + (STAIR_RISERS.lower - 1) * STAIR_GOING;
/** The end walls' faces toward the stair: the east one over the way in from the hall, and the west one before the cross hall. */
export const STAIR_EAST_Z = -33.7;
export const STAIR_WEST_Z = -59.2;
export const CROSS_HALL_FRONT_Z = -59.74;
/**
 * The cross hall's back face: its stone back wall, 0.8 m thick with the round-arched doorway into gallery 600 (./stair.ts), stands on the core's east face,
 * the map's line, where the map ends the hall (−66.79), so the two walls stand astride that line, the core's 1.0 m west of it and the hall's 0.8 m east,
 * and the hall is 0.8 m shallower than the map's room (work unit 23, review 0, F5).
 */
export const CROSS_HALL_BACK_Z = BACK_Z + 0.8;
/** The wing's partitions' thickness (./galleries.ts). */
export const PARTITION_T = 0.4;
export const CROSS_HALL_HALF = 9.8;
/** The Byzantine galleries' and the cross hall's side walls, on the map's room lines at X ±9.75 (./galleries.ts, ./podium.ts), between whose inner faces the cross hall's back wall spans (./stair.ts). */
export const GALLERY_OUTER_X = 9.75;

// --- Passages into the McKim, Mead & White wings (floor map, main floor; map Z − 3.1) ----------------------------------------
/**
 * The seam walls on X +49.4 and −49.7 stand inside two galleries that the map draws running straight through them on the main floor: the Old Kingdom
 * gallery (103) along the front, X +45.38..+89.75 from the front wall to Z −10.95, and the Greek gallery 153, X −89.29..−45.59 between Z −13.0 and −22.13.
 * Each wall's opening spans that width, from the main floor to the underside of this wing's second floor.
 */
export const SEAM_PASSAGE_NORTH = { z0: -10.95, z1: EXT_FACE_Z - EXT_WALL_T } as const;
export const SEAM_PASSAGE_SOUTH = { z0: -22.13, z1: -13.0 } as const;
/**
 * The map's main-floor doors on the south wing's inner partition (X −45.6), as spans of world Z: from galleries 152, 150 and 151 into the Greek galleries,
 * the middle one on the Great Hall's axis. The north wing's walls and doors are the Egyptian galleries' own (src/model/egypt/entrance.ts).
 */
export const WING_DOORS_SOUTH: readonly (readonly [number, number])[] = [[-9.07, -7.3], [-19.24, -16.05], [-27.99, -26.2]];
/** Between the Belfer Court's three bays (galleries 152, 150 and 151), on the lines Z −21.6 and −13.65: the opening from X to X that the map leaves between two short walls. */
export const BELFER_OPENING: readonly [number, number] = [-41.96, -35.11];
