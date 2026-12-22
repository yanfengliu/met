/** The direction of a thrower's hand is unusually well constrained. The modern
 * plates show the rim almost edge on, plate 78b looks down its axis. */
import { loft, place, shell, TAU } from './carve.js';
import type { Node } from './carve.js';
import { foot } from './foot.js';
import { hand } from './hand.js';
import type { Limb } from './limb.js';
import type { Out } from './out.js';
import { add, basisFrom, noise, rot, smooth } from './vec.js';
import type { V3 } from './vec.js';

const centre: V3 = [17.74, 232.07, 13.79];
// The normal of the disk, increasing towards the curled fingers, is the
// second axis. The third goes up its face from the web of the thumb.
const frame = basisFrom([.842, .533, .077], [-.533, .842, 0]);
const onDisk = (up: number, across: number, height: number): V3 =>
  add(centre, rot(frame, [-across, height, up]));
const joint = (u: number, v: number, n: number, r: number): Node => [...onDisk(u, v, n), r];

export function disk(o: Out): void {
  const rim = o.far ?
    [[5, -1.72], [14.83, -.63], [15.26, -.03], [14.83, .62], [5, 1.67]] :
    [[2, -1.82], [7, -1.7], [11, -1.28], [14.62, -.67], [15.08, -.44], [15.26, -.12],
      [15.23, .24], [14.93, .53], [13.68, .83], [9, 1.37], [4, 1.67], [1, 1.74]];
  place(o, centre, frame, 1, () => {
    shell(o, o.far ? 22 : 46, rim.length - 1, (a, t) => {
      const [r = 1, d = 0] = rim[Math.round(t * (rim.length - 1))] ?? [];
      const radius = r * (1 + .009 * Math.sin(a * 4 + .6) + .004 * Math.cos(a * 9));
      const x = radius * Math.sin(a), z = radius * Math.cos(a);
      const bend = .11 * Math.sin(.35 * z + .1 * x) * (1 + .05 * z);
      return [x, d + bend + .085 * noise(x * .51, z * .76, d * .8), z];
    });
  });
}

const wrist: V3 = [28.13, 211.45, 20.98];
export const grasp: Limb = {
  start: [.83, .02, .56], forward: [-.55, 0, .84], end: [-.47, .76, -.44],
  rows: [
    [18.25, 189.4, 13.9, 10.4, 10.9], [21.2, 187.2, 18.1, 9.45, 9.87],
    [23.4, 184.9, 22.36, 7.83, 8.88], [26.9, 182.6, 26.12, 8.31, 8.05],
    [30.28, 181.55, 28.85, 8.14, 7.92], [33.5, 182.34, 31.68, 7.52, 7.28],
    [35.25, 184.51, 33.81, 7.28, 6.89], [35.91, 187.94, 34.39, 7.67, 7.21],
    [35.22, 192.11, 33.32, 8.34, 7.52], [33.64, 196.55, 30.72, 7.96, 7.09],
    [31.53, 201.96, 27.27, 6.42, 5.66], [29.18, 207.38, 23.28, 4.73, 4.14],
    [...wrist, 4.32, 3.81],
  ],
  sculpt: ([x, y, z], _a, j) => {
    const nearFold = -.48 * (x - 31) + .575 * (y - 188.7) - .662 * (z - 28.44);
    const shift = smooth(-5, -.35, nearFold) * Math.max(0, 1 - Math.abs(j - 6) / 4) * 2.91;
    const open = smooth(-6, -1.47, nearFold) * ([0, 0, -2.18, -2.67, -2.42, -1.48, 0, 1.63, 2.67, 1.93][j] ?? 0);
    return [x + shift * .48 + .48 * open, y - shift * .575 + .84 * open, z + shift * .662 + .25 * open];
  },
  finish: hand({
    left: true, wrist, back: frame[1], knuckles: onDisk(-12.32, -2.8, 1.94), width: 5.47,
    fingers: [
      [joint(-18.07, 2.68, .18, 1.72), joint(-15.69, 3.62, -1.91, 1.76),
        joint(-13.4, 3.19, -1.85, 1.92), joint(-11.58, 3.29, -1.76, 1.52)],
      [joint(-10.11, 1.81, 1.92, 1.32), joint(-6.67, 2.26, 2.25, 1.41), joint(-3.72, 2.96, 2.17, 1.14)],
      [joint(-9.87, -.93, 1.94, 1.29), joint(-5.65, -.19, 2.39, 1.45), joint(-2.23, .3, 2.39, 1.16)],
      [joint(-10.02, -4.0, 1.84, 1.27), joint(-6.56, -3.1, 2.21, 1.34), joint(-3.26, -2.41, 2.42, 1.16)],
      [joint(-10.89, -6.9, 1.69, 1.18), joint(-8.47, -5.99, 1.77, 1.19), joint(-6.24, -5.14, 1.91, 1.01)],
    ],
  }),
};

