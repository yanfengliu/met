/**
 * A standing nude in the round, from its pose: the bones' places, and over them the muscles that show on ancient marbles, each a rounded mass that runs into its
 * neighbours (../sculpture/field.ts). Measures are metres on a figure 1.75 m tall; a work is brought to its own size at the end. Proportions are those of the
 * classical canon, seven and a half heads; the masses were placed by eye against the works' photographs. Worker-safe.
 */
import { CARVE, CLIP } from '../sculpture/field.js';
import type { Field, MassOptions } from '../sculpture/field.js';
import { basisFrom, dot, lerp, mad, mix, noise, norm, sub } from '../sculpture/vec.js';
import type { M3, V3 } from '../sculpture/vec.js';
import { along, bend, Frame } from './frame.js';

export interface Leg {
  readonly ankle: V3;
  /** The way the toes point, and the knee. */
  readonly toes: V3;
  readonly knee: V3;
  /** Where it is broken off: 0 at the hip, 1 at the knee, 2 at the ankle. */
  readonly end?: number;
  /** No man's leg: the work builds its own. */
  readonly own?: boolean;
}

export interface Arm {
  readonly wrist: V3;
  /** The way the elbow points. */
  readonly elbow: V3;
  /** Broken off: 0 at the shoulder, 1 at the elbow, 2 at the wrist. */
  readonly end?: number;
  /** The way the palm looks, and how far the fingers close, 0 to 1. */
  readonly palm?: V3;
  readonly grip?: number;
}

export interface Pose {
  /** Middle of the hip joints, middle of the rib cage at the breastbone's end, and middle of the head between the ears. */
  readonly pelvis: Frame;
  readonly chest: Frame;
  readonly head: Frame;
  /** The figure's right, then its left. */
  readonly legs: readonly [Leg, Leg];
  readonly arms: readonly [Arm, Arm];
  /** It sits, kneels or is a fragment: leave its hips where they are. */
  readonly down?: boolean;
  /** The neck is broken through. */
  readonly headless?: boolean;
}

export interface Make {
  readonly female?: boolean;
  /** How far the muscles stand out: 1 for an athlete. */
  readonly muscle?: number;
  /** Width of the whole frame, 1 for a young man. */
  readonly girth?: number;
}

/** Where the bones came to lie, and the pose as it stands. */
export interface Bones {
  readonly pose: Pose;
  readonly hips: readonly [V3, V3];
  readonly knees: readonly [V3, V3];
  readonly ankles: readonly [V3, V3];
  readonly shoulders: readonly [V3, V3];
  readonly elbows: readonly [V3, V3];
  readonly wrists: readonly [V3, V3];
  readonly neck: V3;
}

const THIGH = 0.436, SHIN = 0.424, UPPER = 0.292, FORE = 0.25;

/** Broken stone: lumps a finger wide, and grain. */
export const broken = (x: number, y: number, z: number): number => 0.006 * noise(x * 31, y * 31, z * 31) + 0.0025 * noise(x * 90, y * 90, z * 90);

/** Cuts away what lies past `at` in the direction `way`, within `r` of a point a little farther on, and leaves a rough face. */
export function snap(f: Field, at: V3, way: V3, r: number): void {
  f.half(at, basisFrom(way, [0.31, 0.2, 0.93]), { op: CLIP, k: 0.004, disp: broken, reach: 0.012 }, { c: mad(at, norm(way), r * 0.6), r });
}

