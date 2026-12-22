/** An open or gripping hand as a continuation of the forearm, with the four
 * fingers sharing webs in the last row of the palm. Work in the frame of the
 * hand. +Y is from wrist to fingers, +Z towards the back of the hand. */
import { opening } from './cage.js';
import { TAU } from './carve.js';
import type { Node } from './carve.js';
import { branch } from './limb.js';
import type { Limb } from './limb.js';
import { add, basisFrom, cross, dot, lerp, mad, mul, norm, rot, smooth, sub } from './vec.js';
import type { V3 } from './vec.js';

interface Hand {
  readonly left: boolean;
  readonly wrist: V3;
  readonly knuckles: V3;
  readonly back: V3;
  readonly width: number;
  /** Thumb, index through little finger, in world millimetres, root to tip. */
  readonly fingers: readonly (readonly Node[])[];
}

export function hand(shape: Hand): NonNullable<Limb['finish']> {
  return (cage, ring, forearm, front) => {
    if (ring.length !== 16) throw new Error('Expected sixteen points round the wrist');
    const { left, wrist, knuckles, width: radius, fingers } = shape;
    const along = sub(knuckles, wrist);
    const [side, axis, back] = basisFrom(along, shape.back);
    const s = left ? 1 : -1;
    const angle = Math.atan2(dot(back, cross(forearm, front)), dot(back, front));
    const offset = Math.round(16 * angle / TAU);
    const rows: number[][] = [ring.map((_, i) => ring[(16 + offset + i) % 16] ?? 0)];
    const point = (u: number, v: number, d: number): V3 =>
      mad(mad(mad(wrist, along, v - .085 * u * u + .047 * s * u), side, radius * u), back, d * radius);
    const spans = [[.18, .82, .59], [.39, .97, .56], [.64, 1.04, .51], [.79, 1.05, .43], [.91, 1.01, .36]] as const;
    for (const [t, w, depth] of spans) {
      const row = cage.row(ring.map((_, i) => {
        const a = i * TAU / 16, r = Math.sin(a);
        const x = (1 - t) * r + t * Math.asin(r) * 2 / Math.PI;
        const z = Math.cos(a) * (1 + .53 * x * x);
        const thenar = (1 + s * x) * smooth(.8, .29, t) * smooth(.2, .78, -z);
        const pads = .05 * Math.sin(8 * a) * t;
        return point(w * x, t, depth * z - .12 * x * x - .14 * thenar + pads);
      }));
      rows.push(row);
    }
    const hole = { x: left ? 3 : 11, y: 1, w: 2, h: 2 };
    cage.skin(rows, [hole]);
    const tip = (base: readonly number[], path: readonly Node[], dorsal: V3): void => {
      const at = (i: number): V3 => {
        const v = path.at(i);
        if (!v) throw new Error('A finger needs at least two stations');
        return [v[0], v[1], v[2]];
      };
      const end = at(-1), forward = norm(sub(end, at(-2))), r = path.at(-1)?.[3] ?? 0;
      const direction = path === fingers[0] ? norm(add(mul(side, s * .93), mul(axis, .38))) : norm(lerp(axis, norm(sub(at(1), at(0))), .7));
      const stations: Limb['rows'] = path.map(([x, y, z, w]) => [x, y, z, w, w * 1.07]);
      branch(cage, base, {
        start: direction, forward: dorsal, tip: mad(end, forward, r * 1.08),
        rows: [...stations, [...mad(end, forward, r * .67), r * .85, r * .82]],
      });
    };
    const thumb = opening(rows, hole, left ? 7 : 3);
    tip(thumb, fingers[0] ?? [], norm(add(back, mul(side, s * .24))));
    const end = rows.at(-1) ?? [];
    const across = (i: number): number => end[(16 + i) % 16] ?? 0;
    const webs = [-.5, 0, .5].map(x => cage.point(point(x, 1.008, -.10 * x * x)));
    for (let i = 0; i < 4; i++) {
      const a = -3 + i * 2;
      const base = [across(a), across(a + 1)];
      if (i < 3) base.push(webs[i] ?? 0, across(7 - a));
      base.push(across(8 - a), across(9 - a));
      if (i > 0) base.push(webs[i - 1] ?? 0, across(a - 1));
      // The two outer loops have six sides. Their outer edge is the corner of
      // the palm, so align its neighbouring vertices half a sector off the back.
      const shift = i === 0 ? -.577 : i === 3 ? .577 : 0;
      tip(base, fingers[left ? 4 - i : i + 1] ?? [], mad(back, side, shift));
    }
  };
}

/** Put local measurements of finger joints into the hand's frame. A pose can also
 * use absolute points on another object for a grasp. */
export function handPoint(wrist: V3, along: V3, back: V3, point: Node): Node {
  return [...add(wrist, rot(basisFrom(along, back), [point[0], point[1], point[2]])), point[3]];
}
