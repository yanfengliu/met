/** Which bones carry a point of the body or of its clothes, from where it lies in the build pose. */
import { B, RIGHT_ARM, RIGHT_LEG } from './skeleton.js';
import type { V3 } from './skeleton.js';
import type { Body } from '../body/form.js';

/** Up to four bones and their shares, which add up to 1. */
export interface Hold {
  readonly bone: [number, number, number, number];
  readonly share: [number, number, number, number];
}

const step = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

type Shares = Map<number, number>;
const add = (m: Shares, bone: number, share: number): void => {
  if (share > 0.002) m.set(bone, (m.get(bone) ?? 0) + share);
};

/** The four strongest, scaled to add up to 1. */
export function held(m: Shares): Hold {
  const top = [...m].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 4);
  const sum = top.reduce((s, e) => s + e[1], 0) || 1;
  const pick = (i: number): readonly [number, number] => top[i] ?? [0, 0];
  return {
    bone: [pick(0)[0], pick(1)[0], pick(2)[0], pick(3)[0]],
    share: [pick(0)[1] / sum, pick(1)[1] / sum, pick(2)[1] / sum, pick(3)[1] / sum],
  };
}

export class Weights {
  private readonly spine: readonly (readonly [bone: number, middle: number])[];

  constructor(private readonly body: Body) {
    const y = (j: number): number => body.joints.p[j]?.[1] ?? 0;
    const mid = (a: number, b: number): number => (y(a) + y(b)) / 2;
    // Each bone of the back carries the length between its joint and the next.
    this.spine = [
      [B.hips, y(B.hips)], [B.spine, mid(B.spine, B.spine1)], [B.spine1, mid(B.spine1, B.spine2)], [B.spine2, mid(B.spine2, B.neck)],
      [B.neck, y(B.neck) + 0.05], [B.head, y(B.head) + 0.02],
    ];
  }

  /** The back and neck, by height. */
  trunk(y: number, m: Shares, share = 1, top: number = B.head): void {
    const list = this.spine;
    for (let i = 0; i < list.length - 1; i++) {
      const [a, ya] = list[i] ?? [0, 0], [b, yb] = list[i + 1] ?? [0, 0];
      if (i === 0 && y <= ya) {
        add(m, a, share);
        return;
      }
      if (y <= yb) {
        const t = b > top ? 0 : step(0, 1, (y - ya) / (yb - ya));
        add(m, a, share * (1 - t));
        add(m, b, share * t);
        return;
      }
    }
    add(m, top, share);
  }

  /** A point of a top: the back, the shoulder blade, then down the arm. A sleeve says so, or its cuff would think it hung from the hip beside it. `long` is what hangs free below the hips: a skirt, a dress, a long coat. */
  top(p: V3, sleeve: boolean | 'cap' = false, long = false): Hold {
    const m: Shares = new Map();
    const side = p[0] >= 0 ? 0 : 1, joints = this.body.joints.p;
    const joint = joints[B.arm + side * RIGHT_ARM] ?? [0, 0, 0];
    const x = Math.abs(p[0]) - Math.abs(joint[0]), y = p[1] - joint[1];
    // The line between trunk and arm runs from the armpit up over the outer end of the collarbone.
    const line = y > 0 ? -0.012 - y * 0.5 : -0.012 + y * 0.12;
    // The side of the chest gives the arm a little of its cloth close under the armpit and none lower down.
    const down = sleeve ? this.down(p, side) : 0, past = step(0.104, 0.15, down);
    // A forward reach can turn the shirt front inside out below the armhole.
    // In the cut pattern the ribs sit ahead of the sleeve. Taper the arm's
    // pull there by position so both sides of the shared seam still agree.
    const front = step(0.048, 0.098, p[2]) * step(this.body.armpit + 0.075, this.body.armpit, p[1]);
    const shoulder = step(-0.052, 0.048, x - line) * step(this.body.armpit - 0.16, this.body.armpit + 0.01, p[1] + Math.max(0, x) * 2);
    // A cap sleeve can end just 13 cm down the arm after settling. Let the arm carry
    // nearly all the cloth there, keeping a little pull from the chest until the
    // hem takes over. Locking it fully shifts the hem on coarser sleeves.
    const pull = shoulder * (1 - 0.72 * front), transfer = sleeve === 'cap' ? step(0.1, 0.13, down) : 0;
    const arm = Math.max(past, pull + Math.max(0, 0.96 - pull) * transfer);
    // The collarbone's share fades toward the neck and down the chest.
    const blade = step(0.02, 0.12, Math.abs(p[0])) * step(this.body.armpit - 0.06, this.body.armpit + 0.1, p[1]) * 0.75;
    // Below the hips the cloth goes with the thighs that push it. A short hem lies on trousers and moves as they do, or a leg that swings would bring them out through it.
    const [half, leg] = long ? [0, this.skirt(p, m, 1 - arm)] : this.seat(p, m, 1 - arm, side), hem = half + leg;
    // A collar goes with the neck as far as the skin under it does, or a turned head would push that skin through.
    const root = joints[B.neck] ?? [0, 0, 0], collar = 0.7 * step(0.1, 0.072, Math.hypot(p[0], p[2] - root[2])) * step(root[1] - 0.05, root[1] + 0.03, p[1]), rest = (1 - arm) * (1 - hem) * (1 - collar);
    add(m, B.neck, (1 - arm) * (1 - hem) * collar);
    this.trunk(p[1], m, rest * (1 - blade), B.spine2);
    add(m, B.shoulder + side * RIGHT_ARM, rest * blade);
    this.limbs(p, side, m, arm, true);
    return held(m);
  }

