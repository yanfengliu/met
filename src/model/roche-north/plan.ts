/**
 * Plan and level constants of the Roche north area: the Sackler Wing (Temple of Dendur) and the American Wing (Engelhard Court, 1924 core). World metres.
 * Block lines come from docs/research/exterior.md section 2 (canonical). Positions read from the Met floor map (docs/research/interior.md, "Plan source")
 * are shifted into the canonical frame: world Z = map Z − 3.1 (coordinator's frame correction, 2026-10-11); X is unchanged.
 * Tags as in frame.ts: M measured (source named), D derived (working named), E estimated (photograph named, docs/research/*-images.md).
 * Data only.
 */
import { GROUND_FLOOR_Y, MAIN_FLOOR_Y, SACKLER_GLASS_TOP_Y, SACKLER_MAX_Z, SACKLER_NORTH_FACE_X } from '../frame.js';

// --- Blocks (exterior.md section 2) ---------------------------------------------------------
/** The `sackler` block: X 118.0..153.1, Z −103.0..−41.3. */
export const SACKLER_BLOCK = { minX: 118.0, maxX: SACKLER_NORTH_FACE_X, minZ: -103.0, maxZ: SACKLER_MAX_Z } as const;
/** The `american-wing` block polygon (X, Z), counter-clockwise. */
export const AMERICAN_BLOCK: readonly (readonly [number, number])[] = [
  [49.4, -96.0],
  [118.0, -96.0],
  [118.0, -103.0],
  [140.6, -103.0],
  [140.5, -161.0],
  [87.6, -161.0],
  [87.6, -138.3],
  [49.4, -138.3],
];
/** M: the line the American Wing shares with the 1894 wing (core-1894-c's north face; exterior.md section 2), where the older wing builds the wall. */
export const AW_SOUTH_X = 49.4;
/** M: the American Wing's park faces ([K1]): Z −138.3 south of X 87.6, Z −161.0 north of it; north face at X 140.5. */
export const AW_WEST_Z_SOUTH = -138.3;
export const AW_WEST_Z_NORTH = -161.0;
export const AW_STEP_X = 87.6;
export const AW_NORTH_X = 140.5;
/** M: the line the American Wing shares with the McKim, Mead & White rear wings (mmw-north-f), Z −96.0, and the Sackler's west line, Z −103.0. */
export const AW_EAST_Z = -96.0;
export const SACKLER_WEST_Z = -103.0;

// --- Levels -----------------------------------------------------------------------------------
/** D: the Dendur walkways and the gallery floor are on the main floor (map floor 1); the park outside the glass is at +4.2 ([F11]). */
export const DENDUR_FLOOR_Y = MAIN_FLOOR_Y;
/** E ±0.2: the granite platform stands about 1 m above the walkways (P4, against visitors and the 2 m speaker stands). */
export const PLATFORM_Y = DENDUR_FLOOR_Y + 1.0;
/** D: the coping round the terrace is a low bench, its top 0.54 m under the temple's wall base (P4 and interior-images.md #13 and #39, solved together: dendur.md, The measured ruin). */
export const COPING_HEIGHT = 0.32;
/** E: the pool's water lies just below the walkway floor (DP244278, interior-images.md #16, the east end; 0.15 to 0.25 m of dry stone over it in Marfaing 2017, interior-images.md #37). */
export const POOL_WATER_Y = DENDUR_FLOOR_Y - 0.15;
/**
 * E: the pool's bottom, 0.3 m under the walkways (its depth is not found; interior.md, The pool's edge): the square stone edge is then a step that a visitor
 * who stepped in climbs out over anywhere on the walkway sides, under the walker's 0.35 m step (work unit 2, M1; it was 0.6 m, a trap).
 */
export const POOL_FLOOR_Y = DENDUR_FLOOR_Y - 0.3;
/** D ±0.3: the hung glass ceiling, 15.8 m over the walkways: its bars, 1.93 m apart, seen by the solved cameras of P4 and interior-images.md #13, #16 and #39 (dendur.md, The room), just under the roof deck. */
export const DENDUR_CEILING_Y = 19.9;
/** The roof deck at the head of the sloped glass wall (frame.ts SACKLER_GLASS_TOP_Y). */
export const SACKLER_ROOF_Y = SACKLER_GLASS_TOP_Y;
/** D: the limestone tower at the wall's west end, wall top under its coping (camera solve of King of Hearts 2013: coping top 23.0; orthophoto: its long shadow). */
export const SACKLER_TOWER_TOP_Y = 22.7;
/** D: the mat's top, over the site's pad at GROUND_FLOOR_Y − 0.1; the service level and garage under the gallery rise from it (Aldred pp. 71–72). */
export const SACKLER_FOOTING_Y = GROUND_FLOOR_Y + 0.45;

