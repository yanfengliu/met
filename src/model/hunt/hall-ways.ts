/**
 * The three ways out of the Great Hall at each of its ends, and the mouldings of the painted walls that they stand in: square terracotta piers between the
 * ways, a band round them and into the reveals, on which the tan wall and its soffits rest, and a cornice with dentils under the ceiling. Widths, mouldings and
 * paints are read in interior-images.md #157, taken from the floor straight before the south end; the heights, which its steep view leaves loose, in P1 and P2.
 *
 * Everything is drawn in a wall's own frame, as in ./hall-linings.ts: x to the right as one faces it from the hall, y from the main floor, z = 0 the shell's face and
 * +z into the hall.
 */
import { ProfilePen, type MeshBuilder, type V3 } from '../lib/index.js';
import { END_WAYS, HALL_END_WALL_X, HALL_X, SECOND, SLAB, MAIN } from './dims.js';

const { at: MIDDLES, half: HALF, head: HEAD, lining: LINING } = END_WAYS;
/** The painted faces stand this far off the shell, and as far off the lines that the mouldings follow. */
const FACE = 0.02;
const DEEP = HALL_END_WALL_X - HALL_X;
const CEILING = SECOND - SLAB - MAIN;

/** Paint and stone, as reflectances: terracotta and tan in the ratio that three photographs give them in the same light, the hall's limestone being the measure. */
export const PAINT = { terracotta: '#b27655', tan: '#c4a686', slate: '#4d3b37', stone: '#cbc0a9' } as const;

/** The band, by its foot and its top, which is the height of the ways: a plain fascia, a bead, and a hollow under a fillet. Every projection is from the shell. */
export const BAND_AT = { foot: 5.03, top: HEAD } as const;
export const BAND = new ProfilePen(0, BAND_AT.foot).to(0.045, BAND_AT.foot).to(0.045, BAND_AT.foot + 0.175).to(0.058, BAND_AT.foot + 0.18).to(0.058, BAND_AT.foot + 0.215).cyma(0.038, 0.095, 'reversa', 3)
  .to(0.112, BAND_AT.foot + 0.318).to(0.112, HEAD - 0.006).to(0.1, HEAD).to(0, HEAD).close();

/** The cornice's row of dentils, by its foot and its top over the floor, their pitch and their width: those of the balustrade over it. They are a matter of paint (./hall-finish.ts). */
export const DENTIL_ROW = { foot: 6.005, top: 6.13, pitch: 0.0843, wide: 0.063 } as const;
export const CROWN = new ProfilePen(0, 5.885).to(0.04, 5.885).to(0.04, 5.95).cyma(0.035, 0.045, 'reversa', 2).to(0.105, 5.998).to(0.105, DENTIL_ROW.top + 0.006).to(0.2, DENTIL_ROW.top + 0.014)
  .to(0.2, 6.235).to(0.212, 6.24).cyma(0.075, 0.115, 'recta', 3).to(0.295, 6.36).to(0.295, CEILING + 0.01).to(0, CEILING + 0.01).close();

/** A dark slate foot under the paint. */
export const BASE = new ProfilePen(0, 0).to(0.045, 0).to(0.045, 0.212).to(0.036, 0.225).to(0, 0.225).close();

/** The ways as openings in the wall from the floor up: middle, width and height. */
export const WAYS = MIDDLES.map((x) => ({ x, w: 2 * HALF, h: HEAD }));

/** The lines that a moulding follows along an end wall from `x0` to `x1`: along the wall and round each pier, into every way as far as the rooms behind. */
export function roundTheWays(x0: number, x1: number): V3[][] {
  const edges = MIDDLES.flatMap((m) => [m - HALF - FACE, m + HALF + FACE]);
  const inward = (x: number): V3[] => [[x, 0, 0], [x, 0, -DEEP]];
  const outward = (x: number): V3[] => [[x, 0, -DEEP], [x, 0, 0]];
  const runs: V3[][] = [[[x0, 0, 0], ...inward(edges[0] ?? 0)]];
  for (let k = 1; k + 1 < edges.length; k += 2) runs.push([...outward(edges[k] ?? 0), ...inward(edges[k + 1] ?? 0)]);
  runs.push([...outward(edges.at(-1) ?? 0), [x1, 0, 0]]);
  return runs;
}

/** The ways' sides, in the walls' own terracotta. */
export function revealsInto(b: MeshBuilder): void {
  for (const m of MIDDLES) {
    b.box([m - HALF - LINING, 0, -DEEP], [m - HALF, HEAD, FACE], ['-x']);
    b.box([m + HALF, 0, -DEEP], [m + HALF + LINING, HEAD, FACE], ['+x']);
  }
}

/** The undersides of the wall over them, from the tan skin's back to the rooms behind. */
export function soffitsInto(b: MeshBuilder): void {
  for (const m of MIDDLES) b.box([m - HALF - LINING, HEAD, -DEEP], [m + HALF + LINING, HEAD + LINING - 0.002, 0.002], ['-x', '+x', '+z']);
}