  /** Hands a point near the hip joints to a leg: `thigh` of what is past the joint to its thigh, and all in between to the half bone over it. Returns the shares of the half bone and of what is past. */
  private seat(p: V3, m: Shares, share: number, side: number, thigh = 1): readonly [half: number, past: number] {
    const o = side * RIGHT_LEG, hip = this.body.joints.p[B.thigh + o] ?? [0, 0, 0];
    // The fold of the hip: at the joint in front, under the seat behind.
    const fold = hip[1] - 0.012 - 0.055 * step(0.02, -0.09, p[2]), down = step(fold + 0.075, fold - 0.085, p[1]);
    // Close under the fork the cloth between the legs belongs to both.
    const other = 0.5 * (1 - step(0, 0.035, side === 0 ? p[0] : -p[0])) * step(this.body.crotch - 0.2, this.body.crotch - 0.07, p[1]);
    const half = 4 * down * (1 - down) * 0.8, past = down * (1 - half);
    add(m, B.hipHalf + side, share * half * (1 - other));
    add(m, B.hipHalf + 1 - side, share * half * other);
    add(m, B.thigh + o, share * past * thigh * (1 - other));
    add(m, B.thigh + RIGHT_LEG - o, share * past * thigh * other);
    return [half, past];
  }

  /** How far along the upper arm a point lies, from the shoulder joint. */
  private down(p: V3, side: number): number {
    const o = side * RIGHT_ARM, a = this.body.joints.p[B.arm + o] ?? [0, 0, 0], e = this.body.joints.p[B.forearm + o] ?? [0, 0, 0];
    const d: V3 = [e[0] - a[0], e[1] - a[1], e[2] - a[2]];
    return ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / Math.hypot(d[0], d[1], d[2]);
  }

  /** Hands a point below the hip joints to the four bones that swing a hem, and its sides to the thighs; returns their share. */
  private skirt(p: V3, m: Shares, share: number): number {
    const hip = this.body.joints.p[B.thigh]?.[1] ?? 0.9, down = step(hip + 0.05, hip - 0.13, p[1]);
    if (down <= 0) return 0;
    const left = step(-0.045, 0.045, p[0]), front = step(0, 0.08, p[2]), back = step(0, -0.08, p[2]);
    for (const [bone, part] of [[B.skirtFront, front], [B.skirtBack, back]] as const) {
      add(m, bone, share * down * part * left);
      add(m, bone + 1, share * down * part * (1 - left));
    }
    add(m, B.thigh, share * down * (1 - front - back) * left);
    add(m, B.thigh + RIGHT_LEG, share * down * (1 - front - back) * (1 - left));
    return down;
  }

  /** A point of a sleeve or a bare arm. */
  arm(p: V3, side: 0 | 1): Hold {
    const m: Shares = new Map();
    this.limbs(p, side, m, 1);
    return held(m);
  }