// --- Sackler plan (map floor 1, shifted) --------------------------------------------------------
/** D: the gallery floor (exterior.md S6 anchor, Temple of Dendur gallery X +118.0..+148.9, Z −95.3..−41.3). */
export const GALLERY = { minX: 118.0, maxX: 148.9, minZ: -95.3, maxZ: SACKLER_MAX_Z } as const;
/** E ±0.5: the head of the sloped glass, where the glazed roof begins (NYC orthophoto 2018: X 146.6, less the orthophoto's 0.8 m offset at the wall's foot); the foot is on SACKLER_NORTH_FACE_X. */
export const SACKLER_GLASS_TOP_X = 145.8;
/** E ±0.5: the west end of the glass wall, against the back wall (orthophoto: the end tower's east face at Z −96.8). */
export const SACKLER_GLASS_WEST_Z = -95.7;
/**
 * E: the limestone end tower (orthophoto: a parapeted block X 145.7..153.6, Z −103.7..−96.8 casting a long shadow; the King of Hearts 2013 camera solve puts its
 * south-west corner at X 144.6): a plain limestone box beside a tall glazed slot that joins it to the American Wing. Its east wall stands behind the leaning back wall.
 */
export const SACKLER_TOWER = { minX: 145.2, maxX: SACKLER_NORTH_FACE_X, minZ: SACKLER_WEST_Z, maxZ: -97.7 } as const;
/** D: the stone back wall's face at the walkway (map: the hall's west edge Z −92.09 → −95.19). */
export const BACK_WALL_Z = -95.2;
/** The north-west end of McKim's wall on the hall's south side (../mmw/party-walls.ts, SACKLER_X118). */
export const PARTY_END_Z = -96.0;
/** E: the back wall leans back like the cliffs it suggests (Aramco World 1980, "a sloping wall"); photographs show only a slight lean. Degrees from vertical. */
export const BACK_WALL_LEAN_DEG = 4;
/** D: the platform between its side steps (map structure X 119.74..146.89), from the back wall to the terrace's east coping (Z −50.49). */
export const PLATFORM = { minX: 119.74, maxX: 146.89, minZ: BACK_WALL_Z, maxZ: -50.49 } as const;
/** D: the side flights up the platform's long sides (map X 118.06..119.74 and 146.89..148.60, Z −86.98..−68.54). */
export const SIDE_STEPS = { south: [118.06, 119.74], north: [146.89, 148.6], minZ: -86.98, maxZ: -68.54 } as const;
/** D: the terrace before the gate (map Z −68.57..−50.49) and its coping, 0.9 m wide on the north, south and east (map structure ring). */
export const TERRACE = { minZ: -68.57, maxZ: -50.49, coping: 0.9, returnSouthX: 122.66, returnNorthX: 144.3, returnZ: -64.85 } as const;
/** D: the reflecting pool: the main basin X 118.07..148.83, Z −50.50..−41.20, and arms 1.7 to 1.9 m wide back along the terrace to Z −64.86 (map water feature). */
export const POOL = { minX: 118.07, maxX: 148.83, basinMinZ: -50.5, armMinZ: -64.86, armSouthMaxX: 119.75, armNorthMinX: 146.9 } as const;
/** D: the temple's own axis (map: temple X 129.83..137.11). The gate's lies 0.43 m north of it (GATE_X). */
export const TEMPLE_AXIS_X = 133.47;
/**
 * D: the temple's levels and lines, solved from P4, interior-images.md #13, #16 and #39 and DT563 together (dendur.md, The measured ruin; ±3 cm at the front,
 * ±10 cm at the rear). The origin of every number there is the foot of the wall's south-east arris: world X TEMPLE_CORNER.x, Z TEMPLE_CORNER.z, Y TEMPLE_Y.
 */
