/**
 * The Arms and Armor Court's measures, read in its photographs (docs/research/interior-images.md #P7, #77, #78 and #105) through one solved camera
 * each, which agree within 0.2 m. Heights are written there and here over the court's floor, `up(h)` turning them into world metres.
 * The vault runs on over both balconies: five bays of 8.95 m on the doors' axes, from the wall over the south balcony to the one behind the organ.
 */
import type { P2 } from './armor-mesh.js';
import { LEVEL_1, LEVEL_2_NORTH } from './dims.js';
import { ARMOR_COURT } from './wings.js';

export const FLOOR = LEVEL_1 + 0.03;
export const up = (h: number): number => FLOOR + h;

export const [COURT_X0, , COURT_X1] = ARMOR_COURT;
export const AXIS_Z = (ARMOR_COURT[1] + ARMOR_COURT[3]) / 2;
/** The long walls' faces: a plaster skin 2 cm before the galleries' partitions. The faces over the cornice stand back over the clerestory's. */
export const WALL_HALF = 6.355;
export const WALL_WEST = AXIS_Z - WALL_HALF;
export const WALL_EAST = AXIS_Z + WALL_HALF;
export const UPPER_HALF = 6.6;
/** The end walls' faces over the balconies. No photograph shows the south one, which is given the north one's design. */
export const END_SOUTH = 52.63;
export const END_NORTH = 97.755;

export const BAY = 8.95;
export const BAYS: readonly number[] = [56.975, 65.925, 74.875, 83.825, 92.775];

/** The doors in the long walls, on the axes of the three middle bays (map: the partitions' gaps). */
export const DOORS_X: readonly number[] = [65.925, 74.875, 83.825];
export const DOOR_HALF = 0.875;
export const DOOR_TOP = up(3.7);

/** The main cornice, round the walls and the ends. */
export const CORNICE_FOOT = up(11.5);
export const CORNICE_TOP = CORNICE_FOOT + 1.3;

/** The windows: 6.5 m wide, round-headed. */
export const SILL = up(13.6);
export const SPRING = up(13.8);
export const WINDOW_HALF = 3.25;
export const WINDOW_SPRING = up(15.5);
export const CROWN = SPRING + UPPER_HALF;

/** How far up the barrel the lunettes reach, and the half-width of the groin at an angle up it (read at five angles on #77 and #P7). */
export const GROIN_TOP = (54.5 * Math.PI) / 180;
export const groinHalf = (angle: number): number => 3.55 * Math.sqrt(Math.max(0, 1 - (angle / GROIN_TOP) ** 2.1));

export const BALCONY_FLOOR = LEVEL_2_NORTH;
/** The balconies' fronts: the faces of their beams and piers, 0.44 m before the columns' axes. */
export const FRONT_NORTH = COURT_X1 - 0.44;
export const FRONT_SOUTH = COURT_X0 + 0.44;

/** Mid-points of a line of `count` even steps along [a, b]. */
export function middles(a: number, b: number, count: number): number[] {
  return Array.from({ length: count }, (_, k) => a + ((b - a) * (k + 0.5)) / count);
}

export const rectangle = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