  private limbs(p: V3, side: number, m: Shares, share: number, sleeve = false): void {
    if (share <= 0) return;
    const o = side * RIGHT_ARM, joints = this.body.joints.p;
    const a = joints[B.arm + o] ?? [0, 0, 0], e = joints[B.forearm + o] ?? [0, 0, 0], w = joints[B.hand + o] ?? [0, 0, 0];
    const along = (from: V3, to: V3): number => {
      const d: V3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], l = Math.hypot(d[0], d[1], d[2]);
      return ((p[0] - from[0]) * d[0] + (p[1] - from[1]) * d[1] + (p[2] - from[2]) * d[2]) / l;
    };
    const s = along(a, e), t = along(e, w), length = Math.hypot(w[0] - e[0], w[1] - e[1], w[2] - e[2]);
    // Half the shoulder's turn near the joint, all of it from a hand's breadth down.
    const full = step(-0.02, 0.1, s), past = step(-0.055, 0.055, t);
    add(m, B.armHalf + side, share * (1 - full));
    // On the inside of the elbow the half bone carries the whole length that a bend presses together, so the crease stays closed.
    const inside: V3 = [w[0] - e[0] - (e[0] - a[0]) * 0.9, w[1] - e[1] - (e[1] - a[1]) * 0.9, w[2] - e[2] - (e[2] - a[2]) * 0.9], wide = Math.hypot(inside[0], inside[1], inside[2]);
    const inner = step(-0.004, 0.022, ((p[0] - e[0]) * inside[0] + (p[1] - e[1]) * inside[1] + (p[2] - e[2]) * inside[2]) / wide);
    const elbow = Math.min(0.75 + 0.2 * inner, 4 * past * (1 - past) * (0.75 + 0.85 * inner));
    add(m, B.arm + o, share * full * (1 - past) * (1 - elbow));
    add(m, B.elbowHalf + side, share * full * elbow);
    const rest = share * full * past * (1 - elbow), twist = step(0.05, length * 0.8, t), hand = sleeve ? 0 : step(length - 0.022, length + 0.014, t);
    add(m, B.forearm + o, rest * (1 - twist) * (1 - hand));
    add(m, B.twist + side, rest * twist * (1 - hand));
    add(m, B.hand + o, rest * hand);
  }

  /** A point of a trouser leg, a sock or a bare leg. `stocking` lets the ankle bend; a hem hangs from the shin. A wide leg reaches past the middle, so it says whose it is. */
  leg(p: V3, stocking = false, own: 0 | 1 = p[0] >= 0 ? 0 : 1, coarse = false): Hold {
    const m: Shares = new Map();
    const joints = this.body.joints.p, side = own, o = side * RIGHT_LEG;
    const knee = joints[B.shin + o] ?? [0, 0, 0], ankle = joints[B.foot + o] ?? [0, 0, 0];
    // More skin stretches over the cap and gathers behind it than at the sides.
    // The widely spaced last mesh needs an extra strip of calf in the bend
    // to keep it from turning inside out. Trousers have folds of their own.
    const depth = stocking ? Math.min(1, Math.max(-1, (p[2] - knee[2]) / 0.055)) : 0, back = Math.max(0, -depth);
    // Keep the thigh and calf apart where the bend meets the hem.
    const edge = coarse ? 1 : step(0.075, 0.115, knee[1] - p[1]);
    const span = stocking ? 0.09 + 0.05 * Math.abs(depth) + 0.05 * edge * back : 0.075;
    const past = step(knee[1] + span, knee[1] - span, p[1]), bend = 4 * past * (1 - past) * (0.75 - 0.4 * back);
    const [half, leg] = this.seat(p, m, 1, side, (1 - past) * (1 - bend));
    this.trunk(p[1], m, 1 - half - leg, B.spine);
    add(m, B.kneeHalf + side, leg * bend);
    const foot = stocking ? step(ankle[1] + 0.03, ankle[1] - 0.03, p[1]) : 0;
    add(m, B.shin + o, leg * past * (1 - bend) * (1 - foot));
    add(m, B.foot + o, leg * past * (1 - bend) * foot);
    return held(m);
  }

  /** The face and neck. The skull is stiff; the neck bends between it and the shoulders. */
  head(p: V3): Hold {
    const m: Shares = new Map();
    const joints = this.body.joints.p, skull = joints[B.head] ?? [0, 0, 0], root = joints[B.neck] ?? [0, 0, 0];
    // The jaw's edge climbs from the chin to the ear, so the skull's share follows it.
    const edge = skull[1] + 0.012 - 0.55 * Math.max(0, p[2] - skull[2] - 0.005);
    const up = step(edge - 0.055, edge + 0.006, p[1]);
    add(m, B.head, up);
    const neck = step(root[1] - 0.05, root[1] + 0.03, p[1]);
    add(m, B.neck, (1 - up) * neck);
    this.trunk(Math.min(p[1], root[1] - 0.03), m, (1 - up) * (1 - neck), B.spine2);
    return held(m);
  }
}

export const rigid = (bone: number): Hold => ({ bone: [bone, 0, 0, 0], share: [1, 0, 0, 0] });