function hand(f: Field, wrist: V3, way: V3, palm: V3, grip: number, thumbTo: V3, s: number): void {
  // Its y runs to the fingers, z out of the palm, and x to the thumb.
  const y = norm(way);
  const z = norm(mad(palm, y, -dot(palm, y)));
  let x: V3 = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]];
  if (dot(x, thumbTo) < 0) x = [-x[0], -x[1], -x[2]];
  const at = (a: number, b: number, c: number): V3 => [wrist[0] + s * (x[0] * a + y[0] * b + z[0] * c), wrist[1] + s * (x[1] * a + y[1] * b + z[1] * c), wrist[2] + s * (x[2] * a + y[2] * b + z[2] * c)];
  const bone = (a: V3, b: V3, ra: number, rb: number, k: number): void => { f.cone(a, b, [ra * s, ra * s], [rb * s, rb * s], basisFrom(sub(b, a), z), { k }); };
  const m: M3 = [x, y, z];
  f.box(at(0.002, 0.05, 0), [0.037 * s, 0.044 * s, 0.0135 * s], m, 0.012 * s, { k: 0.014 });
  f.ellipsoid(at(0.024, 0.032, 0.008), [0.017 * s, 0.03 * s, 0.014 * s], m, { k: 0.01 });
  for (let i = 0; i < 4; i += 1) {
    const a = 0.0285 - 0.0187 * i;
    const l = [0.041, 0.046, 0.043, 0.034][i] ?? 0.04;
    // Three joints that close together toward the palm.
    let turn = grip * 0.75 + 0.1, u = 0.09, v = 0;
    let from = at(a, u, v);
    for (const [part, r0, r1] of [[1, 0.0092, 0.0085], [0.62, 0.0084, 0.0078], [0.5, 0.0077, 0.0066]] as const) {
      u += l * part * Math.cos(turn);
      v += l * part * Math.sin(turn);
      const to = at(a * (1 + 0.06 * (1 - grip)), u, v);
      bone(from, to, r0, r1, 0.004);
      from = to;
      turn += grip * 1.25 + 0.12;
    }
  }
  const t0 = at(0.03, 0.022, 0.008), t1 = at(0.052 - 0.012 * grip, 0.056, 0.02 + 0.014 * grip), t2 = at(0.05 - 0.03 * grip, 0.088, 0.026 + 0.022 * grip);
  bone(t0, t1, 0.0125, 0.0098, 0.008);
  bone(t1, t2, 0.0098, 0.0078, 0.004);
}

function arm(f: Field, { shoulder, s, pose, chest, make }: { shoulder: V3; s: 1 | -1; pose: Arm; chest: Frame; make: Required<Make> }): { elbow: V3; wrist: V3 } {
  const g = make.girth * (make.female ? 0.82 : 1), m = make.muscle;
  const { joint: elbow, end: wrist } = bend(shoulder, pose.wrist, UPPER, FORE, pose.elbow);
  const front: V3 = [-pose.elbow[0], -pose.elbow[1], -pose.elbow[2]];
  const u = along(shoulder, elbow, front);
  // In a hanging limb's frame x points to the figure's right; `o` turns that outward.
  const o = -s;
  const end = pose.end ?? 9;
  const upper = Math.min(1, end + 0.16);
  f.ellipsoid(u.p(0.009 * o, 0.03, 0), [0.05 * g, 0.078, 0.053 * g], u.m, { k: 0.034 });
  f.cone(shoulder, lerp(shoulder, elbow, upper), [0.043 * g, 0.046 * g], [mix(0.043, 0.031, upper) * g, mix(0.046, 0.03, upper) * g], u.m, { k: 0.03 });
  if (end > 0.45) {
    f.ellipsoid(u.p(0, UPPER * 0.55, 0.012 + 0.008 * m), [0.031 * g, 0.076, 0.03 * g], u.m, { k: 0.014 });
    f.ellipsoid(u.p(0.008 * o, UPPER * 0.45, -0.012 - 0.007 * m), [0.033 * g, 0.095, 0.032 * g], u.m, { k: 0.014 });
  }
  if (end > 1) {
    f.ellipsoid(elbow, [0.03 * g, 0.033, 0.03 * g], u.m, { k: 0.022 });
    f.ellipsoid(mad(elbow, norm(pose.elbow), 0.012), [0.0155, 0.018, 0.0155], u.m, { k: 0.018 });
    const palm = pose.palm ?? chest.d(-s, 0, 0);
    const a = along(elbow, wrist, palm);
    const lower = Math.min(1, end - 0.85);
    f.cone(elbow, lerp(elbow, wrist, lower), [0.034 * g, 0.032 * g], [mix(0.034, 0.0265, lower) * g, mix(0.032, 0.0195, lower) * g], a.m, { k: 0.022 });
    const thumb = norm([front[0], front[1] + 0.35, front[2]]);
    const outer = Math.sign(dot(a.m[0], thumb)) || 1;
    f.ellipsoid(a.p(0.013 * outer, FORE * 0.26, -0.006), [0.027 * g, 0.075, 0.029 * g], a.m, { k: 0.018 });
    f.ellipsoid(a.p(-0.012 * outer, FORE * 0.29, 0.006), [0.026 * g, 0.08, 0.027 * g], a.m, { k: 0.018 });
    if (end > 2) hand(f, wrist, sub(wrist, elbow), palm, pose.grip ?? 0.35, thumb, make.female ? 0.92 : 1);
  }
  if (end < 9) snap(f, end <= 1 ? lerp(shoulder, elbow, end) : lerp(elbow, wrist, end - 1), end <= 1 ? sub(elbow, shoulder) : sub(wrist, elbow), 0.1);
  return { elbow, wrist };
}

