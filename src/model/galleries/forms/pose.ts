/**
 * How a figure stands or sits: its joints in metres, for a body 1.48 m from its soles to the pit of its neck, facing +Z. A pose is a handful of words, so a
 * work's record can carry it (./figure.ts). Worker-safe.
 */
import { bend } from '../../collection/roman/frame.js';
import { add, cross, lerp, mad, norm, rot, rotX, rotY, rotZ, sub } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';

export type Stance = 'stand' | 'contra' | 'stride' | 'dance' | 'gaja' | 'lotus' | 'ease' | 'pendant' | 'throne' | 'kneel' | 'squat' | 'recline' | 'ankles' | 'ride' | 'arabesque' | 'lounge';
/** What an arm does. `fear not` and `giving` are the Buddhist gestures of an open hand, up and down. */
export type Arm = 'down' | 'fear not' | 'giving' | 'lap' | 'earth' | 'chest' | 'pray' | 'teach' | 'hip' | 'out' | 'up' | 'gather' | 'bind' | 'hold' | 'high hold' | 'belly' | 'knee' | 'across' | 'behind' | 'stump' | 'elbow' | 'rest';
export type Grip = 'open' | 'fist' | 'soft' | 'none';

export interface Limb {
  readonly root: V3;
  readonly joint: V3;
  readonly end: V3;
  /** Where the hand or the foot points, and what its palm or sole's back faces. */
  readonly tip: V3;
  readonly face: V3;
  readonly grip: Grip;
  /** How much of the arm is there: 1 all, 0.5 to the elbow. */
  readonly left: number;
}
export interface Bones {
  readonly pelvis: V3;
  readonly waist: V3;
  readonly chest: V3;
  readonly neck: V3;
  /** The body's lean and turn at the pelvis and the chest, degrees: forward, to its left, tilted. */
  readonly hips: V3;
  readonly ribs: V3;
  readonly head: V3;
  readonly legs: readonly [Limb, Limb];
  readonly arms: readonly Limb[];
}
const THIGH = 0.43, SHIN = 0.415, UPPER = 0.29, FORE = 0.25;

/** The wearer's right hand is at −X. */
const mirrored = (v: V3, side: number): V3 => [v[0] * side, v[1], v[2]];

