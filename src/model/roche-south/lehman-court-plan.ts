/**
 * What stands on the floor of the Lehman court, in plan. The floor map draws a square water feature 3.3 m across at the court's centre (X −1.7 to 1.6,
 * world Z −152.44 to −149.14); the Pazzi fountain (198997), which the records put in this court, stands on it. interior-images.md #30 shows potted trees
 * and plants on the floor by the rail of the south flat; the other three corners are planted alike, a choice. Three modern sculptures of the records stand
 * round the fountain, clear of the ways from the doors to the flights: their places are a choice.
 */
import { GROUND_FLOOR_Y } from '../frame.js';
import { COURT_X, COURT_Z } from './lehman-plan.js';
import type { P2 } from './poly.js';

export const COURT_PAVING_Y = GROUND_FLOOR_Y + 0.04;
export const FOUNTAIN_AT: P2 = [-0.05, -150.79];
/** The square's side, its height, and the block the fountain stands on. */
export const FOUNTAIN_SQUARE = { side: 3.3, high: 0.16, block: 1.24, top: 0.42 } as const;
export const FOUNTAIN_BASE_Y = COURT_PAVING_Y + FOUNTAIN_SQUARE.top;

/** The three sculptures: record, place, and the way each faces: two seated bronzes on the south side look to the north door, a steel figure under the east landing looks west. */
export const FIGURES_AT: readonly (readonly [id: number, x: number, z: number, facing: number])[] = [
  [830453, COURT_X - 3.7, COURT_Z - 3.3, Math.PI / 2],
  [830456, COURT_X - 3.7, COURT_Z + 3.3, Math.PI / 2],
  [912963, COURT_X, COURT_Z + 5.1, Math.PI],
];

/** Potted trees either side of the ways in from the north and south doors, each with a low plant beside it, their leaves clear of the wall inside the flights. */
export const TREES_AT: readonly P2[] = [
  [COURT_X - 6.2, COURT_Z - 2.3], [COURT_X - 6.2, COURT_Z + 2.3], [COURT_X + 6.2, COURT_Z - 2.3], [COURT_X + 6.2, COURT_Z + 2.3],
];