function foot(f: Field, ankle: V3, toes: V3, s: 1 | -1, size: number): void {
  const z = norm(toes);
  const up: V3 = [0, 1, 0];
  const y = norm(mad(up, z, -dot(up, z)));
  const fr = new Frame(ankle, [[y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]], y, z]);
  const p = (a: number, b: number, c: number): V3 => fr.p(a * size * s, b * size, c * size);
  const r = (a: number, b: number, c: number): V3 => [a * size, b * size, c * size];
  const cone = (a: V3, b: V3, ra: readonly [number, number], rb: readonly [number, number], k: number): void => { f.cone(a, b, [ra[0] * size, ra[1] * size], [rb[0] * size, rb[1] * size], basisFrom(sub(b, a), y), { k }); };
  f.ellipsoid(p(0, -0.048, -0.029), r(0.03, 0.038, 0.036), fr.m, { k: 0.026 });
  cone(p(0, -0.012, 0.01), p(-0.004, -0.053, 0.118), [0.03, 0.034], [0.037, 0.023], 0.026);
  cone(p(0.008, -0.06, -0.01), p(0.014, -0.064, 0.11), [0.024, 0.02], [0.028, 0.019], 0.02);
  f.ellipsoid(p(-0.017, -0.058, 0.133), r(0.026, 0.021, 0.032), fr.m, { k: 0.016 });
  for (let i = 0; i < 5; i += 1) {
    const a = -0.026 + 0.0148 * i + (i === 0 ? -0.001 : 0.003);
    const l = 0.2 - 0.0085 * i - (i === 1 ? -0.004 : 0);
    const w = i === 0 ? 0.0142 : 0.0108 - 0.0005 * i;
    // Each toe rises over its joint and presses its tip to the ground.
    const knuckle = p(a * 0.96, -0.056, mix(0.138 - 0.004 * i, l, 0.55));
    cone(p(a * 0.92, -0.056, 0.138 - 0.004 * i), knuckle, [w, w], [w, w], 0.005);
    cone(knuckle, p(a, -0.064, l), [w, w], [w * 0.95, w * 0.88], 0.004);
  }
}

