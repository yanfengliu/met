/**
 * The rest of Hunt's wing back to the 1880–1894 core (Z −66.79, dims.ts BACK_Z): simplified gallery floors and walls on the floor map's room lines (canonical frame, map Z − 3.1):
 * the second-floor plates of the flanking wings and of the ranges behind the Great Hall (the Vélez Blanco patio left open), and the main partitions on
 * both floors with door gaps. The core builds the wall on that line; these floors run up to it.
 * Room lines (interior.md and the map's Floor 1 and Floor 2 rooms): wings at Z −10.95/−24.4 (north) and −13.65/−21.6 (south), X ±45.4; galleries 200/201
 * and the Byzantine galleries on X ±9.75; gallery 534 on X −28.67, Z −37.72 and −57.53; gallery 099 on X 44.38 and Z −65.65.
 */
import type { Kit, StepDef } from '../../build/types.js';
import { FABRIC, put } from '../egypt/fabric.js';
import { egyptEntrance } from '../egypt/index.js';
import { palette } from '../palette.js';
import {
  BACK_Z,
  BELFER_OPENING,
  CROSS_HALL_FRONT_Z,
  CRYPT,
  EXT_FACE_Z,
  EXT_NORTH_X,
  EXT_SOUTH_X,
  EXT_WALL_T,
  GALLERY_OUTER_X,
  HALL_END_WALL_X,
  HALL_WEST_WALL_Z,
  MAIN,
  PARTITION_T,
  SECOND,
  SLAB,
  STAIR_OUTER_X,
  WING_DOORS_SOUTH,
} from './dims.js';
import { EAST_FRONT_SECOND_DOOR_WIDTH, EAST_FRONT_SECOND_DOOR_X } from '../frame.js';
import { box } from './shapes.js';
import { FLAT_ROOFS, GALLERY_ROOF_Y, WING_ROOF_Y } from './roof.js';
import { DOOR_HEAD, SIDE_DOORS } from './stair-galleries.js';

const WALL = PARTITION_T;
const DOOR = 2.0;
const SIDE = 1.2;

/** A door gap in a partition: a fraction along it, for a 2 m door centred there, or the span it covers in world metres along the partition. */
type Door = number | readonly [number, number];

/** A partition from (x0, z0) to (x1, z1) (one of them constant) between y0 and y1, with a gap for each of `doors`. */
function partition(kit: Kit, a: readonly [number, number], b: readonly [number, number], y0: number, y1: number, doors: readonly Door[]): void {
  const alongX = Math.abs(a[1] - b[1]) < 1e-6;
  const lo = alongX ? Math.min(a[0], b[0]) : Math.min(a[1], b[1]);
  const hi = alongX ? Math.max(a[0], b[0]) : Math.max(a[1], b[1]);
  const gaps = doors.map((d) => (typeof d === 'number' ? [lo + d * (hi - lo) - DOOR / 2, lo + d * (hi - lo) + DOOR / 2] : [Math.min(...d), Math.max(...d)])).sort((p, q) => (p[0] ?? 0) - (q[0] ?? 0));
  let start = lo;
  const piece = (s: number, e: number): void => {
    if (e - s < 0.05) return;
    if (alongX) put(kit, FABRIC.plaster, s, y0, a[1] - WALL / 2, e, y1, a[1] + WALL / 2);
    else put(kit, FABRIC.plaster, a[0] - WALL / 2, y0, s, a[0] + WALL / 2, y1, e);
  };
  for (const [g0 = 0, g1 = 0] of gaps) {
    piece(start, g0);
    start = g1;
    // The wall over the door.
    if (y1 - y0 < DOOR_HEAD + 0.2) continue;
    if (alongX) put(kit, FABRIC.plaster, g0, y0 + DOOR_HEAD, a[1] - WALL / 2, g1, y1, a[1] + WALL / 2);
    else put(kit, FABRIC.plaster, a[0] - WALL / 2, y0 + DOOR_HEAD, g0, a[0] + WALL / 2, y1, g1);
  }
  piece(start, hi);
}

