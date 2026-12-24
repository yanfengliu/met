/**
 * What the Lehman Wing's fit-out is described with: finishes, straight runs in plan, the pictures beside a wall, and a wall with its bands and openings.
 * lehman-fit.ts builds geometry from these.
 */
import type { P2 } from './poly.js';

export type V3 = readonly [number, number, number];
export type Rgb = readonly [number, number, number];

/** How a face is finished: the shader's code for it, its linear colour, and a number of its own that sets it apart from its neighbours. */
export interface Skin {
  readonly code: number;
  readonly rgb: Rgb;
  readonly seed?: number;
}

/**
 * A framed picture on a wall, for the light round it: its middle along the run and its world height, and its framed width and height. A height of 0 stands for
 * a spot that lights the bare wall: s and y are where it aims, w is 2 on a wall that has pictures and 1 on one that has none (lehman-hang.ts, `poolsOn`).
 */
export interface Pool {
  readonly s: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  /** A round or oval frame: the shader reads it from a height below zero. */
  readonly round?: boolean;
}

/** A row of a wall: its finish from the row below up to this world height. */
export interface Band {
  readonly to: number;
  readonly skin: Skin;
}

export interface Hole {
  readonly s0: number;
  readonly s1: number;
  readonly y0: number;
  readonly y1: number;
}

/** A straight run in plan from a to b with its front on its left. `s` runs from a toward b, `d` out of the front. */
export class Run {
  readonly length: number;
  readonly ux: number;
  readonly uz: number;

  constructor(readonly a: P2, readonly b: P2) {
    this.length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    this.ux = (b[0] - a[0]) / this.length;
    this.uz = (b[1] - a[1]) / this.length;
  }

  /** Turn from +Z about +Y that brings a thing's front to face the way this run's front does. */
  get facing(): number {
    return Math.atan2(-this.uz, this.ux);
  }

  at(s: number, y: number, d: number): V3 {
    return [this.a[0] + this.ux * s - this.uz * d, y, this.a[1] + this.uz * s + this.ux * d];
  }

  plan(s: number, d: number): P2 {
    return [this.a[0] + this.ux * s - this.uz * d, this.a[1] + this.uz * s + this.ux * d];
  }

  /** Where a point of the plan falls along this run, and how far in front of it. */
  locate(p: P2): { readonly s: number; readonly d: number } {
    const x = p[0] - this.a[0];
    const z = p[1] - this.a[1];
    return { s: x * this.ux + z * this.uz, d: -x * this.uz + z * this.ux };
  }

  /** The same line moved `d` out of its front. */
  moved(d: number): Run {
    return new Run(this.plan(0, d), this.plan(this.length, d));
  }

  /** The line from the other side: its front is this run's back. */
  turned(): Run {
    return new Run(this.b, this.a);
  }
}

export interface WallSpec {
  readonly run: Run;
  readonly s0?: number;
  readonly s1?: number;
  readonly y0: number;
  readonly y1: number;
  /** The body stands this deep behind the front face. */
  readonly depth: number;
  readonly front: readonly Band[];
  /** Left out: the back stands against something and is not built. */
  readonly back?: readonly Band[];
  readonly holes?: readonly Hole[];
  /** Jambs, sills and heads of the openings. Default: the front's first finish. */
  readonly reveal?: Skin;
  /** The jambs, where they differ. */
  readonly jamb?: Skin;
  readonly pools?: readonly Pool[];
  /** Heights at which its faces break, for light that changes there. */
  readonly levels?: readonly number[];
  readonly rearPools?: readonly Pool[];
  /** End faces; null where the end stands against something. */
  readonly ends?: readonly [Skin | null, Skin | null];
  /** How far each end moves inward along the run for each metre of depth (1 for a 45° cut). */
  readonly cut?: readonly [number, number];
  /** Where the shading's lengths start, so a pattern runs on round a corner. */
  readonly from?: number;
}