function leg(f: Field, { hip, s, pose, make }: { hip: V3; s: 1 | -1; pose: Leg; make: Required<Make> }): { knee: V3; ankle: V3 } {
  const g = make.girth * (make.female ? 0.99 : 1), m = make.muscle, full = make.female ? 1.07 : 1;
  const { joint: knee, end: ankle } = bend(hip, pose.ankle, THIGH, SHIN, pose.knee);
  const t = along(hip, knee, pose.knee), c = along(knee, ankle, pose.knee);
  const o = -s, end = pose.end ?? 9;
  // A mass on the thigh or the shin, unless it lies past the break.
  const on = (part: 0 | 1, x: number, y: number, z: number, r: V3, k: number): void => {
    if (part + y - 0.1 > end) return;
    const at = part === 0 ? t : c;
    f.ellipsoid(at.p(x * o * g, y * (part === 0 ? THIGH : SHIN), z * g), [r[0] * g, r[1], r[2] * g], at.m, { k });
  };
  const above = Math.min(1, end + 0.12), below = Math.min(1, end - 0.88);
  f.cone(hip, lerp(hip, knee, above), [0.08 * g * full, 0.083 * g * full], [mix(0.08, 0.044, above) * g, mix(0.083, 0.046, above) * g], t.m, { k: 0.045 });
  on(0, 0.004, 0.42, 0.026, [0.046, 0.16, 0.044], 0.03);
  on(0, 0.031, 0.5, 0.005, [0.036, 0.15, 0.047], 0.03);
  on(0, -0.034, 0.2, -0.008, [0.046, 0.12, 0.053], 0.045);
  on(0, 0, 0.5, -0.031, [0.049, 0.155, 0.04], 0.03);
  if (m > 0.3) {
    on(0, -0.024, 0.83, 0.02, [0.0235, 0.05, 0.024 * (0.6 + 0.4 * m)], 0.018);
    on(0, 0.027, 0.78, 0.018, [0.02, 0.055, 0.02], 0.022);
  }
  if (end > 1) {
    f.ellipsoid(knee, [0.0385 * g, 0.045, 0.038 * g], t.m, { k: 0.035 });
    f.ellipsoid(lerp(t.p(0, THIGH - 0.004, 0.037), c.p(0, 0.004, 0.037), 0.5), [0.0215, 0.027, 0.0145], c.m, { k: 0.013 });
    f.cone(knee, lerp(knee, ankle, below), [0.041 * g, 0.042 * g], [mix(0.041, 0.0275, below) * g, mix(0.042, 0.031, below) * g], c.m, { k: 0.035 });
    on(1, -0.021, 0.3, -0.026, [0.036, 0.095, 0.038], 0.022);
    on(1, 0.023, 0.26, -0.021, [0.034, 0.089, 0.036], 0.022);
    on(1, 0, 0.5, -0.016, [0.037, 0.105, 0.029], 0.03);
    on(1, 0.012, 0.33, 0.012, [0.022, 0.12, 0.023], 0.02);
    if (end > 2) {
      f.cone(c.p(0, SHIN * 0.7, -0.026), c.p(0, SHIN * 1.02, -0.028), [0.012, 0.012], [0.0105, 0.0105], c.m, { k: 0.016 });
      f.ellipsoid(c.p(-0.0255 * o, SHIN - 0.004, 0.004), [0.013, 0.016, 0.014], c.m, { k: 0.012 });
      f.ellipsoid(c.p(0.0255 * o, SHIN + 0.007, -0.004), [0.012, 0.017, 0.013], c.m, { k: 0.012 });
      foot(f, ankle, pose.toes, s, make.female ? 0.93 : 1.02);
    }
  }
  if (end < 9) snap(f, end <= 1 ? lerp(hip, knee, end) : lerp(knee, ankle, end - 1), end <= 1 ? sub(knee, hip) : sub(ankle, knee), end <= 1.25 ? 0.13 : 0.1);
  return { knee, ankle };
}

/** The shoulder girdle and the back, which both sexes share. */
function back(f: Field, chest: Frame, g: number, w: number, k: number): void {
  for (const s of [-1, 1]) {
    f.cone(chest.p(0, 0.226, -0.034), chest.p(s * 0.14 * g * w, 0.164, -0.026), [0.038, 0.036], [0.031, 0.029], basisFrom(sub(chest.p(s * 0.14 * g, 0.164, -0.026), chest.p(0, 0.226, -0.034)), chest.d(0, 0, 1)), { k: 0.045 });
    if (w === 1) f.cone(chest.p(s * 0.02, 0.161, 0.04), chest.p(s * 0.112 * g, 0.158, 0.004), [0.009, 0.009], [0.005, 0.005], basisFrom(chest.d(s, 0, 0), chest.d(0, 0, 1)), { k: 0.032 });
    f.ellipsoid(chest.p(s * 0.104 * g * w, 0, -0.05 * g), [0.05 * g * w, 0.13, 0.05 * g], chest.m, { k: 0.04 });
    f.ellipsoid(chest.p(s * 0.075 * g * w, 0.088, -0.078 * g), [0.058 * g * w, 0.085, 0.03 * g], chest.m, { k });
  }
}

const furrow = (f: Field, a: V3, b: V3, r: number, k: number, front: V3): void => { f.cone(a, b, [r, r], [r, r], basisFrom(sub(b, a), front), { op: CARVE, k }); };

