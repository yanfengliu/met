/**
 * The electric light of the Lehman Wing's lobby (lehman-lobby.ts), read in exterior-images.md #60, #61 and #62: small spots in a row under the beam at the
 * landing, others at the edge of the ceiling that look at the old front, and dark tracks over the two eastern flights with a few large spots, put out by day.
 * Lumens and beams are estimates. What shines behind the old front is ../core/vaux-west-lights.ts's.
 */
import { MAIN_FLOOR_Y } from '../frame.js';
import type { Lamp } from '../lamps.js';
import type { Fit } from './lehman-fit.js';
import { skin } from './lehman-finish.js';
import { COURT_CLIP, COURT_R, COURT_Z, FLIGHT_CEILING_Y, LEAN_FOOT, LOBBY_CEILING_Y, RECESS } from './lehman-plan.js';
import { COURT_SIDES, EAST_END, HEAD_Y, STAIR_BEAMS } from './lehman-ring-plan.js';
import { drawSpot, lampOf, METAL, RING, spot, type Spot } from './lehman-spots.js';

const M = MAIN_FLOOR_Y;

/** M (#60): the row under the beam over the landing's court side, X; it lights the landing. */
const ROW_X = [1.57, 1.35, 1.1, 0.78, 0.53, 0.34, 0.12, -0.14, -0.42, -0.58, -0.77, -1.28, -1.5] as const;
const rowZ = (STAIR_BEAMS[1]?.a[1] ?? 0) + 0.3;
const row = ROW_X.map((x) => spot([x, HEAD_Y - 0.1, rowZ], [1.7 * x, M, rowZ + 2.1], 420, 0.5, HEAD_Y, RING));

/** M (#60): groups at the ceiling's edge over the side openings, X; their dark backs stand before the cornice, so they look at the old front. */
const EDGE_X = [10.99, 10.78, 10.37, 10.05, 9.81, -7.1, -7.4, -8.3, -8.8, -9.5] as const;
const edge = EDGE_X.map((x, i) => spot([x, LOBBY_CEILING_Y - 0.2, LEAN_FOOT[0] - 0.08], [x + 1.6 * Math.sin(2.4 * i), M + 5.2, RECESS.z1], 1100, 0.3, LOBBY_CEILING_Y, RING));

/** Every spot that is lit in the lobby. */
const LIT: readonly Spot[] = [...row, ...edge];
export const LOBBY_LAMPS: readonly Lamp[] = LIT.map(lampOf);

/** A large round spot that is out: its pale reflector shows. */
const OUT = skin('paint', '#94938f');
/** M (#60, #61): the tracks over the flights lie this far out from the wall round the court. The spots hang on the farther one, at these |X|, a little under the ceiling. */
const FLIGHT_TRACKS = [0.85, 1.5] as const;
const BIG_X = [7.74, 7.37, 6.17, 4.56, 4.11] as const;
const BIG_UNDER = 0.29;

export function drawLobbyLights(fit: Fit): void {
  for (const s of LIT) drawSpot(fit, s);
  for (const i of [1, 3]) {
    const wall = COURT_SIDES[i];
    if (!wall) continue;
    const [s0, s1] = i === 1 ? [0.5, wall.length - EAST_END - 0.3] : [EAST_END + 0.3, wall.length - 0.5];
    for (const d of FLIGHT_TRACKS) fit.box(wall, s0, s1, FLIGHT_CEILING_Y - 0.05, FLIGHT_CEILING_Y, d - 0.025, d + 0.025, METAL);
    // Turned to the court's far walls: #60, taken from there, looks into most of them.
    BIG_X.forEach((far, k) => {
      const x = i === 1 ? far : -far;
      const z = COURT_Z + COURT_R + COURT_CLIP - FLIGHT_TRACKS[1] * Math.SQRT2 - far;
      const { s } = wall.locate([x, z]);
      drawSpot(fit, { x, y: FLIGHT_CEILING_Y - BIG_UNDER, z, aim: wall.at(s + 1.1 * Math.sin(2.3 * k + i), M + 1.5, 9), hung: FLIGHT_CEILING_Y - 0.05 }, OUT, 2.4, 10);
    });
  }
}
