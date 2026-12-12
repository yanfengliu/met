/** Architectural levels of each map floor. A slab's finish can differ from its nominal level by up to 5 cm.
 * Probe near these levels only. A ray from above the top storey can land on the Morgan wing's roof or the floor above the Asian galleries. */
import { GROUND_FLOOR_Y, MAIN_FLOOR_Y, SECOND_FLOOR_Y } from '../frame.js';
import { LEVEL_1M_SOUTH, LEVEL_2_FRONT } from '../mmw/dims.js';
import { PERIOD_ROOMS_SECOND_Y } from '../roche-north/american-1924.js';
import { AW_MEZZANINE_Y, AW_SECOND_FLOOR_Y } from '../roche-north/plan.js';
import { ROCHE_SECOND_FLOOR_Y } from '../roche-south/blocks.js';
import { WALLACE_MEZZANINE_Y } from '../roche-south/wallace-plan.js';
import type { MapFloorId } from './types.js';

export const LEVELS: Readonly<Record<MapFloorId, readonly number[]>> = {
  G: [GROUND_FLOOR_Y],
  '1': [MAIN_FLOOR_Y],
  '1M': [LEVEL_1M_SOUTH, WALLACE_MEZZANINE_Y, AW_MEZZANINE_Y],
  '2': [SECOND_FLOOR_Y, LEVEL_2_FRONT, ROCHE_SECOND_FLOOR_Y, AW_SECOND_FLOOR_Y, PERIOD_ROOMS_SECOND_Y],
};
export const FINISH = 0.055;