export const gallerySteps: readonly StepDef[] = [
  {
    id: 'hunt-galleries',
    chapter: 'hunt-1902',
    year: '1902',
    title: 'Fit out the galleries of the wing',
    detail: "Floors, ceilings and walls of the galleries in the wings and round the staircase, on the map's room lines, and in the north wing the way into the galleries of Ancient Egypt.",
    build(kit) {
      const y0 = SECOND - SLAB;
      const front = EXT_FACE_Z - EXT_WALL_T;
      // Second-floor plates: the wings, the ranges behind the hall (the Vélez Blanco patio open to the roof), the cross hall's floor.
      box(kit, palette.limestoneDark, [EXT_SOUTH_X + SIDE, y0, HALL_WEST_WALL_Z], [-HALL_END_WALL_X, SECOND, front]);
      box(kit, palette.limestoneDark, [HALL_END_WALL_X, y0, HALL_WEST_WALL_Z], [EXT_NORTH_X - SIDE, SECOND, front]);
      box(kit, palette.limestoneDark, [EXT_SOUTH_X + SIDE, y0, BACK_Z], [-23.63, SECOND, HALL_WEST_WALL_Z]);
      box(kit, palette.limestoneDark, [-23.63, y0, BACK_Z], [-GALLERY_OUTER_X, SECOND, -56.89]);
      box(kit, palette.limestoneDark, [-23.63, y0, -41.16], [-GALLERY_OUTER_X, SECOND, HALL_WEST_WALL_Z]);
      box(kit, palette.limestoneDark, [-GALLERY_OUTER_X, y0, BACK_Z], [-STAIR_OUTER_X, SECOND, HALL_WEST_WALL_Z]);
      box(kit, palette.limestoneDark, [STAIR_OUTER_X, y0, BACK_Z], [EXT_NORTH_X - SIDE, SECOND, HALL_WEST_WALL_Z]);
      box(kit, palette.limestoneDark, [-STAIR_OUTER_X, y0, BACK_Z], [STAIR_OUTER_X, SECOND, CROSS_HALL_FRONT_Z]);
      // Back the brickwork below the stair. These jambs support wall works on the crypt side (medieval/crypt.ts).
      for (const s of [-1, 1]) {
        const [x0, x1] = s < 0 ? [-STAIR_OUTER_X, -CRYPT.x] : [CRYPT.x, STAIR_OUTER_X];
        // Two mounting boards at the ends of the outer aisles.
        put(kit, FABRIC.plaster, 2.44 * s - 1.07, MAIN, CRYPT.lining, 2.44 * s + 1.07, MAIN + 2.55, CRYPT.east);
        const half = (s < 0 ? CRYPT.south : CRYPT.north) + 0.015;
        put(kit, FABRIC.plaster, x0, MAIN, CRYPT.west, x1, CRYPT.roof, CRYPT.z - half);
        put(kit, FABRIC.plaster, x0, MAIN, CRYPT.z + half, x1, CRYPT.roof, CRYPT.east);
        put(kit, FABRIC.plaster, x0, MAIN + CRYPT.spring + half, CRYPT.z - half, x1, CRYPT.roof, CRYPT.z + half);
      }
      // Main floor and second floor partitions on the map's room lines.
      const floors: readonly (readonly [number, number])[] = [
        [MAIN, y0],
        [SECOND, GALLERY_ROOF_Y - 0.4],
      ];
      floors.forEach(([lo, hi], f) => {
        const wingTop = Math.min(hi, WING_ROOF_Y - 0.4);
        // On the north wing's main floor stand the walls of gallery 100 (`egyptEntrance`); on the second floor the galleries' rooms bring both wings' walls
        // (../galleries/room-shell.ts).
        if (f === 0) {
          // The side walls of the Belfer Court stop at its open bays (../mmw/roman-belfer.ts).
          const bays: readonly Door[] = [BELFER_OPENING];
          partition(kit, [-45.6, -13.65], [-HALL_END_WALL_X, -13.65], lo, wingTop, bays);
          partition(kit, [-45.6, -21.6], [-HALL_END_WALL_X, -21.6], lo, wingTop, bays);
          // The south wing's inner partition takes the map's doors (dims.ts WING_DOORS_SOUTH), the way on into the McKim, Mead & White wing.
          partition(kit, [-45.6, front], [-45.6, HALL_WEST_WALL_Z], lo, wingTop, WING_DOORS_SOUTH);
        }
        for (const x of [-GALLERY_OUTER_X, GALLERY_OUTER_X]) partition(kit, [x, HALL_WEST_WALL_Z], [x, BACK_Z], lo, hi, f === 0 ? SIDE_DOORS.main : SIDE_DOORS.second);
        partition(kit, [-28.67, -37.72], [-28.67, -57.53], lo, hi, [0.5]);
        partition(kit, [-28.67, -37.72], [-GALLERY_OUTER_X, -37.72], lo, hi, [0.5]);
        partition(kit, [-28.67, -57.53], [-GALLERY_OUTER_X, -57.53], lo, hi, [0.5]);
        partition(kit, [44.38, HALL_WEST_WALL_Z], [44.38, -65.65], lo, hi, [0.3, 0.7]);
        // On the second floor a door on the 1880 east front's second-floor door on this side, the map's door on Z −65.61 (frame.ts EAST_FRONT_SECOND_DOOR_*).
        const door = [EAST_FRONT_SECOND_DOOR_X - EAST_FRONT_SECOND_DOOR_WIDTH / 2, EAST_FRONT_SECOND_DOOR_X + EAST_FRONT_SECOND_DOOR_WIDTH / 2] as const;
        partition(kit, [GALLERY_OUTER_X, -65.65], [44.38, -65.65], lo, hi, f === 1 ? [door, 0.5] : [0.5]);
      });
      // Second floor only: the Balcony Lounge and the shop's walls on the north, gallery 690's on the south.
      partition(kit, [20.12, HALL_WEST_WALL_Z], [20.12, -55.16], SECOND, GALLERY_ROOF_Y - 0.4, [0.5]);
      partition(kit, [GALLERY_OUTER_X, -56.31], [25.24, -56.31], SECOND, GALLERY_ROOF_Y - 0.4, [0.4]);
      partition(kit, [-39.56, -56.88], [-GALLERY_OUTER_X, -56.88], SECOND, GALLERY_ROOF_Y - 0.4, [0.5]);
      for (const [x0, z0, x1, z1, top] of FLAT_ROOFS) put(kit, FABRIC.plaster, x0, top - 0.4, z0, x1, top - 0.05, z1);
      egyptEntrance(kit);
    },
  },
];