interface Reach { readonly to: V3; readonly hint: V3; readonly tip: V3; readonly face: V3; readonly grip: Grip }
/** Where each arm's hand goes from its shoulder, for the arm at +X; heights and depths in metres from the shoulder. */
const REACH: Readonly<Record<Exclude<Arm, 'stump' | 'elbow'>, Reach>> = {
  down: { to: [0.085, -0.52, 0.05], hint: [0.6, 0, -1], tip: [0.02, -1, 0.12], face: [-1, 0, 0.25], grip: 'soft' },
  'fear not': { to: [0.05, -0.13, 0.27], hint: [0.75, -1, -0.3], tip: [0, 1, 0.1], face: [0, 0, 1], grip: 'open' },
  giving: { to: [0.07, -0.44, 0.17], hint: [1, 0, -0.8], tip: [0, -1, 0.15], face: [0, 0, 1], grip: 'open' },
  lap: { to: [-0.1, -0.455, 0.215], hint: [1, -0.1, -0.35], tip: [-1, 0, 0.1], face: [0, 1, 0.25], grip: 'open' },
  earth: { to: [0.13, -0.42, 0.3], hint: [1, 0, -0.5], tip: [0, -1, 0.25], face: [0, 0.2, -1], grip: 'open' },
  chest: { to: [-0.11, -0.13, 0.17], hint: [0.8, -1, -0.1], tip: [-0.9, 0.35, 0.1], face: [0, 0, -1], grip: 'soft' },
  pray: { to: [-0.168, -0.15, 0.2], hint: [0.9, -1, 0], tip: [0, 1, 0.12], face: [-1, 0, 0], grip: 'open' },
  teach: { to: [-0.09, -0.13, 0.2], hint: [0.9, -0.8, 0], tip: [-0.35, 0.9, 0.1], face: [-0.4, 0, 1], grip: 'soft' },
  hip: { to: [0.0, -0.42, 0.05], hint: [1, 0.05, -0.5], tip: [-0.5, -0.8, 0.4], face: [-1, 0, 0], grip: 'soft' },
  out: { to: [0.37, -0.2, 0.18], hint: [0.3, -1, -0.4], tip: [0.8, 0.2, 0.4], face: [0, 0.6, 1], grip: 'open' },
  // A bather gathers her hair behind one ear and binds it over the crown.
  gather: { to: [-0.042, 0.177, -0.046], hint: [1, 0.6, 0.1], tip: [-0.63, 0.58, -0.26], face: [-1, -0.3, 0.25], grip: 'soft' },
  bind: { to: [-0.059, 0.332, 0.004], hint: [1, 0.35, 0.2], tip: [-1, -0.14, -0.18], face: [0, -1, 0], grip: 'soft' },
  up: { to: [0.13, 0.4, 0.1], hint: [1, 0, -0.2], tip: [0, 1, 0], face: [0, 0, 1], grip: 'fist' },
  hold: { to: [0.02, -0.27, 0.27], hint: [0.7, -1, -0.5], tip: [-0.1, 0.1, 1], face: [-1, 0, 0], grip: 'fist' },
  'high hold': { to: [0.13, 0.05, 0.27], hint: [0.8, -1, -0.2], tip: [0, 0.5, 0.9], face: [-1, 0, 0], grip: 'fist' },
  belly: { to: [-0.115, -0.36, 0.14], hint: [1, -0.05, -0.35], tip: [-1, -0.05, 0.25], face: [0, 0, -1], grip: 'soft' },
  knee: { to: [-0.02, -0.4, 0.38], hint: [0.9, 0, -0.4], tip: [-0.05, -0.4, 1], face: [0, -1, 0], grip: 'soft' },
  across: { to: [-0.23, -0.2, 0.15], hint: [0.6, -1, 0], tip: [-1, 0.25, 0], face: [0, 0, -1], grip: 'soft' },
  behind: { to: [-0.12, -0.42, -0.16], hint: [1, 0, -0.6], tip: [-1, -0.2, 0], face: [0, 0, 1], grip: 'soft' },
  rest: { to: [0.16, -0.27, 0.2], hint: [0.6, 0.2, -1], tip: [0.1, -0.2, 1], face: [0, -1, 0], grip: 'soft' },
};

/** `more` is how far an extra pair of arms is swung up from the first, 0 for the first pair. */
export function armOf(kind: Arm, shoulder: V3, side: number, more = 0, long = 1): Limb {
  if (kind === 'stump' || kind === 'elbow') {
    const left = kind === 'stump' ? 0.3 : 0.55, base = REACH.down, { joint, end } = bend(shoulder, add(shoulder, mirrored(base.to, side)), UPPER, FORE, mirrored(base.hint, side));
    return { root: shoulder, joint, end, tip: [0, -1, 0], face: [-side, 0, 0], grip: 'none', left };
  }
  const r = REACH[kind], m = rotZ(side * more), to = rot(m, mirrored(r.to, side));
  const { joint, end } = bend(shoulder, [shoulder[0] + to[0] * long, shoulder[1] + to[1] * long, shoulder[2] + to[2] * long], UPPER, FORE, rot(m, mirrored(r.hint, side)));
  return { root: shoulder, joint, end, tip: norm(rot(rotZ(side * more * 0.5), mirrored(r.tip, side))), face: norm(mirrored(r.face, side)), grip: r.grip, left: 1 };
}

const leg = (root: V3, ankle: V3, hint: V3, tip: V3, face: V3 = [0, 1, 0.3]): Limb => {
  const { joint, end } = bend(root, ankle, THIGH, SHIN, hint);
  return { root, joint, end, tip: norm(tip), face, grip: 'none', left: 1 };
};

