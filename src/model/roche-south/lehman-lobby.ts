/**
 * The Lehman Wing's lobby, between its court and the old front of 1880 (../core/vaux-front.ts), as exterior-images.md #60, #61 and #62 show it: a level ceiling of
 * plaster 10.3 m over the floor, from the link's walls to an edge 3.45 m before the old brick, where the room goes on up to a roof of glass; a lower one over the
 * landing and the flights; the link's outer walls, hung like the ring's picture wall and of coursed limestone over that; and limestone on the two sides of the recess in which the
 * old front stands. The boarded slope of the ring's ceiling turns round the corner to meet this one (lehman-ring.ts). The glass is in lehman-glass.ts, and what
 * lies over the ceiling in ../roofscape/lehman-roof.ts.
 */
import { MAIN_FLOOR_Y } from '../frame.js';
import { SKIN, skin } from './lehman-finish.js';
import type { Fit, Shade } from './lehman-fit.js';
import { LINK_WALLS, poolsOn } from './lehman-hang.js';
import { COURT_CLIP, COURT_OCTAGON, COURT_X, COURT_Z, FLIGHT_CEILING_Y, FLIGHT_ROOF_Y, LEAN_FOOT, LEHMAN_INNER, leanY, LOBBY_CEILING_Y, PYRAMID_FOOT, PYRAMID_FOOT_Y, RECESS } from './lehman-plan.js';
import { BASE_Y, CEILING_HIGH, CEILING_LOW, CEILING_Y, CLOTH_Y, COURT_SIDES, EAST_END, KERB_Y, LINE_Y, PROUD, RING_TOP_Y, RING_WALL, SHADE_LIFT, STAIR_WALL, TIP_BEAM_Y } from './lehman-ring-plan.js';
import { Run, type Band, type Skin } from './lehman-run.js';
import { inset, type P2 } from './poly.js';

const M = MAIN_FLOOR_Y;
/** The octagon's corners and the link's turn 45°. */
const MITRE = Math.tan(Math.PI / 8);
const LINING = 0.03;
/** Z of the ceiling's edge, and the curb over it on which the glass stands. */
const [EDGE_Z, CURB_Y] = LEAN_FOOT;
/** The buff plaster of the ceiling and of the face over its edge: #61 shows it at about half the limestone's brightness beside it. */
const PLASTER = skin('paint', '#a99f8f');
/** The wings' west walls either side of the recess, lined with limestone. */
const FLANK_Z = RECESS.z0 - 0.05;
/** The glass's bars hang this far under it. */
const UNDER_GLASS = 0.03;

/** The picture wall's rows from the ground up (#30); behind the first board it is in the dark. */
export const PICTURE_WALL: readonly Band[] = [
  { to: M, skin: SKIN.stone },
  { to: BASE_Y, skin: SKIN.band },
  { to: LINE_Y, skin: SKIN.line },
  { to: CLOTH_Y, skin: SKIN.cream },
  { to: CEILING_Y, skin: SKIN.band },
  { to: 100, skin: SKIN.dusk },
];

/** The link's walls: the picture wall's rows, and limestone over them. */
const ROWS: readonly Band[] = [...PICTURE_WALL.slice(1, -1), { to: 100, skin: SKIN.stone }];
const STONE: readonly Band[] = [{ to: 100, skin: SKIN.stone }];

type Way = 1 | -1;
/** A line in plan given on the north side, or its mirror image on the south, with its front toward the axis either way. */
const mirrored = (way: Way, a: P2, b: P2): Run => (way > 0 ? new Run(a, b) : new Run([-b[0], b[1]], [-a[0], a[1]]));

/** The link north and south of the landing: its walls (lehman-hang.ts), the corner they meet in, and which end of the ring lies beside it. */
const LINKS = [
  { way: 1, straight: 'north-straight', slant: 'north-slant', corner: LEHMAN_INNER[11] ?? [0, 0], end: 0 },
  { way: -1, straight: 'south-straight', slant: 'south-slant', corner: LEHMAN_INNER[2] ?? [0, 0], end: 5 },
] as const satisfies readonly { way: Way; straight: keyof typeof LINK_WALLS; slant: keyof typeof LINK_WALLS; corner: P2; end: number }[];
type Link = (typeof LINKS)[number];

/**
 * A lining `depth` thick whose face has this outline along a run, (s, y) counter-clockwise from its front, the first corner seeing every other.
 * Close the ends and back where the lining stands free.
 */
