/**
 * Karl Bitter's four draped women, who carry the flanks' entablature. His keystones are in ./keystone.ts and his old masters in ./medallions.ts.
 * Evidence: Schneider 2019 (front-axis, zoomed): about 3 m tall, one arm raised to the head and one bent at the waist, their weight on one leg.
 */
import * as THREE from 'three';

import { cached } from '../lib/cache.js';
import { against, seenAt } from '../lib/shown.js';
import { CarvedBuilder, studInto } from './carve.js';
import { carvedGridInto, eyesInto, FACE, maskInto, ROUND, stemInto, STRANDS, type Vec2 } from './relief.js';

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** Stations of a stem: where it runs and how thick it is there. */
type Run = readonly (readonly [x: number, y: number, z: number, r: number])[];
function runInto(b: CarvedBuilder, run: Run, section: readonly Vec2[], s: 1 | -1 = 1): void {
  stemInto(b, run.map(([x, y, z]) => v3(s * x, y, z)), (k) => run[k]?.[3] ?? 0.05, section);
}

/** Their height from the base's top to the slab they carry. */
export const CARYATID_H = 3.2;
/** Degrees round the body from its left side over the front to its right; from there its sides run straight back to the wall. */
const ROUND_BODY = [3, 17, 31, 45, 58, 71, 84, 97, 110, 123, 136, 149, 163, 177] as const;
const BEHIND: readonly Vec2[] = [[-1, 0.07], [-1, 0], [1, 0], [1, 0.07]];
/** The body from the hem to the neck: height, how far its middle sways from the axis, half-width, half-depth, the depth of the folds, and how far the legs part. */
const BODY: readonly (readonly [y: number, sway: number, w: number, d: number, fold: number, part: number])[] = [
  [0.12, 0, 0.33, 0.27, 0.04, 0.03], [0.4, 0.01, 0.29, 0.25, 0.034, 0.06], [0.78, 0.03, 0.27, 0.25, 0.026, 0.08], [1.05, 0.045, 0.285, 0.27, 0.022, 0.07], [1.34, 0.05, 0.315, 0.28, 0.02, 0.02],
  [1.42, 0.05, 0.345, 0.31, 0.04, 0], [1.6, 0.045, 0.335, 0.3, 0.03, 0], [1.77, 0.03, 0.285, 0.255, 0.024, 0], [1.86, 0.025, 0.24, 0.215, 0, 0], [1.93, 0.02, 0.26, 0.24, 0.022, 0], [2.1, 0.005, 0.295, 0.275, 0.016, 0],
  [2.25, 0, 0.335, 0.265, 0.012, 0], [2.36, -0.005, 0.315, 0.2, 0, 0], [2.43, -0.01, 0.2, 0.15, 0, 0], [2.49, -0.015, 0.105, 0.11, 0, 0], [2.68, -0.02, 0.09, 0.095, 0, 0],
];