/** The joints of a stance; `sway` bends the body at the hip and the neck, `wide` parts the shoulders, `arms` name what each hand does, right first. */
export function bones(stance: Stance, arms: readonly Arm[], { sway = 0, wide = 1, lean = 0, turn = 0 }: { readonly sway?: number; readonly wide?: number; readonly lean?: number; readonly turn?: number } = {}): Bones {
  let pelvis: V3 = [0, 0.95, 0], hips: V3 = [0, 0, 0], ribs: V3 = [lean, turn, 0], legs: [Limb, Limb];
  const at = (side: number, x = 0.092): V3 => add(pelvis, rot(rotZ(hips[2]), [side * x, -0.035, 0]));
  switch (stance) {
    case 'stand': legs = [leg(at(-1), [-0.095, 0.075, 0], [0, 0, 1], [-0.16, 0, 1]), leg(at(1), [0.095, 0.075, 0.01], [0, 0, 1], [0.16, 0, 1])]; break;
    case 'contra': {
      const s = 5 + 7 * sway;
      hips = [0, 0, -s];
      ribs = [lean, turn, s * 0.8];
      pelvis = [-0.035 - 0.03 * sway, 0.945, 0];
      legs = [leg(at(-1), [-0.05, 0.075, 0], [0, 0, 1], [-0.3, 0, 1]), leg(at(1), [0.15, 0.09, -0.02], [0.35, 0, 1], [0.45, 0, 1])];
      break;
    }
    case 'stride': legs = [leg(at(-1), [-0.09, 0.075, -0.17], [0, 0, 1], [-0.1, 0, 1]), leg(at(1), [0.09, 0.075, 0.21], [0, 0, 1], [0.1, 0, 1])]; pelvis = [0, 0.94, 0.01]; break;
    case 'dance': {
      hips = [0, 0, -9];
      ribs = [lean, turn, 9];
      pelvis = [-0.04, 0.87, 0];
      legs = [leg(at(-1), [-0.03, 0.075, 0], [-0.8, 0, 1], [-0.6, 0, 1]), leg(at(1), [-0.12, 0.53, 0.24], [1, 0.35, 0.6], [-0.4, -0.5, 0.6])];
      break;
    }
    case 'gaja': {
      // One leg flung across the body, as the Lord of the Dance has it; the other bent, its knee out.
      hips = [0, 0, -7];
      ribs = [lean, turn, 7];
      pelvis = [-0.03, 0.83, 0];
      legs = [leg(at(-1), [-0.02, 0.075, 0.02], [-0.9, 0, 1], [-0.7, 0, 1]), leg(at(1), [-0.45, 0.53, 0.3], [0.35, 1, 0.7], [-0.75, -0.35, 0.3])];
      break;
    }
    case 'lotus': {
      pelvis = [0, 0.125, -0.03];
      hips = [4, 0, 0];
      // The shins lie across, each foot on the other thigh.
      const one = (s: number, up: number): Limb => ({ root: at(s, 0.1), joint: [s * 0.4, 0.085, 0.2], end: [-s * 0.085, 0.1 + up, 0.305 + up * 0.4], tip: norm([-s, 0.12, -0.42]), face: [0, 1, 0.3], grip: 'none', left: 1 });
      legs = [one(-1, 0.045), one(1, 0)];
      break;
    }
    case 'ease': {
      // One knee drawn up, the other leg folded on the seat.
      pelvis = [0, 0.125, -0.05];
      legs = [leg(at(-1, 0.1), [-0.21, 0.07, 0.21], [-0.35, 1, 0.15], [-0.25, -0.1, 1]), { root: at(1, 0.1), joint: [0.4, 0.085, 0.17], end: [0.0, 0.075, 0.27], tip: norm([-1, 0, -0.1]), face: [0, 1, 0.3], grip: 'none', left: 1 }];
      break;
    }
    case 'pendant': {
      // The right ankle on the left knee, the left foot on the ground.
      pelvis = [0, 0.5, -0.05];
      legs = [{ root: at(-1, 0.1), joint: [-0.36, 0.49, 0.24], end: [0.06, 0.53, 0.33], tip: norm([1, -0.3, 0.1]), face: [0, 0.4, 1], grip: 'none', left: 1 }, leg(at(1, 0.1), [0.13, 0.075, 0.33], [0, 0.5, 1], [0.1, 0, 1])];
      break;
    }
    case 'throne': pelvis = [0, 0.5, -0.06]; legs = [leg(at(-1, 0.1), [-0.125, 0.075, 0.36], [-0.12, 0.6, 1], [-0.1, 0, 1]), leg(at(1, 0.1), [0.125, 0.075, 0.36], [0.12, 0.6, 1], [0.1, 0, 1])]; break;
    case 'kneel': pelvis = [0, 0.32, -0.12]; hips = [3, 0, 0]; legs = [leg(at(-1), [-0.09, 0.06, -0.175], [-0.12, -0.2, 1], [0, -0.1, -1], [0, 0, -1]), leg(at(1), [0.09, 0.06, -0.175], [0.12, -0.2, 1], [0, -0.1, -1], [0, 0, -1])]; break;
    case 'squat': pelvis = [0, 0.16, -0.1]; legs = [leg(at(-1, 0.1), [-0.17, 0.07, 0.17], [-0.25, 1, 0.5], [-0.2, 0, 1]), leg(at(1, 0.1), [0.17, 0.07, 0.17], [0.25, 1, 0.5], [0.2, 0, 1])]; break;
    case 'ankles': pelvis = [0, 0.5, -0.06]; legs = [leg(at(-1, 0.1), [0.07, 0.075, 0.31], [-0.9, 0.35, 1], [0.35, 0, 1]), leg(at(1, 0.1), [-0.08, 0.09, 0.37], [0.9, 0.35, 1], [-0.35, 0, 1])]; break;
    // Astride: the ground is a mount's back, the feet hang beside it.
    case 'ride': pelvis = [0, 0.66, 0]; legs = [leg(at(-1), [-0.27, 0.1, 0.14], [-0.5, 0.4, 1], [-0.1, 0.1, 1]), leg(at(1), [0.27, 0.1, 0.14], [0.5, 0.4, 1], [0.1, 0.1, 1])]; break;
    case 'arabesque': pelvis = [0, 0.93, 0]; hips = [38, 0, 0]; ribs = [58 + lean, turn, 0]; legs = [leg(at(-1), [-0.03, 0.075, 0.03], [0, 0, 1], [-0.4, 0, 1]), leg(at(1), [0.06, 1.13, -0.74], [0.3, -0.5, 0], [0, 0.35, -1])]; break;
    // Half lying on one hip, propped on an arm, both legs drawn to the side.
    case 'lounge': pelvis = [0, 0.13, 0]; ribs = [-14 + lean, turn, 26]; legs = [leg(at(-1, 0.09), [-0.62, 0.075, 0.24], [-0.2, 1, 0.6], [-0.7, 0, 0.7]), leg(at(1, 0.09), [-0.5, 0.07, 0.34], [-0.3, 0.6, 1], [-0.8, 0, 0.6])]; break;
    case 'recline': pelvis = [0, 0.14, 0]; ribs = [-38, 0, 0]; legs = [leg(at(-1), [-0.08, 0.09, 0.78], [0, 1, 0.2], [0, 0.5, 1]), leg(at(1), [0.09, 0.08, 0.72], [0.1, 1, 0.2], [0, 0.5, 1])]; break;
  }
  const spine = rot(rotY(ribs[1]), rot(rotX(ribs[0]), rot(rotZ(ribs[2]), [0, 1, 0]))), waist = mad(pelvis, rot(rotZ(hips[2] * 0.4), [0, 1, 0]), 0.13);
  const chest = mad(waist, spine, 0.2), neck = mad(chest, spine, 0.2), across = rot(rotY(ribs[1]), rot(rotX(ribs[0]), rot(rotZ(ribs[2]), [1, 0, 0]))), back = norm(cross(across, spine));
  const shoulder = (s: number, pair: number): V3 => mad(mad(mad(chest, across, s * 0.175 * wide), spine, 0.135 + 0.012 * pair), back, -0.012 - 0.035 * pair);
  const limbs = arms.map((kind, i) => armOf(kind, shoulder(i % 2 === 0 ? -1 : 1, Math.floor(i / 2)), i % 2 === 0 ? -1 : 1, Math.floor(i / 2) === 0 ? 0 : 20 + 22 * Math.floor(i / 2)));
  return { pelvis, waist, chest, neck, hips, ribs, head: lerp(neck, mad(neck, [0, 1, 0], 0.1), 0.6), legs, arms: limbs };
}

/** The seat's height under a stance, metres; 0 for one that stands. */
export const seatOf = (stance: Stance): number => (stance === 'throne' || stance === 'pendant' || stance === 'ankles' ? 0.4 : 0);
export const way = (l: Limb): V3 => norm(sub(l.end, l.joint));
