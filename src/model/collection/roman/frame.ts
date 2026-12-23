/** Places on a figure: a point with the three directions of the part it belongs to. Worker-safe. */
import { basisFrom, I3, mm, norm, rot, rotX, rotY, rotZ, sub } from '../sculpture/vec.js';
import type { M3, V3 } from '../sculpture/vec.js';

/** A part's own axes: x to the figure's left, y up, z to the front, about `o`. */
export class Frame {
  constructor(readonly o: V3, readonly m: M3 = I3) {}

  /** A place in the part's own measures, in the figure's. */
  p(x: number, y: number, z: number): V3 {
    const [a, b, c] = rot(this.m, [x, y, z]);
    return [this.o[0] + a, this.o[1] + b, this.o[2] + c];
  }

  /** A direction likewise. */
  d(x: number, y: number, z: number): V3 {
    return rot(this.m, [x, y, z]);
  }

  /** The part's axes turned on in degrees: about its x, then y, then z. */
  turned(x: number, y: number, z: number): M3 {
    return mm(this.m, tilt(x, y, z));
  }
}

/** Degrees of lean forward (about x), of turn to the figure's left (about y), and of tilt to its right (about z), one after another. */
export const tilt = (x: number, y: number, z: number): M3 => mm(rotY(y), mm(rotX(x), rotZ(z)));

/** A frame at `a` whose y axis runs to `b`, its front as near `front` as that allows. */
export const along = (a: V3, b: V3, front: V3): Frame => new Frame(a, basisFrom(norm(sub(b, a)), front));

/** The joint of a limb of two lengths from `a` that reaches for `b`, bent toward `hint`; and where it ends, which is `b` unless that is too far. */
export function bend(a: V3, b: V3, first: number, second: number, hint: V3): { readonly joint: V3; readonly end: V3 } {
  const to = sub(b, a);
  const l = Math.min(Math.hypot(...to), (first + second) * 0.9995);
  const u = norm(to);
  const x = (first * first - second * second + l * l) / (2 * l);
  const h = Math.sqrt(Math.max(0, first * first - x * x));
  const side = hint[0] * u[0] + hint[1] * u[1] + hint[2] * u[2];
  const v = norm([hint[0] - side * u[0], hint[1] - side * u[1], hint[2] - side * u[2]]);
  const at = (s: number, t: number): V3 => [a[0] + u[0] * s + v[0] * t, a[1] + u[1] * s + v[1] * t, a[2] + u[2] * s + v[2] * t];
  return { joint: at(x, h), end: at(l, 0) };
}
