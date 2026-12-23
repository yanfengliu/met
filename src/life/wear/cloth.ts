/**
 * A small cloth solver that lets a garment settle over a body before anyone wears it: points held together by threads, pulled down by gravity and kept off the body.
 * Position-based dynamics (Müller and others, 2007) with heavy damping, because only the shape at rest is wanted. The same inputs give the same bytes: threads are solved in the order they were laid, forwards then backwards.
 */
import type { Hit } from '../body/tube.js';

/** Something the cloth cannot enter: writes the signed distance and the way out. */
export interface Solid {
  hit(x: number, y: number, z: number, into: Hit): Hit;
}

export interface Settling {
  readonly steps: number;
  /** Rounds over the threads in each step. */
  readonly rounds: number;
  /** Metres a free point falls in the first step. */
  readonly fall: number;
  /** Share of its speed a point keeps from step to step. */
  readonly keep: number;
  /** Metres between the cloth and a body. */
  readonly gap: number;
  /** How far a point slides over a body: 0 is ice, 1 sticks. */
  readonly grip: number;
}

const STRIDE = 3;

/** Numbers a thread has in the solver's table: rest length, how far it lets a shorter one be (a bend only pushes), and the shares of the error that move its two ends in a round. */
const FIELDS = 4;

export class Cloth {
  private readonly ends: number[] = [];
  private readonly numbers: number[] = [];
  private readonly was: Float64Array;

  /** `x` is three numbers a point and is moved in place; a point with `weight` 0 is held. */
  constructor(readonly x: Float64Array, private readonly weight: Float32Array, private readonly solidsOf: (point: number) => readonly Solid[]) {
    this.was = x.slice();
  }

  thread(a: number, b: number, rest: number, stiffness: number, onlyPush = false): void {
    const wa = this.weight[a] ?? 0, wb = this.weight[b] ?? 0, w = wa + wb;
    if (w === 0) return;
    this.ends.push(a * STRIDE, b * STRIDE);
    this.numbers.push(rest, onlyPush ? rest * rest : Infinity, (stiffness * wa) / w, (stiffness * wb) / w);
  }

  settle(s: Settling): void {
    const { x, was, weight } = this, n = weight.length, ends = Int32Array.from(this.ends), numbers = Float64Array.from(this.numbers);
    was.set(x);
    const hit: Hit = { d: 0, nx: 0, ny: 0, nz: 0 };
    for (let step = 0; step < s.steps; step++) {
      for (let i = 0; i < n; i++) {
        if (weight[i] === 0) continue;
        for (let c = 0, k = i * STRIDE; c < 3; c++, k++) {
          const now = x[k] ?? 0, v = (now - (was[k] ?? 0)) * s.keep;
          was[k] = now;
          // No point travels more than 12 mm in a step: the way out of a body is only known near its surface.
          x[k] = now + Math.max(-0.012, Math.min(0.012, v)) - (c === 1 ? s.fall : 0);
        }
      }
      for (let r = 0; r < s.rounds; r++) pull(x, ends, numbers, r % 2 === 1);
      this.keepOut(s, hit);
    }
  }

  private keepOut(s: Settling, hit: Hit): void {
    const { x, was, weight } = this, n = weight.length;
    for (let i = 0; i < n; i++) {
      if (weight[i] === 0) continue;
      const k = i * STRIDE;
      for (const solid of this.solidsOf(i)) {
        solid.hit(x[k] ?? 0, x[k + 1] ?? 0, x[k + 2] ?? 0, hit);
        const deep = s.gap - hit.d;
        if (deep <= 0) continue;
        let px = (x[k] ?? 0) + hit.nx * deep, py = (x[k + 1] ?? 0) + hit.ny * deep, pz = (x[k + 2] ?? 0) + hit.nz * deep;
        // Friction takes back the slide along the surface.
        const mx = px - (was[k] ?? 0), my = py - (was[k + 1] ?? 0), mz = pz - (was[k + 2] ?? 0);
        const out = mx * hit.nx + my * hit.ny + mz * hit.nz;
        px -= (mx - hit.nx * out) * s.grip;
        py -= (my - hit.ny * out) * s.grip;
        pz -= (mz - hit.nz * out) * s.grip;
        x[k] = px;
        x[k + 1] = py;
        x[k + 2] = pz;
      }
    }
  }
}

/** One round over the threads: each brings its two ends to its length. This is where most of the time goes. */
function pull(x: Float64Array, ends: Int32Array, numbers: Float64Array, backwards: boolean): void {
  const links = ends.length / 2, by = backwards ? -1 : 1;
  for (let q = 0, l = backwards ? links - 1 : 0; q < links; q++, l += by) {
    const i = ends[l * 2] ?? 0, j = ends[l * 2 + 1] ?? 0, o = l * FIELDS;
    const dx = (x[j] ?? 0) - (x[i] ?? 0), dy = (x[j + 1] ?? 0) - (x[i + 1] ?? 0), dz = (x[j + 2] ?? 0) - (x[i + 2] ?? 0), d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < 1e-18 || d2 >= (numbers[o + 1] ?? 0)) continue;
    const k = 1 - (numbers[o] ?? 0) / Math.sqrt(d2), ki = k * (numbers[o + 2] ?? 0), kj = k * (numbers[o + 3] ?? 0);
    x[i] = (x[i] ?? 0) + dx * ki;
    x[i + 1] = (x[i + 1] ?? 0) + dy * ki;
    x[i + 2] = (x[i + 2] ?? 0) + dz * ki;
    x[j] = (x[j] ?? 0) - dx * kj;
    x[j + 1] = (x[j + 1] ?? 0) - dy * kj;
    x[j + 2] = (x[j + 2] ?? 0) - dz * kj;
  }
}