export const loss: Limb = {
  start: [-.821, -.21, -.51], forward: [-.48, 0, .85], end: [-.39, -.92, -.017],
  rows: [
    [-26.3, 182.02, -14.38, 10.89, 9.69], [-28.87, 178.39, -15.78, 9.88, 9.22],
    [-29.06, 173.72, -16.46, 7.91, 8.53], [-29.37, 169.49, -16.55, 7.51, 7.68],
    [-29.49, 168.52, -16.71, 7.16, 7.29],
  ],
  sculpt: ([x, y, z], a, j) => {
    const split = j < 2 ? 0 : (j - 1) * .27;
    const under = smooth(31, 22, -.885 * (x + 4) - .465 * (z + 1)) * ([4.25, -.45, -.46][j] ?? 0);
    return [x + .88 * under - .54 * split * Math.cos(7 * a), y + .65 * under + split * (1.28 * Math.sin(3 * a)
      + .75 * Math.sin(6 * a + 1.8) + .34 * Math.sin(9 * a - .5)), z + .47 * under + split * .56 * Math.sin(5 * a)];
  },
  tip: [-29.06, 168.34, -16.42],
};

export const missing: Limb = {
  start: [0, -1, .06], forward: [-.165, 0, .986], end: [.053, -.995, .09],
  rows: [
    [10.62, 107.3, 6.69, 12.62, 15.24], [10.55, 98.83, 6.22, 12.12, 14.77],
    [9.71, 88.14, 4.08, 10.75, 13.74], [9.34, 78.24, 2.49, 8.97, 11.48],
    [9.82, 71.36, 1.85, 8.54, 10.06], [11.42, 65.31, -.83, 7.5, 9.26],
    [13.56, 59.77, -3.68, 8.49, 10.37], [14.73, 52.26, -5.84, 9.56, 11.24],
    [14.86, 44.76, -6.37, 8.44, 9.82], [14.55, 33.25, -7.16, 6.62, 8.53],
    [14.2, 22.21, -7.84, 4.74, 6.77], [13.78, 16.02, -8.48, 6.0, 7.62],
    [13.62, 15.16, -8.52, 5.34, 6.84],
  ],
  sculpt: ([x, y, z], a, j) => {
    const crack = j > 10 ? .56 * Math.sin(4 * a + .2) - .41 * Math.sin(7 * a) : 0;
    return [x, y + crack, z];
  },
  tip: [12.95, 15.5, -8.6],
};

const heel: V3 = [-20.43, 3.52, .41];
export const pivot: Limb = {
  start: [-.234, -.969, .16], forward: [-.49, 0, .87], end: [.016, -1, .026],
  rows: [
    [-14.04, 107.73, -4.07, 12.51, 14.82], [-15.88, 98.23, -1.62, 12.52, 14.38],
    [-18.42, 88.31, .72, 11.44, 13.11], [-19.3, 79.88, 1.39, 9.79, 11.81],
    [-20.87, 71, 3.36, 9.19, 11.31], [-20.61, 66.2, 2.47, 8.35, 9.48],
    [-20.06, 61.72, .19, 7.77, 8.72], [-19.42, 56.45, -.92, 9.07, 10.6],
    [-18.95, 48.73, -1.56, 10.42, 11.33], [-19.59, 42.58, -1.82, 9.25, 10.46],
    [-20.72, 37.31, -.49, 6.57, 8.26], [-21.27, 22.55, -.09, 5.11, 6.9],
    [-20.52, 16.49, .15, 5.48, 6.71],
  ],
  finish: foot(false, heel, [-.773, -.125, .648], [-.093, 1, .075], .272, -1.15, true),
};

/** The modern studs end on the same plane. A narrow threaded stem shows
 * under the collar on the long pin. The toe tips also reach this plane. */
export function pins(o: Out): void {
  o.as('mount', () => {
    o.part('heel', () => {
      loft(o, [[heel[0], 0, heel[2], 1.54, 1.54], [-20.45, .19, .4, 1.74, 1.74],
        [-20.39, 4.78, .23, 1.79, 1.79]], [10, 16], undefined, undefined, 1);
    });
    o.part('peg', () => {
      const steps = o.far ? 4 : 17;
      shell(o, o.far ? 10 : 12, steps, (a, t) => {
        const j = Math.round(steps * t);
        const collar = j - (steps - 2);
        const height = [2.42, 2.57, 16.29][collar] ?? 2.39 * j / (steps - 3);
        const thread = o.far ? 0 : .111 * Math.cos(TAU * height / .78 - a);
        const r = [1.77, 1.81, 1.83][collar] ?? 1.18 + thread;
        return [11.98 + .074 * height + r * Math.sin(a), height, -7.11 - .047 * height + r * Math.cos(a)];
      });
    });
  });
}