export const TEMPLE_CORNER = { x: 130.27, z: -77.12 } as const;
/** M: the temple is 6.40 m wide and 12.50 m long (Met API object 547802); D: 6.407 m between its wall bases (the solve's unit is fixed by the 6.40). */
export const TEMPLE_WIDTH = 6.407;
export const TEMPLE_LENGTH = 12.5;
/** D: the top of the torus over the architrave, which most of the walls still reach. The broken cornice stands up to 0.54 m more; the 6.40 m of the record counts what is lost. */
export const TEMPLE_HEIGHT = 4.36;
export const TEMPLE_Z = TEMPLE_CORNER.z - TEMPLE_LENGTH / 2;
/** D: the worn sandstone plinth the walls stand on, 0.16 m out from them. The rear third stands on split granite instead (CLIFF). */
export const TEMPLE_PLINTH = { out: 0.16, height: 0.27 } as const;
export const TEMPLE_BASE = {
  minX: TEMPLE_CORNER.x - TEMPLE_PLINTH.out,
  maxX: TEMPLE_CORNER.x + TEMPLE_WIDTH + TEMPLE_PLINTH.out,
  minZ: 2 * TEMPLE_Z - TEMPLE_CORNER.z - TEMPLE_PLINTH.out,
  maxZ: TEMPLE_CORNER.z + TEMPLE_PLINTH.out,
} as const;
/** D: the split granite that stands for the cliff behind the temple (the map's structure X 129.83..137.11, Z −92.33 on; its south face lies at X 129.78 in P4). */
export const CLIFF = { minX: 129.83, maxX: 137.11, minZ: -92.33 } as const;
/** M: the record's 8.08 m for the gate counts the cornice as it was; D: 6.40 m stand (interior-images.md #13 and #16 solved together), 3.61 m wide, 3.51 m deep. */
export const GATE_HEIGHT = 6.4;
export const GATE_WIDTH = 3.61;
export const GATE_DEPTH = 3.51;
/** D: the gate's centre (map structure Z −68.57..−64.84; X from the same solve) and the low plinths flanking it (map X 126.12..140.81). */
export const GATE_X = 133.9;
export const GATE_Z = -66.705;
export const GATE_SLABS = { minX: 126.12, maxX: 140.81, minZ: -68.57, maxZ: -64.84 } as const;
/** E: the flanking plinths stand 0.36 m over the terrace, old rough stones inside a granite border (interior-images.md #13). */
export const GATE_PLINTH_HEIGHT = 0.36;
/**
 * D: the dais under the temple's front half and the court before it (map partitions X 127.64 and 139.31, Z −82.04..−68.54; P4 puts its west end 4.83 m behind the
 * temple's front). Grey granite slabs on a red-brown granite face; west of it the temple stands on the platform itself.
 */
export const DAIS = { minX: 127.64, maxX: 139.31, minZ: -82.04, maxZ: -68.54 } as const;
/** D: the dais's body; its paving lies 0.04 m over this, 0.58 m over the platform. */
export const DAIS_Y = PLATFORM_Y + 0.54;
export const DAIS_TOP_Y = DAIS_Y + 0.04;
/** D: the foot of the temple's walls, on its plinth. */
export const TEMPLE_Y = DAIS_TOP_Y + TEMPLE_PLINTH.height;
/** D: the foot of the gate, 0.49 m under the temple's, on a granite riser out of the terrace. */
export const GATE_Y = TEMPLE_Y - 0.486;
/**
 * D: the two short flights beside the dais's east end (map steps Z −70.58..−68.54, 1.52 m wide). They run south and north off its long sides, three risers each between
 * sloped granite cheeks (interior-images.md #13).
 */
export const DAIS_STEPS = { run: 1.52, minZ: -70.58, maxZ: -68.54, cheek: 0.3, risers: 3 } as const;
/**
 * D: the granite floor of the gate's passage, between its piers, at the dais's level: the gate is walked into from the court and not crossed from the terrace,
 * its front a riser to the terrace (interior.md, The gate's front and the forecourt; interior-images.md #39 and #40; work unit 2, M1).
 */
export const GATE_THRESHOLD = { minX: GATE_X - 0.77, maxX: GATE_X + 0.77, minZ: GATE_SLABS.minZ, maxZ: GATE_Z + GATE_DEPTH / 2 - 0.03, topY: DAIS_TOP_Y } as const;
/** D: the low steel rail on the terrace before the gate's front (interior-images.md #16 and #39): 0.45 m high, 0.5 m out, 5.2 m long, with short returns. */
export const GATE_RAIL = { minX: GATE_X - 2.6, maxX: GATE_X + 2.6, z: GATE_Z + GATE_DEPTH / 2 + 0.5, height: 0.45, back: 0.42 } as const;

// --- American Wing plan (map floor 1, shifted) ----------------------------------------------------
/** M: the 1924 core's third floor, the one floor only it has (map floor 3: X 94.31..118.46, Z −129.13..−100.66). */
export const AW1924 = { minX: 94.33, maxX: 118.46, minZ: -129.13, maxZ: -100.66 } as const;
/** D: the Engelhard Court floor (map gallery 700 X 59.17..94.33, Z −127.53..−103.54) and its south strip with the loggia (gallery 701, X 53.94..59.18). */
export const COURT = { minX: 59.17, maxX: 94.33, minZ: -127.53, maxZ: -103.54, southX: 53.94 } as const;
/** D: the bank facade's front on X 92.95 (map wall to X 94.33) across the court, its door at Z −116.67..−114.41. */
export const BANK_FRONT_X = 92.95;
export const BANK_DOOR_Z = -115.54;
/** D: the court's centre line, on the bank door. */
export const COURT_AXIS_Z = BANK_DOOR_Z;
/** Agnes Northrop's three-part window, mounted behind the central bay.
 * Retain its numbered-gallery record and give its glass its own pick. */