/** A draped woman carrying the entablature, the raised arm on the side `hand`. Origin at the middle of her base on the wall's face, +Z out. */
export function caryatid(hand: 1 | -1): THREE.BufferGeometry {
  return cached('hunt-caryatid', { hand }, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    [b.grime, b.under] = [0.12, 0.35];
    const rows = BODY.map(([y, sway, w, d, fold, part], j) => [...ROUND_BODY.map((deg, i) => {
      const a = (deg * Math.PI) / 180;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      // The free leg's knee comes forward through the cloth, a hollow parts the legs, and the overfold's hem dips between its folds.
      const knee = 0.1 * Math.exp(-(((y - 0.95) / 0.3) ** 2)) * Math.max(0, Math.cos(a - Math.PI / 2 + hand * 0.62)) ** 6;
      const between = part * Math.max(0, Math.cos(a - Math.PI / 2 - hand * 0.1)) ** 16;
      const breast = y > 2 && y < 2.3 ? 0.055 * Math.max(0, Math.cos(4 * (a - Math.PI / 4))) * Math.max(0, s) : 0;
      const ripple = i % 2 === 0 ? fold : -fold;
      return v3(-hand * sway + (w + ripple) * c, y - (j === 5 ? (i % 2 === 1 ? 0.05 : 0) + 0.12 * Math.max(0, -hand * c) : 0), 0.3 + (d + ripple + knee + breast - between) * s);
    }), ...BEHIND.map(([s, z]) => v3(-hand * sway + s * 0.98 * w, y, z))]);
    const close = (row: readonly THREE.Vector3[] | undefined): THREE.Vector3[] => (row ?? []).map((p) => v3(0, p.y, 0.15));
    carvedGridInto(b, [close(rows[0]), ...rows, close(rows.at(-1))], { wrapU: true, flip: true, soot: 0.12, gain: 0.8 });
    // Her head, a little turned, its hair rolled back from the brow and gathered behind.
    const head = new THREE.Matrix4().makeRotationY(-hand * 0.3).setPosition(-hand * 0.02, 2.79, 0.3);
    const mark = b.vertexCount;
    maskInto(b, FACE, 0.135, 0.185, 0.18);
    eyesInto(b, 0.135, 0.185, 0.18);
    for (const s of [1, -1] as const) runInto(b, [[0, 0.21, 0.06, 0.05], [0.1, 0.185, 0.07, 0.07], [0.16, 0.07, 0.03, 0.075], [0.15, -0.05, -0.02, 0.055], [0.08, -0.12, -0.08, 0.04]], STRANDS, s);
    b.soot = 0.12;
    studInto(b, v3(0, 0.05, -0.05), X, v3(0, 0.6, 0.8), 0.19, 0.2, 0.24, 8, { sink: 0.1 });
    studInto(b, v3(0, 0.05, -0.05), v3(-1, 0, 0), Y, 0.18, 0.2, 0.16, 8, { sink: 0.08, backShows: true });
    b.transform(mark, head);
    b.box([-0.2, 2.98, 0.02], [0.18, 3.08, 0.46]);
    b.box([-0.3, 3.07, 0], [0.3, CARYATID_H, 0.52]);
    b.box([-0.42, 0, 0], [0.42, 0.13, 0.62]);
    // One arm up with its hand at the head, one bent across the waist, holding the mantle that hangs from it.
    runInto(b, [[0.24, 2.27, 0.3, 0.1], [0.36, 2.35, 0.35, 0.095], [0.49, 2.5, 0.38, 0.08], [0.545, 2.58, 0.37, 0.08], [0.46, 2.72, 0.33, 0.066], [0.28, 2.92, 0.3, 0.05], [0.18, 2.98, 0.3, 0.05]], ROUND, hand);
    runInto(b, [[0.25, 2.28, 0.3, 0.1], [0.36, 2.16, 0.33, 0.09], [0.43, 1.98, 0.37, 0.08], [0.43, 1.9, 0.41, 0.078], [0.3, 1.87, 0.53, 0.062], [0.15, 1.92, 0.58, 0.045], [0.07, 1.95, 0.58, 0.045]], ROUND, hand === 1 ? -1 : 1);
    runInto(b, [[0.42, 1.93, 0.36, 0.06], [0.43, 1.6, 0.35, 0.095], [0.42, 1.1, 0.32, 0.11], [0.4, 0.72, 0.3, 0.05]], STRANDS, hand === 1 ? -1 : 1);
    // A fold of the mantle crosses from the shoulder to the hip.
    runInto(b, [[0.2, 2.3, 0.5, 0.03], [0.08, 2.12, 0.57, 0.05], [-0.1, 1.86, 0.54, 0.05], [-0.26, 1.68, 0.52, 0.04]], STRANDS, hand);
    for (const s of [-1, 1] as const) runInto(b, [[0.13, 0.17, 0.4, 0.06], [0.135, 0.17, 0.53, 0.06], [0.14, 0.15, 0.61, 0.035]], ROUND, s);
    // Seen from the top of the front steps, seven metres below; it is placed a tenth larger (./sculpture.ts).
    return against(seenAt(b.build(), { eyes: -7.3, out: 8.6, wall: true }), ['-z', 0]);
  });
}
