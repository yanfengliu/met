/**
 * The Lehman Wing's gallery ring and the two concentric walls round its court, as three sources read together show them.
 *
 * interior-images.md #30 (2011, from the south flat along the south-west side), solved on 28 lines in the octagon's five directions to 3.2 px and scaled on
 * four recorded canvases (eye 1.52 m over the main floor): the outer wall is a stone base to 0.24 m, a dark line to 0.31 m, cream cloth to 4.97 m and a band
 * of stained stone to 5.76 m, with the ceiling resting on it. Flat boards about 0.47 m apart rise from there toward the court at about the glass's slope.
 * The wall between ring and court is about 0.43 m thick with square ends, open the whole width of its flats, with one opening a long side, 3.3 to 9.25 m
 * from its corner, over an ivy-topped sill at 0.86 m. The flights run between that wall and a second one inside it: its south end is the free-standing pier
 * at the picture's middle, its north-west part the coursed wall at the right, and a beam with five spots joins the two over the landing, its underside at
 * 8.9 m. The border of pale stone is 0.84 m wide along the wall and 1.47 m deep before a flat; the rest of the floor is grey-green carpet.
 * The floor map (Floor G and Floor 1, stairs and walls) has the same two walls: the flights' inner lines run 2.44 m inside the court's octagon and stop
 * 1.6 m each side of the axes, and no door pierces the long sides, inner or outer.
 * Photo P9 looks up inside the second wall: one unbroken band on all eight sides carries the visible edge of the glass, its openings' heads at one level.
 * If that wall were the outer octagon, the band would be 4.4 m deep and #30's beam would hang in the openings; on the inner one it is 3.3 m deep and ends
 * at the beam's underside, 13.0 m, with its top at 16.3 m, the height lehman-plan.ts gives the pyramid's eave. So the inner wall is built up to the
 * eave's level and the pyramid stays on the outer octagon, where the orthophoto has it (exterior-images.md #9).
 * Left as it was: #30 puts the court floor 4.1 m under the main floor, the storey heights 6.45 m; the storeys are the building's (frame.ts).
 */
import { GROUND_FLOOR_Y, MAIN_FLOOR_Y } from '../frame.js';
import { BAND_LOW, COURT_CLIP, COURT_OCTAGON, COURT_R, COURT_X, COURT_Z, LEHMAN_EAVE_Y, LEHMAN_INNER, OUTER_RING_THICKNESS, STRIP_WEST_Z } from './lehman-plan.js';
import { Run } from './lehman-run.js';
import { inset, type P2 } from './poly.js';

const G = GROUND_FLOOR_Y;
const M = MAIN_FLOOR_Y;

/** Heights of the picture wall over the main floor (#30). */
export const BASE_Y = M + 0.24;
export const LINE_Y = M + 0.31;
export const CLOTH_Y = M + 4.97;
export const CEILING_Y = M + 5.76;

/** The wall between the ring and the court. It stands 12 mm proud of the floor slab's edge, which lies on the octagon. */
export const RING_WALL = 0.45;
export const PROUD = 0.012;
export const SILL_Y = M + 0.86;
/** Heads of the openings: under #30's beam, and on the east sides just under the flat roof's slab. */
export const HEAD_Y = 13.0;
export const EAST_HEAD_Y = 11.1;
/** The wall widens to the pyramid's kerb over the shades, out of sight from the ring; on the east sides it does so at the flat roof. */
export const KERB_Y = 14.6;
export const EAST_KERB_Y = 11.3;
/** The one opening of a long side, from its corner by a north or south flat. */
export const OPENING: readonly [number, number] = [3.3, 9.25];
/** The door from the ground floor's galleries onto the court floor, in the north and south flats (map: 3.24 m). */
export const COURT_DOOR = { width: 3.24, height: 3.2 } as const;

/** The court octagon's sides in order, fronts toward the court: north flat, north-east, east flat, south-east, south flat, south-west, west flat, north-west. */
export const COURT_SIDES: readonly Run[] = COURT_OCTAGON.map((a, i) => new Run(a, COURT_OCTAGON[(i + 1) % COURT_OCTAGON.length] ?? a));

/** The wall inside the flights: |x| + |z| from the court's centre on its court face, its thickness, and where it stops by the axes. */
export const STAIR_WALL = { reach: 9.66, thickness: 0.44, tip: 1.62, corner: 1.65, solid: 1.6 } as const;
const tip = STAIR_WALL.reach - STAIR_WALL.tip;
const corner = STAIR_WALL.reach - STAIR_WALL.corner;
const w = (x: number, z: number): P2 => [COURT_X + x, COURT_Z + z];
/** The four lengths of that wall, fronts toward the court: north-east, south-east, south-west, north-west. */
export const STAIR_WALLS: readonly Run[] = [
  new Run(w(corner, STAIR_WALL.corner), w(STAIR_WALL.tip, tip)),
  new Run(w(-STAIR_WALL.tip, tip), w(-corner, STAIR_WALL.corner)),
  new Run(w(-corner, -STAIR_WALL.corner), w(-STAIR_WALL.tip, -tip)),
  new Run(w(STAIR_WALL.tip, -tip), w(corner, -STAIR_WALL.corner)),
];
/** The beams that join them over the four gaps, from court face to stair face, fronts toward the court: north, east, south, west. */
export const STAIR_BEAMS: readonly Run[] = STAIR_WALLS.map((run, i) => new Run(STAIR_WALLS[(i + 3) % 4]?.b ?? run.a, run.a));
export const BEAM_DEPTH = STAIR_WALL.thickness * Math.SQRT2;

