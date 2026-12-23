/** From the numbers the simulation leaves for one person to what the poser takes. */
import type { Doing } from '../rig/pose.js';
import { F, between } from '../sim/person.js';
import type { Person } from '../sim/person.js';
import { FIELDS } from '../sim/person.js';

const at = new Float64Array(FIELDS);
const ankle = (): Doing['ankles'][0] => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, toes: 0 });
const smooth = (t: number): number => t * t * (3 - 2 * t);

export const blank = (): Doing => ({
  x: 0, y: 0, z: 0, yaw: 0, walk: 0, ankles: [ankle(), ankle()], phase: 0, duty: 0.62, amount: 0, crouch: 0, clip: 0, motion: 'talking', talk: 0,
  stanceA: undefined, holdA: 0, stanceB: undefined, holdB: 0, lookYaw: 0, lookPitch: 0, shift: 0, sit: 0, seat: 0,
});

/** Fills `into` with a person as they are a share `t` of the way from the last step to this one. */
export function doing(p: Person, t: number, into: Doing): Doing {
  between(p, t, at);
  const f = (i: number): number => at[i] ?? 0;
  into.x = f(F.x);
  into.y = f(F.y);
  into.z = f(F.z);
  into.yaw = f(F.yaw);
  into.phase = f(F.phase);
  into.duty = f(F.duty);
  into.walk = f(F.walk);
  into.amount = f(F.amount);
  into.crouch = f(F.crouch);
  into.sit = smooth(f(F.sit));
  into.seat = f(F.seat);
  into.shift = f(F.shift);
  into.lookYaw = f(F.lookYaw);
  into.lookPitch = f(F.lookPitch);
  into.clip = f(F.clip);
  into.motion = p.motion;
  into.talk = f(F.talk);
  into.stanceA = p.stanceA;
  into.stanceB = p.stanceB;
  // Someone who talks in a seat lifts the hands off the lap.
  const free = into.sit > 0 ? 1 - 0.6 * into.talk : 1;
  into.holdA = smooth(f(F.holdA)) * free;
  into.holdB = smooth(f(F.holdB)) * free;
  for (const k of [0, 1] as const) {
    const o = k === 0 ? F.left : F.right, a = into.ankles[k];
    a.x = f(o);
    a.y = f(o + 1);
    a.z = f(o + 2);
    a.yaw = f(o + 3);
    a.pitch = f(o + 4);
    a.toes = f(o + 5);
  }
  return into;
}
