/**
 * The Grand Staircase's electric light, for the light tracer: strips of lamps hidden on the top of its cornice, which light the vault along both sides and at
 * both ends and by it the room (P3: the vault is brightest just over the cornice, and nothing else in the room is as bright), and the same round the cross
 * hall's; and the track lights under the ceilings of the galleries behind the arcades, some washing the outer walls, some shining through the arches onto the
 * shelves (P3 and interior-images.md #83). Lumens are estimates set by the ratios of the photographs' surfaces (docs/research/interior.md, The Grand Staircase).
 */
import type { Lamp } from '../lamps.js';
import { CROSS_HALL_BACK_Z, CROSS_HALL_FRONT_Z, SECOND, STAIR_EAST_Z, STAIR_WEST_Z } from './dims.js';
import { ARCADE, MID_Z, ORDER } from './stair-dims.js';

const WARM = '#fff0d6';
/** The strips: their height, how far they lie from the walls of the room, and the light of each metre and a half of them. */
const STRIP = { y: SECOND + ORDER.top + 0.12, x: ORDER.face + 0.02, end: 0.12, step: 2.05, lumens: 6000 } as const;

const upward = (x: number, z: number, y: number = STRIP.y, lumens: number = STRIP.lumens): Lamp => ({ x, y, z, colour: WARM, lumens, radius: 0.12, aim: [x * 0.9, y + 3, z], angle: 1.4 });

const alongSides = Array.from({ length: 12 }, (_, k) => MID_Z + (k - 5.5) * STRIP.step).flatMap((z) => [upward(-STRIP.x, z), upward(STRIP.x, z)]);
const atEnds = [STAIR_EAST_Z - STRIP.end, STAIR_WEST_Z + STRIP.end].flatMap((z) => [-1.8, 0, 1.8].map((x) => upward(x, z)));
/** The cross hall is lit from its own cornice. */
const beyond = [CROSS_HALL_FRONT_Z - 0.3, CROSS_HALL_BACK_Z + 0.3].flatMap((z) => [-6.6, -2.2, 2.2, 6.6].map((x) => upward(x, z, SECOND + 7.5, 2200)));

/** The galleries' track lights, one pair to an arch. */
const TRACK = '#ffedcf';
const tracks = [-1, 1].flatMap((s) => ARCADE.along.flatMap((along): Lamp[] => {
  const [z, y] = [MID_Z + along, SECOND + 6.55];
  return [
    { x: s * 6.4, y, z, colour: TRACK, lumens: 2600, radius: 0.06, aim: [s * 9.55, SECOND + 3.9, z], angle: 0.75 },
    { x: s * 8.6, y, z, colour: TRACK, lumens: 2400, radius: 0.06, aim: [s * 3.4, SECOND, z], angle: 0.26 },
  ];
}));

export const STAIR_LAMPS: readonly Lamp[] = [...alongSides, ...atEnds, ...beyond, ...tracks];