/** A man between the neck and the hips. */
function trunk(f: Field, pelvis: Frame, chest: Frame, { girth: g, muscle: m }: Required<Make>): void {
  const c = (x: number, y: number, z: number, r: V3, o: MassOptions, turn: V3 = [0, 0, 0]): void => { f.ellipsoid(chest.p(x * g, y, z * g), [r[0] * g, r[1], r[2] * g], chest.turned(...turn), o); };
  const q = (x: number, y: number, z: number, r: V3, o: MassOptions, turn: V3 = [0, 0, 0]): void => { f.ellipsoid(pelvis.p(x * g, y, z * g), [r[0] * g, r[1], r[2] * g], pelvis.turned(...turn), o); };
  const front = chest.d(0, 0, 1);
  c(0, -0.005, -0.012, [0.147, 0.18, 0.1], {});
  c(0, 0.11, -0.012, [0.163, 0.08, 0.083], { k: 0.05 });
  c(0, 0.128, 0.026, [0.112, 0.05, 0.043], { k: 0.04 });
  // The belly between ribs and hips.
  const top = chest.p(0, -0.1, -0.006), low = pelvis.p(0, 0.05, -0.004);
  const girdle = basisFrom(sub(low, top), lerp(front, pelvis.d(0, 0, 1), 0.5));
  f.cone(top, low, [0.133 * g, 0.084 * g], [0.134 * g, 0.087 * g], girdle, { k: 0.05 });
  q(0, -0.008, -0.012, [0.14, 0.086, 0.096], { k: 0.06 });
  back(f, chest, g, 1, 0.035);
  for (const s of [-1, 1]) {
    q(s * 0.069, -0.055, -0.064, [0.074, 0.087, 0.068], { k: 0.022 });
    q(s * 0.102, -0.045, -0.002, [0.044, 0.075, 0.057], { k: 0.05 });
    c(s * 0.071, 0.067, 0.058 + 0.005 * m, [0.084, 0.06, 0.033], { k: 0.026 }, [-3, s * 17, s * 9]);
    c(s * 0.084, 0.043, 0.0885 + 0.005 * m, [0.0055, 0.0055, 0.0045], { k: 0.006 });
    if (m > 0.6) for (let i = 0; i < 3; i += 1) c(s * (0.121 - 0.003 * i), -0.035 - 0.032 * i, 0.046 - 0.004 * i, [0.022, 0.0125, 0.0145], { k: 0.024 }, [0, s * 40, s * -32]);
    // The roll of flesh over the hip bone, from the groin round to the back: the edge every classical nude has.
    const rim: readonly V3[] = [[0.07, 0.024, 0.074], [0.113, 0.064, 0.034], [0.116, 0.08, -0.018], [0.082, 0.078, -0.056]];
    for (let i = 1; i < rim.length; i += 1) {
      const [u = low, v = low] = [rim[i - 1], rim[i]].map((e) => e && pelvis.p(e[0] * s * g, e[1], e[2] * g));
      const girths = [0.009, 0.022, 0.023, 0.01], r0 = girths[i - 1] ?? 0.02, r1 = girths[i] ?? 0.02;
      f.cone(u, v, [r0, r0 * 1.15], [r1, r1 * 1.15], basisFrom(sub(v, u), pelvis.d(0, 1, 0)), { k: 0.03 });
    }
  }
  // The straight muscle of the belly: one broad band, its divisions cut in.
  const at = (x: number, t: number, z: number): V3 => lerp(chest.p(x * g, -0.075, (0.079 + z) * g), pelvis.p(x * g, 0.045, (0.083 + z) * g), t);
  for (const s of [-1, 1]) f.cone(at(s * 0.031, 0.02, -0.008), at(s * 0.029, 0.98, -0.006), [0.033 * g, 0.02 + 0.006 * m], [0.03 * g, 0.02 + 0.006 * m], girdle, { k: 0.018 });
  q(0, 0.02, 0.062, [0.06, 0.066, 0.029], { k: 0.026 });
  const cut = 0.0025 + 0.003 * m;
  furrow(f, at(0, -0.02, 0.026 + 0.004 * m), at(0, 0.75, 0.026 + 0.004 * m), cut, 0.02, front);
  for (const [t, wide] of [[0.2, 0.05], [0.46, 0.054], [0.72, 0.05]] as const) for (const s of [-1, 1]) furrow(f, at(s * 0.004, t, 0.027 + 0.004 * m), at(s * wide, t - 0.03, 0.013), cut, 0.017, front);
  // The rib arch, the breastbone, the spine, the groin, the navel.
  for (const s of [-1, 1]) {
    furrow(f, chest.p(s * 0.012 * g, -0.05, 0.111 * g), chest.p(s * 0.082 * g, -0.125, 0.079 * g), 0.003 + 0.0015 * m, 0.026, front);
    furrow(f, pelvis.p(s * 0.104 * g, 0.016, 0.073 * g), pelvis.p(s * 0.034 * g, -0.07, 0.1 * g), 0.003, 0.034, front);
  }
  furrow(f, chest.p(0, 0.11, 0.099 * g + 0.004), chest.p(0, -0.05, 0.107 * g + 0.004), 0.006, 0.024, front);
  furrow(f, chest.p(0, 0.13, -0.117 * g), pelvis.p(0, 0.06, -0.103 * g), 0.012, 0.045, front);
  f.ellipsoid(pelvis.p(0, 0.09, 0.097 * g), [0.0065, 0.009, 0.013], pelvis.m, { op: CARVE, k: 0.01 });
  f.ellipsoid(pelvis.p(0, -0.062, 0.076 * g), [0.03, 0.026, 0.024], pelvis.m, { k: 0.02 });
  f.ellipsoid(pelvis.p(0, -0.1, 0.09 * g), [0.021, 0.024, 0.02], pelvis.m, { k: 0.008 });
  f.cone(pelvis.p(0, -0.072, 0.098 * g), pelvis.p(0.003, -0.112, 0.11 * g), [0.0105, 0.0105], [0.009, 0.009], pelvis.turned(180, 0, 0), { k: 0.006 });
}

