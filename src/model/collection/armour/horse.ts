/**
 * The horse under a bard, in its own frame: hooves on y = 0, facing +X, its right side at +Z, 1.5 m at the withers: a heavy horse with a deep
 * barrel, a broad chest, short strong legs and a thick arched neck carried upright, as the Met's mounted armours stand on (measured from the
 * Freyberg group's photograph against its rider: croup about 1.47 m, belly 0.8 m, knee 0.42 m, hock 0.45 m, the poll at 2.2 m and the ears nearly
 * as high as the helmet). Trunk, neck, head with its jaw and muzzle, ears, four legs with forearm and gaskin, knee and hock, fetlock, pastern
 * and hoof, and the tail. One foreleg may be raised and bent; the hind legs then stride. `horseLofts` gives the surfaces the bard is laid on.
 */
import { Vector3 } from './vec.js';

import { lerp } from './curve.js';
import { along } from './loft.js';
import type { Loft } from './loft.js';

export interface HorsePose {
  /** Which foreleg is raised: −1 the left (−Z), +1 the right (+Z), 0 neither; and how high, 0 to 1. */
  readonly raised: -1 | 0 | 1;
  readonly lift: number;
  /** How far the head is tucked toward the chest, 0 to 1. */
  readonly tuck: number;
  /**
   * A head and neck fitted to a photograph, in place of the tuck's: the poll's place (x forward, y up, in metres), the head bent at the poll
   * (radians, the muzzle toward the chest), then turned about the vertical through the poll (radians, toward the horse's left, −Z), and its
   * length from poll to chin. The neck's upper third arches forward to the new poll, its crest bowed up; its last fifth turns with the head,
   * 17/45 of the head's turn at the poll. Below 0.68 the neck is the tuck's, unchanged, unless `sink` lowers its middle line at 0.68 (metres).
   */
  readonly head?: { readonly poll: readonly [number, number]; readonly bend: number; readonly turn: number; readonly length: number; readonly sink?: number };
}

const Zs = new Vector3(0, 0, 1);
const UP = new Vector3(0, 1, 0);

export interface HorseLofts {
  /** Along the body, tail (−0.8) to breast (0.81): angle 0 is the top line, π/2 the right side, π the belly. */
  readonly trunk: Loft;
  /** Withers (0) to poll (1): angle 0 the crest, π the throat. */
  readonly neck: Loft;
  /** Poll (0) to muzzle (1): angle 0 the face, π the jaw. */
  readonly head: Loft;
  /** Dock (0) to the end of the hair (1): angle 0 the rear. */
  readonly tail: Loft;
  readonly poll: Vector3;
  /** The face's direction (forward of the head) and the head's axis (poll to muzzle). */
  readonly face: Vector3;
  readonly axis: Vector3;
  /** The head's side: its right, +Z until the head is turned. */
  readonly side: Vector3;
}

/** The trunk's sections: `[x, middle, top line, belly line, half width, top exponent, belly exponent]`. */
const TRUNK: readonly (readonly number[])[] = [
  [-0.8, 1.18, 1.27, 0.99, 0.06, 2, 2],
  [-0.76, 1.18, 1.36, 0.93, 0.2, 2.2, 2.2],
  [-0.65, 1.18, 1.44, 0.92, 0.262, 2.3, 2.3],
  [-0.49, 1.18, 1.475, 0.92, 0.285, 2.3, 2.3],
  [-0.32, 1.18, 1.45, 0.83, 0.28, 2.1, 2.3],
  [-0.12, 1.17, 1.415, 0.795, 0.285, 2, 2.3],
  [0.08, 1.16, 1.405, 0.82, 0.285, 1.9, 2.3],
  [0.26, 1.15, 1.43, 0.875, 0.272, 1.8, 2.3],
  [0.42, 1.15, 1.5, 0.945, 0.256, 1.65, 2.2],
  [0.56, 1.14, 1.475, 0.985, 0.24, 1.8, 2.2],
  [0.68, 1.13, 1.36, 1.0, 0.21, 2, 2.1],
  [0.77, 1.12, 1.25, 1.03, 0.145, 2, 2],
  [0.81, 1.11, 1.16, 1.06, 0.04, 2, 2],
];

