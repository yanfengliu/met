/**
 * The core's front toward the park as it stands today: plain courses of pale stone under the galleries' glass, on both sides of the Lehman Wing, where the
 * wings of 1888 and 1894 showed brick bays until the park wings closed round them (docs/research/exterior.md section 7, from the architects' aerial
 * photograph of the skylights). It has no windows: the rooms behind it have none.
 */
import type { Kit } from '../../build/types.js';
import { palette } from '../palette.js';
import { A_HALF, B_SOUTH_X, C_NORTH_X, COPING_TOP_Y, L1, LG, OUTER_WALL, WEST_WALL, WEST_Z } from './constants.js';
import { addBox } from './shapes.js';
import { WALL_BASE_Y } from './vaux-front.js';

/** The top of the stone, under the catwalk along the foot of the glass. */
export const PARK_FRONT_TOP_Y = 18.78;
const COPING = 0.35;

/** How far the stone stands before the old walls' line, over their ends too. */
const PROUD = 0.04;

export function parkFront(kit: Kit, block: 'b' | 'c'): void {
  const [x0, x1] = block === 'b' ? [B_SOUTH_X, -A_HALF] : [A_HALF, C_NORTH_X];
  /** Between the outer wall, whose brick end the stone covers, and block A. */
  const [i0, i1] = block === 'b' ? [x0 + OUTER_WALL, x1] : [x0, x1 - OUTER_WALL];
  const [e0, e1] = block === 'b' ? [x0, i0] : [i1, x1];
  const [skin, foot] = [0.5, PARK_FRONT_TOP_Y - COPING];
  addBox(kit, palette.limestone, i0, WALL_BASE_Y, WEST_Z - PROUD, i1, foot, WEST_Z + skin);
  addBox(kit, palette.plaster, i0, WALL_BASE_Y, WEST_Z + skin, i1, foot, WEST_Z + WEST_WALL);
  addBox(kit, palette.limestone, e0, WALL_BASE_Y, WEST_Z - PROUD, e1, foot, WEST_Z);
  addBox(kit, palette.limestone, e0, COPING_TOP_Y, WEST_Z, e1, foot, WEST_Z + WEST_WALL);
  addBox(kit, palette.limestone, x0, foot, WEST_Z - 0.12, x1, PARK_FRONT_TOP_Y, WEST_Z + WEST_WALL);
  // A plinth to the ground floor's level and a flat band at the main floor's.
  addBox(kit, palette.limestoneDark, x0, WALL_BASE_Y, WEST_Z - 0.14, x1, LG + 0.6, WEST_Z - PROUD);
  addBox(kit, palette.limestone, x0, L1 - 0.3, WEST_Z - 0.09, x1, L1 + 0.1, WEST_Z - PROUD);
}
