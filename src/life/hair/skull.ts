/** The scalp by direction from the middle of the skull, so hair can be laid over it along any path. Millimetres from between the pupils, like ../body/face.ts. */
import { facePoint } from '../body/face.js';
import type { Face } from '../body/face.js';
import type { V3 } from '../rig/skeleton.js';

export const MIDDLE: V3 = [0, 24, -20];
const RINGS = 36, SPOKES = 72;

const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};

export class Skull {
  /** Reach by angle from straight up (0 to 180 degrees) and round from the front. */
  private readonly reach = new Float64Array((RINGS + 1) * SPOKES);

  constructor(readonly face: Face) {
    const p = new Float64Array(3), sum = new Float64Array(this.reach.length), hits = new Float64Array(this.reach.length);
    // The face's own surface, read densely and dropped into bins of direction.
    for (let i = 0; i <= 330; i++)
      for (let j = 0; j < 288; j++) {
        facePoint(i / 6, j / 288, face, p);
        const x = (p[0] ?? 0) - MIDDLE[0], y = (p[1] ?? 0) - MIDDLE[1], z = (p[2] ?? 0) - MIDDLE[2], r = Math.hypot(x, y, z);
        const ring = Math.round((Math.acos(y / r) / Math.PI) * RINGS), spoke = (Math.round((Math.atan2(x, z) / (2 * Math.PI)) * SPOKES) + SPOKES) % SPOKES, k = ring * SPOKES + spoke;
        sum[k] = (sum[k] ?? 0) + r;
        hits[k] = (hits[k] ?? 0) + 1;
      }
    for (let i = 0; i <= RINGS; i++) {
      let last = 90;
      for (let j = 0; j < SPOKES; j++) if ((hits[i * SPOKES + j] ?? 0) > 0) last = (sum[i * SPOKES + j] ?? 0) / (hits[i * SPOKES + j] ?? 1);
      for (let j = 0; j < SPOKES; j++) {
        const k = i * SPOKES + j;
        if ((hits[k] ?? 0) > 0) last = (sum[k] ?? 0) / (hits[k] ?? 1);
        this.reach[k] = last;
      }
    }
  }

  /** From the middle of the skull to its skin along `d`, which has length 1. */
  at(d: V3): number {
    const u = (Math.acos(Math.min(1, Math.max(-1, d[1]))) / Math.PI) * RINGS, w = (Math.atan2(d[0], d[2]) / (2 * Math.PI)) * SPOKES + SPOKES;
    const i = Math.min(RINGS - 1, Math.floor(u)), j = Math.floor(w), a = u - i, b = w - j;
    const get = (r: number, s: number): number => this.reach[r * SPOKES + (s % SPOKES)] ?? 90;
    return (get(i, j) * (1 - b) + get(i, j + 1) * b) * (1 - a) + (get(i + 1, j) * (1 - b) + get(i + 1, j + 1) * b) * a;
  }

  /** The way from the middle of the skull to a place on the face's rows. */
  toward(row: number, turn: number): V3 {
    const p = new Float64Array(3);
    facePoint(row, turn, this.face, p);
    return unit([(p[0] ?? 0) - MIDDLE[0], (p[1] ?? 0) - MIDDLE[1], (p[2] ?? 0) - MIDDLE[2]]);
  }

  /** A point `lift` millimetres over the scalp. */
  point(d: V3, lift: number): V3 {
    const r = this.at(d) + lift;
    return [MIDDLE[0] + d[0] * r, MIDDLE[1] + d[1] * r, MIDDLE[2] + d[2] * r];
  }
}

const skulls = new Map<Face, Skull>();
/** The skull of a face. It takes a hundred thousand places to read, and several haircuts are cut on one head. */
export function skullOf(face: Face): Skull {
  let skull = skulls.get(face);
  if (skull === undefined) skulls.set(face, (skull = new Skull(face)));
  return skull;
}

/** From one direction to another along the skull. */
export function along(a: V3, b: V3, t: number): V3 {
  const c = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])), w = Math.acos(c), s = Math.sin(w);
  if (s < 1e-4) return a;
  const p = Math.sin((1 - t) * w) / s, q = Math.sin(t * w) / s;
  return unit([a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q]);
}
