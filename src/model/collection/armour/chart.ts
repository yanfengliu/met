/**
 * A chart of a plate's surface round a point, for laying a fitting on the plate that follows its curve (35739's medallions, DT271714): the
 * surface point at (x, y) metres from the point across its tangent plane, x round the plate and y up it, and `h` out along the surface's
 * normal there, found by Newton's method on the plate's own (v, u). A fitting drawn in a circle stays a circle however the plate's (v, u) run.
 */
import { Vector3 } from './vec.js';

/** A plate's surface by its own (v, u), as the plate places it. */
export type Surface = (v: number, u: number) => Vector3;

/** The point `h` out from the surface at (x, y) on the chart. */
export type Chart = (x: number, y: number, h?: number) => Vector3;

const E = 1e-4;

/** The chart of `surface` round (v0, u0), its normal turned to agree with `out`. */
export function chart(surface: Surface, v0: number, u0: number, out: Vector3): Chart {
  const dv = (v: number, u: number): Vector3 => surface(v + E, u).sub(surface(v - E, u)).multiplyScalar(0.5 / E);
  const du = (v: number, u: number): Vector3 => surface(v, u + E).sub(surface(v, u - E)).multiplyScalar(0.5 / E);
  const normal = (v: number, u: number): Vector3 => {
    const n = new Vector3().crossVectors(du(v, u), dv(v, u)).normalize();
    return n.dot(out) < 0 ? n.negate() : n;
  };
  const c = surface(v0, u0);
  const n0 = normal(v0, u0);
  // Up the surface: the world's up with the normal taken out; round it: up × normal, whichever way that runs.
  const up = new Vector3(0, 1, 0).addScaledVector(n0, -n0.y).normalize();
  const round = new Vector3().crossVectors(up, n0).normalize();
  // The map (v, u) → (x, y) at the centre, whose inverse each of Newton's steps takes.
  const [sv, su] = [dv(v0, u0), du(v0, u0)];
  const [a, b, cc, d] = [sv.dot(round), su.dot(round), sv.dot(up), su.dot(up)];
  const det = a * d - b * cc;
  return (x, y, h = 0) => {
    let [v, u] = [v0, u0];
    for (let k = 0; k < 8; k++) {
      const p = surface(v, u).sub(c);
      const [ex, ey] = [x - p.dot(round), y - p.dot(up)];
      if (Math.abs(ex) + Math.abs(ey) < 1e-6) break;
      v += (d * ex - b * ey) / det;
      u += (a * ey - cc * ex) / det;
    }
    return surface(v, u).addScaledVector(normal(v, u), h);
  };
}

/** The surface at (v, u): its point, its slopes along v and u, and its normal turned to agree with `out`. */
export function surfaceAt(surface: Surface, v: number, u: number, out: Vector3): { p: Vector3; pv: Vector3; pu: Vector3; n: Vector3 } {
  const pv = surface(v + E, u).sub(surface(v - E, u)).multiplyScalar(0.5 / E);
  const pu = surface(v, u + E).sub(surface(v, u - E)).multiplyScalar(0.5 / E);
  const n = new Vector3().crossVectors(pu, pv).normalize();
  return { p: surface(v, u), pv, pu, n: n.dot(out) < 0 ? n.negate() : n };
}

/** The (v, u) a step `d` (metres, along the surface's tangent plane) away from (v, u), to first order. */
export function stepOn(pv: Vector3, pu: Vector3, d: Vector3): readonly [number, number] {
  const [a, b, c] = [pv.dot(pv), pv.dot(pu), pu.dot(pu)];
  const [x, y] = [pv.dot(d), pu.dot(d)];
  const det = a * c - b * b;
  return [(c * x - b * y) / det, (a * y - b * x) / det];
}
