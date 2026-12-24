/**
 * Gallery 100's plan, in world metres. Room lines are the floor map's (src/model/galleries/floormap-1.ts); what stands in it is measured in the two
 * photographs of the mastaba on The Met's page for the Tomb of Perneb (docs/research/interior-images.md #131, #132), to about 5 cm.
 */
import { MAIN_FLOOR_Y } from '../frame.js';

export const FLOOR = MAIN_FLOOR_Y;
/** Hunt's slab under the main floor's finishes, and the underside of the one over it (hunt/dims.ts MAIN less its finish, SECOND less SLAB). */
export const HUNT_SLAB = 4.08;
export const HUNT_CEILING = 10.52;

/** The room from the Great Hall's end wall to the partition behind the mastaba, and from gallery 138 to gallery 101. */
export const ROOM = { x0: 31.6, x1: 45.4, z0: -24.49, z1: -11.02 } as const;

/** The way from gallery 101 into the long gallery, 103: where along Z, and its head over the floor (the floor map, and an estimate). */
export const WAY = { from: -7.54, to: -5.21, head: 3.6 } as const;

/** The screen wall of casing blocks before the tomb: its face, its thickness, and where its two masses start. */
export const SCREEN = { face: 39.1, back: 39.85, south: -24.49, north: -16.3, foot: -11.66 } as const;

/** The tomb's own front, at its foot: how far it leans back per metre, and where its door's axis is. */
export const FRONT = { x: 42.8, z0: -22.18, z1: -14.52, height: 4.82, deep: 2.4, lean: 0.045, axis: -18.4 } as const;
/** The recess in it and the doorway in the back of the recess: half widths, heights and depths behind the front. */
export const RECESS = { half: 1.3, head: 3.77, deep: 0.57 } as const;
export const DOORWAY = { half: 0.375, head: 2.69 } as const;

/** The flat soffit before the screen, from the hall's wall to just past the screen's face. It begins at the heads of the ways in from there (P2; #131 has it 5.2 m over the floor). */
export const SOFFIT = { y: 9.5, x1: 39.35, z0: -24.35, z1: -11.6 } as const;
