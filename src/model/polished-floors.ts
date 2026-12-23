/**
 * The floors that mirror their rooms (./floor-gloss.ts, src/viewer/floor-mirror.ts): where each lies, and how much of the building it shows. One mirrors at a time,
 * the one the visitor walks on or looks down at from a balcony, so rooms that open into each other are one entry.
 */
import { MAIN_FLOOR_Y } from './frame.js';
import { HALL_WEST_Z, HALL_X, SCREEN_Z } from './hunt/dims.js';

export type Span = readonly [low: number, high: number];

/** A wall of plain light where what the floor shows ends in another room, across the south, north or west side of it, or the east, from one end to the other. */
export interface Beyond {
  readonly side: 'south' | 'north' | 'west' | 'east';
  readonly along: Span;
}

export interface PolishedFloor {
  readonly name: string;
  readonly level: number;
  readonly x: Span;
  readonly z: Span;
  /** What it shows of the building: everything within these. */
  readonly shows: { readonly x: Span; readonly y: Span; readonly z: Span };
  /** The rooms past that, each side that is not open to the sky. The screens are as tall as `tall`. */
  readonly beyond: readonly Beyond[];
  readonly tall: number;
  /** How high over it an eye still sees its polish well enough to count. */
  readonly height: number;
}

const shown = 3;

export const POLISHED: readonly PolishedFloor[] = [
  {
    // The Great Hall up to its domes, its vestibule and the head of the stair's lower flight; the avenue through its doors.
    name: 'great-hall',
    level: MAIN_FLOOR_Y,
    x: [-HALL_X, HALL_X],
    z: [HALL_WEST_Z, SCREEN_Z],
    shows: { x: [-HALL_X - shown, HALL_X + shown], y: [MAIN_FLOOR_Y - 0.3, 27], z: [HALL_WEST_Z - 6, 4] },
    beyond: [
      { side: 'west', along: [-HALL_X - shown, HALL_X + shown] },
      { side: 'south', along: [HALL_WEST_Z - 6, -3] },
      { side: 'north', along: [HALL_WEST_Z - 6, -3] },
    ],
    tall: 12,
    height: 11,
  },
];
