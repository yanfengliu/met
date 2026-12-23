/**
 * The track spotlights under the ceiling of the Temple of Dendur's hall, once for the light field (../lamps.ts) and for the fittings (./dendur-ceiling.ts). Where P4
 * and interior-images.md #13, #16 and #38 show a head, one stands here, clipped to the same bar; what each is turned on is read from the bright patches it makes on the
 * stone, or is a choice. Lumens, beams and colour are estimates: heads that throw fourteen metres and still show on the stone by day are strong ones, warm white,
 * seven to fourteen thousand lumens in a cone of 33 degrees. In P4 the south wall's stone stands 1.5 times redder against green, and 1.8 times yellower against blue,
 * than the same stone on the front, which the glass wall lights: most of that wall's light is theirs.
 */
import type { Lamp } from '../lamps.js';
import { DENDUR_CEILING_Y, GATE_X, GATE_Z, TEMPLE_CORNER, TEMPLE_Y } from './plan.js';

/** The strong bars of the ceiling run east and west; these are their places in the temple's own `u`, 1.93 m apart (P4 and #13, flattened by their solved cameras). */
export const CEILING_BARS: readonly number[] = [-11.2, -9.27, -7.33, -5.4, -3.47, -1.65, 0.2, 2.05, 3.95, 5.85, 7.78, 9.7, 11.62, 13.5];
/** The ceiling's north edge, short of the leaning glass. */
export const CEILING_NORTH_X = 145.5;

export interface Spot {
  readonly x: number;
  readonly z: number;
  /** What it is turned on, in world metres. */
  readonly aim: readonly [number, number, number];
  readonly lumens: number;
  /** Half the angle of its beam, radians. */
  readonly angle: number;
}

/** The middle of a head's lens over the floor. */
export const SPOT_Y = DENDUR_CEILING_Y - 0.36;

const barX = (k: number): number => TEMPLE_CORNER.x + (CEILING_BARS[k] ?? 0);
const temple = (u: number, y: number, v: number): readonly [number, number, number] => [TEMPLE_CORNER.x + u, TEMPLE_Y + y, TEMPLE_CORNER.z + v];
const gate = (a: number, y: number, z: number): readonly [number, number, number] => [GATE_X + a, TEMPLE_Y + y, GATE_Z + z];
const spot = (x: number, v: number, aim: readonly [number, number, number], lumens: number, angle = 0.29): Spot => ({ x, z: TEMPLE_CORNER.z + v, aim, lumens, angle });

const NORTH = CEILING_NORTH_X - 0.16;
export const SPOTS: readonly Spot[] = [
  // On the temple's south wall, raking down it from the two bars outside it.
  spot(barX(3), -12.9, temple(0.2, 1.4, -9.6), 13500),
  spot(barX(3), -12.2, temple(0.2, 1.6, -7.6), 13500),
  spot(barX(4), -11.6, temple(0.2, 1.5, -5.6), 13500),
  spot(barX(4), -11.1, temple(0.2, 2.9, -8.4), 11000),
  spot(barX(4), -9.0, temple(0.2, 1.6, -3.6), 13500),
  spot(barX(4), -8.5, temple(0.2, 1.5, -1.6), 13000),
  // On its front, from the bars toward the gate and the glass.
  spot(barX(4), 2.6, temple(1.2, 2.1, 0), 11000),
  spot(barX(4), 3.2, temple(3.2, 2.6, 0), 11000),
  spot(NORTH, 2.7, temple(5.6, 2.1, 0), 11000),
  spot(NORTH, -0.1, temple(4.0, 3.6, 0), 10000),
  // On its north wall.
  spot(NORTH, -3.8, temple(6.2, 1.8, -1.6), 10500),
  spot(NORTH, -5.2, temple(6.2, 1.8, -4.2), 10500),
  spot(NORTH, -5.8, temple(6.2, 2.4, -6.4), 10000),
  spot(NORTH, -7.5, temple(6.2, 1.4, -8.4), 10000),
  spot(NORTH, -8.2, temple(6.4, 0.4, -11.0), 8000),
  spot(NORTH, -9.2, temple(6.8, -0.2, -13.2), 8000),
  spot(NORTH, -10.0, temple(3.4, 4.0, -9.0), 8000),
  // On the gate's front, and through its passage.
  spot(barX(4), 14.6, gate(-1.3, 1.6, 1.75), 11000),
  spot(barX(4), 15.2, gate(-0.9, 4.4, 1.6), 11000),
  spot(barX(3), 11.0, gate(-1.8, 2.2, 0.2), 10500),
  spot(barX(3), 11.6, gate(-1.8, 3.8, -0.6), 10500),
  spot(NORTH, 15.0, gate(1.3, 1.8, 1.75), 11000),
  spot(NORTH, 15.8, gate(0.8, 5.2, 1.5), 10500),
  spot(NORTH, 9.6, gate(1.8, 2.6, 0), 10000),
  // Toward the terrace, the pool's corner and the sphinx.
  spot(barX(1), 6.5, [120.6, TEMPLE_Y, TEMPLE_CORNER.z + 3.4], 8000),
  spot(barX(1), 22.4, [122.8, 5.1, -52.6], 7500),
];

const COLOUR = '#ffd4b2';

/**
 * The lamp in each of the temple's two rooms, in its own frame (./dendur-frame.ts): all that lights them. Their walls show through the door warm and a seventh to a third
 * as bright as the columns before it (interior-images.md #14, #39 and #41), lit from the upper left (DT563). They are no lamps of the light field, whose probes stand
 * 2.2 m apart here and cannot hold them: the stones' shader reckons them, in the field's units (./dendur-surface.ts). Where they hang and how strong they are is estimated.
 */
export const ROOM_LAMPS = { colour: '#ffbe84', candela: 3500, near: { at: [2.1, 3.4, -5.1], aim: [3.3, 2.5, -7.5] }, far: { at: [2, 3.3, -8.1], aim: [3.2, 2, -10] } } as const;

/** The same heads as lamps of the light field, each lit just before its lens. */
export const DENDUR_LAMPS: readonly Lamp[] = SPOTS.map(({ x, z, aim, lumens, angle }) => {
  const way = [aim[0] - x, aim[1] - SPOT_Y, aim[2] - z] as const;
  const far = Math.hypot(...way);
  return { x: x + (0.13 * way[0]) / far, y: SPOT_Y + (0.13 * way[1]) / far, z: z + (0.13 * way[2]) / far, colour: COLOUR, lumens, radius: 0.05, aim, angle };
});