/** A woman likewise: narrow ribs, a soft belly, full hips. */
function womanly(f: Field, pelvis: Frame, chest: Frame, { girth: g }: Required<Make>): void {
  const c = (x: number, y: number, z: number, r: V3, o: MassOptions, turn: V3 = [0, 0, 0]): void => { f.ellipsoid(chest.p(x * g, y, z * g), [r[0] * g, r[1], r[2] * g], chest.turned(...turn), o); };
  const q = (x: number, y: number, z: number, r: V3, o: MassOptions, turn: V3 = [0, 0, 0]): void => { f.ellipsoid(pelvis.p(x * g, y, z * g), [r[0] * g, r[1], r[2] * g], pelvis.turned(...turn), o); };
  const front = chest.d(0, 0, 1);
  c(0, -0.005, -0.01, [0.126, 0.17, 0.092], {});
  c(0, 0.11, -0.014, [0.138, 0.075, 0.074], { k: 0.05 });
  c(0, 0.118, 0.022, [0.094, 0.055, 0.042], { k: 0.045 });
  const top = chest.p(0, -0.1, -0.006), low = pelvis.p(0, 0.04, -0.006);
  f.cone(top, low, [0.111 * g, 0.081 * g], [0.127 * g, 0.088 * g], basisFrom(sub(low, top), lerp(front, pelvis.d(0, 0, 1), 0.5)), { k: 0.06 });
  q(0, -0.012, -0.01, [0.143, 0.095, 0.09], { k: 0.07 });
  back(f, chest, g, 0.86, 0.05);
  for (const s of [-1, 1]) {
    q(s * 0.073, -0.06, -0.056, [0.079, 0.092, 0.066], { k: 0.028 });
    q(s * 0.109, -0.07, -0.004, [0.045, 0.1, 0.06], { k: 0.06 });
    c(s * 0.064, 0.036, 0.062, [0.058, 0.058, 0.043], { k: 0.03 }, [-6, s * 14, 0]);
    c(s * 0.069, 0.028, 0.078, [0.041, 0.041, 0.037], { k: 0.02 }, [-6, s * 14, 0]);
    c(s * 0.074, 0.0265, 0.1135, [0.0055, 0.0055, 0.0045], { k: 0.007 });
  }
  q(0, 0.035, 0.052, [0.085, 0.08, 0.042], { k: 0.045 });
  q(0, -0.075, 0.05, [0.05, 0.05, 0.04], { k: 0.04 });
  furrow(f, chest.p(0, 0.13, -0.106 * g), pelvis.p(0, 0.06, -0.104 * g), 0.011, 0.05, front);
  for (const s of [-1, 1]) furrow(f, pelvis.p(s * 0.11 * g, 0.002, 0.082 * g), pelvis.p(s * 0.022 * g, -0.09, 0.104 * g), 0.003, 0.022, front);
  f.ellipsoid(pelvis.p(0, 0.092, 0.095 * g), [0.0065, 0.008, 0.012], pelvis.m, { op: CARVE, k: 0.012 });
}

const wideOf = (girth: number, female: boolean): number => 0.088 * (female ? 1.04 : 1) * girth;
const hipOf = (pelvis: Frame, s: 1 | -1, make: Make): V3 => pelvis.p(s * wideOf(make.girth ?? 1, make.female ?? false), -0.03, 0);