function panel(fit: Fit, run: Run, outline: readonly P2[], depth: number, own: Skin, closed = false): void {
  fit.face(outline.map(([s, y]) => run.at(s, y, 0)), outline.map(([s, y]): P2 => [s, y - M]), own);
  if (closed) {
    const back = outline.slice(0, 1).concat(outline.slice(1).reverse());
    fit.face(back.map(([s, y]) => run.at(s, y, -depth)), back.map(([s, y]): P2 => [s, y - M]), own);
  }
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length] ?? p;
    const upright = Math.abs(q[0] - p[0]) < 1e-6;
    if (upright && !closed) return;
    const place = ([s, y]: P2, d: number): P2 => (upright ? [s + d, y - M] : [s, d]);
    fit.quad(run.at(p[0], p[1], -depth), run.at(q[0], q[1], -depth), run.at(q[0], q[1], 0), run.at(p[0], p[1], 0), own, place(p, depth), place(q, depth), place(q, 0), place(p, 0));
  });
}

/** The link's outer walls, up to the ceiling, and past its edge up to the glass. */
function linkWalls(fit: Fit, { way, straight, slant, corner, end }: Link): void {
  // Round the outer corner between the two walls the linings meet on its bisector.
  const turn = MITRE * LINING;
  const long = LINK_WALLS[straight];
  const along = (z: number): number => long.locate([long.a[0], z]).s;
  const [s0, s1] = way > 0 ? [-turn, along(FLANK_Z)] : [along(FLANK_Z), long.length + turn];
  fit.wall({ run: long, s0, s1, y0: M, y1: LOBBY_CEILING_Y, depth: LINING, front: ROWS, cut: way > 0 ? [MITRE, 0] : [0, MITRE], ends: [null, null], pools: poolsOn(`link/${straight}`) });
  const top = (z: number): P2 => [along(z), leanY(z) - UNDER_GLASS];
  const [left, right] = way > 0 ? [EDGE_Z, FLANK_Z] : [FLANK_Z, EDGE_Z];
  panel(fit, long, [[along(left), LOBBY_CEILING_Y], [along(right), LOBBY_CEILING_Y], top(right), top(left)], LINING, SKIN.stone);

  const run = LINK_WALLS[slant];
  const [a, b] = way > 0 ? [0, run.length + turn] : [-turn, run.length];
  fit.wall({ run, s0: a, s1: b, y0: M, y1: CEILING_Y, depth: LINING, front: ROWS, cut: way > 0 ? [0, MITRE] : [MITRE, 0], ends: [null, null], pools: poolsOn(`link/${slant}`) });
  // Over the rows the wall follows the boards up from the ring's end to the corner, and is dark behind them.
  const [low, high] = [run.locate(CEILING_LOW[end] ?? [0, 0]).s, run.locate(corner).s];
  const boards = (s: number): number => CEILING_Y + ((LOBBY_CEILING_Y - CEILING_Y) * (s - low)) / (high - low);
  const shades = (s: number): number => CEILING_Y + SHADE_LIFT + ((KERB_Y - 0.03 - CEILING_Y - SHADE_LIFT) * (s - low)) / (high - low);
  const tip = way > 0 ? b : a;
  const rise: P2[] = [[low, CEILING_Y], [tip, CEILING_Y], [tip, boards(tip)]];
  const dark: P2[] = [[low, CEILING_Y], [tip, boards(tip)], [tip, shades(tip)], [low, shades(low)]];
  panel(fit, run, way > 0 ? rise : rise.reverse(), LINING, SKIN.stone);
  panel(fit, run, way > 0 ? dark : dark.reverse(), LINING, SKIN.dusk);
}

/** The two sides of the recess: the wing's west wall beside the old front, and its end, floor to glass. */
function flank(fit: Fit, { way, straight }: Link): void {
  const x = Math.abs(LINK_WALLS[straight].a[0]);
  const face = RECESS.half - RECESS.lining;
  fit.wall({ run: mirrored(way, [x, FLANK_Z], [RECESS.half, FLANK_Z]), y0: M, y1: leanY(FLANK_Z) - UNDER_GLASS, depth: RECESS.z0 - FLANK_Z, front: STONE, ends: [null, null] });
  const run = mirrored(way, [face, FLANK_Z], [face, RECESS.z1]);
  const top = (s: number): P2 => [s, leanY(Math.min(-136.85, run.at(s, 0, 0)[2])) - UNDER_GLASS];
  // Galleries 511 and 523 see the back for 0.45 m between the wings' inner wall line and the old brick front.
  panel(fit, run, [[0, M], [run.length, M], top(run.length), top(0)], RECESS.lining, SKIN.stone, true);
}

