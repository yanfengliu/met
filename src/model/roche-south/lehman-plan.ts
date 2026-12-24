/**
 * Plan and section of the Robert Lehman Wing (1975), in world metres.
 * Plan: the Met floor map (docs/research/interior.md, "The Robert Lehman Wing court and the Vaux facade"; map features shifted by MAP_Z), checked against the
 * 2018 orthophoto (docs/research/exterior-images.md #9). Section: the roofs' heights come from the architects' aerial photograph, whose camera is solved
 * (docs/research/exterior.md section 7), within 0.3 m; the lobby's ceiling, its beam, the glass along the old front and the foot of the ring's ceiling from
 * exterior-images.md #61 and #62 and interior-images.md #30, each with its camera solved on the floor map's lines.
 * Over the court, from outside in: the ring's glass ends on a rim; inside the rim a dark gutter runs round the pyramid's foot, on a roof that spans from the
 * wall round the court to the second wall inside the flights; that roof's underside is the ceiling over the flights and the landings.
 */
import { A_HALF, VAUX_WEST_Z } from '../core/constants.js';
import { GROUND_FLOOR_Y, LEHMAN_PYRAMID_APEX_Y, MAIN_FLOOR_Y } from '../frame.js';
import { LEHMAN_BLOCK, MAP_Z, OUTER_WALL } from './blocks.js';
import { ccw, inset, type P2 } from './poly.js';

/** Court centre: the map's court 963 (0, −147.68) on the world frame. */
export const COURT_X = 0;
export const COURT_Z = -147.685 + MAP_Z;
/** Court octagon: a square turned 45° with clipped corners; flats at ±11.58 from the centre, each 4.30 m long (map gallery 963). */
export const COURT_R = 11.58;
export const COURT_CLIP = 2.15;

/** M: the flat roof over the rooms, slab top; the outer walls' top under their coping, 0.3 m high. */
export const LEHMAN_ROOF_Y = 10.0;
export const LEHMAN_PARAPET_Y = 10.2;
/** M: the foot of the glass over the gallery ring, on a stone curb over the ring's outer wall. */
export const LEHMAN_BAND_LOW_Y = 11.25;
/** M: the rim round the court, level with the two pale terraces over the link. */
export const LEHMAN_EAVE_Y = 17.0;
/** M: the pyramid's foot stands in a gutter this high, 0.9 m under the rim. */
export const PYRAMID_FOOT_Y = 16.1;
export const LEHMAN_APEX_Y = LEHMAN_PYRAMID_APEX_Y;
/** M (#62): the level ceiling over the link. M (#60, #61): the lower one over the landing and the flights, 0.3 m over the big spots under its tracks; and the top of the roof slab over it. */
export const LOBBY_CEILING_Y = 14.42;
export const FLIGHT_CEILING_Y = 13.55;
export const FLIGHT_ROOF_Y = 15.4;
/** Ground-floor slab: top at the court floor, 0.6 m deep; footings 1 m under it. */
export const LEHMAN_SLAB_BOTTOM_Y = GROUND_FLOOR_Y - 0.6;
export const LEHMAN_FOOTING_BOTTOM_Y = LEHMAN_SLAB_BOTTOM_Y - 1.0;
/** Main-floor plate: top at the main floor, 0.6 m deep. */
export const MAIN_SLAB = 0.6;

export const INNER_RING_THICKNESS = 0.7;
export const OUTER_RING_THICKNESS = 0.6;

const c = COURT_CLIP;
const R = COURT_R;
const z0 = COURT_Z;

/** The court octagon, counter-clockwise from the north flat's west end (+X north, +Z east). */
export const COURT_OCTAGON: readonly P2[] = [
  [R, z0 - c],
  [R, z0 + c],
  [c, z0 + R],
  [-c, z0 + R],
  [-R, z0 + c],
  [-R, z0 - c],
  [-c, z0 - R],
  [c, z0 - R],
];