/** The pose let down, or raised, until the leg that has farthest to reach stands all but straight. */
function standing(pose: Pose, make: Make): Pose {
  let by = Infinity;
  ([-1, 1] as const).forEach((s, i) => {
    const leg = pose.legs[i], hip = hipOf(pose.pelvis, s, make);
    if (!leg) return;
    const [x, y, z] = leg.ankle;
    by = Math.min(by, y + Math.sqrt(((THIGH + SHIN) * 0.9985) ** 2 - (x - hip[0]) ** 2 - (z - hip[2]) ** 2) - hip[1]);
  });
  const lift = ({ o, m }: Frame): Frame => new Frame([o[0], o[1] + by, o[2]], m);
  return { ...pose, pelvis: lift(pose.pelvis), chest: lift(pose.chest), head: lift(pose.head) };
}

/** Adds the nude to `f`, on its feet unless it sits or kneels. Broken limbs come first, so that their breaks cut nothing but themselves. */
export function body(f: Field, given: Pose, how: Make = {}): Bones {
  const make = { female: false, muscle: 1, girth: 1, ...how };
  const pose = given.down === true ? given : standing(given, make);
  const { pelvis, chest, head } = pose;
  const wide = (make.female ? 0.15 : 0.18) * make.girth;
  const hip = (s: 1 | -1): V3 => hipOf(pelvis, s, make);
  const shoulder = (s: 1 | -1): V3 => chest.p(s * wide, 0.152, -0.016);
  const arms: { elbow: V3; wrist: V3 }[] = [], legs: { knee: V3; ankle: V3 }[] = [];
  const sides = [-1, 1] as const;
  const armOn = sides.map((s, i) => ({ cut: pose.arms[i]?.end !== undefined, add: () => { arms[i] = arm(f, { shoulder: shoulder(s), s, pose: pose.arms[i] ?? pose.arms[0], chest, make }); } }));
  const legOn = sides.map((s, i) => ({ own: pose.legs[i]?.own === true, cut: pose.legs[i]?.end !== undefined, add: () => { legs[i] = leg(f, { hip: hip(s), s, pose: pose.legs[i] ?? pose.legs[0], make }); } })).filter(({ own }) => !own);
  for (const { cut, add } of [...armOn, ...legOn]) if (cut) add();
  (make.female ? womanly : trunk)(f, pelvis, chest, make);
  for (const { cut, add } of armOn) if (!cut) add();
  // Thighs that press together keep a line between them.
  f.apart(...legOn.filter(({ cut }) => !cut).map(({ add }) => add));
  const neck = chest.p(0, 0.2, -0.022);
  const nape = head.p(0, -0.055, -0.026);
  const thick = (make.female ? 0.045 : 0.0595) * mix(1, make.girth, 0.6);
  const m = basisFrom(sub(nape, neck), head.d(0, 0, 1));
  f.cone(neck, nape, [thick * 1.06, thick * 1.05], [thick, thick * 1.04], m, { k: make.female ? 0.04 : 0.045 });
  // Broken through aslant, lower in front.
  if (pose.headless === true) snap(f, lerp(neck, nape, 0.5), mad(norm(sub(nape, neck)), head.d(0, 0, 1), 0.35), 0.1);
  else if (!make.female) {
    for (const s of [-1, 1]) f.cone(head.p(s * 0.045, -0.05, -0.014), chest.p(s * 0.014, 0.172, 0.04), [0.0135, 0.0125], [0.009, 0.0085], basisFrom(sub(chest.p(0, 0.176, 0.046), head.p(0, -0.05, -0.02)), head.d(0, 0, 1)), { k: 0.034 });
  }
  const none: V3 = [0, 0, 0];
  const pair = (a: V3 | undefined, b: V3 | undefined): readonly [V3, V3] => [a ?? none, b ?? none];
  return {
    pose, hips: [hip(-1), hip(1)], shoulders: [shoulder(-1), shoulder(1)], neck,
    knees: pair(legs[0]?.knee, legs[1]?.knee), ankles: pair(legs[0]?.ankle, legs[1]?.ankle),
    elbows: pair(arms[0]?.elbow, arms[1]?.elbow), wrists: pair(arms[0]?.wrist, arms[1]?.wrist),
  };
}