/** The corners of the wall inside the flights, on their side, and of the wall round the court, on the flights' side, whose east tip the rim along the light cuts off. */
const RIM = 0.35;
const RIM_Z = EDGE_Z - 0.05 - RIM;
const behind = STAIR_WALL.reach + STAIR_WALL.thickness * Math.SQRT2;
const INSIDE: readonly P2[] = ([[behind - STAIR_WALL.corner, STAIR_WALL.corner], [STAIR_WALL.tip, behind - STAIR_WALL.tip]] as const).flatMap(([x, z]): P2[] => [[x, z], [-x, z], [-x, -z], [x, -z]])
  .sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]))
  .map(([x, z]): P2 => [COURT_X + x, COURT_Z + z]);
const court = inset(COURT_OCTAGON, COURT_OCTAGON.map(() => PROUD));
const RIM_X = (court[1]?.[0] ?? 0) + (court[1]?.[1] ?? 0) - RIM_Z;
const OUTSIDE: readonly P2[] = court.map(([x, z]): P2 => (z > COURT_Z + COURT_CLIP + 0.1 ? [Math.sign(x) * RIM_X, RIM_Z] : [x, z]));

/** The two walls round the court and the ceiling between them are as bright as the field has them up to this height, and dimmer over it. */
export const DIM_Y = 10.4;
/**
 * The share of the day that rays traced to those faces find missing in the field, whose steps are too wide for the narrow way over the flights: under the
 * ceiling each wall hides the glass from the other, the outer one on both its faces (way 1), the inner one on its back only (−1); and undersides have half
 * (#60: a tenth of the brightness of the court's own walls).
 */
export const between = (way: 1 | -1): Shade => ([x, y, z], nx, ny, nz) => {
  if (ny < -0.5) return 0.5;
  if (way < 0 && nx * (COURT_X - x) + nz * (COURT_Z - z) > 0) return 0;
  return 0.5 * Math.min(1, Math.max(0, (y - DIM_Y) / (TIP_BEAM_Y - DIM_Y)));
};

/** The ceiling over the link either side, over the landings and the flights, and the solid roof over these with the dark gutter round the pyramid's foot. */
function ceilings(fit: Fit): void {
  for (const { way, corner, end } of LINKS) {
    const high = CEILING_HIGH[end] ?? [0, 0];
    fit.plate([[corner[0], EDGE_Z], corner, high, [way * (Math.abs(high[0]) + high[1] - EDGE_Z), EDGE_Z]], [], LOBBY_CEILING_Y, KERB_Y, PLASTER, PLASTER, PLASTER);
  }
  fit.under(between(1));
  fit.plate(OUTSIDE, [INSIDE], FLIGHT_CEILING_Y, FLIGHT_ROOF_Y, PLASTER, PLASTER, null);
  fit.under(null);
  fit.plate(OUTSIDE, [inset(PYRAMID_FOOT, PYRAMID_FOOT.map(() => 0.12))], FLIGHT_ROOF_Y, PYRAMID_FOOT_Y, SKIN.dusk, SKIN.stone, SKIN.stone);
}

/** Over the landing: the beam between the square ends of the court's walls, the rim on it, and the pale face over the whole ceiling's edge up to the glass. */
function edge(fit: Fit): void {
  const wall = COURT_SIDES[1]?.moved(PROUD);
  if (!wall) return;
  const s = wall.length - EAST_END;
  const [near, far] = [wall.plan(s, 0), wall.plan(s, -RING_WALL - PROUD)];
  const front = EDGE_Z + 0.05;
  const half: readonly P2[] = [[near[0] + ((far[0] - near[0]) * (front - near[1])) / (far[1] - near[1]), front], near, [RIM_X, RIM_Z]];
  fit.under(between(1));
  fit.plate([...half, ...[...half].reverse().map(([x, z]): P2 => [-x, z])], [], TIP_BEAM_Y, KERB_Y, SKIN.stone, SKIN.stone, SKIN.stone);
  fit.under(null);
  fit.wall({ run: new Run([RIM_X, RIM_Z], [-RIM_X, RIM_Z]), y0: KERB_Y, y1: RING_TOP_Y, depth: RIM, front: STONE, cut: [1, 1], ends: [null, null] });
  fit.wall({ run: new Run([LINK_WALLS['south-straight'].a[0], EDGE_Z], [LINK_WALLS['north-straight'].a[0], EDGE_Z]), y0: KERB_Y, y1: CURB_Y - 0.02, depth: 0.05, front: [{ to: 100, skin: PLASTER }], ends: [null, null] });
}

/** Everything of the lobby that the fit-out's one material draws. */
export function lobby(fit: Fit): void {
  for (const link of LINKS) {
    linkWalls(fit, link);
    flank(fit, link);
  }
  ceilings(fit);
  edge(fit);
}
