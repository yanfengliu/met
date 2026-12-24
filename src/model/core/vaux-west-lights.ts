/**
 * The electric light behind the old west front (vaux-front.ts), as exterior-images.md #60, #61 and #62 show it through the front's openings: in gallery 521
 * two tracks of white spots under a white ceiling, and in the two stair halls (vaux-stairs.ts) a warm yellow light. The lamps are traced with the Lehman
 * Wing's (../roche-south/lehman-lamps.ts), since they shine into its lobby. Lumens and beams are estimates.
 */
import { MAIN_FLOOR_Y } from '../frame.js';
import type { Lamp } from '../lamps.js';
import type { Fit } from '../roche-south/lehman-fit.js';
import { Run } from '../roche-south/lehman-run.js';
import { drawSpot, lampOf, LENS, METAL, spot } from '../roche-south/lehman-spots.js';
import { CEILING_521_Y, WELL } from './vaux-stairs.js';

/** The gallery's light, white, and low beside the day in the lobby: M (#62) through the doorway its far wall has an eighth of the brightness of the old front's pale band. */
const WHITE = '#fffaf3';
const GALLERY_LUMENS = 450;
/** The two tracks along the ceiling: how far under it they hang, their lines and their spots, eight to a track, looking at the walls and the floor. */
const [HANG, REACH] = [0.55, 8.6];
const TRACK_Y = CEILING_521_Y - HANG;
const TRACK_Z = [-133.3, -129.3] as const;
const gallery = TRACK_Z.flatMap((z, k) => Array.from({ length: 8 }, (_, i) => {
  const x = REACH * ((2 * i + 1) / 8 - 1) + 0.35 * Math.sin(3.7 * i + k);
  return spot([x, TRACK_Y - 0.12, z], [x + 1.2 * Math.sin(2.1 * i + k), MAIN_FLOOR_Y + 1.5, i % 2 === 0 ? -127.4 : z + (k === 0 ? 2.4 : -2.4)], GALLERY_LUMENS, 0.55, TRACK_Y, WHITE);
}));

/** Lights under the stairs' landing, under the passage over it and over the upper flight, golden in #61 and as bright as the daylit stone round the windows in #60. */
const YELLOW = '#ffd561';
const HALL: readonly (readonly [x: number, y: number, z: number, lumens: number])[] = [
  [10.2, 7.27, -134.2, 11500], [12.6, 7.27, -134.2, 11500], [11.4, CEILING_521_Y - 0.02, -134.2, 19000], [12.3, WELL.y - 0.02, -131.7, 13000],
];
const halls = [-1, 1].flatMap((side) => HALL.map(([x, y, z, lumens]): Lamp => ({ x: side * x, y: y - 0.06, z, colour: YELLOW, lumens, radius: 0.09 })));

export const WEST_LAMPS: readonly Lamp[] = [...gallery.map(lampOf), ...halls];

export function drawWestLights(fit: Fit): void {
  for (const s of gallery) drawSpot(fit, s);
  for (const z of TRACK_Z) {
    const track = new Run([REACH, z], [-REACH, z]);
    fit.box(track, 0, track.length, TRACK_Y, TRACK_Y + 0.04, -0.018, 0.018, METAL);
    for (const k of [0.02, 0.34, 0.66, 0.98]) fit.box(track, track.length * k - 0.008, track.length * k + 0.008, TRACK_Y + 0.04, CEILING_521_Y, -0.008, 0.008, METAL);
  }
  for (const { x, y, z } of halls) {
    const line = new Run([x + 0.09, z], [x - 0.09, z]);
    fit.box(line, 0, line.length, y + 0.02, y + 0.06, -0.09, 0.09, LENS);
  }
}
