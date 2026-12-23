/**
 * Whether a place is out of doors, for the light bake, which counts daylight several times over on its way in through glass (./bake.ts) and so must know when a ray has
 * gone in or out: a place is out of doors that sees the open sky with no glass between. No imports at run time.
 */
import type { Tracer } from './tracer.js';

const FAR = 600;

export class Outdoors {
  private readonly tracer: Tracer;
  private readonly upward: readonly (readonly [number, number, number])[];

  /** `even`: directions spread evenly over the sphere, three numbers each. The upper half of them look for the sky. */
  constructor(tracer: Tracer, even: Float32Array) {
    this.tracer = tracer;
    this.upward = Array.from({ length: even.length / 3 }, (_, i) => [even[3 * i] ?? 0, even[3 * i + 1] ?? 0, even[3 * i + 2] ?? 0] as const).filter(([, y]) => y > 0);
  }

  /** A place in the open: more than one of the directions meets the sky, since one alone may have slipped out through a crack. */
  place(x: number, y: number, z: number): boolean {
    let seen = 0;
    return this.upward.some(([dx, dy, dz]) => {
      if (this.sky(x, y, z, dx, dy, dz)) seen += 1;
      return seen > 1;
    });
  }

  /** A face at (x, y, z) that a ray through glass has struck: it sees the sky overhead or before it. Ceilings are taken for indoors. */
  face(x: number, y: number, z: number, nx: number, ny: number, nz: number): boolean {
    return ny > -0.6 && [1, 0.3].some((lean) => {
      const [dx, dy, dz] = [lean * nx, lean * ny + 1, lean * nz];
      const l = Math.hypot(dx, dy, dz);
      return this.sky(x, y, z, dx / l, dy / l, dz / l);
    });
  }

  private sky(x: number, y: number, z: number, dx: number, dy: number, dz: number): boolean {
    return this.tracer.first(x, y, z, dx, dy, dz, FAR) === -1 && this.tracer.glazed === 0;
  }
}