export const NORTHROP = 899795;
/** D: column centres of the cafe rows and the east walk (map columns, 5.81 m on centres). */
export const COLUMN_XS: readonly number[] = [59.18, 65.0, 70.81, 76.62, 82.44, 88.25];
export const CAFE_WEST_ROW_Z = -135.22;
export const CAFE_EAST_ROW_Z = -127.52;
export const EAST_WALK_ROW_Z = -103.55;
/** D: the east colonnaded walk (map Z −103.56..−95.67) and the cafe on the park side (map X 53.94..88.85, Z −136.11..−127.51). */
export const EAST_WALK_Z = -95.67;
export const CAFE_WEST_Z = -136.11;
/** D: the raised planting beds before the facade (map X 82.43..88.85, Z −127.53..−119.41 and −111.67..−103.54) and the flights by them. */
export const BEDS = { minX: 82.43, maxX: 88.85, southMaxZ: -119.41, northMinZ: -111.67 } as const;
/** The bank landing is below the court floor. Four broad treads descend
 * between the beds, then five steps lead up to the closed bank door. */
export const TERRACE_Y = MAIN_FLOOR_Y - .6;
export const BED_STEPS = { minX: BEDS.minX, maxX: 84.78, steps: 4 } as const;
export const FACADE_STEPS = { minX: 90.83, maxX: 92.97, minZ: -120.61, maxZ: -110.47 } as const;
/** D: the small pool in the court's southern half (map X 63.03..65.96, Z −118.46..−112.63). */
export const COURT_POOL = { minX: 63.03, maxX: 65.96, minZ: -118.46, maxZ: -112.63 } as const;
/** The installation and the seven jets use these same three datums.
 * The spout coordinates already include the duck's offset on the drum. */
export const COURT_WATER = MAIN_FLOOR_Y + .32;
/** E: from DSC06728. The centres are the stone axes. The cast of
 * Frog Fountain leans out over its disc, so shift its bounding box. */
const poolBase = { x: 64.5, floor: MAIN_FLOOR_Y, plinth: .55 } as const;
export const DUCK_BASE = { ...poolBase, id: 11477, facing: Math.PI / 2, z: COURT_POOL.minZ + 1.6, radius: .232 } as const;
export const FROG_BASE = { ...poolBase, id: 12547, facing: Math.PI * 78 / 180, z: COURT_POOL.maxZ - 1.6, radius: .243 } as const;
export const POOL_CAP_LIP = .014;
export const FROG_CENTRE = [.0034, .0354] as const;

/**
 * The foot of the court's glass ridges, 24.05, M ±0.7 m: the architects' aerial photograph, its camera solved (exterior.md section 7). The ridges rise to 25.7;
 * 70 ft (21.3 m) from the court floor to the skylight, as built in 1980 (Christian Science Monitor, 19 June 1980), lies between the two over the lower pavement.
 */
export const COURT_EAVE_Y = MAIN_FLOOR_Y + 19.94;
/** The foot of its short glass slope to the east, on the block line Z −96 (the same photograph). */
export const COURT_EAST_FOOT_Y = COURT_EAVE_Y - 4.0;
/** The head of the court's west glass wall, 19.11: there the long slope of glass begins (the same photograph). */
export const CURTAIN_TOP = MAIN_FLOOR_Y + 15.0;
/**
 * E: the balcony level round the court, west over the cafe and east over the walk (P5: both balconies' slab edges about 5.9 m over the court floor, measured against
 * the bank facade's width), and the galleries' second floor above (map floors 1M and 2).
 */
export const AW_MEZZANINE_Y = MAIN_FLOOR_Y + 5.9;
export const AW_SECOND_FLOOR_Y = MAIN_FLOOR_Y + 10.0;
/** D: the stair bay between the west balconies (707 and 706). Its upper landing
 * meets the 1980 plates at X 88.8. Its foot meets the south jambs of 774. */
export const AW_STAIR = { landingX: AW_STEP_X + 1.2, footX: 94.05, minZ: -134.47, maxZ: -132.86 } as const;
/** The floor of the north-west galleries over the Luce Center and its plaster
 * soffit share the same stair opening. Each rectangle is x0, z0, x1, z1. */
export const AW_UPPER_PLATES = [
  [AW_STAIR.landingX, AW_WEST_Z_NORTH + 1.2, AW_NORTH_X - 1.2, AW_STAIR.minZ],
  // Set the slab edge just behind the plaster on the wall above the stairs.
  [AW_STAIR.footX + 0.04, AW_STAIR.minZ, AW_NORTH_X - 1.2, AW_STAIR.maxZ],
  [AW_STAIR.landingX, AW_STAIR.maxZ, AW_NORTH_X - 1.2, AW1924.minZ],
] as const;
