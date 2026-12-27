/** What the simulation knows of a place: floors, the lanes that stay open, and where people stand, sit and wait. ../plan.ts fills it in from the model. */
import type { Floor } from './floor.js';
import type { Box } from './shapes.js';

/** A way that nobody stops in and that few people cross at a time. */
export interface Lane extends Box {
  readonly floor: number;
}

/** What people come to a place for. */
export type Use = 'talk' | 'view' | 'portrait' | 'map' | 'flowers' | 'far' | 'ticket' | 'counter';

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

/** A door that people pass, by its name in the model, and the middle of its leaves. */
export interface Gate {
  readonly id: string;
  readonly x: number;
  readonly z: number;
}

/** A place to sit, on the steps or on a bench: where the feet stand, where the body sits, and which way it faces. */
export interface Seat {
  readonly x: number;
  readonly z: number;
  readonly restX: number;
  readonly restZ: number;
  readonly y: number;
  readonly yaw: number;
  /** Where each foot is set down, as in `Person.stand`; one's own way of standing without. */
  readonly feet?: readonly number[];
  /** The same place for someone whose legs are too short for it. */
  readonly short?: Seat;
}

export interface Plan {
  readonly floors: readonly Floor[];
  readonly lanes: readonly Lane[];
  readonly spots: readonly Spot[];
  /** Seats on the front steps, and on the hall's benches, in sets for people who came together; sets may overlap. */
  readonly seats: readonly (readonly Seat[])[];
  readonly benches: readonly (readonly Seat[])[];
  readonly seatFloor: number;
  /** Places in the line at the desk, the first one at the counter, and where those served look. */
  readonly line: readonly { readonly x: number; readonly z: number; readonly yaw: number }[];
  readonly lineFloor: number;
  /** The floor that joins the hall to the pavement, and the doors on it. */
  readonly wayFloor: number;
  readonly gates: readonly Gate[];
  /** Those who work behind the counter. */
  readonly staff: readonly { readonly x: number; readonly z: number; readonly yaw: number }[];
  /** Far ends of the avenue's sidewalk: x, and z from and to. */
  readonly ends: readonly { readonly x: number; readonly z0: number; readonly z1: number }[];
  /** Things worth a look for those who sit or walk outside. */
  readonly sights: readonly (readonly [x: number, y: number, z: number])[];
}