/** The ring's outer wall: inner faces from its north-east end round the west to its south-east end, fronts toward the court. */
const half = OUTER_RING_THICKNESS / 2;
/** BAND_LOW closed across its open east side, which stays where it is while the walls' lines move in to their faces. */
export const RING_OUTER: readonly P2[] = inset([...BAND_LOW].reverse(), BAND_LOW.map((_, i) => (i === BAND_LOW.length - 1 ? 0 : half))).reverse();
/** Its sides: north, north-west, west, south-west, south, each running so that its front looks into the ring. */
export const RING_SIDES = Object.freeze({
  north: new Run(RING_OUTER[1] ?? [0, 0], RING_OUTER[0] ?? [0, 0]),
  northwest: new Run(RING_OUTER[2] ?? [0, 0], RING_OUTER[1] ?? [0, 0]),
  west: new Run(RING_OUTER[3] ?? [0, 0], RING_OUTER[2] ?? [0, 0]),
  southwest: new Run(RING_OUTER[4] ?? [0, 0], RING_OUTER[3] ?? [0, 0]),
  south: new Run(RING_OUTER[5] ?? [0, 0], RING_OUTER[4] ?? [0, 0]),
});

/** The ring's ceiling runs between these two lines, corner for corner: over the picture wall, and at the wall round the court. */
export const CEILING_LOW: readonly P2[] = RING_OUTER;
const ringFace = inset(COURT_OCTAGON, COURT_OCTAGON.map(() => -RING_WALL));
export const CEILING_HIGH: readonly P2[] = [1, 0, 7, 6, 5, 4].map((i) => ringFace[i] ?? [0, 0]);
/** It rises with the glass over it, whose slope over the long sides is 0.81. */
export const CEILING_HIGH_Y = 14.42;
/** Boards: how many a side, and how much of the ceiling's depth each takes (0.16 m in plan of 0.47, #30). */
export const BOARDS = 12;
export const BOARD_SHARE = 0.34;
/** The shades' cloth hangs this far over the boards. */
export const SHADE_LIFT = 0.42;

/** The passages from the ring to the corridors on the north and south (map: 4.3 m), and to gallery 955 (map: 3.14 m). E: their height. */
export const PASSAGE = { side: [-153.13, -148.83] as readonly [number, number], west: 3.14, height: 3.4 } as const;

/** The floor's border of pale stone: from the court's walls out to the carpet. */
const BORDER = 0.84;
const BORDER_FLAT = 1.47;
const wide = inset(COURT_OCTAGON, COURT_OCTAGON.map((_, i) => -(i === 0 || i === 4 ? BORDER_FLAT : RING_WALL + BORDER)));
/** Where the border's long east sides meet the skylight strip's edge, either side of the axis. */
const eastEnd = (i: number): P2 => {
  const [a, b] = [wide[i] ?? [0, 0], wide[(i + 1) % 8] ?? [0, 0]];
  return [a[0] + ((b[0] - a[0]) * (STRIP_WEST_Z - a[1])) / (b[1] - a[1]), STRIP_WEST_Z];
};
const inner = (i: number): P2 => LEHMAN_INNER[i] ?? [0, 0];
/** Carpet's edge toward the court, from the south-east end round the west to the north-east end. */
const carpetEdge: readonly P2[] = [eastEnd(3), ...[4, 5, 6, 7, 0, 1].map((i): P2 => wide[i] ?? [0, 0]), eastEnd(1)];
/** On the link's slanted wall at the ring wall's face, where the carpet turns from one to the other. */
const turn = (i: number, x: number): P2 => {
  const [a, b] = [inner(i), inner(i + 1)];
  return [x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])];
};
export const CARPET: readonly P2[] = [
  ...carpetEdge,
  [inner(11)[0], STRIP_WEST_Z],
  inner(11),
  turn(10, RING_OUTER[0]?.[0] ?? 0),
  ...RING_OUTER.slice(1, 5),
  turn(2, RING_OUTER[5]?.[0] ?? 0),
  inner(2),
  [inner(2)[0], STRIP_WEST_Z],
];
/** The stone floor: the border, the two landings and the strip under the skylight along the 1880 front. */
export const BORDER_OUTLINE: readonly P2[] = [...carpetEdge, [inner(11)[0], STRIP_WEST_Z], inner(12), inner(13), inner(0), inner(1), [inner(2)[0], STRIP_WEST_Z]];
const R = COURT_R;
const c = COURT_CLIP;
export const COURT_VOID: readonly P2[] = [
  w(R, -c), w(R, c), w(3.32, R + c - 3.32), w(1.6, 8.67), w(-1.6, 8.67), w(-3.32, R + c - 3.32),
  w(-R, c), w(-R, -c), w(-3.32, 3.32 - R - c), w(-1.6, -8.67), w(1.6, -8.67), w(3.32, 3.32 - R - c),
];
/** Fronts of the two landings over the court, facing it: east, west. */
export const LANDING_FRONTS: readonly Run[] = [new Run(w(1.6, 8.67), w(-1.6, 8.67)), new Run(w(-1.6, -8.67), w(1.6, -8.67))];

/** The rail at an open edge (#30): its top over the floor. */
export const RAIL_H = 0.87;

export const RING_TOP_Y = LEHMAN_EAVE_Y;
export const COURT_FLOOR_Y = G + 0.04;
