/** What the simulation knows of a place: floors, the lanes that stay open, and where people stand, sit and wait. ../plan.ts fills it in from the model. */
import type { Floor } from './floor.js';
import type { Box } from './shapes.js';

/** A way that nobody stops in and that few people cross at a time. */
export interface Lane extends Box {
  readonly floor: number;
}

/** What people come to a place for. */
export type Use = 'talk' | 'view' | 'portrait' | 'map' | 'flowers' | 'far';

export interface Spot {
  readonly floor: number;
  readonly x: number;
  readonly z: number;
  readonly use: Use;
  /** What there is to look at from here, world metres. */
  readonly see: readonly (readonly [x: number, y: number, z: number])[];
  /** Most people that fit. */
  readonly room: number;
  /** Reached by the steps. */
  readonly high?: boolean;
}

/** A place on the steps: where the feet stand, where the body sits, and which way it faces. */
export interface Seat {
  readonly x: number;
  readonly z: number;
  readonly restX: number;
  readonly restZ: number;
  readonly y: number;
  readonly yaw: number;
}

export interface Plan {
  readonly floors: readonly Floor[];
  readonly lanes: readonly Lane[];
  readonly spots: readonly Spot[];
  /** Seats on the front steps in clusters for people who came together. */
  readonly seats: readonly (readonly Seat[])[];
  readonly seatFloor: number;
  /** Places in the line at the desk, the first one at the counter, and where those served look. */
  readonly line: readonly { readonly x: number; readonly z: number; readonly yaw: number }[];
  readonly lineFloor: number;
  /** Those who work behind the counter. */
  readonly staff: readonly { readonly x: number; readonly z: number; readonly yaw: number }[];
  /** Far ends of the avenue's sidewalk: x, and z from and to. */
  readonly ends: readonly { readonly x: number; readonly z0: number; readonly z1: number }[];
  /** Things worth a look for those who sit or walk outside. */
  readonly sights: readonly (readonly [x: number, y: number, z: number])[];
}
