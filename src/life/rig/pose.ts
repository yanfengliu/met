/** Turns what the crowd knows of a person (where they stand, how far their steps have come, what they are doing) into the turn of every joint. */
import { kioskAt, kioskX, TICKETS } from '../../model/hunt/hall-dims.js';
import { CLIP_DATA } from '../motions/clips.js';
import { Clip } from '../motions/clip.js';
import { TIPTOE, dipOf, sinks } from './gait.js';
import type { Ankle, Shoe } from './gait.js';
import { hand, Lap } from './lap.js';
import { arm, leg } from './limbs.js';
import { between, fromAxes, multiply, normalize, setAxis, within } from './quat.js';
import { B, JOINTS, PARENT, RIGHT_ARM, RIGHT_LEG } from './skeleton.js';
import type { Build, Rig } from './skin.js';
import type { Motion } from '../motions/names.js';
import { framePhone, grip } from './framing.js';
import { armsOf } from './stance.js';
import type { Stance } from './stance-names.js';

const joined = (stance: Stance | undefined): boolean => stance === 'behind' || stance === 'front';
const leadHand = (amount: number, other: number): number => {
  const t = Math.min(1, 5 * other);
  return amount + 0.35 * amount * (1 - amount) * t * t * (3 - 2 * t);
};

const clips = new Map<Motion, Clip>();
export function clipOf(name: Motion): Clip {
  let c = clips.get(name);
  if (c === undefined) {
    const d = CLIP_DATA[name];
    c = new Clip(d.seconds, d.frames, d.data);
    clips.set(name, c);
  }
  return c;
}

/** How one person carries themselves. */
export interface Manner {
  /** Size of the arms' swing and of the hips' sway, 1 for an ordinary walk. */
  readonly swing: number;
  readonly sway: number;
  /** Degrees: how far the back bends forward, the arms hang off the body and the feet turn out. */
  readonly stoop: number;
  readonly arms: number;
  readonly toeOut: number;
  /** Metres from the bone of the thigh to the outside of the trousers over it, at the hip and at the knee. */
  readonly lap: readonly [number, number];
  /** The right thumb curls in when the hand is shaped for a strap or a cup. */
  readonly roundGrip?: boolean;
  /** Both hands carry a map even when lowered. */
  readonly map?: boolean;
  /** Which hand is free to use the screen. */
  readonly ticket?: 'left' | 'right';
}
export const PLAIN_MANNER: Manner = { swing: 1, sway: 1, stoop: 0, arms: 7, toeOut: 7, lap: [0.1, 0.066] };

export interface Doing {
  /** Place of the body over the ground, the way it faces, and how much of a walk this is (0 to 1). */
  x: number;
  y: number;
  z: number;
  yaw: number;
  walk: number;
  /** Where both ankles are, and the left foot's cycle, which the right one follows by half. */
  readonly ankles: readonly [Ankle, Ankle];
  phase: number;
  /** How little the hips mind each foot, since it is in the air, and how far down they still are for one that has left the ground, metres (../sim/feet.ts). */
  readonly air: [number, number];
  drawn: number;
  /** Size of the steps against a natural one. */
  amount: number;
  /** How far the knees bend more than on the level, metres. */
  crouch: number;
  /** Seconds into the motions of standing and talking, which gestures, and how much of them: the arms hang for the rest. */
  clip: number;
  motion: Motion;
  talk: number;
  /** A speaker can lead with the left hand (+1), both hands (0) or the right (−1). */
  lead?: number;
  /** What the arms hold on to, and how far they have come to it: the second over the first. */
  stanceA: Stance | undefined;
  holdA: number;
  stanceB: Stance | undefined;
  holdB: number;
  /** Where the head looks against the body, radians: to the left and up. */
  lookYaw: number;
  lookPitch: number;
  /** The part of the subject's direction that the head leaves to the eyes. */
  gazeX: number;
  gazeY: number;
  /** How far a glance at a passing walker has taken over the resting pose. */
  notice?: number;
  /** A standing photographer can lift the camera in one hand. */
  oneHand?: boolean;
  /** Weight on the left leg (1), the right one (−1) or both (0). */
  shift: number;
  /** How far down a person has sat (0 to 1), and the height of the seat. */
  sit: number;
  seat: number;
  /** How far down on the right knee, 0 to 1. */
  low: number;
}

