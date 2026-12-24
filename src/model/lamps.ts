import { MEDIEVAL_HALL_LAMPS } from './core/medieval-lamps.js';
import { EGYPT_LAMPS } from './egypt/lamps.js';
import { ROOM_LAMPS } from './egypt/tracks.js';
import { MEDIEVAL_LAMPS } from './medieval/lamps.js';
import { ARMOR_COURT_LAMPS } from './mmw/armor-lamps.js';

/**
 * The museum's electric light, for the traced light field (scripts/light.ts): the page draws no lamp's light live but where `live` says so. Lamps stand at world places in metres; a lamp
 * with `aim` throws its light in a cone of half-angle `angle` (radians) toward that place, any other one all round. Lumens are of the fitting as fixed.
 */
import { HALL_LAMPS } from './hunt/lamps.js';
import { STAIR_LAMPS } from './hunt/stair-lamps.js';
import { UPLIGHTS } from './hunt/uplights.js';
import { DENDUR_LAMPS } from './roche-north/dendur-lamps.js';
import { BELFER_LAMPS } from './mmw/belfer-plan.js';
import { ROMAN_LAMPS } from './mmw/roman-lamps.js';
import { LEHMAN_LAMPS } from './roche-south/lehman-lamps.js';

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
  /** Its beam fades evenly from the middle to nothing at `angle`; any other keeps its strength nearly to the edge. */
  readonly fades?: true;
  /** The page draws what this lamp gives a surface itself: the light field holds only what that surface sends on. */
  readonly live?: true;
}

export const LAMPS: readonly Lamp[] = [
  ...HALL_LAMPS,
  ...STAIR_LAMPS,
  ...DENDUR_LAMPS,
  ...ARMOR_COURT_LAMPS,
  ...MEDIEVAL_HALL_LAMPS, ...MEDIEVAL_LAMPS,
  ...EGYPT_LAMPS, ...ROOM_LAMPS,
  ...ROMAN_LAMPS, ...BELFER_LAMPS,
  ...UPLIGHTS,
  ...LEHMAN_LAMPS,
];
