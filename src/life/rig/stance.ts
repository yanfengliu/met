/**
 * What people do with their arms: where each wrist is, which way the fingers point and the palm faces, and how far the back leans.
 * Places are metres for a man 1.76 m tall who stands upright: +X to the left, +Y up from the floor, +Z ahead. They are choices, checked by eye.
 */
import { ACROSS, INWARD, toteWrist } from './handle.js';
import { arm } from './limbs.js';
import { MAP } from './map.js';
import { fromAxes, multiply, setAxis, within } from './quat.js';
import { B, RIGHT_ARM } from './skeleton.js';
import type { Figure, V3 } from './skeleton.js';
import type { Build } from './skin.js';
import type { Stance } from './stance-names.js';

interface Arm {
  readonly wrist: V3 | 'handles';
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
  phone: { right: { wrist: [0.068, 1.297, 0.383], elbow: [0.45, -0.85, -0.25], fingers: [-0.79, 0.45, 0.41], palm: [0.02, 0.67, -0.74] } },
  phoneTwo: {
    right: { wrist: [0.07, 1.286, 0.392], elbow: [0.45, -0.85, -0.25], fingers: [-0.79, 0.45, 0.41], palm: [0.02, 0.67, -0.74] },
    left: { wrist: [0.08, 1.264, 0.378], elbow: [0.5, -0.85, -0.2], fingers: [-0.78, 0.45, 0.42], palm: [0.02, 0.67, -0.74] },
  },
  photo: {
    right: { wrist: [0.084, 1.519, 0.4], elbow: [0.6, -0.8, 0.05], fingers: [-0.78, 0.6, 0.1], palm: [-0.05, 0.12, -0.99], lift: 7 },
    left: { wrist: [0.066, 1.462, 0.402], elbow: [0.6, -0.8, 0.05], fingers: [-0.34, 0.93, 0.1], palm: [-0.12, 0.1, -0.99], lift: 6 },
  },
  call: { right: { wrist: [0.122, 1.478, 0.004], elbow: [0.5, -0.8, 0.35], fingers: [-0.06, 0.97, 0.2], palm: [-0.99, -0.05, -0.05] } },
  pockets: both({ wrist: [0.182, 0.945, 0.055], elbow: [0.6, 0, -0.8], fingers: [-0.22, -0.9, 0.32], palm: [-0.95, 0.15, -0.1] }),
  pocket: { left: { wrist: [0.182, 0.945, 0.055], elbow: [0.6, 0, -0.8], fingers: [-0.22, -0.9, 0.32], palm: [-0.95, 0.15, -0.1] } },
  folded: {},
  /** The left thumb lies across the back of the right hand. The curled fingers catch its little-finger edge. */
  front: {
    left: { wrist: [0.073, 0.99, 0.285], elbow: [0.88, -0.5, 0.1], fingers: [-0.77, -0.6, 0.24], palm: [-0.085, -0.13, -0.98] },
    right: { wrist: [0.073, 0.99, 0.227], elbow: [0.88, -0.5, 0.1], fingers: [-0.62, -0.75, 0.16], palm: [-0.1, 0.03, -0.925] },
  },
  /** The heel of the left palm rests against the right knuckles. The right hand lies farther from the back. */
  behind: {
    left: { wrist: [0.04, 0.958, -0.207], elbow: [0.85, 0.1, -0.5], fingers: [-0.77, -0.65, 0.11], palm: [-0.4, 0.65, -0.72] },
    right: { wrist: [0.057, 0.965, -0.259], elbow: [0.85, 0.1, -0.5], fingers: [-0.78, -0.63, 0.06], palm: [0.1, 0.2, -0.95] },
  },
  tote: { right: { wrist: 'handles', elbow: [0.485, -0.85, 0.2], fingers: [-ACROSS[0], ACROSS[1], ACROSS[2]], palm: [-INWARD[0], INWARD[1], INWARD[2]] } },
  strap: {},
  hip: { left: { wrist: [0.222, 1.035, -0.005], elbow: [0.8, 0.1, -0.6], fingers: [-0.45, -0.4, 0.75], palm: [-0.75, -0.35, -0.6] } },
  map: both(MAP),
  point: { right: { wrist: [0.27, 1.5, 0.44], elbow: [0.45, -0.85, 0], fingers: [0.15, 0.32, 0.93], palm: [-0.75, -0.6, 0.25] } },
  /** The shoulder leans in. The reach itself is set from the glass in ./pose.ts. */
  touch: { lean: 5 },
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

/** A folded arm. Wrist in millimetres across the body, above the floor and ahead.
 * The remaining entries steer elbow, fingers and palm in hundredths of a direction vector. */
type Fold = readonly [across: number, up: number, ahead: number, out: number, forward: number, fingersUp: number, fingersForward: number, palmUp: number];
type Pair = readonly [left: Fold, right: Fold];

/** Left forearm above right. A short sleeve leaves the forearm bare.
 * A rolled cuff, a full knit and a jacket each change the height of the
 * crossing and the angle at which the hand cups the other arm.
 * First the narrow chest, then the broad one, in the same frame as SPECS. */
const FOLDS = {
  man: {
    short: [
      [[63, 1209, 197, 66, 27, 34, -2, -65], [96, 1099, 201, 79, 47, 5, 15, 42]],
      [[57, 1264, 199, 82, 38, 21, -7, -101], [114, 1151, 223, 97, 49, 0, 12, 15]],
    ],
    shirt: [
      [[62, 1242, 212, 86, 18, 30, -6, -68], [93, 1135, 233, 80, 48, -2, 11, 16]],
      [[59, 1260, 234, 95, 49, 25, 2, -105], [100, 1152, 248, 33, 97, -11, 13, 39]],
    ],
    knit: [
      [[43, 1276, 250, 110, 19, 27, -12, -105], [86, 1106, 263, 85, 95, -3, 10, 54]],
      [[71, 1329, 283, 136, 58, 11, -19, -97], [63, 1154, 291, 52, 131, 4, 12, 54]],
    ],
    coat: [
      [[58, 1255, 243, 104, 39, 26, -3, -91], [91, 1105, 262, 102, 76, -1, 14, 54]],
      [[68, 1295, 254, 118, 61, 19, -13, -81], [86, 1138, 280, 72, 91, 4, 5, 40]],
    ],
  },
  woman: {
    short: [
      [[69, 1224, 221, 127, 19, 14, -5, -69], [94, 1123, 226, 93, 63, 13, 14, 37]],
      [[70, 1289, 227, 89, 60, 16, -18, -105], [100, 1188, 246, 105, 72, 14, 15, 3]],
    ],
    shirt: [
      [[49, 1246, 244, 120, 13, 8, 8, -100], [99, 1149, 252, 113, 68, -4, 13, 26]],
      [[52, 1301, 276, 125, 44, 10, -6, -99], [80, 1206, 292, 100, 96, -14, 15, 24]],
    ],
    knit: [
      [[56, 1253, 220, 126, 22, 37, -17, -76], [102, 1099, 237, 41, 74, 8, 10, 53]],
      [[60, 1276, 234, 107, 50, 26, -12, -87], [80, 1137, 247, 73, 104, 5, 9, 48]],
    ],
    coat: [
      [[57, 1265, 244, 90, 57, 31, -13, -78], [98, 1132, 268, 100, 70, -2, 11, 54]],
      [[67, 1317, 269, 118, 81, 14, -9, -105], [79, 1183, 284, 90, 121, -6, 12, 49]],
    ],
  },
} as const satisfies Record<Figure['name'], Record<Exclude<NonNullable<Build['sleeve']>, 'trench'>, readonly [Pair, Pair]>>;

/** The long coat has fuller sleeves. Lift the upper wrist and clear
 * the double front with the lower arm. Sizes run from slim to round. */
const TRENCH: readonly [Pair, Pair] = [
  [[62, 1304, 252, 104, 73, 17, -18, -77], [86, 1124, 286, 115, 88, 3, 5, 51]],
  [[67, 1351, 283, 123, 88, 7, -16, -94], [58, 1173, 307, 129, 162, 2, -4, 70]],
];

function folded(figure: Figure, build: Build): Spec {
  const [slim, broad] = build.sleeve === 'trench' ? TRENCH : FOLDS[figure.name][build.sleeve ?? 'short'];
  const deep = build.sleeve === 'trench' ? 1.13 : 1.24;
  const t = Math.min(1, Math.max(0, (build.deep - 0.93) / (deep - 0.93)));
  const side = (i: 0 | 1): Arm => {
    const at = (j: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7): number => slim[i][j] + t * (broad[i][j] - slim[i][j]);
    return {
      wrist: [-at(0) / 1000, at(1) / 1000, at(2) / 1000],
      elbow: [at(3) / 100, -0.8, at(4) / 100],
      fingers: [-0.9, at(5) / 100, at(6) / 100],
      palm: [0.35, at(7) / 100, -0.9],
    };
  };
  return { left: side(0), right: side(1) };
}

/** Hook the thumb around the outer edge of the backpack strap and rest the
 * fingertips on the padding. A jacket lifts the strap farther off the chest.
 * The arms keep their length while the shoulder and ribs widen separately. */
function backpack(figure: Figure, build: Build): Spec {
  const elbow: V3 = [0.5, -0.85, -0.1], coat = build.sleeve === 'coat', extra = build.deep - 1;
  if (figure.name === 'woman') {
    if (coat) return { right: { elbow, wrist: [0.162, 1.217, 0.149], fingers: [-0.14, 1, 0.266], palm: [-0.5, 0.08, -0.85] } };
    const ahead = build.sleeve === 'knit' ? 0.133 - 0.065 * extra : 0.138;
    // The thinner cloth of a summer top lets the pad lie closer to the ribs.
    const thin = build.sleeve === 'short';
    return { right: { elbow, wrist: [0.158, 1.235, ahead], fingers: [-0.125, 1, thin ? 0.124 : 0.13], palm: [thin ? -0.65 : -0.67, 0.08, -0.85] } };
  }
  const ahead = coat ? 0.145 : build.sleeve === 'knit' ? 0.136 : build.sleeve === 'shirt' ? 0.131 : 0.129;
  return {
    right: {
      elbow,
      wrist: [0.161 + (coat ? 0.01 : -0.025) * extra, coat ? 1.252 : 1.242, ahead - 0.05 * extra],
      fingers: [coat ? -0.32 : -0.25, 1, 0.31 + 0.17 * extra],
      palm: [-(coat ? 0.24 : 0.39) - 0.55 * extra, 0.08, -0.85],
    },
  };
}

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
  const spec: Spec = stance === 'folded' ? folded(figure, build) : stance === 'strap' ? backpack(figure, build) : SPECS[stance], k = figure.height / 1.76, lean = spec.lean ?? 0;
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
    const elbow = unit(flip(s.elbow));
    const upper = Math.abs(figure.offsets[B.forearm + o]?.[0] ?? 0.3), fore = Math.abs(figure.offsets[B.hand + o]?.[0] ?? 0.26);
    let hand: V3;
    if (s.wrist === 'handles') hand = toteWrist(figure, build);
    else {
      const [out, up, ahead] = s.wrist;
      const wider = out > 0.09 ? (build.wide - 1) * WIDER : 0;
      const deeper = Math.sign(ahead) * (build.deep - 1) * DEEPER * Math.min(1, Math.abs(ahead) / 0.12);
      // Keep the wrist spacing tied to the paper, even on broad shoulders.
      if (stance === 'map') {
        const half = out * (figure.name === 'man' ? 1 : 0.9) - Math.abs(figure.offsets[B.arm]?.[0] ?? 0) * (build.shoulders - 1);
        hand = flip([half, up * k, (ahead + deeper) * k]);
      } else hand = flip([(out + wider) * k, up * k, (ahead + deeper) * k]);
    }
    arm(q, 4, 8, sign, p[0], p[1], p[2], hand[0], hand[1], hand[2], upper, fore, elbow[0], elbow[1], elbow[2]);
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