const RAD = Math.PI / 180;
/** Where the wrists of someone 1.76 m tall lie who leans back on their hands: metres out from the hips, behind them (the right one farther) and over the seat; and the way the fingers point, out and back, and how steeply the back of the hand falls. A tread is 40 cm deep. */
const PROP = { out: 0.237, back: 0.13, apart: 0.018, fingers: [0.38, 0.925], slope: 0.24 } as const;
/** Sitting upright to read a phone, the left hand reaches the seat closer to the hip. Fingers point ahead into the space beside the thigh. */
const BESIDE = { back: 0.08, fingers: [0.32, 0.947] } as const;

/** How high the joint of a knee that kneels lies over the floor for someone 1.76 m tall, metres, and the pitch of the foot behind it. */
const KNEE = 0.062, HEEL_UP = -1.08;

/** Turns a foot on its ball, which stays where it is, until it is pitched so. */
function onBall(at: Ankle, { ball, high }: Shoe, pitch: number): void {
  const was = at.pitch, go = ball * (Math.cos(was) - Math.cos(pitch)) + high * (Math.sin(was) - Math.sin(pitch));
  at.x += Math.sin(at.yaw) * go;
  at.z += Math.cos(at.yaw) * go;
  at.y += high * (Math.cos(pitch) - Math.cos(was)) - ball * (Math.sin(pitch) - Math.sin(was));
  at.toes += 0.92 * (Math.min(0, was) - Math.min(0, pitch));
  at.pitch = pitch;
}

/** Lifts the heel of a foot that the leg would not reach, by as much as it takes: the foot turns on its ball, which stays where it is. Returns how far the hip still has to drop for the leg to reach. */
function tiptoe(at: Ankle, shoe: Shoe, x: number, y: number, z: number, reach: number): number {
  const dx = x - at.x, dy = y - at.y, dz = z - at.z;
  if (dx * dx + dy * dy + dz * dz <= reach * reach) return 0;
  // Until the sole is down the heel is the pivot. Turning about the ball now would lift the whole foot off its tread.
  if (at.pitch > 0) return Math.max(0, dy - Math.sqrt(Math.max(0, reach * reach - dx * dx - dz * dz)));
  const s = Math.sin(at.yaw), c = Math.cos(at.yaw), { ball, high } = shoe, was = at.pitch;
  // The ball from the ankle, then the hip from the ball: along the foot, up and across.
  const ahead = ball * Math.cos(was) + high * Math.sin(was), under = high * Math.cos(was) - ball * Math.sin(was);
  const along = dx * s + dz * c - ahead, up = dy + under, across = dx * c - dz * s, far = Math.hypot(along, up), arm = Math.hypot(ball, high);
  const turn = Math.acos(Math.max(-1, Math.min(1, (reach * reach - arm * arm - far * far - across * across) / (2 * arm * far))));
  onBall(at, shoe, Math.min(was, Math.max(TIPTOE, Math.atan2(high, ball) + Math.atan2(up, along) - turn)));
  // A child stopping halfway up a riser may still be short even on tiptoe.
  return Math.max(0, y - at.y - Math.sqrt(Math.max(0, reach * reach - (x - at.x) ** 2 - (z - at.z) ** 2)));
}

/** How upper back, neck and head share a turn to the side or up. */
const TURNS = [[B.spine2, 0.14], [B.neck, 0.3], [B.head, 0.56]] as const;

/** The second stance takes over from the first. The screen and the arm use this same reach. */
export function kioskReach(d: Doing): number {
  const hold = d.stanceB === 'touch' ? d.holdB : d.stanceA === 'touch' ? d.holdA * (1 - d.holdB) : 0;
  if (hold === 0) return 0;
  const k = kioskAt(d.x);
  if (k < 0 || k >= TICKETS.count) return 0;
  // Someone leaving can still have the old pose for a few steps. The arm comes away with them.
  const away = Math.max(Math.abs(kioskX(k) - d.x), Math.abs(TICKETS.line - d.z));
  return hold * Math.min(1, Math.max(0, (.20 - away) / .16));
}

/** Metres short of the glass. Tap, then draw the hand back to read. The clip advances with the person's own steps and holds with them. */
export function fromScreen(seconds: number, hold: number): number {
  const beat = .39 * seconds + .12 * Math.sin(.91 * seconds);
  const t = Math.min(1, Math.max(0, (Math.abs(beat - Math.round(beat)) - .04) / .13));
  const rest = .067 + .013 * Math.cos(1.9 * seconds);
  return .21 * (1 - hold) + hold * rest * t * t * (3 - 2 * t);
}

