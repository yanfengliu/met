/**
 * What people do with their arms: where each wrist is, which way the fingers point and the palm faces, and how far the back leans.
 * Places are metres for a man 1.76 m tall who stands upright: +X to the left, +Y up from the floor, +Z ahead. They are choices, checked by eye.
 */
import { arm } from './limbs.js';
import { fromAxes, multiply, setAxis, within } from './quat.js';
import { B, RIGHT_ARM } from './skeleton.js';
import type { Figure, V3 } from './skeleton.js';
import type { Build } from './skin.js';
import type { Stance } from './stance-names.js';

interface Arm {
  readonly wrist: V3;
  /** Ways the elbow, the fingers and the palm point. */
  readonly elbow: V3;
  readonly fingers: V3;
  readonly palm: V3;
  /** Degrees the shoulder is pushed or drawn up. */
  readonly lift?: number;
}

interface Spec {
  /** Seen for the left arm: a right arm is given as its mirror image. Absent: that arm hangs. */
  readonly left?: Arm;
  readonly right?: Arm;
  /** Degrees the back leans forward. */
  readonly lean?: number;
}

const both = (a: Arm): Spec => ({ left: a, right: a });

const SPECS = {
  // A phone lies slantwise across the palm (../wear/held.ts), so the fingers point aslant when it stands upright.
  phone: { right: { wrist: [0.088, 1.152, 0.252], elbow: [0.45, -0.85, -0.25], fingers: [-0.71, 0.35, 0.61], palm: [0.03, 0.76, -0.64] } },
  phoneTwo: {
    right: { wrist: [0.084, 1.152, 0.25], elbow: [0.45, -0.85, -0.25], fingers: [-0.71, 0.35, 0.61], palm: [0.03, 0.76, -0.64] },
    left: { wrist: [0.088, 1.128, 0.238], elbow: [0.5, -0.85, -0.2], fingers: [-0.74, 0.35, 0.57], palm: [0.03, 0.74, -0.67] },
  },
  photo: {
    right: { wrist: [0.084, 1.519, 0.4], elbow: [0.6, -0.8, 0.05], fingers: [-0.78, 0.6, 0.1], palm: [-0.05, 0.12, -0.99], lift: 7 },
    left: { wrist: [0.066, 1.462, 0.402], elbow: [0.6, -0.8, 0.05], fingers: [-0.34, 0.93, 0.1], palm: [-0.12, 0.1, -0.99], lift: 6 },
  },
  call: { right: { wrist: [0.122, 1.478, 0.004], elbow: [0.5, -0.8, 0.35], fingers: [-0.06, 0.97, 0.2], palm: [-0.99, -0.05, -0.05] } },
  pockets: both({ wrist: [0.182, 0.945, 0.055], elbow: [0.6, 0, -0.8], fingers: [-0.22, -0.9, 0.32], palm: [-0.95, 0.15, -0.1] }),
  pocket: { left: { wrist: [0.182, 0.945, 0.055], elbow: [0.6, 0, -0.8], fingers: [-0.22, -0.9, 0.32], palm: [-0.95, 0.15, -0.1] } },
  folded: {
    left: { wrist: [-0.095, 1.22, 0.19], elbow: [0.55, -0.8, 0.1], fingers: [-0.9, 0.12, -0.42], palm: [0.35, -0.2, -0.9] },
    right: { wrist: [-0.08, 1.165, 0.212], elbow: [0.55, -0.8, 0.1], fingers: [-0.9, 0.02, -0.42], palm: [0.35, -0.1, -0.9] },
  },
  /** One hand over the other wrist, low in front. */
  front: {
    left: { wrist: [0.05, 0.925, 0.228], elbow: [0.8, -0.1, -0.5], fingers: [-0.8, -0.56, 0.12], palm: [-0.12, -0.06, -0.98] },
    right: { wrist: [0.062, 0.95, 0.2], elbow: [0.8, -0.1, -0.5], fingers: [-0.7, -0.7, 0.05], palm: [-0.1, 0.05, -0.98] },
  },
  behind: both({ wrist: [0.055, 0.955, -0.175], elbow: [0.85, 0.1, -0.5], fingers: [-0.75, -0.65, -0.05], palm: [-0.1, 0.2, -0.95] }),
  strap: { right: { wrist: [0.166, 1.225, 0.152], elbow: [0.5, -0.85, -0.1], fingers: [-0.14, 0.95, 0.2], palm: [-0.5, 0.1, -0.85] } },
  hip: { left: { wrist: [0.222, 1.035, -0.005], elbow: [0.8, 0.1, -0.6], fingers: [-0.45, -0.4, 0.75], palm: [-0.75, -0.35, -0.6] } },
  map: both({ wrist: [0.118, 1.13, 0.255], elbow: [0.5, -0.85, -0.2], fingers: [-0.9, 0.22, 0.38], palm: [0.03, 0.78, -0.62] }),
  point: { right: { wrist: [0.27, 1.5, 0.44], elbow: [0.45, -0.85, 0], fingers: [0.15, 0.32, 0.93], palm: [-0.75, -0.6, 0.25] } },
  /** A finger on a ticket machine's screen, two thirds of a metre ahead and as high as the shoulder. */
  touch: { right: { wrist: [0.1, 1.34, 0.405], elbow: [0.5, -0.85, -0.1], fingers: [-0.14, 0.3, 0.94], palm: [-0.2, -0.93, 0.27] } },
  cup: { right: { wrist: [0.15, 1.105, 0.25], elbow: [0.4, -0.85, -0.35], fingers: [-0.35, 0.1, 0.93], palm: [-0.93, 0.05, -0.35] } },
  /** A coat lies over the forearm (../wear/coat.ts), so that is nearly level. */
  coat: { left: { wrist: [0.105, 1.125, 0.255], elbow: [0.5, -0.85, -0.25], fingers: [-0.62, 0.05, 0.78], palm: [-0.8, -0.12, -0.6] } },
  chin: {
    right: { wrist: [0.035, 1.44, 0.16], elbow: [0.35, -0.93, 0.15], fingers: [-0.25, 0.93, -0.1], palm: [-0.35, 0.05, -0.93] },
    left: { wrist: [-0.06, 1.13, 0.185], elbow: [0.6, -0.78, 0.05], fingers: [-0.93, 0.05, -0.3], palm: [0.2, 0.55, -0.8] },
  },
  /** On one knee before a child: both hands on the thigh that is up, the right over the left. */
  kneel: {
    left: { wrist: [0.125, 1.045, 0.27], elbow: [0.75, -0.3, -0.55], fingers: [-0.5, -0.12, 0.86], palm: [-0.15, -0.97, -0.15] },
    right: { wrist: [-0.02, 1.065, 0.315], elbow: [0.7, -0.45, -0.5], fingers: [-0.86, -0.08, 0.5], palm: [-0.1, -0.98, -0.1] },
    lean: 13,
  },
  /** Seated: the thighs lie level with the hips. */
  lap: both({ wrist: [0.142, 1.075, 0.245], elbow: [0.75, -0.2, -0.6], fingers: [-0.32, -0.22, 0.92], palm: [-0.15, -0.95, -0.2] }),
  clasped: both({ wrist: [0.062, 1.05, 0.36], elbow: [0.75, -0.45, -0.4], fingers: [-0.6, -0.15, 0.78], palm: [-0.72, 0.3, -0.5], }),
  elbows: { ...both({ wrist: [0.055, 1.055, 0.52], elbow: [0.7, -0.7, 0], fingers: [-0.45, -0.25, 0.85], palm: [-0.85, -0.05, -0.45] }), lean: 27 },
  /** ./pose.ts then sets the hands down on the seat. */
  leanBack: { ...both({ wrist: [0.27, 0.93, -0.3], elbow: [0.2, 0.1, -0.97], fingers: [0.5, -0.15, -0.85], palm: [0.1, -0.98, 0.1], lift: 9 }), lean: -21 },
} as const satisfies Record<Stance, Spec>;