/** M: the pyramid's foot, between the two walls: its corners from the court's centre are (±10.05, ±1.86) and (±1.86, ±10.05). */
const FOOT = [10.05, 1.86] as const;
export const PYRAMID_FOOT: readonly P2[] = COURT_OCTAGON.map(([x, z]): P2 => {
  const long = Math.abs(x) > Math.abs(z - z0);
  return [Math.sign(x) * (long ? FOOT[0] : FOOT[1]), z0 + Math.sign(z - z0) * (long ? FOOT[1] : FOOT[0])];
});

/** The inner ring wall's outer face: the octagon pushed out by the wall. */
const COURT_OCTAGON_OUT: readonly P2[] = inset(COURT_OCTAGON, COURT_OCTAGON.map(() => -INNER_RING_THICKNESS));

/** The Lehman block as a counter-clockwise outline, and the index of its edge on the 1880 front (no wall there). */
export const LEHMAN_OUTLINE: readonly P2[] = ccw(LEHMAN_BLOCK);
export const FRONT_EDGE = LEHMAN_OUTLINE.findIndex((a, i) => {
  const b = LEHMAN_OUTLINE[(i + 1) % LEHMAN_OUTLINE.length] ?? a;
  return Math.abs(a[1] + 138.3) < 1e-6 && Math.abs(b[1] + 138.3) < 1e-6;
});

/** Inner faces of the outer walls; the edge on the 1880 front stays on its line. */
export const LEHMAN_INNER: readonly P2[] = inset(
  LEHMAN_OUTLINE,
  LEHMAN_OUTLINE.map((_, i) => (i === FRONT_EDGE ? 0 : OUTER_WALL)),
);

/**
 * The old front stands 1.95 m back from the wings on either side of it (../core/constants.ts, VAUX_WEST_Z), so the lobby's floors run on into the recess, between
 * two linings on the wings' ends.
 */
export const RECESS = { half: A_HALF, lining: 0.1, z0: LEHMAN_OUTLINE[FRONT_EDGE]?.[1] ?? 0, z1: VAUX_WEST_Z } as const;
const recess: readonly P2[] = [[RECESS.half, RECESS.z0], [RECESS.half, RECESS.z1], [-RECESS.half, RECESS.z1], [-RECESS.half, RECESS.z0]];
/** An outline whose edge on the old front's line is `LEHMAN_INNER`'s, with the recess added there. */
export const withRecess = (outline: readonly P2[]): P2[] => {
  const at = outline.findIndex((a, i) => {
    const b = outline[(i + 1) % outline.length] ?? a;
    return Math.abs(a[1] - RECESS.z0) < 1e-6 && Math.abs(b[1] - RECESS.z0) < 1e-6;
  });
  if (at < 0) throw new Error('lehman-plan.ts: no edge on the old front’s line.');
  const from = outline[at] ?? [0, 0];
  return [...outline.slice(0, at + 1), ...(from[0] > 0 ? recess : [...recess].reverse()), ...outline.slice(at + 1)];
};
/** The floors' outline. */
export const LEHMAN_FLOOR: readonly P2[] = withRecess(LEHMAN_INNER);

/**
 * The middle of the ring's outer wall (map: the walls between galleries 961/962 and the period rooms, and the corridors at X ±18.6), from its north end round
 * the west to its south end.
 */
const OUTER_DIAGONAL = 170.42 - MAP_Z; // X − Z on the north-west outer ring wall (map (17.6, −152.82) to (3.65, −166.77))
const RING_SIDE_X = 18.62;
const RING_EAST_Z = -144.0 + MAP_Z;
const RING_WEST_Z = -166.77 + MAP_Z;
const RING_LINE: readonly P2[] = [
  [RING_SIDE_X, RING_EAST_Z],
  [RING_SIDE_X, RING_SIDE_X - OUTER_DIAGONAL],
  [OUTER_DIAGONAL + RING_WEST_Z, RING_WEST_Z],
  [-(OUTER_DIAGONAL + RING_WEST_Z), RING_WEST_Z],
  [-RING_SIDE_X, RING_SIDE_X - OUTER_DIAGONAL],
  [-RING_SIDE_X, RING_EAST_Z],
];
/** RING_LINE moved `out` of the ring; its two east ends stay on their line. */
export function ringMoved(out: number): P2[] {
  return inset([...RING_LINE].reverse(), RING_LINE.map((_, i) => (i === RING_LINE.length - 1 ? 0 : -out))).reverse();
}
/** M: the foot of the ring's glass, 19.35 m either side of the axis. */
export const BAND_LOW: readonly P2[] = ringMoved(0.73);