export class Poser {
  /** Each joint's local turn: what ./skin.ts needs. */
  readonly local = new Float32Array(JOINTS * 4);
  private readonly world = new Float32Array(JOINTS * 4);
  private readonly place = new Float32Array(JOINTS * 3);
  private readonly hips = new Float32Array(3);
  private readonly t = new Float32Array(16);
  private readonly lap = new Lap();
  /** The hips' place for the skin's matrices. */
  readonly root = new Float32Array(3);

  pose(rig: Rig, build: Build, shoe: Shoe, manner: Manner, d: Doing): void {
    const { local, hips, t } = this;
    // The feet and hips determine every leg joint. Only the trunk and arms use the clips.
    local.fill(0);
    hips.fill(0);
    const talk = d.talk * (1 - d.walk), idle = clipOf('idle');
    if (d.walk + talk < 1) idle.add(d.clip / idle.seconds, 1 - d.walk - talk, local, hips, B.thigh);
    if (d.walk > 0) clipOf('walk').add(d.phase, d.walk, local, hips, B.thigh);
    if (talk > 0) {
      const c = clipOf(d.motion);
      c.add(d.clip / c.seconds, talk, local, hips, B.thigh);
    }
    for (let j = 1; j < B.thigh; j++) normalize(local, j * 4);
    this.back(manner, d);
    if (!manner.map) this.arms(manner, d);
    // Let the arms drop past the sides before joining the hands or taking the next pose.
    const around = d.stanceA !== undefined && d.stanceB !== undefined && (joined(d.stanceA) || joined(d.stanceB));
    // The next stance can start in either slot. When the first is new or
    // interrupted, fade in its effect on the other arm with its own weight.
    const first = around ? d.holdA * (1 - d.holdB) ** 2 : d.holdA;
    const second = around ? d.holdB * (1 - d.holdA * (1 - d.holdB)) : d.holdB;
    if (manner.map) {
      // Lower the map around the common shoulder axis. Blending the two
      // wrists independently would pass the left hand through the paper.
      const reading = d.stanceB === 'map' ? d.holdB : d.stanceA === 'map' ? d.holdA * (1 - d.holdB) : 0;
      this.hold(rig, build, 'map', 1);
      const drop = (1 - reading) * (36 - 4 * d.sit) * RAD;
      for (const side of [0, RIGHT_ARM]) this.turn(B.shoulder + side, 1, 0, 0, drop);
    } else if (d.stanceA !== undefined && first > 0) {
      const remaining = first * (1 - second);
      // If the camera goes up in one hand the old pose must release the free arm.
      // When unfolding, keep the upper forearm raised until the lower one moves away.
      const left = d.oneHand && d.stanceB === 'photo' ? remaining : d.stanceA === 'folded' && d.stanceB === 'front' ? leadHand(first, d.holdB) : first;
      // The second arm pose blends over the first, but turns of the back add up.
      // Let the shoulders come off the knees as the hands return to the lap.
      const lean = d.stanceA === 'elbows' || d.stanceA === 'leanBack' ? remaining : first;
      this.hold(rig, build, d.stanceA, first, d.oneHand, left, lean);
    }
    if (!manner.map && d.stanceB !== undefined && second > 0) {
      // The left hand leaves first, so it can rise above the other if the arms fold in front.
      const left = joined(d.stanceA) ? leadHand(second, d.holdA) : second;
      this.hold(rig, build, d.stanceB, second, d.oneHand, left);
    }
    // Hips: turned and tipped by the step or the shift of weight, and as high as the feet allow.
    const phase = d.phase * 2 * Math.PI, w = d.walk * d.amount, rest = (1 - d.walk) * (1 - d.sit) * (1 - d.low), size = build.size;
    const thigh = Math.abs(rig.offsets[B.shin * 3 + 1] ?? 0.4) * size * build.legs, shin = Math.abs(rig.offsets[B.foot * 3 + 1] ?? 0.4) * size * build.legs, full = thigh + shin;
    const roll = 3.6 * w * Math.sin(phase + 0.35) * manner.sway + 4.5 * d.shift * rest;
    setAxis(t, 0, 0, 1, 0, d.yaw - 5 * RAD * w * Math.cos(phase) * manner.sway);
    setAxis(t, 4, 0, 0, 1, roll * RAD);
    multiply(t, 0, t, 4, t, 8);
    // Sitting tips the hips back; getting up or down bends the whole body forward over the feet.
    const halfway = 4 * d.sit * (1 - d.sit);
    setAxis(t, 4, 1, 0, 0, ((2 + manner.stoop * 0.2) * d.walk - 13 * d.sit * d.sit + 24 * halfway + 7 * d.low) * RAD);
    multiply(t, 8, t, 4, local, 0);
    const sideways = 0.021 * d.walk * manner.sway * Math.sin(phase + 0.1) + 0.034 * d.shift * rest * size;
    const rx = d.x + Math.cos(d.yaw) * sideways, rz = d.z - Math.sin(d.yaw) * sideways;
    // Lowest as a foot comes down, highest as the body passes over it on a nearly straight leg: a smooth rise and fall just under what both legs allow, so the longer the steps the deeper.
    const bob = (d.walk * dipOf(d.amount, (0.5 + 0.5 * Math.cos(2 * phase - 0.3)) ** 2) + d.crouch) * size;
    const joint = (o: number): readonly [number, number, number] => this.spun(0, (rig.offsets[o] ?? 0) * size * build.wide, (rig.offsets[o + 1] ?? 0) * size, 0);
    const joints = [joint(B.thigh * 3), joint((B.thigh + RIGHT_LEG) * 3)];
    const high = d.y + shoe.high + full + 0.05 * size - bob, reach = full * 0.9985;
    // What the legs ask takes over from the planned rise and fall over a few millimetres, not at once.
    const soft = (0.001 + 0.005 * d.walk) * size;
    let asked = Math.exp(d.drawn / soft);
    for (const k of [0, 1] as const) {
      const at = d.ankles[k], [x, up, z] = joints[k] ?? [0, 0, 0], dx = at.x - rx - x, dz = at.z - rz - z, h = dx * dx + dz * dz;
      // How far the tread it stands on lies under the body's own height.
      const below = Math.max(0, d.y - at.y + shoe.high * Math.cos(at.pitch) - shoe.ball * Math.sin(Math.min(0, at.pitch))), ahead = dx * Math.sin(d.yaw) + dz * Math.cos(d.yaw);
      const want = (high + up - at.y - Math.sqrt(Math.max(0, reach * reach - h))) * (1 - d.air[k]);
      asked += Math.exp(sinks(want, below, ahead, d.walk, size) / soft);
    }
    const stands = high - soft * Math.log(asked), hip = joints[1]?.[1] ?? 0;
    // On one knee the right thigh stands nearly upright on it, and that heel has come up over the ball of the foot.
    const y = stands + (d.y + 0.985 * thigh + KNEE * size - hip - stands) * d.low;
    if (d.low > 0) onBall(d.ankles[1], shoe, d.ankles[1].pitch + (HEEL_UP - d.ankles[1].pitch) * Math.min(1, 1.6 * d.low));
    this.root[0] = rx;
    this.root[1] = y + (d.seat + 0.125 * size - y) * d.sit * (2 - d.sit) ** (1 - d.sit);
    this.root[2] = rz;
    let lower = 0;
    for (const k of [0, 1] as const) {
      const [x, up, z] = joints[k] ?? [0, 0, 0];
      const short = tiptoe(d.ankles[k], shoe, rx + x, this.root[1] + up, rz + z, reach);
      lower = Math.max(lower, short * (1 - d.air[k]));
    }
    this.root[1] -= lower * (1 - d.sit) * (1 - d.low);
    // The head first: the upper back turns with it, and the arms with that.
    const camera = grip(d, 'photo'), read = grip(d, 'phoneTwo');
    this.head(d, camera);
    const tap = kioskReach(d);
    this.stand(rig, build, d.sit > 0 || tap > 0 || camera + read > 0);
    if (camera + read > 0) framePhone(this.world, this.place, local, t, rig, size, d, camera, read);
    if (tap > 0) this.ticket(rig, size, manner.ticket, kioskX(kioskAt(d.x)), tap, fromScreen(d.clip, tap));
    const leaning = d.stanceB === 'leanBack' ? d.holdB : d.stanceA === 'leanBack' ? d.holdA * (1 - d.holdB) : 0;
    if (leaning * d.sit > 0) this.prop(rig, d, size, build.wide, leaning * d.sit);
    const phone = d.stanceB === 'phone' ? d.holdB : d.stanceA === 'phone' ? d.holdA * (1 - d.holdB) : 0;
    if (phone * d.sit > 0) this.prop(rig, d, size, build.wide, phone * d.sit, true);
    this.legs(d, thigh, shin);
    if (d.sit > 0) this.lap.rest(this.world, this.place, local, rig, d, size, manner.lap, manner.roundGrip === true, manner.map);
  }

