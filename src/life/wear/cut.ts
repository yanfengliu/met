/** What every garment's cut uses: bent tubes, worn creases and a body with a coat on. */
import { valueNoise } from '../../model/lib/organic.js';
import type { V3 } from '../rig/skeleton.js';
import type { Hit, Section, Tube } from '../body/tube.js';
import type { Solid } from './cloth.js';

export const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A solid with a coat of `by` metres. */
export const grown = (solid: Solid, by: number | ((x: number, y: number, z: number) => number)): Solid => ({
  hit(x, y, z, into) {
    solid.hit(x, y, z, into);
    into.d -= typeof by === 'number' ? by : by(x, y, z);
    return into;
  },
});

/** Solids run together into one round shape: where two of them meet, the hollow fills up within `soft` metres or so, as cloth that spans it does. */
export function melted(solids: readonly Solid[], soft: number): Solid {
  const one: Hit = { d: 0, nx: 0, ny: 0, nz: 0 }, found = new Float64Array(solids.length * 4);
  return {
    hit(x, y, z, into) {
      let least = Infinity;
      let at = 0;
      for (const s of solids) {
        s.hit(x, y, z, one);
        found[at++] = one.d;
        found[at++] = one.nx;
        found[at++] = one.ny;
        found[at++] = one.nz;
        least = Math.min(least, one.d);
      }
      let sum = 0, nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < found.length; i += 4) {
        const w = Math.exp((least - (found[i] ?? 0)) / soft);
        sum += w;
        nx += w * (found[i + 1] ?? 0);
        ny += w * (found[i + 2] ?? 0);
        nz += w * (found[i + 3] ?? 0);
      }
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-9;
      into.d = least - soft * Math.log(sum);
      into.nx = nx / l;
      into.ny = ny / l;
      into.nz = nz / l;
      return into;
    },
  };
}

/** Two tubes in a row as one bent sleeve or leg: `at` metres along the first the second takes over. */
export function bent(first: Tube, second: Tube, at: number, round: number): (s: number, angle: number, grow: number) => V3 {
  return (s, angle, grow) => {
    const t = smooth(at - round, at + round, s);
    if (t <= 0) return first.point(s, angle, grow);
    const q = second.point(s - at, angle, grow);
    return t >= 1 ? q : lerp(first.point(s, angle, grow), q, t);
  };
}

/** An upper arm as cloth feels it: the tube below the shoulder joint and a ball over it. */
export function shoulder(t: Tube): Solid {
  const [, out, inner, front, back] = reach(t, 0, 0), r = ((out + inner + front + back) / 4) * 0.93;
  return {
    hit(x, y, z, into) {
      const dx = x - t.origin[0], dy = y - t.origin[1], dz = z - t.origin[2];
      if (dx * t.y[0] + dy * t.y[1] + dz * t.y[2] > 0) return t.hit(x, y, z, into);
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9;
      into.d = d - r;
      into.nx = dx / d;
      into.ny = dy / d;
      into.nz = dz / d;
      return into;
    },
  };
}

/** Deterministic noise in −1..1 for point `i`. */
export function stirred(seed: number, i: number, axis: number): number {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(i + 1, 0xc2b2ae35) ^ Math.imul(axis + 7, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h ^= h >>> 12;
  return ((h >>> 0) / 4294967295) * 2 - 1;
}

/** A tube's own reach at `s`, let out by `ease`: to the outside, the inside, the front and the back in the shares of `how`. */
export function reach(t: Tube, s: number, ease: number, how: readonly [number, number, number, number] = [1, 1, 1, 1]): Section {
  const r = (angle: number): number => {
    const q = t.point(s, angle), c = t.world(0, s, 0);
    return Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]);
  };
  return [s, r(Math.PI / 2) + ease * how[0], r(-Math.PI / 2) + ease * how[1], r(0) + ease * how[2], r(Math.PI) + ease * how[3]];
}

/** The same reach at another place along. */
export const moved = (section: Section, s: number): Section => [s, section[1], section[2], section[3], section[4]];

/** A tube that stops at its ends: cloth past them hangs free. */
export const between = (t: Tube): Solid => ({
  hit(x, y, z, into) {
    const s = (x - t.origin[0]) * t.y[0] + (y - t.origin[1]) * t.y[1] + (z - t.origin[2]) * t.y[2];
    if (s < t.end - 0.004) return t.hit(x, y, z, into);
    into.d = 1;
    return into;
  },
});

/** A thigh as a skirt feels it: above `line` it gives way to the hips little by little, or its flat top would show through the cloth. */
export const tapered = (solid: Solid, line: number): Solid => ({
  hit(x, y, z, into) {
    solid.hit(x, y, z, into);
    into.d += Math.max(0, y - line) * 0.4;
    return into;
  },
});

/** Old creases: cloth that has stretched here and shrunk there, in patches the size of a hand. */
export function creases(seed: number, amount: number): (x: number, y: number, z: number) => number {
  const at = (x: number, y: number, z: number, scale: number, n: number): number => valueNoise(x * scale, y * scale * 1.4, z * scale, seed * 8 + n) * 2 - 1;
  return (x, y, z) => amount * (at(x, y, z, 9, 1) + 0.6 * at(x, y, z, 21, 2));
}
