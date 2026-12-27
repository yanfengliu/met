/**
 * A head in the round, turned aside and leaning, for the portraits beside the front's arches: the face of ./face.ts on a skull whose sides run back to the ears, flattened toward
 * the stone behind it as a relief is. The finish draws its lids, lips and nostrils (../finish-carving.ts).
 * Units metres; the head stands on an upright plane, its back left open inside what it is let into.
 */
import * as THREE from 'three';

import { FACE, LEAF, leafMark } from '../finish-carving.js';
import type { CarvedBuilder } from './carve.js';
import { MIDDLE, OUTLINE, standsOut, type Skull } from './face.js';
import { ramp, reliefInto, table, type Vec2 } from './relief.js';

export interface Head {
  /** Half the face's width, and half its height from the chin to the hairline. */
  readonly w: number;
  readonly h: number;
  /** Which way he looks, in degrees: from straight out toward +X, and downward. */
  readonly turn: number;
  readonly nod: number;
  /** The middle between the ears, over the plane behind. */
  readonly at: readonly [number, number, number];
  /** How far round the far side it is carved, as a share of the half face, and the height where hair or a cap takes over. */
  readonly far: number;
  readonly crown: number;
  /** The outline of his own jaw, in place of the common one: heights and half widths, from the chin up. */
  readonly jaw?: readonly Vec2[];
  /** Whether the back of the skull shows on the side toward us. */
  readonly back?: boolean;
}

/** How far behind the cheeks' plane the ears stand, in half widths of the face, and how much of its depth the relief keeps. */
const DEEP = 0.45;
const RELIEF = 0.75;
/** A man's skull: ./face.ts below the brow but for a broader jaw, and over it wider, then round to the crown, half as high again as the hairline. */
const SKULL: Skull = {
  outline: [...OUTLINE.filter(([v]) => v < -0.9), [-0.86, 0.68], [-0.72, 0.84], [-0.5, 0.94], [-0.25, 0.98], [0, 1], [0.35, 1], [0.7, 1.05], [1, 1.03], [1.2, 0.94], [1.36, 0.74], [1.46, 0.42], [1.5, 0.05]],
  middle: [...MIDDLE.filter(([v]) => v < 0.5), [0.65, 1.04], [1, 0.86], [1.2, 0.56], [1.36, 0.2], [1.46, -0.16], [1.5, -DEEP]],
  lean: 0.05,
  deep: DEEP,
};
/** How far the back of the skull stands behind the ears, by height. */
const BACK: readonly Vec2[] = [[-1, 0.5], [-0.3, 0.8], [0.1, 1.15], [0.6, 1.3], [1, 1.2], [1.3, 0.85], [1.46, 0.4], [1.5, 0.05]];
const ROWS = [-1, -0.93, -0.8, -0.66, -0.53, -0.42, -0.275, -0.22, -0.08, 0.06, 0.15, 0.225, 0.35, 0.6, 0.9, 1.15, 1.32, 1.44];
const COLUMNS = [0, 0.1, 0.25, 0.42, 0.58, 0.76, 0.92, 1];

/** Puts a point of the head, in half widths, half heights and half widths, where the turned head has it. */
export function onHead({ w, h, turn, nod, at }: Head): (x: number, v: number, z: number) => THREE.Vector3 {
  const lean = new THREE.Matrix4().makeRotationX((nod * Math.PI) / 180);
  const m = new THREE.Matrix4().makeRotationY((turn * Math.PI) / 180).multiply(lean);
  return (x, v, z) => {
    const p = new THREE.Vector3(x * w, v * h, (z + DEEP) * w).applyMatrix4(m);
    return p.set(at[0] + p.x, at[1] + p.y, at[2] + RELIEF * p.z);
  };
}

/** Keeps a point before the plane that everything is closed down to. */
const before = (p: THREE.Vector3, back: number): THREE.Vector3 => p.setZ(Math.max(p.z, back + 0.002));

/** Lays the head, closed down to the plane z = `back`. */
export function headInto(b: CarvedBuilder, head: Head, back: number): void {
  const put = onHead(head);
  const skull = head.jaw === undefined ? SKULL : { ...SKULL, outline: [...head.jaw, ...SKULL.outline.filter(([v]) => v > (head.jaw?.at(-1)?.[0] ?? -1))] };
  // Under the ears the jaw's edge climbs toward them.
  const point = (u: number, v: number): THREE.Vector3 => {
    // From 1 to 2 it goes on behind the ear to the middle of the back.
    const [round, side] = [Math.max(0, Math.abs(u) - 1) * (Math.PI / 2), Math.sign(u) * Math.min(1, Math.abs(u))];
    const x = side * table(skull.outline, v) * Math.cos(round);
    return before(put(x, v + 0.25 * ramp(-0.2, -1, v) * Math.min(1, Math.abs(u)) ** 5, round > 0 ? -DEEP - table(BACK, v) * Math.sin(round) : standsOut(x, v, skull)), back);
  };
  const near = head.turn > 0 ? -1 : 1;
  const columns = [...COLUMNS.slice(1).reverse().map((u) => near * u), ...(head.back === true ? [1.35, 1.7] : []).map((u) => near * u), ...COLUMNS.filter((u) => u <= head.far).map((u) => -near * u)].sort((p, q) => p - q);
  const rows = ROWS.filter((v) => v <= head.crown);
  const place = (i: number, j: number): Vec2 => [(columns[i] ?? 0) * table(skull.outline, rows[j] ?? 0) * FACE.w, FACE.y + (rows[j] ?? 0) * FACE.h];
  reliefInto(b, rows.map((v) => columns.map((u) => point(u, v))), (i, j) => place(i, j)[1] / LEAF.along, back, { mark: (i, j) => leafMark('face', place(i, j)[0]) });
}

/** The ear on the side toward us, seen from its own side: how far back from its middle and how high, in half widths of the face, for each ring from the hollow out. */
const EAR: readonly (readonly [size: number, high: number, soot: number])[] = [[0, 0.02, 0.95], [0.5, 0.03, 0.7], [0.74, 0.13, 0.05], [1, 0, 0.6]];
export function earInto(b: CarvedBuilder, head: Head, back: number): void {
  const put = onHead(head);
  const near = head.turn > 0 ? -1 : 1;
  const rings = EAR.map(([size, high]) => Array.from({ length: 9 }, (_, k) => {
    const a = (2 * Math.PI * k) / 9;
    // Upright, broader over its middle, and leaning back.
    const y = 0.42 * size * Math.sin(a);
    return before(put(near * (1.0 + high), 0.07 + (y * head.w) / head.h, -0.56 - 0.24 * size * Math.cos(a) * (1 + 0.5 * Math.sin(a)) - 0.25 * y), back);
  }));
  // Seen from its own side it runs round the other way on the left of a head than on the right.
  const order = near > 0 ? rings : rings.map((ring) => [...ring].reverse());
  reliefInto(b, [...order].reverse(), (_i, j) => EAR[EAR.length - 1 - j]?.[2] ?? 0.5, back, { wrapU: true });
}