  /** A vector turned by the local turn at `i`. */
  private spun(i: number, x: number, y: number, z: number): readonly [number, number, number] {
    const q = this.local, qx = q[i] ?? 0, qy = q[i + 1] ?? 0, qz = q[i + 2] ?? 0, qw = q[i + 3] ?? 1;
    const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
    return [x + qw * tx + qy * tz - qz * ty, y + qw * ty + qz * tx - qx * tz, z + qw * tz + qx * ty - qy * tx];
  }

  /** Straightens the clips' crouch, bends an old back, and turns the shoulders against the hips in a walk. */
  private back(m: Manner, d: Doing): void {
    const phase = d.phase * 2 * Math.PI, w = d.walk * d.amount;
    for (const j of [B.spine, B.spine1, B.spine2]) this.ease(j, 0.35);
    this.ease(B.neck, 0.5);
    this.ease(B.head, 0.7);
    const breath = Math.sin(d.clip * 1.55) * 0.35;
    this.turn(B.spine1, 1, 0, 0, (m.stoop * 0.35 + breath * 0.4) * RAD);
    this.turn(B.spine2, 1, 0, 0, (m.stoop * 0.45 - 1.5 - breath) * RAD);
    this.turn(B.neck, 1, 0, 0, (4 - m.stoop * 0.15) * RAD);
    this.turn(B.head, 1, 0, 0, (-5 - m.stoop * 0.6) * RAD);
    // Shoulders turn against the hips; the head stays with the way ahead.
    const against = 9 * RAD * w * Math.cos(phase) * m.swing;
    this.turn(B.spine1, 0, 1, 0, against * 0.5);
    this.turn(B.spine2, 0, 1, 0, against * 0.5);
    this.turn(B.neck, 0, 1, 0, -against * 0.45);
    // The back curves the other way from the hips, and slumps a little in a seat.
    const rest = (1 - d.walk) * (1 - d.sit) * (1 - d.low);
    this.turn(B.spine, 0, 0, 1, (-2.4 * w * Math.sin(phase + 0.35) * m.sway - 3.4 * d.shift * rest) * RAD);
    this.turn(B.spine2, 0, 0, 1, -2.2 * d.shift * rest * RAD);
    this.turn(B.neck, 0, 0, 1, 1.4 * d.shift * rest * RAD);
    this.turn(B.spine, 1, 0, 0, 11 * d.sit * RAD);
    this.turn(B.spine1, 1, 0, 0, 8 * d.sit * RAD);
    this.turn(B.neck, 1, 0, 0, -7 * d.sit * RAD);
  }

