/**
 * A man's and a woman's body as tubes in the build pose (../rig/skeleton.ts). What shows of the skin is drawn from these and the clothes settle over them.
 * Girths follow ordinary adult sizes: chest 98 cm, waist 86 and hips 99 for the man; bust 90, waist 73 and hips 98 for the woman (estimates, medium build).
 * Trunk sections run up from the crotch by height over the floor; limb sections run down from the shoulder, elbow, hip and knee.
 */
import { B, MAN, RIGHT_ARM, RIGHT_LEG, WOMAN, bound } from '../rig/skeleton.js';
import type { Figure, Placed, V3 } from '../rig/skeleton.js';
import { Tube } from './tube.js';
import type { Hit, Section } from './tube.js';

export interface Ball {
  readonly c: V3;
  readonly r: V3;
}

export interface Body {
  readonly figure: Figure;
  readonly joints: Placed;
  /** Heights the clothes are cut to, over the floor. */
  readonly crotch: number;
  readonly waist: number;
  readonly armpit: number;
  readonly trunk: Tube;
  readonly neck: Tube;
  /** Left, then right. */
  readonly upperArm: readonly [Tube, Tube];
  readonly forearm: readonly [Tube, Tube];
  readonly thigh: readonly [Tube, Tube];
  readonly shin: readonly [Tube, Tube];
  readonly bust: readonly Ball[];
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A limb's tube from joint `a` toward joint `b`; `side` is 1 on the left and −1 on the right. */
export function limb(a: V3, b: V3, side: number, sections: readonly Section[]): Tube {
  const y = unit(sub(b, a));
  const ahead = dot(y, [0, 0, 1]);
  const z = unit([-y[0] * ahead, -y[1] * ahead, 1 - y[2] * ahead]);
  const c = cross(y, z);
  const x: V3 = c[0] * side >= 0 ? c : [-c[0], -c[1], -c[2]];
  return new Tube(a, x, y, z, sections);
}

interface Shape {
  readonly crotch: number;
  readonly waist: number;
  readonly armpit: number;
  readonly trunk: readonly Section[];
  readonly neck: readonly Section[];
  readonly upperArm: readonly Section[];
  readonly forearm: readonly Section[];
  readonly thigh: readonly Section[];
  readonly shin: readonly Section[];
  readonly bust: readonly Ball[];
}

const man: Shape = {
  crotch: 0.815, waist: 1.09, armpit: 1.312,
  trunk: [
    [0.815, 0.164, 0.164, 0.077, 0.103], [0.86, 0.174, 0.174, 0.086, 0.124], [0.9, 0.177, 0.177, 0.093, 0.131], [0.95, 0.171, 0.171, 0.099, 0.12],
    [1.0, 0.16, 0.16, 0.102, 0.103], [1.05, 0.151, 0.151, 0.103, 0.094], [1.1, 0.148, 0.148, 0.102, 0.093], [1.16, 0.152, 0.152, 0.104, 0.1],
    [1.22, 0.16, 0.16, 0.108, 0.111], [1.28, 0.168, 0.168, 0.11, 0.122], [1.33, 0.174, 0.174, 0.105, 0.128], [1.38, 0.178, 0.178, 0.09, 0.129],
    [1.42, 0.166, 0.166, 0.068, 0.122], [1.45, 0.132, 0.132, 0.045, 0.11], [1.475, 0.092, 0.092, 0.031, 0.096], [1.51, 0.063, 0.063, 0.03, 0.082],
  ],
  neck: [[-0.05, 0.072, 0.072, 0.058, 0.066], [0, 0.0605, 0.0605, 0.058, 0.06], [0.04, 0.057, 0.057, 0.059, 0.057], [0.1, 0.057, 0.057, 0.058, 0.058], [0.14, 0.06, 0.06, 0.055, 0.062]],
  upperArm: [
    [-0.044, 0.004, 0.004, 0.004, 0.004], [-0.04, 0.018, 0.016, 0.019, 0.019], [-0.027, 0.035, 0.031, 0.037, 0.037], [0, 0.05, 0.044, 0.051, 0.051], [0.05, 0.055, 0.046, 0.056, 0.056], [0.11, 0.051, 0.045, 0.054, 0.055],
    [0.18, 0.045, 0.042, 0.05, 0.051], [0.25, 0.041, 0.041, 0.043, 0.046], [0.3, 0.041, 0.043, 0.04, 0.043], [0.33, 0.04, 0.042, 0.038, 0.041],
  ],
  forearm: [
    [-0.02, 0.041, 0.043, 0.039, 0.042], [0.03, 0.044, 0.043, 0.043, 0.041], [0.08, 0.041, 0.039, 0.043, 0.039], [0.14, 0.034, 0.033, 0.038, 0.034],
    [0.2, 0.026, 0.025, 0.032, 0.029], [0.245, 0.0215, 0.0205, 0.0285, 0.0275], [0.275, 0.0205, 0.0195, 0.0285, 0.028],
  ],
  thigh: [
    [-0.04, 0.086, 0.07, 0.082, 0.118], [0.03, 0.088, 0.076, 0.086, 0.118], [0.09, 0.087, 0.08, 0.087, 0.101], [0.16, 0.081, 0.077, 0.084, 0.086],
    [0.25, 0.071, 0.068, 0.075, 0.074], [0.34, 0.06, 0.059, 0.064, 0.062], [0.418, 0.053, 0.055, 0.058, 0.053], [0.45, 0.051, 0.053, 0.055, 0.052],
  ],
  shin: [
    [-0.03, 0.053, 0.055, 0.058, 0.052], [0.02, 0.051, 0.053, 0.055, 0.054], [0.06, 0.052, 0.052, 0.049, 0.062], [0.12, 0.056, 0.051, 0.045, 0.07],
    [0.19, 0.053, 0.048, 0.043, 0.065], [0.27, 0.043, 0.04, 0.039, 0.05], [0.34, 0.035, 0.034, 0.036, 0.04], [0.4, 0.036, 0.037, 0.038, 0.042], [0.44, 0.036, 0.036, 0.04, 0.046],
  ],
  bust: [{ c: [0.074, 1.29, 0.046], r: [0.095, 0.09, 0.065] }, { c: [-0.074, 1.29, 0.046], r: [0.095, 0.09, 0.065] }],
};

const woman: Shape = {
  crotch: 0.755, waist: 1.025, armpit: 1.218,
  trunk: [
    [0.755, 0.157, 0.157, 0.071, 0.098], [0.79, 0.168, 0.168, 0.079, 0.117], [0.835, 0.177, 0.177, 0.087, 0.126], [0.88, 0.171, 0.171, 0.093, 0.114],
    [0.93, 0.154, 0.154, 0.095, 0.094], [0.98, 0.135, 0.135, 0.091, 0.081], [1.03, 0.1235, 0.1235, 0.085, 0.077], [1.08, 0.127, 0.127, 0.087, 0.084],
    [1.13, 0.137, 0.137, 0.093, 0.095], [1.18, 0.146, 0.146, 0.094, 0.105], [1.23, 0.152, 0.152, 0.086, 0.111], [1.28, 0.156, 0.156, 0.072, 0.112],
    [1.315, 0.148, 0.148, 0.054, 0.107], [1.345, 0.114, 0.114, 0.036, 0.095], [1.37, 0.077, 0.077, 0.026, 0.081], [1.4, 0.052, 0.052, 0.024, 0.069],
  ],
  neck: [[-0.05, 0.062, 0.062, 0.048, 0.056], [0, 0.0505, 0.0505, 0.048, 0.05], [0.04, 0.0475, 0.0475, 0.048, 0.048], [0.09, 0.0475, 0.0475, 0.048, 0.049], [0.13, 0.05, 0.05, 0.046, 0.053]],
  upperArm: [
    [-0.038, 0.004, 0.004, 0.004, 0.004], [-0.034, 0.016, 0.014, 0.017, 0.017], [-0.023, 0.03, 0.027, 0.032, 0.032], [0, 0.043, 0.038, 0.044, 0.044], [0.05, 0.046, 0.04, 0.047, 0.047], [0.11, 0.042, 0.038, 0.044, 0.045],
    [0.18, 0.037, 0.035, 0.04, 0.041], [0.24, 0.034, 0.034, 0.035, 0.037], [0.277, 0.034, 0.036, 0.033, 0.036], [0.31, 0.033, 0.035, 0.032, 0.034],
  ],
  forearm: [
    [-0.02, 0.034, 0.036, 0.033, 0.035], [0.03, 0.036, 0.035, 0.036, 0.034], [0.08, 0.033, 0.032, 0.035, 0.032], [0.14, 0.0275, 0.0265, 0.031, 0.028],
    [0.19, 0.0215, 0.021, 0.0265, 0.0245], [0.225, 0.0185, 0.018, 0.0245, 0.024], [0.25, 0.018, 0.017, 0.0245, 0.0245],
  ],
  thigh: [
    [-0.04, 0.09, 0.07, 0.08, 0.116], [0.03, 0.09, 0.077, 0.084, 0.118], [0.09, 0.088, 0.08, 0.085, 0.102], [0.16, 0.081, 0.076, 0.082, 0.086],
    [0.24, 0.069, 0.066, 0.072, 0.072], [0.32, 0.057, 0.056, 0.06, 0.059], [0.39, 0.05, 0.052, 0.053, 0.05], [0.42, 0.049, 0.05, 0.051, 0.049],
  ],
  shin: [
    [-0.03, 0.05, 0.052, 0.053, 0.05], [0.02, 0.048, 0.05, 0.05, 0.051], [0.06, 0.049, 0.049, 0.045, 0.058], [0.115, 0.052, 0.048, 0.042, 0.065],
    [0.18, 0.048, 0.044, 0.039, 0.059], [0.25, 0.038, 0.036, 0.035, 0.045], [0.31, 0.031, 0.031, 0.032, 0.036], [0.37, 0.032, 0.033, 0.034, 0.037], [0.41, 0.032, 0.032, 0.035, 0.041],
  ],
  bust: [{ c: [0.07, 1.168, 0.066], r: [0.066, 0.062, 0.062] }, { c: [-0.07, 1.168, 0.066], r: [0.066, 0.062, 0.062] }],
};

function body(f: Figure, s: Shape): Body {
  const joints = bound(f);
  const at = (j: number): V3 => joints.p[j] ?? [0, 0, 0];
  const pair = (make: (side: number, arm: number, leg: number) => Tube): readonly [Tube, Tube] => [make(1, 0, 0), make(-1, RIGHT_ARM, RIGHT_LEG)];
  const up: V3 = [0, 1, 0], left: V3 = [1, 0, 0], ahead: V3 = [0, 0, 1];
  // The neck leans forward from the seventh vertebra to the base of the skull.
  const base = at(B.neck), skull = at(B.head);
  const lean = unit([0, skull[1] - base[1], skull[2] - base[2] + 0.012]);
  return {
    figure: f, joints, crotch: s.crotch, waist: s.waist, armpit: s.armpit,
    trunk: new Tube([0, 0, 0], left, up, ahead, s.trunk, 2.25),
    neck: new Tube([0, base[1] + 0.012, base[2] + 0.012], left, lean, [0, -lean[2], lean[1]], s.neck),
    upperArm: pair((side, a) => limb(at(B.arm + a), at(B.forearm + a), side, s.upperArm)),
    forearm: pair((side, a) => limb(at(B.forearm + a), at(B.hand + a), side, s.forearm)),
    thigh: pair((side, _a, l) => limb(at(B.thigh + l), at(B.shin + l), side, s.thigh)),
    shin: pair((side, _a, l) => limb(at(B.shin + l), at(B.foot + l), side, s.shin)),
    bust: s.bust,
  };
}

export const MAN_BODY = body(MAN, man);
export const WOMAN_BODY = body(WOMAN, woman);

/** The nearest surface to a point on an ellipsoid, to first order. */
export function hitBall(b: Ball, x: number, y: number, z: number, into: Hit): Hit {
  const dx = x - b.c[0], dy = y - b.c[1], dz = z - b.c[2];
  const ux = dx / b.r[0], uy = dy / b.r[1], uz = dz / b.r[2];
  const rho = Math.sqrt(ux * ux + uy * uy + uz * uz);
  const gx = ux / b.r[0], gy = uy / b.r[1], gz = uz / b.r[2];
  const g = Math.sqrt(gx * gx + gy * gy + gz * gz) + 1e-9;
  into.d = ((rho - 1) * rho) / g;
  into.nx = gx / g;
  into.ny = gy / g;
  into.nz = gz / g;
  return into;
}
