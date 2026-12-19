/**
 * The rig: where a man's joints are, standing and riding, and the frame of each limb. The reference figure is the Met's Armor for Field and Tilt
 * as it stands on its mount (object 22973, measured from its photographs, interior-images.md #90, #91 and #92): 1.765 m to the top of the comb, the waist of the cuirass at 1.03, the
 * knees at 0.465, the shoulders 0.43 apart between the joints and the feet 0.32 apart. Everything is in the figure's own frame: feet on y = 0,
 * facing +Z, the figure's left at +X. A limb is built hanging from its joint along −Y with its front at +Z, and `bone` carries it to the pose.
 */
import { Matrix4, Vector3 } from './vec.js';

export interface Side {
  readonly hip: Vector3;
  readonly knee: Vector3;
  readonly ankle: Vector3;
  /** The way the foot points, level. */
  readonly toe: Vector3;
  readonly shoulder: Vector3;
  readonly elbow: Vector3;
  readonly wrist: Vector3;
  /** The middle knuckle. */
  readonly knuckle: Vector3;
  /** How far the fingers are curled, 0 (open, hanging) to 1 (a fist round a shaft). */
  readonly curl: number;
  /** The way the thumb's side of the hand faces: the fingers curl about it. */
  readonly thumb: Vector3;
  /** Where the upper arm hangs from, if not the shoulder joint: a mannequin that holds its arms out from its sides hangs them from under the
   * pauldron's outside (23198 as photographed). */
  readonly root?: Vector3;
  /** The upper arm's direction the pauldron is fitted to, if the arm is posed apart from it (from the shoulder joint to the elbow if not given). */
  readonly lie?: Vector3;
}

export interface Pose {
  readonly left: Side;
  readonly right: Side;
  readonly riding: boolean;
  /** The head's turn to the figure's left and its nod forward, in radians. */
  readonly head: { readonly yaw: number; readonly pitch: number };
  /** How far the trunk leans forward from the waist, in radians: the arms and the head go with it. */
  readonly lean: number;
  /** How far the trunk turns to the figure's left about the spine, before it leans, in radians (none if not given). */
  readonly twist?: number;
}

/** The turn and lean of everything above the waist (`waist` its height): turned about the spine, then leaned forward about the waist. */
export function trunkMatrix(pose: Pose, waist: number): Matrix4 {
  return new Matrix4()
    .makeTranslation(0, waist, 0)
    .multiply(new Matrix4().makeRotationX(pose.lean))
    .multiply(new Matrix4().makeRotationY(pose.twist ?? 0))
    .multiply(new Matrix4().makeTranslation(0, -waist, 0));
}

/** How a mount stands: how far the left foot leads (negative, the right), the head's turn and nod, and the trunk's lean. */
export interface Stance {
  readonly stride?: number;
  readonly yaw?: number;
  readonly pitch?: number;
  readonly lean?: number;
}

/** Levels of the reference figure. */
export const LEVEL = {
  sole: 0,
  ankle: 0.08,
  knee: 0.465,
  crotch: 0.745,
  hip: 0.87,
  waist: 1.03,
  armpit: 1.2,
  shoulder: 1.325,
  neck: 1.385,
  chin: 1.455,
  eye: 1.6,
  crown: 1.727,
} as const;

const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);
const flipX = (p: Vector3): Vector3 => v(-p.x, p.y, p.z);
/** A side's joints mirrored across the figure's middle: the other side of a figure that stands evenly. */
export const mirrored = (s: Side): Side => ({
  hip: flipX(s.hip),
  knee: flipX(s.knee),
  ankle: flipX(s.ankle),
  toe: flipX(s.toe),
  shoulder: flipX(s.shoulder),
  elbow: flipX(s.elbow),
  wrist: flipX(s.wrist),
  knuckle: flipX(s.knuckle),
  curl: s.curl,
  thumb: flipX(s.thumb),
  ...(s.root === undefined ? {} : { root: flipX(s.root) }),
  ...(s.lie === undefined ? {} : { lie: flipX(s.lie) }),
});