  /** Keeps a share of a joint's turn. */
  private ease(j: number, share: number): void {
    const { local, t } = this;
    t[0] = t[1] = t[2] = 0;
    t[3] = 1;
    between(t, 0, local, j * 4, share, local, j * 4);
  }

  private turn(j: number, x: number, y: number, z: number, angle: number): void {
    if (angle === 0) return;
    setAxis(this.t, 0, x, y, z, angle);
    multiply(this.local, j * 4, this.t, 0, this.local, j * 4);
  }

  /** Hanging arms, and their swing in a walk: back with the leg of their own side, the elbow folding as they come forward. */
  private arms(m: Manner, d: Doing): void {
    const rest = Math.max(d.walk, 1 - d.talk);
    // Fade the difference away as another pose takes over. Sitting has
    // its own clip and contact with the knees. Keep a carried object steady.
    const gesture = (d.lead ?? 0) * (1 - d.sit) * (1 - d.low) * (1 - Math.max(d.holdA, d.holdB));
    // Finish the walking swing before the hands pass each other.
    const together = (joined(d.stanceB) ? d.holdB : 0) + (joined(d.stanceA) ? d.holdA * (1 - d.holdB) : 0);
    const swing = m.swing * d.walk * (0.35 + 0.65 * d.amount) * (1 - together) ** 2;
    const { local, t } = this;
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? 1 : -1, o = k * RIGHT_ARM, c = Math.cos((d.phase + k * 0.5) * 2 * Math.PI + 0.15);
      const lead = side * gesture;
      const free = rest + (1 - rest) * Math.max(0, -lead) * 0.84;
      // Forward is minus: the arm hangs from a sideways rest, so it first drops, then swings about the body's left-right axis.
      const forward = (2 + (3 - 17 * c) * swing) * RAD, bend = (14 + (3 + 12 * (0.5 - 0.5 * c)) * swing) * RAD;
      setAxis(t, 0, 1, 0, 0, -forward);
      setAxis(t, 4, 0, 0, 1, -side * (90 - m.arms) * RAD);
      multiply(t, 0, t, 4, t, 8);
      // Rolled in a little: the palm lies by the thigh, the thumb and first finger lead.
      setAxis(t, 4, 1, 0, 0, 12 * RAD);
      multiply(t, 8, t, 4, t, 12);
      between(local, (B.arm + o) * 4, t, 12, free, local, (B.arm + o) * 4);
      setAxis(t, 0, 0, 1, 0, -side * bend);
      between(local, (B.forearm + o) * 4, t, 0, free, local, (B.forearm + o) * 4);
      setAxis(t, 0, 0, 0, 1, side * 4 * RAD);
      between(local, (B.hand + o) * 4, t, 0, free, local, (B.hand + o) * 4);
      setAxis(t, 0, 0, 0, 1, 0);
      between(local, (B.shoulder + o) * 4, t, 0, free, local, (B.shoulder + o) * 4);
      if (lead > 0 && rest < 1) {
        // Lift the forearm a little and turn the open palm toward the listener.
        const emphasis = lead * (1 - rest) * RAD;
        this.turn(B.forearm + o, 0, 1, 0, -side * 13 * emphasis);
        this.turn(B.forearm + o, 1, 0, 0, -22 * emphasis);
      }
    }
  }

  /** Brings the arms a share of the way to a stance. */
  private hold(rig: Rig, build: Build, stance: Stance, share: number, oneHand = false, left = share, lean = share): void {
    const { local } = this, arms = armsOf(rig.figure, build, stance);
    // The right hand comes round first. The left hand slips between it and the back.
    const arc = stance === 'behind' ? 4 * share * (1 - share) : 0;
    if (arms.lean !== 0) for (const j of [B.spine, B.spine1, B.spine2]) this.turn(j, 1, 0, 0, (arms.lean / 3) * RAD * lean);
    for (const side of [0, 1] as const) {
      if (!arms.holds[side] || (stance === 'photo' && oneHand && side === 0)) continue;
      const amount = side === 0 ? left - 0.125 * arc : share + 0.125 * arc;
      for (let n = 0; n < 4; n++) {
        const j = (B.shoulder + side * RIGHT_ARM + n) * 4;
        between(local, j, arms.turns, side * 16 + n * 4, amount, local, j);
      }
      // Sweep out and back to clear the hips. At either end keep the exact wrist targets.
      if (arc > 0) this.turn(B.shoulder + side * RIGHT_ARM, 0.8, 0, side === 0 ? 0.6 : -0.6, 12 * RAD * arc);
      // In front the left hand sweeps around the right knuckles before settling over them.
      if (stance === 'front' && side === 0) this.turn(B.shoulder, -1, 0, 0, 7 * RAD * 4 * share * (1 - share));
    }
  }

  /** World places of the hips. Place the arms too for hands set on a seat or a screen. */
  private stand(rig: Rig, build: Build, arms: boolean): void {
    const { world, place, local, root } = this;
    for (let c = 0; c < 4; c++) world[c] = local[c] ?? 0;
    for (let c = 0; c < 3; c++) place[c] = root[c] ?? 0;
    for (let j = arms ? 1 : B.thigh; j <= B.thigh + RIGHT_LEG; j++) {
      if (j > B.thigh && j < B.thigh + RIGHT_LEG) continue;
      const up = PARENT[j] ?? 0;
      if (j < B.thigh) multiply(world, up * 4, local, j * 4, world, j * 4);
      const s = build.size * (j === B.thigh || j === B.thigh + RIGHT_LEG ? build.wide : j === B.arm || j === B.arm + RIGHT_ARM ? build.shoulders : 1);
      const x = (rig.offsets[j * 3] ?? 0) * s, y = (rig.offsets[j * 3 + 1] ?? 0) * s, z = (rig.offsets[j * 3 + 2] ?? 0) * s;
      const qx = world[up * 4] ?? 0, qy = world[up * 4 + 1] ?? 0, qz = world[up * 4 + 2] ?? 0, qw = world[up * 4 + 3] ?? 1;
      const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
      place[j * 3] = (place[up * 3] ?? 0) + x + qw * tx + qy * tz - qz * ty;
      place[j * 3 + 1] = (place[up * 3 + 1] ?? 0) + y + qw * ty + qz * tx - qx * tz;
      place[j * 3 + 2] = (place[up * 3 + 2] ?? 0) + z + qw * tz + qx * ty - qy * tx;
    }
  }

  /** Solve from the turned shoulder to the screen. The phone stays in the right hand and a coat stays on the left arm. */
  private ticket(rig: Rig, size: number, grip: Manner['ticket'], x: number, share: number, back: number): void {
    const { world, place, local, t } = this;
    const left = grip === 'left', sign = left ? 1 : -1;
    const a = B.arm + (left ? 0 : RIGHT_ARM), p = a * 3;
    const upper = Math.abs(rig.offsets[B.forearm * 3] ?? .3) * size, fore = Math.abs(rig.offsets[B.hand * 3] ?? .26) * size;
    // Fingertip to wrist on the screen's normal at this angle, measured on the tapping hand (../body/hand.ts).
    const tip = .170 * size * (rig.figure.name === 'man' ? 1 : .9);
    const rise = -.035 - .54 * back;
    const z = TICKETS.z - rise * TICKETS.slope + tip * Math.hypot(1, TICKETS.slope) + back;
    arm(world, a * 4, (a + 1) * 4, sign, place[p] ?? 0, place[p + 1] ?? 0, place[p + 2] ?? 0,
      x - sign * .10, TICKETS.y + rise, z, upper, fore, -sign * .48, -.86, .1);
    hand(world, (a + 2) * 4, sign, [sign * .18, .23, -.96], [-sign * .66, .73, .15]);
    // Bring the elbow up before reaching ahead. Blending the three local turns at the
    // same speed as the extension can swing fingertips through the glass on the way out.
    const bend = share * (2 - share);
    for (let j = a; j < a + 3; j++) {
      within(world, (j - 1) * 4, world, j * 4, t, 0);
      between(local, j * 4, t, 0, bend, local, j * 4);
    }
  }

  /** Lean on both hands, or only the left while the right holds a phone. */
  private prop(rig: Rig, d: Doing, size: number, wide: number, share: number, phone = false): void {
    // The seat faces along Z on the steps and in both bench bays. Plant the hands along its edge even when the torso turns.
    const { world, place, local, root, t } = this, c = Math.cos(d.yaw) < 0 ? -1 : 1;
    const upper = Math.abs(rig.offsets[B.forearm * 3] ?? 0.3) * size, fore = Math.abs(rig.offsets[B.hand * 3] ?? 0.26) * size;
    for (const k of [0, 1] as const) {
      if (phone && k === 1) continue;
      const sign = k === 0 ? 1 : -1, a = B.arm + k * RIGHT_ARM, p = a * 3;
      const rest = phone ? BESIDE : PROP;
      const out = sign * (PROP.out + (wide - 1) * 0.15) * size, back = -(rest.back + PROP.apart * k) * size;
      // Relaxed fingers curl 38 mm below the wrist at this angle on the larger hand (../body/hand.ts).
      const up = rig.figure.name === 'man' ? 0.038 : 0.034;
      const ex = sign * 0.35, ez = -0.93, fx = sign * rest.fingers[0], fz = rest.fingers[1];
      arm(world, a * 4, (a + 1) * 4, sign, place[p] ?? 0, place[p + 1] ?? 0, place[p + 2] ?? 0, (root[0] ?? 0) + c * out, d.seat + up * size, (root[2] ?? 0) + c * back, upper, fore, c * ex, 0.05, c * ez);
      // The hand's X runs along the fingers and its Y away from the palm: up, but for the slope that brings the tips of loosely bent fingers down to the stone.
      const fl = Math.hypot(fx, fz), x = (sign * c * fx) / fl, z = (sign * c * fz) / fl, cs = Math.cos(PROP.slope), sn = sign * Math.sin(PROP.slope);
      fromAxes(world, (a + 2) * 4, x * cs, sn, z * cs, -x * sn, cs, -z * sn, -z, 0, x);
      for (let j = a; j < a + 3; j++) {
        within(world, (j - 1) * 4, world, j * 4, t, 0);
        between(local, j * 4, t, 0, share, local, j * 4);
      }
    }
  }

  /** Both legs from the hips to where the ankles are. */
  private legs(d: Doing, thigh: number, shin: number): void {
    const { world, place, local, t } = this;
    for (const k of [0, 1] as const) {
      const at = d.ankles[k], j = B.thigh + k * RIGHT_LEG, h = j * 3;
      // Knees point between the way the body faces and the way the toes do.
      let turn = at.yaw - d.yaw;
      turn -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI;
      const yaw = d.yaw + turn * 0.6;
      const knee = leg(world, j * 4, (j + 1) * 4, place[h] ?? 0, place[h + 1] ?? 0, place[h + 2] ?? 0, at.x, at.y, at.z, thigh, shin, Math.sin(yaw), 0.12, Math.cos(yaw));
      this.lap.knee[k * 3] = knee.x;
      this.lap.knee[k * 3 + 1] = knee.y;
      this.lap.knee[k * 3 + 2] = knee.z;
      setAxis(t, 0, 0, 1, 0, at.yaw);
      setAxis(t, 4, 1, 0, 0, -at.pitch);
      multiply(t, 0, t, 4, world, (j + 2) * 4);
      within(world, 0, world, j * 4, local, j * 4);
      within(world, j * 4, world, (j + 1) * 4, local, (j + 1) * 4);
      within(world, (j + 1) * 4, world, (j + 2) * 4, local, (j + 2) * 4);
      setAxis(local, (j + 3) * 4, 1, 0, 0, -at.toes);
    }
  }

  /** The head turns to what is looked at, the neck and upper back helping. */
  private head(d: Doing, camera: number): void {
    const { local, t } = this;
    const yaw = Math.max(-1.75, Math.min(1.75, d.lookYaw)), pitch = Math.max(-0.7, Math.min(0.95, d.lookPitch));
    // Photographers turn their shoulders too, as do visitors talking across a step.
    const shoulder = Math.max(camera, Math.min(1, Math.max(0, (Math.abs(yaw) - 0.9) * 2)));
    // Beyond a right angle to the listener, let the lower back take the extra twist.
    const extra = Math.max(0, Math.abs(yaw) - 1.35) * 0.22;
    if (extra > 0) this.turn(B.spine1, 0, 1, 0, extra * yaw);
    for (const [j, base] of TURNS) {
      const share = base + (j === B.spine2 ? 0.19 : j === B.neck ? -0.05 : -0.14) * shoulder;
      setAxis(t, 0, 0, 1, 0, yaw * (j === B.head ? share - extra : share));
      setAxis(t, 4, 1, 0, 0, -pitch * share);
      multiply(t, 0, t, 4, t, 8);
      multiply(local, j * 4, t, 8, local, j * 4);
    }
    // The recorded speaker may be facing a different listener. Preserve the small nods and correct the larger drift.
    const notice = d.notice ?? 0;
    const attention = Math.min(1, Math.max(notice, d.talk * 1.22, (Math.abs(yaw) - 0.36) * 2)) * (1 - camera);
    if (attention > 0) this.attend(d.yaw + yaw, pitch, attention, notice);
  }

  private attend(yaw: number, pitch: number, share: number, notice: number): void {
    const { local, world } = this;
    for (let k = 0; k < 4; k++) world[k] = local[k] ?? 0;
    for (let j: number = B.spine; j <= B.head; j++) multiply(world, (j - 1) * 4, local, j * 4, world, j * 4);
    const h = 4 * B.head, qx = world[h] ?? 0, qy = world[h + 1] ?? 0, qz = world[h + 2] ?? 0, qw = world[h + 3] ?? 1;
    // Direction in the head's frame after the hips, shoulders, neck and head have all moved.
    const x = Math.sin(yaw) * Math.cos(pitch), y = Math.sin(pitch), z = Math.cos(yaw) * Math.cos(pitch);
    const u = 2 * (qz * y - qy * z), v = 2 * (qx * z - qz * x), w = 2 * (qy * x - qx * y);
    const left = x + qw * u - qy * w + qz * v, up = y + qw * v - qz * u + qx * w;
    const amount = Math.hypot(left, up);
    if (amount < 1e-6) return;
    // Allow a seated person leaning on their knees to look up at a walker.
    this.turn(B.head, -up / amount, left / amount, 0, Math.min(0.26 + 0.17 * notice, 0.74 * amount) * share);
  }
}