export interface Arms {
  readonly lean: number;
  /** Local turns of shoulder, arm, forearm and hand for the left, then the right; and whether that arm is held at all. */
  readonly turns: Float32Array;
  readonly holds: readonly [boolean, boolean];
}

/** How much farther out and ahead (or back) hands lie on a body that much wider and deeper than the figure, metres for each whole of its girth. */
const WIDER = 0.15, DEEPER = 0.16;
const known = { man: new WeakMap<Build, Map<Stance, Arms>>(), woman: new WeakMap<Build, Map<Stance, Arms>>() };

const unit = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
};

/** The arms' turns for a stance, worked out once for each person. */
export function armsOf(figure: Figure, build: Build, stance: Stance): Arms {
  let own = known[figure.name].get(build);
  if (own === undefined) known[figure.name].set(build, (own = new Map<Stance, Arms>()));
  const done = own.get(stance);
  if (done !== undefined) return done;
  const spec: Spec = SPECS[stance], k = figure.height / 1.76, lean = spec.lean ?? 0;
  const q = new Float32Array(16), turns = new Float32Array(32), t = new Float32Array(16);
  for (let a = 0; a < 8; a++) turns[a * 4 + 3] = 1;
  for (const side of [0, 1] as const) {
    const s = side === 0 ? spec.left : spec.right, sign = side === 0 ? 1 : -1, o = side * RIGHT_ARM;
    if (s === undefined) continue;
    // Back and shoulder in the pose that ./pose.ts gives a standing person: three spine joints that share the lean.
    const chain = [B.hips, B.spine, B.spine1, B.spine2, B.shoulder + o, B.arm + o];
    let p: V3 = [0, 0, 0];
    setAxis(q, 0, 0, 1, 0, 0);
    chain.forEach((j) => {
      const at = figure.offsets[j] ?? [0, 0, 0];
      const [x, y, z, w] = [q[0] ?? 0, q[1] ?? 0, q[2] ?? 0, q[3] ?? 1];
      const tx = 2 * (y * at[2] - z * at[1]), ty = 2 * (z * at[0] - x * at[2]), tz = 2 * (x * at[1] - y * at[0]);
      p = [p[0] + at[0] + w * tx + y * tz - z * ty, p[1] + at[1] + w * ty + z * tx - x * tz, p[2] + at[2] + w * tz + x * ty - y * tx];
      if (j === B.spine || j === B.spine1 || j === B.spine2) {
        setAxis(t, 0, 1, 0, 0, ((lean / 3) * Math.PI) / 180);
        multiply(q, 0, t, 0, q, 0);
      } else if (j === B.shoulder + o) {
        setAxis(t, 0, 0, 0, 1, (sign * (s.lift ?? 0) * Math.PI) / 180);
        multiply(q, 0, t, 0, q, 0);
        turns.set(t.subarray(0, 4), side * 16);
      }
    });
    const flip = (v: V3): V3 => [sign * v[0], v[1], v[2]];
    const [out, up, ahead] = s.wrist, wrist = flip([out + (out > 0.09 ? (build.wide - 1) * WIDER : 0), up, ahead + Math.sign(ahead) * (build.deep - 1) * DEEPER * Math.min(1, Math.abs(ahead) / 0.12)]), elbow = unit(flip(s.elbow));
    const upper = Math.abs(figure.offsets[B.forearm + o]?.[0] ?? 0.3), fore = Math.abs(figure.offsets[B.hand + o]?.[0] ?? 0.26);
    arm(q, 4, 8, sign, p[0], p[1], p[2], wrist[0] * k, wrist[1] * k, wrist[2] * k, upper, fore, elbow[0], elbow[1], elbow[2]);
    const f = unit(flip(s.fingers)), p0 = flip(s.palm), d = p0[0] * f[0] + p0[1] * f[1] + p0[2] * f[2], palm = unit([p0[0] - f[0] * d, p0[1] - f[1] * d, p0[2] - f[2] * d]);
    const x: V3 = [sign * f[0], sign * f[1], sign * f[2]], y: V3 = [-palm[0], -palm[1], -palm[2]];
    fromAxes(q, 12, x[0], x[1], x[2], y[0], y[1], y[2], x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]);
    const at = side * 16;
    within(q, 0, q, 4, turns, at + 4);
    within(q, 4, q, 8, turns, at + 8);
    within(q, 8, q, 12, turns, at + 12);
  }
  const arms: Arms = { lean, turns, holds: [spec.left !== undefined, spec.right !== undefined] };
  own.set(stance, arms);
  return arms;
}

