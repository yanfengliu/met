/**
 * The front steps' numbers alone, for the steps themselves (./steps.ts) and for the finish that draws their joints and wear (../finish-weather.ts):
 * a stepped platform that descends on three sides in three flights split by two landings (interior.md, How the front steps reach the main floor).
 */
import { LANDING_Y, STEP_RISER_COUNT, STEPS_BOTTOM_Z, STEPS_HALF_WIDTH, STEPS_TOP_Z } from '../frame.js';
import { walkWestY } from './ground.js';

/** Risers per flight, top to bottom (counted in Schneider 2019: about 7, 7 and 8). */
export const FLIGHTS: readonly number[] = [7, 7, 8];
/** Depth of each of the two intermediate landings (interior.md: about 1.7 m; the map's 1.73). */
export const LANDING_DEPTH = 1.73;
const RUN = STEPS_BOTTOM_Z - STEPS_TOP_Z;
/** The landing's half-width: the ends descend as far as the front does. */
export const LANDING_HALF_WIDTH = STEPS_HALF_WIDTH - RUN;

const STEPS = FLIGHTS.reduce((a, b) => a + b, 0);
if (STEPS !== STEP_RISER_COUNT) throw new Error(`flight.ts: FLIGHTS sum to ${String(STEPS)} risers, not frame.ts STEP_RISER_COUNT (${String(STEP_RISER_COUNT)}); make them agree.`);
/** The steps that are landings, counted from the top. */
export const LANDING_ROWS: readonly number[] = FLIGHTS.slice(0, -1).map((_, k) => FLIGHTS.slice(0, k + 1).reduce((a, b) => a + b, 0));
/** Equal risers from the landing to the sidewalk at the foot on the axis, and equal treads between the landings. */
export const RISER = (LANDING_Y - walkWestY(0, STEPS_BOTTOM_Z)) / STEPS;
export const TREAD_DEPTH = (RUN - LANDING_ROWS.length * LANDING_DEPTH) / (STEPS - 1 - LANDING_ROWS.length);
