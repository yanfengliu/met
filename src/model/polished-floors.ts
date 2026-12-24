/**
 * The floors that mirror their rooms (./floor-gloss.ts, src/viewer/floor-mirror.ts): where each lies, and how much of the building it shows. One mirrors at a time,
 * the one the visitor walks on or looks down at from a balcony, so rooms that open into each other are one entry.
 */
import { MAIN_FLOOR_Y } from './frame.js';
import { BAY_X, HALL_WEST_Z, HALL_X, SCREEN_Z, WALL_BACK_Z } from './hunt/dims.js';
import { FLOOR_Y } from './mmw/roman-plan.js';
import { ROMAN_COURT } from './mmw/wings.js';
import { DENDUR_CEILING_Y, PLATFORM, PLATFORM_Y } from './roche-north/plan.js';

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
  /**
   * Where the walls round it stand, if not at its edges, x and z of each corner, from the south-west one to the north-west and on round: what the mirror sees past
   * their feet is covered.
   */
  readonly walls?: readonly (readonly [x: number, z: number])[];
  /** What it shows of the building: everything within these. */
  readonly shows: { readonly x: Span; readonly y: Span; readonly z: Span };
  /** The rooms past that, each side that is not open to the sky. The screens are as tall as `tall`. */
  readonly beyond: readonly Beyond[];
  readonly tall: number;
  /** How high over it an eye still sees its polish well enough to count. */
  readonly height: number;
  /** How far its own strips stand up, where it has fewer than most: what is lower is not mirrored, so a wall shows a gap that high at its foot. */
  readonly clear?: number;
  /** No window or door of its rooms shows the street or the park, so nothing that stands outdoors is drawn for it. */
  readonly indoors?: true;
}

const shown = 3;

export const POLISHED: readonly PolishedFloor[] = [
  {
    // The Great Hall up to its domes, its vestibule and the head of the stair's lower flight; the avenue through its doors.
    name: 'great-hall',
    level: MAIN_FLOOR_Y,
    x: [-HALL_X, HALL_X],
    z: [HALL_WEST_Z, SCREEN_Z],
    // The front's wall stands back from its windows and its doors.
    walls: [
      [-HALL_X, HALL_WEST_Z], [HALL_X, HALL_WEST_Z], [HALL_X, WALL_BACK_Z],
      ...[...BAY_X].reverse().flatMap((x) => ([[x + 4.15, WALL_BACK_Z], [x + 4.15, SCREEN_Z], [x - 4.15, SCREEN_Z], [x - 4.15, WALL_BACK_Z]] as const)),
      [-HALL_X, WALL_BACK_Z],
    ],
    shows: { x: [-HALL_X - shown, HALL_X + shown], y: [MAIN_FLOOR_Y - 0.3, 27], z: [HALL_WEST_Z - 6, 4] },
    beyond: [
      { side: 'west', along: [-HALL_X - shown, HALL_X + shown] },
      { side: 'south', along: [HALL_WEST_Z - 6, -3] },
      { side: 'north', along: [HALL_WEST_Z - 6, -3] },
    ],
    tall: 12,
    height: 11,
  },
  {
    // The Temple of Dendur's platform and terrace: the whole hall, and the park through its glass.
    name: 'dendur',
    level: PLATFORM_Y,
    x: [PLATFORM.minX, PLATFORM.maxX],
    z: [PLATFORM.minZ, PLATFORM.maxZ],
    // To the north out in the park, which it shows through the glass.
    walls: [
      [PLATFORM.minX - 4, PLATFORM.minZ - 3], [PLATFORM.maxX + 60, PLATFORM.minZ - 3], [PLATFORM.maxX + 60, PLATFORM.maxZ + 13], [PLATFORM.minX - 4, PLATFORM.maxZ + 13],
    ],
    shows: { x: [PLATFORM.minX - 4, PLATFORM.maxX + 10], y: [PLATFORM_Y - 0.3, DENDUR_CEILING_Y + 1.5], z: [PLATFORM.minZ - 3, PLATFORM.maxZ + 13] },
    beyond: [],
    tall: 12,
    height: 11,
  },
  {
    // Gallery 600, with the head of the stair before it and gallery 601 behind, whose light walls show in the floor through both doors (interior-images.md #42).
    name: 'gallery-600',
    level: 10.97,
    x: [-8.55, 8.6],
    z: [-74.85, -60.5],
    shows: { x: [-13.6, 13.6], y: [10.67, 20], z: [-82.4, -60] },
    beyond: [
      { side: 'east', along: [-9, 9] },
      { side: 'south', along: [-82.4, -60] },
      { side: 'north', along: [-82.4, -60] },
    ],
    tall: 7,
    height: 4,
    clear: 0.0015,
    indoors: true,
  },
  {
    // The Roman court up to its skylight, with the covered walk and, through the columns at its ends, the first of the rooms past them.
    name: 'roman-court',
    level: FLOOR_Y,
    x: [ROMAN_COURT[0], ROMAN_COURT[2]],
    z: [ROMAN_COURT[1], ROMAN_COURT[3]],
    shows: { x: [ROMAN_COURT[0] - 7, ROMAN_COURT[2] + 6], y: [FLOOR_Y - 0.3, 25], z: [ROMAN_COURT[1] - 1, ROMAN_COURT[3] + 1] },
    beyond: [
      { side: 'south', along: [ROMAN_COURT[1], ROMAN_COURT[3]] },
      { side: 'north', along: [ROMAN_COURT[1], ROMAN_COURT[3]] },
      { side: 'east', along: [ROMAN_COURT[0], ROMAN_COURT[2]] },
    ],
    tall: 8,
    height: 8,
    indoors: true,
  },
];