/** Standing on a museum stand: the legs a little astride, toes out, the elbows out from the body and the forearms carried forward. */
export function standing(stance: Stance = {}): Pose {
  const stride = stance.stride ?? 0.06;
  const side = (lead: number): Side => {
    // The leading leg is set forward and out; the other stands under its hip.
    const out = ((lead > 0 ? 26 : 20) * Math.PI) / 180;
    return {
      hip: v(0.1, LEVEL.hip, -0.005),
      knee: v(lead > 0 ? 0.14 : 0.11, LEVEL.knee, 0.014 + lead * stride * 0.6),
      ankle: v(lead > 0 ? 0.172 : 0.12, LEVEL.ankle, -0.03 + lead * stride),
      toe: v(Math.sin(out), 0, Math.cos(out)),
      shoulder: v(0.2, LEVEL.shoulder, -0.015),
      elbow: v(0.265, 1.075, -0.055),
      wrist: v(0.272, 0.838, 0.085),
      knuckle: v(0.262, 0.765, 0.12),
      curl: 1,
      // The hands hang with their backs to the front and outside, thumbs toward the thighs.
      thumb: v(-0.94, 0, 0.33),
    };
  };
  return { left: side(1), right: mirrored(side(-1)), riding: false, head: { yaw: stance.yaw ?? -0.1, pitch: stance.pitch ?? 0.15 }, lean: stance.lean ?? 0.05 };
}

/**
 * Riding with long stirrups, as the Met's mounted armours sit (joints read from the Freyberg group's photograph): the trunk upright, the thighs
 * steep round the horse's barrel with the knee a hand forward of the hip, the shins near upright and the feet a little forward, the left hand on
 * the reins over the saddle bow with its elbow drawn back, the right carrying the lance upright by the knee. The figure keeps the standing
 * levels: the piece that mounts it lifts it until its seat is on the saddle.
 */
export function riding(): Pose {
  const left: Side = {
    hip: v(0.1, LEVEL.hip, -0.005),
    knee: v(0.36, 0.6, 0.13),
    ankle: v(0.33, 0.19, 0.18),
    toe: v(Math.sin(0.25), 0, Math.cos(0.25)),
    shoulder: v(0.215, LEVEL.shoulder, -0.015),
    elbow: v(0.28, 1.085, -0.045),
    wrist: v(0.12, 1.0, 0.17),
    knuckle: v(0.07, 0.985, 0.24),
    curl: 0.9,
    thumb: v(-0.45, 0.85, 0.25),
  };
  const right: Side = {
    ...mirrored(left),
    elbow: v(-0.29, 1.055, -0.04),
    wrist: v(-0.345, 0.93, 0.19),
    knuckle: v(-0.345, 0.92, 0.275),
    curl: 1,
    // A fist round an upright shaft.
    thumb: v(0, 1, 0),
  };
  return { left, right, riding: true, head: { yaw: 0, pitch: 0.09 }, lean: 0 };
}

const HINT = new Vector3(0, 0.6, 1).normalize();

/**
 * The frame of a limb from joint `from` to joint `to`: the limb's own −Y runs along it, its +Z as near `front` as that allows (by default forward,
 * or up for a limb that points forward), and for a right limb its X mirrored, so that one left limb serves both sides.
 */
export function bone(from: Vector3, to: Vector3, mirror = false, front: Vector3 = HINT): Matrix4 {
  const y = new Vector3().subVectors(from, to).normalize();
  const x = new Vector3().crossVectors(y, front).normalize();
  const z = new Vector3().crossVectors(x, y);
  if (mirror) x.negate();
  return new Matrix4().makeBasis(x, y, z).setPosition(from);
}

/** A frame at `at` turned about the vertical so that its +Z points along `toward` (level), mirrored for a right limb. */
export function facing(at: Vector3, toward: Vector3, mirror = false): Matrix4 {
  const z = new Vector3(toward.x, 0, toward.z).normalize();
  const y = new Vector3(0, 1, 0);
  const x = new Vector3().crossVectors(y, z);
  if (mirror) x.negate();
  return new Matrix4().makeBasis(x, y, z).setPosition(at);
}