/** The glazed ring's high edge on the rim's outer face, matching BAND_LOW point for point. */
export const BAND_HIGH: readonly P2[] = [
  COURT_OCTAGON_OUT[1] ?? [0, 0],
  COURT_OCTAGON_OUT[0] ?? [0, 0],
  COURT_OCTAGON_OUT[7] ?? [0, 0],
  COURT_OCTAGON_OUT[6] ?? [0, 0],
  COURT_OCTAGON_OUT[5] ?? [0, 0],
  COURT_OCTAGON_OUT[4] ?? [0, 0],
];
/** The high edge sits this far under the rim. */
export const BAND_HIGH_Y = LEHMAN_EAVE_Y - 0.2;

/** M (#62, the aerial photograph): the glass along the old front, a lean-to from a curb on the terraces' edge up to the front's cornice, (Z, Y) at its foot and at its head. */
export const LEAN_FOOT = [-139.8, 17.28] as const;
export const LEAN_HEAD = [-136.8, 17.93] as const;

/** Its height over a place along Z. */
export const leanY = (z: number): number => LEAN_FOOT[1] + ((z - LEAN_FOOT[0]) * (LEAN_HEAD[1] - LEAN_FOOT[1])) / (LEAN_HEAD[0] - LEAN_FOOT[0]);
/** M (the aerial photograph): the outer corner of a terrace, over the corner of the link's walls, where the triangle of glass falls away to the ring's end; north, and south its mirror image. */
export const TERRACE_CORNER: P2 = [15.5, -143.66];

/** The flat roof: inside the outer walls and west of the link, round the opening over the ring and the court. */
export const ROOF_OUTLINE: readonly P2[] = [...LEHMAN_INNER.slice(4, 10), ...ringMoved(OUTER_RING_THICKNESS / 2)];

/** One stair flight: foot on the court floor, top at the main floor, along the court's long side. */
export interface Flight {
  readonly foot: P2;
  readonly top: P2;
}
export const FLIGHT_START = 1.66;
export const FLIGHT_LENGTH = 10.0;
export const FLIGHT_WIDTH = 2.42;
export const FLIGHT_RISERS = 36;
export const FLIGHT_RISER = (MAIN_FLOOR_Y - GROUND_FLOOR_Y) / FLIGHT_RISERS;
export const FLIGHT_TREAD = FLIGHT_LENGTH / FLIGHT_RISERS;

function flight(a: P2, b: P2): Flight {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const length = Math.hypot(dx, dz);
  const ux = dx / length;
  const uz = dz / length;
  // Toward the court centre.
  const nx = -Math.sign(a[0] + b[0]) * Math.SQRT1_2;
  const nz = -Math.sign(a[1] + b[1] - 2 * z0) * Math.SQRT1_2;
  const off = FLIGHT_WIDTH / 2;
  const at = (s: number): P2 => [a[0] + ux * s + nx * off, a[1] + uz * s + nz * off];
  return { foot: at(FLIGHT_START), top: at(FLIGHT_START + FLIGHT_LENGTH) };
}

/** The four flights: from the north and south corners up to the east and west tips (map stairs, Floor G and Floor 1). */
export const FLIGHTS: readonly Flight[] = [
  flight([R, z0 + c], [c, z0 + R]),
  flight([R, z0 - c], [c, z0 - R]),
  flight([-R, z0 + c], [-c, z0 + R]),
  flight([-R, z0 - c], [-c, z0 - R]),
];

/** The main-floor landing at the east tip, relative to the court centre (map corridor at the tip); the west one is it turned 180°. */
export const LANDING: readonly P2[] = [
  [3.32, 10.4],
  [c, R],
  [-c, R],
  [-3.32, 10.4],
  [-1.6, 8.67],
  [1.6, 8.67],
];
