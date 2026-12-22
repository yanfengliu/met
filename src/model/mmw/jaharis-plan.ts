/** Gallery 153. Offsets from the two wall lines in plan-data.ts, with the
 * fit to Ame02052_01 in docs/research/gallery-153.md. The barrel stops
 * short of both seams. The colonnades sit inside the ends of the masonry. */
import { LEVEL_1, LINK_ROOF_Y } from './dims.js';
import type { Rect } from './wings.js';

export const CENTRE = -17.55;
export const HALFWIDTH = 4.325;
export const SOUTH = -87.445;
export const NORTH = -50.365;
export const OPENINGS = [-78.125, -67.325, -56.525] as const;
export const PORTAL = 3.78;
export const ORDER = 7.01;
export const RADIUS = 3.94;
export const SPRING = 8.135;
export const DIFFUSER = LINK_ROOF_Y - .5;
export const DECK = DIFFUSER - .016 - LEVEL_1;
export const OUTER = RADIUS + .148;
export const VAULT_WELL: Rect = [SOUTH, CENTRE - OUTER, NORTH, CENTRE + OUTER];
export const ROWS = 13;
export const BAYS = 40;
export const PITCH = (NORTH - SOUTH) / BAYS;
export const STOPS = [3, 15, 27] as const;
export const LIGHT_LENGTH = 10;
