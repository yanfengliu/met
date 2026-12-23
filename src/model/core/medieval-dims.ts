/**
 * The Medieval Sculpture Hall's section, in metres over its floor (L1). Read on docs/research/interior-images.md #72 and #P8 through their two solved
 * cameras (sailko's two photographs from the hall's end doorways), whose readings agree to about 0.3 m high up, where the lens bows the picture; and on the
 * Met's floor map. One bay of a side wall is drawn once in its own frame and stands twelve times: x along the wall, y up from the floor, z out of the wall's
 * face into the nave.
 */
import { HALL_NAVE_WALL, HALL_PIER_X, VAUX_HALL_EAST_Z, VAUX_HALL_WEST_Z } from './constants.js';
import { SIDE_BAY } from './vaux-sides.js';

/** The nave walls' inner faces, and half a bay. */
export const FACE = HALL_PIER_X - HALL_NAVE_WALL / 2;
export const HALF = SIDE_BAY / 2;

/** The arcade: half its clear span, the top of the imposts, the intrados' crown (5.5 to 5.6 m) and the depth of the moulded band round it (its outer crown 6.3 m). */
export const ARCADE = { half: 2.174, spring: 3.15, rise: 2.4, band: 0.75 } as const;
/** The piers, 1.26 m wide in #72 with the shafts in their corners, and as thick as the wall. */
export const PIER_HALF = SIDE_BAY / 2 - ARCADE.half;
/** The string course round the nave over the arcade. */
export const STRING = [7.62, 8.0] as const;
/** The clerestory: pilasters on the pier lines, their corbels' tops, the string under the windows' sills. */
export const PILASTER = { half: HALF - 2.2, proud: 0.1 } as const;
export const CORBEL = [14.12, 14.5] as const;
export const SILL = [10.76, 11.1] as const;
/** A window: its arch's centre, the half widths of its glass and of its splayed reveal at the wall's face, and how far back the glass stands. */
export const WINDOW = { y: 16.4, glass: 1.2, reveal: 1.55, deep: 0.45 } as const;
/** The sides its round head is drawn with. */
export const WINDOW_ARC = 18;
/** The cross vault over a window has the window's centre and the clear width between the pilasters. */
export const LUNETTE = 2.2;

/**
 * The barrel over the nave: an arc of radius 5.2 round the crown, 20.3 m up, running on into flatter arcs that come down on the corbels. #72's end wall and
 * the tips of its cross vaults give the points (2.0, 19.8), (4.0, 18.3) and (3.55, 18.7).
 */
const CROWN = { r: 5.2, y: 15.1, turn: (40 * Math.PI) / 180 } as const;
const HAUNCH = 9.12;
const OFF = HAUNCH - CROWN.r;
const [HX, HY] = [-OFF * Math.sin(CROWN.turn), CROWN.y - OFF * Math.cos(CROWN.turn)];
const LAST = Math.acos((CORBEL[1] - HY) / HAUNCH);
const FIRST_LENGTH = CROWN.r * CROWN.turn;
/** The barrel's half section, from its crown down to the corbels, along its curve. */
export const BARREL_LENGTH = FIRST_LENGTH + HAUNCH * (LAST - CROWN.turn);
/** A point of the barrel `a` along that curve: how far off the axis, how high, and the way its underside faces. */
export function barrel(a: number): { x: number; y: number; nx: number; ny: number } {
  const near = a <= FIRST_LENGTH, r = near ? CROWN.r : HAUNCH;
  const turn = near ? a / CROWN.r : CROWN.turn + (a - FIRST_LENGTH) / HAUNCH;
  const s = Math.sin(turn), c = Math.cos(turn);
  return { x: (near ? 0 : HX) + r * s, y: (near ? CROWN.y : HY) + r * c, nx: -s, ny: -c };
}
/** Where along the curve the barrel is `y` high. */
export function barrelAt(y: number): number {
  const joint = CROWN.y + CROWN.r * Math.cos(CROWN.turn);
  if (y >= joint) return CROWN.r * Math.acos(Math.min(1, (y - CROWN.y) / CROWN.r));
  return FIRST_LENGTH + HAUNCH * (Math.acos((y - HY) / HAUNCH) - CROWN.turn);
}

/** The end doorways (#P8, #72 and the map): 2.28 m clear, the crown 4.74 m up, in a band of stepped orders 4.78 m across. */
export const DOORWAY = { half: 1.14, spring: 3.6, band: 1.25 } as const;
/** The end walls' round windows: the middle, the glass's radius, the splay's at the wall's face and its depth. */
export const ROUND = { y: 16.19, glass: 1.1, splay: 1.7, deep: 0.375 } as const;
/** The east balcony: its foot moulding's lower edge, the parapet's top, how far it stands out, and its corbels' places and lower ends. */
export const BALCONY = { foot: 7.05, top: 8.46, out: 0.9, corbels: [1.82, 5.5], low: 5.85 } as const;
/** The hall's six bays drawn out to its end walls, 7 cm a bay more than the map's pier lines give, so that no strip is left over at either end. */
export const LINES: readonly number[] = Array.from({ length: 7 }, (_, k) => VAUX_HALL_WEST_Z + (k * (VAUX_HALL_EAST_Z - VAUX_HALL_WEST_Z)) / 6);
export const STRETCH = (VAUX_HALL_EAST_Z - VAUX_HALL_WEST_Z) / 6 / SIDE_BAY;
export const MIDDLES: readonly number[] = LINES.slice(1).map((z) => z - (STRETCH * SIDE_BAY) / 2);
/** The doors in the aisles' walls: the bay from the west, half the clear width and the height. The wide ones lead to the Medieval Treasury (gallery 306). */
export const AISLE_DOORS: Readonly<Record<'south' | 'north', readonly (readonly [bay: number, half: number, height: number])[]>> = {
  south: [[2, 0.95, 3.2], [3, 0.95, 3.2]],
  north: [[1, 0.95, 3.2], [2, 1.25, 3.5], [3, 1.25, 3.5]],
};
