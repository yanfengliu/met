/**
 * Hunt wing, the roofs (1901–1902, the offices behind the hall 1910s on), last: the Great Hall's low hipped roof with its long glazed skylight over the three
 * domes, the wings' flat roofs behind their parapets with a glazed half hip each, and the offices and terraces that stand over the galleries behind the hall.
 * What they are is in src/model/roofscape/hunt-roofs.ts; here are the levels the rooms under them need.
 */
import type { StepDef } from '../../build/types.js';
import { GREAT_HALL_RIDGE_Y } from '../frame.js';
import { hallRoof, terraces, westBlock, wingRoofs } from '../roofscape/hunt-roofs.js';
import { roofed } from '../roofscape/sheets.js';
import { ATTIC_END_X, BACK_Z, CROSS_HALL_FRONT_Z, EXT_FACE_Z, EXT_NORTH_X, EXT_PARAPET_Y, EXT_SOUTH_X, EXT_WALL_T, HALL_END_WALL_X, HALL_WEST_WALL_Z } from './dims.js';
import { STAIR_HALL_OUTER_X } from './stair.js';

/** Tops of the slabs over the wings' galleries and over those behind the hall; the roofs stand on them. */
export const WING_ROOF_Y = EXT_PARAPET_Y - 1.4;
export const GALLERY_ROOF_Y = 20.5;

/** Those slabs' outlines [x0, z0, x1, z1] and tops: the wings inside their parapets, and the galleries behind the hall round the stair hall (./galleries.ts plasters them). */
export const FLAT_ROOFS: readonly (readonly [number, number, number, number, number])[] = [
  [EXT_SOUTH_X + 1.2, HALL_WEST_WALL_Z, -HALL_END_WALL_X, EXT_FACE_Z - EXT_WALL_T, WING_ROOF_Y],
  [HALL_END_WALL_X, HALL_WEST_WALL_Z, EXT_NORTH_X - 1.2, EXT_FACE_Z - EXT_WALL_T, WING_ROOF_Y],
  [EXT_SOUTH_X + 1.2, BACK_Z, -STAIR_HALL_OUTER_X, HALL_WEST_WALL_Z, GALLERY_ROOF_Y],
  [STAIR_HALL_OUTER_X, BACK_Z, EXT_NORTH_X - 1.2, HALL_WEST_WALL_Z, GALLERY_ROOF_Y],
  [-STAIR_HALL_OUTER_X, BACK_Z, STAIR_HALL_OUTER_X, CROSS_HALL_FRONT_Z - 0.8, GALLERY_ROOF_Y],
];

export const roofSteps: readonly StepDef[] = [
  {
    id: 'hunt-roof',
    chapter: 'hunt-1902',
    year: '1902',
    title: 'Close the roofs and the hall skylights',
    detail: "A low hipped roof closes over the Great Hall's domes round a long skylight, half hips of glass lean on its flanks, and offices with dormers and terraces stand over the galleries behind.",
    build(kit) {
      roofed(kit, 'hunt', (roof) => {
        hallRoof(roof, GREAT_HALL_RIDGE_Y);
      });
      roofed(kit, 'hunt-offices', (roof) => {
        wingRoofs(roof, ATTIC_END_X, EXT_PARAPET_Y);
        westBlock(roof);
        terraces(roof);
      });
    },
  },
];