export function horseLofts(pose: HorsePose): HorseLofts {
  const trunk = along(
    TRUNK.map(([x = 0, y = 1.2]) => [x, x, y, 0]),
    TRUNK.map(([x = 0, y = 1.2, top = 1.5, belly = 0.9, w = 0.2, nf = 2, nb = 2]) => [x, w, top - y, y - belly, 0, 0, nf, nb]),
    Zs,
    UP,
  );
  // The neck's middle line: it rises nearly upright from the chest and turns forward to the poll, more so as the head tucks.
  const tuck = pose.tuck;
  const fit = pose.head;
  const tucked = new Vector3(0.87 - 0.06 * tuck, 2.2 + 0.05 * tuck, 0);
  const poll = fit === undefined ? tucked : new Vector3(fit.poll[0], fit.poll[1], 0);
  const low = [
    [0, 0.49, 1.22, 0],
    [0.3, 0.59, 1.56, 0],
    [0.68, 0.675 - 0.02 * tuck, 1.93 + 0.01 * tuck - (fit?.sink ?? 0), 0],
  ];
  // [t, half width, crest, throat]
  const sections = [
    [0, 0.215, 0.36, 0.33, 0, 0, 1.75, 2.1],
    [0.3, 0.168, 0.27, 0.25, 0, 0, 1.6, 2],
    [0.68, 0.124, 0.175, 0.16, 0, 0, 1.55, 2],
    [1, 0.098, 0.12, 0.14, 0, 0, 1.7, 2],
  ];
  // A fitted head's neck: a point at 0.86 on the line along which the tuck's neck leaves 0.68, so that the curves below 0.68 keep their
  // tangents there and are unchanged; above it the neck arches forward to the new poll.
  const chord = (a: readonly number[], b: readonly number[]): number[] => a.map((v, k) => (k === 0 ? 0.86 : v + ((b[k] ?? v) - v) * (0.18 / 0.32)));
  const mid = low[2] ?? [];
  const crestward = new Vector3(-0.8, 0.6, 0);
  // A sunk neck runs from its lowered middle straight on to the fitted poll.
  const aim = fit?.sink === undefined ? tucked : poll;
  const tuckNeck = along([...low, [1, aim.x - 0.03, aim.y - 0.06, 0]], sections, Zs, crestward);
  const arched = fit === undefined ? tuckNeck : along([...low, chord(mid, [1, aim.x - 0.03, aim.y - 0.06, 0]), [1, poll.x - 0.03, poll.y - 0.06, 0]], [...sections.slice(0, 3), chord(sections[2] ?? [], sections[3] ?? []), ...sections.slice(3)], Zs, crestward);
  const turn = fit?.turn ?? 0;
  const neck: Loft =
    fit === undefined
      ? tuckNeck
      : {
          // Up to 0.68 the tuck's own neck, exactly; above it the arched one, which meets it there.
          ring: (t) => {
            if (t <= 0.68) return tuckNeck.ring(t);
            const r = arched.ring(t);
            const s = Math.min(1, (t - 0.68) / 0.32);
            // The crest's top third bowed up, 16 mm at most, two-thirds of the way to the poll; and the last fifth turned with the head.
            const bow = 0.016 * 6.75 * s * s * (1 - s);
            const k = Math.max(0, Math.min(1, (t - 0.8) / 0.2));
            const yaw = turn * (17 / 45) * k * k * (3 - 2 * k);
            return { ...r, fd: r.fd + bow, s: r.s.clone().applyAxisAngle(UP, yaw), f: r.f.clone().applyAxisAngle(UP, yaw) };
          },
        };
  // The head hangs from the poll: nearer upright as it tucks; a fitted head is bent at the poll and turned about the vertical through it.
  const lean = 0.6 - 0.32 * tuck - (fit?.bend ?? 0);
  const axis = new Vector3(Math.sin(lean), -Math.cos(lean), 0).applyAxisAngle(UP, turn);
  const face = new Vector3(Math.cos(lean), Math.sin(lean), 0).applyAxisAngle(UP, turn);
  const side = Zs.clone().applyAxisAngle(UP, turn);
  const length = fit?.length ?? 0.68;
  const at = (t: number): number[] => [t, poll.x + axis.x * length * t, poll.y + axis.y * length * t, poll.z + axis.z * length * t];
  const head = along(
    [at(-0.05), at(0.5), at(1.02)],
    // [t, half width, face, jaw]
    [
      [-0.05, 0.085, 0.06, 0.12, 0, 0, 2.2, 2],
      [0.12, 0.112, 0.1, 0.17, 0, 0, 2.5, 1.9],
      [0.3, 0.116, 0.106, 0.205, 0, 0, 2.5, 1.8],
      [0.5, 0.096, 0.094, 0.165, 0, 0, 2.4, 1.8],
      [0.7, 0.077, 0.08, 0.105, 0, 0, 2.3, 1.9],
      [0.88, 0.073, 0.077, 0.09, 0, 0, 2.2, 2],
      [0.97, 0.064, 0.064, 0.072, 0, 0, 2, 2],
      [1.02, 0.03, 0.03, 0.035, 0, 0, 2, 2],
    ],
    side,
    face,
  );
  // The tail hangs close behind the quarters.
  const tail = along(
    [
      [0, -0.77, 1.33, 0],
      [0.15, -0.84, 1.27, 0],
      [0.4, -0.875, 1.07, 0],
      [0.7, -0.87, 0.86, 0],
      [1, -0.835, 0.64, 0],
    ],
    [
      [0, 0.04, 0.04, 0.04],
      [0.15, 0.054, 0.05, 0.05],
      [0.4, 0.074, 0.062, 0.058],
      [0.7, 0.07, 0.06, 0.054],
      [0.9, 0.05, 0.045, 0.04],
      [1, 0.016, 0.016, 0.016],
    ],
    Zs,
    new Vector3(-1, 0, 0),
  );
  return { trunk, neck, head, tail, poll, face, axis, side };
}

