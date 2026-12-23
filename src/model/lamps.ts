import { EGYPT_LAMPS } from './egypt/lamps.js';
import { ROOM_LAMPS } from './egypt/tracks.js';

/**
 * The museum's electric light, for the traced light field (scripts/light.ts): the page draws no lamp's light live. Lamps stand at world places in metres; a lamp
 * with `aim` throws its light in a cone of half-angle `angle` (radians) toward that place, any other one all round. Lumens are of the fitting as fixed.
 */
import { HALL_LAMPS } from './hunt/lamps.js';
import { STAIR_LAMPS } from './hunt/stair-lamps.js';
import { DENDUR_LAMPS } from './roche-north/dendur-lamps.js';

export interface Lamp {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** The light's colour, `#rrggbb`. */
  readonly colour: string;
  readonly lumens: number;
  /** The glowing part's radius. */
  readonly radius: number;
  readonly aim?: readonly [number, number, number];
  readonly angle?: number;
}

export const LAMPS: readonly Lamp[] = [
  ...HALL_LAMPS,
  ...STAIR_LAMPS,
  ...DENDUR_LAMPS,
  // The Medieval Hall's.
  { x: 0, y: 15.5, z: -100.475, colour: '#ffe6c4', lumens: 5300, radius: 0.3 },
  ...EGYPT_LAMPS, ...ROOM_LAMPS,
];
