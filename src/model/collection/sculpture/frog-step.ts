/** The bearing ankle of 06.967. It is seen in profile in the pool
 * photograph. The heel rises clear of the disk, with the load carried
 * by the bent forefoot. Measurements here are in millimetres from the disc axis. */
import { TAU } from './carve.js';
import type { Cage } from './cage.js';
import type { Limb } from './limb.js';
import { cross, dot, mad, mix, norm } from './vec.js';
import type { V3 } from './vec.js';

// A sagittal section running down the shin and over the instep.
// Dorsal and plantar edges as (distance along the foot, height), then half width.
const stations = [
  [50, 155, 6, 170, 21.3], [51, 144, -.5, 161, 21.8],
  [54, 134, -2, 152, 22.4], [57, 127, 1, 143, 22],
  [60, 122, 11, 134, 21.5], [64, 117, 23, 126, 21.4],
  [67, 113, 33, 115, 22.3], [70, 111, 41, 102, 25.2],
  [73, 109, 49, 90, 28.3], [76, 107, 57, 83.8, 29.8],
  [78, 104.5, 67, 82.7, 30.1],
] as const;

const ahead = norm([.416, 0, .91]);
const up: V3 = [0, 1, 0];
const side = cross(up, ahead);
const at = (x: number, y: number, z: number): V3 => mad(mad([15, y, -61], ahead, z), side, x);

export const supportingToes: NonNullable<Limb['finish']> = (cage, rim, axis, front) => {
  const offset = Math.round(16 * Math.atan2(dot(ahead, cross(axis, front)), dot(ahead, front)) / TAU);
  let row = rim.map((_, i) => rim[(16 + i + offset) % 16] ?? 0);
  for (const [j, [frontZ, top, rearZ, bottom, w]] of stations.entries()) {
    const step = Math.min(1, Math.max(0, (j - 7) / 4));
    const next = cage.row(row.map((_, i) => {
      const a = TAU * i / 16, u = -Math.sin(a), t = .5 + .5 * Math.cos(a);
      const x = mix(w * u, w * 2 * Math.asin(u) / Math.PI, step);
      const length = mix(rearZ, frontZ, t) - step * (.175 * x + .004 * x * x);
      // Flatten the dorsal arc progressively as the section spreads
      // across the five rays. The plantar side stays rounded.
      const v = Math.max(0, Math.cos(a));
      const flat = Math.sqrt(Math.max(0, 1 - Math.abs(x / w) ** 4.2));
      const offset = v > .1 ? .43 * (top - bottom) * (flat - v) * step ** 1.45 : 0;
      const h = mix(bottom, top, t) + offset - step * .41 * u;
      return at(x, h, length);
    }));
    cage.join(row, next);
    row = next;
  }

  forefoot(cage, row);
};

const edges = [-28, -11.5, 1.6, 12.3, 21.4, 29];
const tips = [98.6, 95, 91.8, 89, 86];

function forefoot(cage: Cage, before: number[]): void {
  // Each bronze toe is part of the same surface as its neighbours. Creases
  // between them are deepest on the end and die out across the instep.
  let previous = before;
  for (const [t, centre, height, groove] of ([
    [0, 93, 10, .07], [.3, 92.5, 9.3, .25], [.61, 91.9, 8.7, .48],
    [.85, 91.3, 8.5, .64], [1, 91.1, 4.6, .78],
  ] as const)) {
    const row = cage.row(Array.from({ length: 40 }, (_, i) => {
      const q = ((i + 10) % 40) / 4;
      const u = Math.abs(q - 5);
      const digit = Math.min(4, Math.floor(u)), s = u - digit;
      const across = mix(edges[digit] ?? 0, edges[digit + 1] ?? 0, s);
      const x = mix(11.6 * (u - 2.5), across, .64 + .36 * t);
      const v = Math.sign(Math.cos(i * TAU / 40)) * Math.sqrt(Math.max(0, 1 - Math.abs(u / 2.5 - 1) ** 5));
      const cut = Math.cos(Math.PI * s) ** 6;
      const length = (tips[digit] ?? 90) - cut * 5.45;
      const base = 80 + 1.25 * v - .13 * x;
      const drain = t * (.64 + (digit === 0 ? 1.35 : .63)) + .41 * cut * (1 - t);
      const nail = Math.max(0, v) * (1 - cut) * .78 * Math.sin(t * Math.PI * 2.9);
      const h = centre - .58 * digit * t + height * (1 - .072 * digit * t) * v * (1 - groove * cut) - drain + nail;
      return at(x, h, mix(base, length, t));
    }));
    if (previous.length === row.length) cage.join(previous, row);
    else {
      // Change density gradually using the shortest advance around the two loops.
      const p = (i: number): number => previous[i % previous.length] ?? 0;
      const r = (i: number): number => row[i % row.length] ?? 0;
      for (let k = 0; k < 8; k++) {
        const i = k * 2, j = k * 5;
        cage.face(p(i), r(j + 1), r(j));
        cage.face(p(i), p(i + 1), r(j + 2), r(j + 1));
        cage.face(p(i + 1), r(j + 3), r(j + 2));
        cage.face(p(i + 1), p(i + 2), r(j + 4), r(j + 3));
        cage.face(p(i + 2), r(j + 5), r(j + 4));
      }
    }
    previous = row;
  }

  // The two edges around the small terminal face meet at i = 10 and 30.
  const tip = (i: number): number => previous[(40 + i) % 40] ?? 0;
  for (let i = -10; i < 10; i++) {
    const span = [tip(i), tip(i + 1)];
    if (i < 9) span.push(tip(19 - i));
    if (i > -10) span.push(tip(20 - i));
    cage.face(...span);
  }
}
