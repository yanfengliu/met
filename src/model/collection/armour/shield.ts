/**
 * Kunz Lochner's couter fan (23198, the front photograph 151931; DT271714): a shell standing in front of the bend of the elbow, round at its
 * end over the cop and pointed at its other end 10.5 cm inside the joint, 11.5 cm tall, domed a little, in a roped rim; an etched band runs
 * round inside the rim and an etched cross stands in the middle, its arms a centimetre wide and widening at their ends, drawn as the patch's
 * etched cells; two pins by the cop. Where it passes over the cop or the lames it lies on them (`under`). As the arm bends it turns out round
 * the elbow (`turn`), so that it stays clear of the forearm and faces out as on the mounted armour (DT271714). In the couter's frame
 * (./arm.ts `couter`: X out, Y up, Z forward), the joint at (0, -at, 0).
 */
import { rope } from './haute.js';
import { ETCHED } from './roles.js';
import { Vector3 } from './vec.js';

import type { Sculpt } from './sculpt.js';

export interface CouterShield {
  /** How far its point reaches inside the joint, and its round end outside it, over the cop (metres across the arm). */
  readonly inner: number;
  readonly outer: number;
  /** Its middle's height over the joint, its height, and how far in front of the joint it stands at its middle. */
  readonly up: number;
  readonly height: number;
  readonly stand: number;
  /** How far it turns out round the elbow (radians) when the arm is bent square; none on an arm bent less than 34 degrees. */
  readonly turn?: number;
}

/** The radius of the face under the fan at height `t` down the couter and angle `az` round it from the front (0 where there is none). */
export type Under = (t: number, az: number) => number;

const THICK = 0.002;
const ROPE = 0.0024;
/** How far over the face beneath its middle lies. */
const CLEAR = 0.005;
/** Where along it the round end gives way to the taper toward the point. */
const ROUND = 0.32;
/** The cross's middle along it (151931: its arms a centimetre wide, its ends 3 cm). */
const CROSS = 0.58;

/** The outline's half-height as a share of the whole: a round end at 0, widest at ROUND, a point at 1. */
function outline(u: number): number {
  if (u < ROUND) return Math.sqrt(Math.max(0, 1 - (1 - u / ROUND) ** 2));
  return Math.sin(((Math.PI / 2) * (1 - u)) / (1 - ROUND)) ** 0.8;
}

/** Whether the cell whose middle is (u, v) is etched: the band inside the rim, or the cross. */
function etchedAt(u: number, v: number): boolean {
  if (Math.abs(v) > 0.8 || u < 0.06 || u > 0.94) return true;
  const along = Math.abs(u - CROSS);
  const arm = Math.abs(v) < 0.1 && u > 0.27 && u < 0.88;
  const upright = along < 0.035 && Math.abs(v) < 0.75;
  const ends = ((u > 0.27 && u < 0.34) || (u > 0.82 && u < 0.88)) && Math.abs(v) < 0.3;
  const tops = Math.abs(v) > 0.55 && Math.abs(v) < 0.75 && along < 0.11;
  return arm || upright || ends || tops;
}

export function couterShield(sc: Sculpt, at: number, c: CouterShield, banded: boolean, under: Under, turn: number): void {
  const far = sc.level === 'far';
  const us = far ? [0, 0.2, 0.45, 0.7, 1] : [0, 0.06, 0.12, 0.2, 0.27, 0.34, 0.41, 0.47, 0.545, 0.615, 0.69, 0.76, 0.82, 0.88, 0.94, 1];
  const vs = far ? [-1, -0.5, 0, 0.5, 1] : [-1, -0.9, -0.8, -0.75, -0.55, -0.3, -0.1, 0.1, 0.3, 0.55, 0.75, 0.8, 0.9, 1];
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  // Its thickness across the turned forward axis.
  const across = new Vector3(sin, 0, cos);
  // u runs from the round end over the cop (0) to the point inside (1); v across, from the lower edge (-1) to the upper (1); side +1 the face.
  const middle = (u: number, v: number): Vector3 => {
    const x = c.outer - (c.inner + c.outer) * u;
    const y = -at + c.up + v * (c.height / 2) * outline(u);
    const dome = 0.009 * (1 - v * v) * Math.sin(Math.PI * u);
    const z = c.stand - 0.006 * (1 - u) ** 2 - 0.028 * u ** 2.5 + dome;
    const p = new Vector3(x * cos + z * sin, y, -x * sin + z * cos);
    // Laid on the cop or the lames where it would pass under them.
    const r = Math.hypot(p.x, p.z);
    const face = under(-y, Math.atan2(p.x, p.z));
    if (face > 0 && r < face + CLEAR) {
      p.x *= (face + CLEAR) / r;
      p.z *= (face + CLEAR) / r;
    }
    return p;
  };
  const point = (u: number, v: number, side: number): Vector3 => middle(u, v).addScaledVector(across, (side * THICK) / 2);
  const rows = (side: number): Vector3[][] => vs.map((v) => us.map((u) => point(u, v, side)));
  const front = rows(1);
  const rear = rows(-1);
  // Turned so that the face looks out along the turned forward axis.
  const im = Math.floor(us.length / 2);
  const jm = Math.floor(vs.length / 2);
  const o = front[jm]?.[im] ?? new Vector3();
  const facing = new Vector3()
    .subVectors(front[jm]?.[im + 1] ?? o, o)
    .cross(new Vector3().subVectors(front[jm + 1]?.[im] ?? o, o))
    .dot(across);
  const mid = (list: readonly number[], k: number): number => ((list[k] ?? 0) + (list[k + 1] ?? 0)) / 2;
  sc.patch(front, { flip: facing < 0, ...(banded && !far ? { role: (i: number, j: number) => (etchedAt(mid(us, i), mid(vs, j)) ? ETCHED : undefined) } : {}) });
  sc.patch(rear, { flip: facing >= 0 });
  const pairs: [Vector3[], Vector3[]][] = [
    [front[0] ?? [], rear[0] ?? []],
    [front[front.length - 1] ?? [], rear[rear.length - 1] ?? []],
  ];
  for (const [a, b] of pairs) {
    sc.strip(a, b);
    sc.strip(b, a);
  }
  if (far) return;
  // The roped rim round the outline, and two pins by the cop (151931).
  const fine = Array.from({ length: 31 }, (_, k) => k / 30);
  const rim = [...fine.map((u) => point(u, 1, 1)), ...fine.slice(1, -1).reverse().map((u) => point(u, -1, 1)), point(0, 1, 1)];
  rope(sc, rim, ROPE, 5);
  for (const v of [-0.45, -0.1]) {
    const p = point(0.16, v, 1);
    sc.pyramid(p.addScaledVector(across, 0.0005), across, 0.0034, 0.0026, 6);
  }
}