/** A point of the side view: `[x, y]`, forward and up. */
export type P2 = readonly [number, number];

/** A foreleg's joints in the side view, and its pastern's slope in degrees forward of straight down. */
export interface ForeJoints {
  readonly elbow: P2;
  readonly knee: P2;
  readonly fetlock: P2;
  readonly coronet: P2;
  readonly pastern: number;
}

/** A hind leg's joints in the side view. */
export interface HindJoints {
  readonly stifle: P2;
  readonly hock: P2;
  readonly fetlock: P2;
  readonly coronet: P2;
}

/** One side's legs for a pose: `side` is −1 for the left (−Z) and 1 for the right, `foreZ` and `hindZ` where the legs stand across the horse. */
export interface SideJoints {
  readonly side: -1 | 1;
  readonly foreZ: number;
  readonly hindZ: number;
  readonly fore: ForeJoints;
  readonly hind: HindJoints;
}

/** The point `length` from `[x, y]` at `degrees` forward of straight down. */
const swing = (from: P2, length: number, degrees: number): [number, number] => {
  const a = (degrees * Math.PI) / 180;
  return [from[0] + length * Math.sin(a), from[1] - length * Math.cos(a)];
};
const between = (a: P2, b: P2, u: number): [number, number] => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
/**
 * A foreleg's joints: raised and bent by `lift` (0 standing, 1 as high as the Freyberg horse's, the forearm reaching forward and the hoof
 * hanging back), or standing `back` under the body while the other is raised.
 */
export function forelegJoints(lift: number, back: number): ForeJoints {
  // The raised leg's joints are read from the Freyberg horse's photograph: the knee 0.91 forward and 0.66 up, the cannon hanging back at 31
  // degrees and the hoof under it; the other foreleg then stands back under the body. The knee and fetlock are found from the standing elbow;
  // the raised leg's elbow is then carried 0.06 up and forward with the shoulder, so that the forearm stands about 40 degrees from upright, and
  // its fetlock is flexed so that the pastern runs back near level (horse-1's measures on the photograph, 2026-12-17).
  const base: [number, number] = [0.5 + 0.07 * lift - 0.14 * back, 0.875 + 0.055 * lift];
  const knee = swing(base, lerp(0.455, 0.432, lift), lerp(2, 51.5, lift) - 3 * back);
  const fetlock = swing(knee, 0.3, lerp(0, -31, lift));
  const elbow: [number, number] = [base[0] + 0.06 * lift, base[1] + 0.06 * lift];
  const pastern = 35 - 107 * lift - 8 * back;
  return { elbow, knee, fetlock, coronet: swing(fetlock, 0.065 + 0.02 * lift, pastern), pastern };
}


/** A hind leg's joints: `step` runs from −1 (trailing, stretched behind) through 0 (square) to 1 (stepped under the body). */
export function hindlegJoints(step: number): HindJoints {
  // The joints in three poses, each with its hoof flat on the ground.
  const key = (trail: P2, square: P2, lead: P2): [number, number] => (step < 0 ? between(square, trail, -step) : between(square, lead, step));
  return {
    stifle: key([-0.54, 0.87], [-0.44, 0.88], [-0.34, 0.87]),
    hock: key([-0.96, 0.47], [-0.62, 0.45], [-0.4, 0.45]),
    fetlock: key([-0.975, 0.135], [-0.6, 0.125], [-0.33, 0.125]),
    coronet: key([-0.94, 0.068], [-0.565, 0.068], [-0.295, 0.068]),
  };
}

/** Every leg's joints for a pose: the raised foreleg's side steps under behind, the other foreleg stands back and its hind leg trails. */
export function horseJoints(pose: HorsePose): readonly SideJoints[] {
  return ([-1, 1] as const).map((side) => {
    const raised = pose.raised === side;
    return {
      side,
      foreZ: side * 0.165,
      hindZ: side * 0.19,
      fore: forelegJoints(raised ? pose.lift : 0, pose.raised !== 0 && !raised ? pose.lift : 0),
      hind: hindlegJoints(pose.raised === 0 ? 0 : raised ? pose.lift : -pose.lift),
    };
  });
}


/** An offset `forward` along the level and `out` to the side, turned as the head is: forward is +X and out +Z until the head turns. */
export function headward(lofts: HorseLofts, forward: number, out: number): Vector3 {
  const level = new Vector3(lofts.side.z, 0, -lofts.side.x);
  return level.multiplyScalar(forward).addScaledVector(lofts.side, out);
}

