/** Sculptural foot, in the frame of the ankle. The last shin ring and all
 * five toes share vertices with the instep and the sole. */
import { TAU } from './carve.js';
import type { Ring } from './carve.js';
import { branch } from './limb.js';
import type { Limb } from './limb.js';
import { add, basisFrom, cross, dot, mix, mul, norm, rot } from './vec.js';
import type { V3 } from './vec.js';

// The first two rings follow the ankle down, then roll under the heel.
// The last three flatten and spread across the ball of the foot.
const sole = [
  [4, 37, 21, 5, 25], [5, 29, 22.3, 11, 27.8], [7, 19.5, 23, 18, 29.5],
  [12, 16, 23.4, 20, 27.5], [21, 15, 22, 19.2, 23], [35, 15, 22.4, 17.6, 13],
  [50, 15.5, 26, 16.5, 6], [62, 14.6, 29.4, 15.3, 3], [70, 12.8, 29, 12.7, 1.4],
  [76, 11, 28, 10, 0],
] as const;
const spans = [3.4, 12.7, 23.4, 35, 49.5] as const;
const ends = [14, 18, 21.2, 23.3, 24.3] as const;
const radii = [4.2, 4.9, 5.5, 6.1, 7.6] as const;

/** Heel is the point on the sole under the ankle, direction runs to the toes. */
export function foot(left: boolean, heel: V3, direction: V3, up: V3, scale = 1, curl = 0, stone = false): NonNullable<Limb['finish']> {
  const fw = norm(direction), side = norm(cross(up, fw)), sky = cross(fw, side);
  const here = (x: number, y: number, z: number): V3 => add(heel, mul(rot([side, sky, fw], [x, y, z]), scale));
  const s = left ? 1 : -1;
  return (cage, last, axis, front) => {
    const toward = basisFrom(axis, fw)[2];
    const shift = Math.round(16 * Math.atan2(dot(toward, cross(axis, front)), dot(toward, front)) / TAU);
    let prev = last.map((_, i) => last[(16 + i + shift) % 16] ?? 0);
    for (const [j, [z, h, w, d, slope]] of sole.entries()) {
      const ring = cage.row(prev.map((_, i) => {
        const a = TAU * i / 16, u = -Math.sin(a), v = Math.cos(a);
        const spread = Math.max(0, (j - 6) / 3);
        const b = mix(u, 2 * Math.asin(u) / Math.PI, spread);
        const x = b * w - 1.6 * s * spread;
        const lift = Math.max(0, -u * s) * 4.5 * Math.sin(j * Math.PI / 9);
        const y = h + d * v * (1 + spread * .47 * u * u) + lift;
        // In the Roman marbles the web is cut back only a short distance.
        // Extend the ball of the foot towards the same five end points.
        const web = stone ? 7.2 * spread * spread : 0;
        return here(x, y, z + slope * v - (3 * b * b + 4 * s * b) * spread + web);
      }));
      cage.join(prev, ring);
      prev = ring;
    }
    const at = (i: number): number => prev[(16 + i) % 16] ?? 0;
    // Split the last ring across four webs. The first ray (big toe) takes
    // two dorsal edges, the little toe only one.
    const cuts = left ? [-4, -3, -2, 0, 2, 4] : [-4, -2, 0, 2, 3, 4];
    const webs = cuts.map((q, i) => i === 0 || i === 5 ? at(q) :
      cage.point(here(-q * 7 - 1.6 * s, 10.2, (stone ? 82.8 : 75.6) + q * s - q * q * .16)));
    for (let i = 0; i < 5; i++) {
      const a = cuts[i] ?? 0, b = cuts[i + 1] ?? 0;
      const toe: number[] = [];
      for (let k = a; k <= b; k++) toe.push(at(k));
      if (i < 4) toe.push(webs[i + 1] ?? 0, at(8 - b));
      for (let k = b - 1; k > a; k--) toe.push(at(8 - k));
      if (i > 0) toe.push(at(8 - a), webs[i] ?? 0);
      const digit = left ? i : 4 - i;
      const x = s * (27 - (spans[digit] ?? 0)), len = ends[digit] ?? 0, r = radii[digit] ?? 0;
      const root = 79.5 - s * x * .155 - x * x * .003;
      const h = 4.1 + r * .73;
      const toeStart = stone ? .4 : 0;
      const path: Ring[] = [[.13, .84], [.40, 1.03], [.65, .94], [.83, .98], [1, .7]].map(([t = 0, w = 1]) => {
        const d = stone ? mix(toeStart, 1, t) : t;
        const p = here(mix(-3.5 * (a + b) - 1.6 * s, x, .44 + t * .56), h + curl * t ** 2, root + d * len);
        if (stone) {
          const swell = 1 + .131 * Math.sin(Math.PI * (.108 + t)) ** 2 * t;
          return [...p, r * w * scale * swell, r * w * scale * 1.17];
        }
        return [...p, r * w * scale, r * w * scale * 1.17];
      });
      const half = (b - a) * .5 + (i === 0 ? .4 : i === 4 ? -.4 : 0);
      const angle = -half * TAU / toe.length;
      branch(cage, toe, {
        rows: path, start: fw, forward: add(mul(sky, Math.cos(angle)), mul(side, -Math.sin(angle))),
        tip: here(x, h + curl, root + len + r * .6),
        sculpt: (v, _u, j) => {
          if (!stone || j < 2) return v;
          const centre = path[j];
          if (!centre) return v;
          const height = dot(sky, [v[0] - centre[0], v[1] - centre[1], v[2] - centre[2]]) / (r * scale);
          const dorsal = Math.max(0, height - .23);
          const nail = j === 2 ? -.117 : j === 3 ? .064 : j === 4 ? .137 : 0;
          const lift = (nail * dorsal - .16 * dorsal ** 3) * r * scale;
          return add(v, mul(sky, lift));
        },
      });
    }
  };
}
