/** From the numbers the simulation leaves for one person to what the poser takes. */
import type { Doing } from '../rig/pose.js';
import { F, between } from '../sim/person.js';
import type { Person } from '../sim/person.js';
import { FIELDS } from '../sim/person.js';

const at = new Float64Array(FIELDS);
const ankle = (): Doing['ankles'][0] => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, toes: 0 });
const smooth = (t: number): number => t * t * (3 - 2 * t);

export const blank = (): Doing => ({
  x: 0, y: 0, z: 0, yaw: 0, walk: 0, ankles: [ankle(), ankle()], air: [0, 0], drawn: 0, phase: 0, amount: 0, crouch: 0, clip: 0, motion: 'talking', talk: 0,
  stanceA: undefined, holdA: 0, stanceB: undefined, holdB: 0, lookYaw: 0, lookPitch: 0, gazeX: 0, gazeY: 0, shift: 0, sit: 0, seat: 0, low: 0,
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
  into.walk = f(F.walk);
  into.amount = f(F.amount);
  into.crouch = f(F.crouch);
  into.drawn = f(F.drawn);
  into.sit = smooth(f(F.sit));
  into.seat = f(F.seat);
  into.low = smooth(f(F.low));
  into.shift = f(F.shift);
  into.lookYaw = f(F.lookYaw);
  into.lookPitch = f(F.lookPitch);
  into.gazeX = f(F.gazeX);
  into.gazeY = f(F.gazeY);
  into.notice = p.noticing(t);
  // Keep a person's grip through changes of pose and on restart, without a new draw from the simulation.
  into.oneHand = ((p.id + 1) * 0.618034) % 1 < 0.32;
  // Pick the leading hand once per person, independently of the grip.
  // Leave some people free to make a broad, two-handed gesture.
  const hand = ((p.id + 1) * 0.754878) % 1;
  into.lead = hand < 0.28 ? 1 : hand < 0.52 ? 0 : -1;
  into.clip = f(F.clip);
  into.motion = p.motion;
  into.talk = f(F.talk);
  into.stanceA = p.stanceA;
  into.stanceB = p.stanceB;
  // Someone who talks in a seat lifts the hands off the lap.
  const free = into.sit > 0 ? 1 - 0.6 * into.talk : 1;
  into.holdA = smooth(f(F.holdA)) * free;
  into.holdB = smooth(f(F.holdB)) * free;
  // The left hand may slip into a pocket without releasing the tote from the right.
  if (p.holds === 'strap') {
    const pocket = into.stanceB === 'pocket' ? into.holdB : into.stanceA === 'pocket' ? into.holdA * (1 - into.holdB) : 0;
    into.stanceA = 'tote';
    into.holdA = 1;
    into.stanceB = pocket > 0 ? 'pocket' : undefined;
    into.holdB = pocket;
  }
  // A coat stays over the left forearm even while the free hand reaches for a ticket screen.
  // These are the only two stances for a coat carrier (cast/dress.ts).
  if (p.holds === 'coat') {
    const reach = into.stanceA === 'touch' ? into.holdA : into.stanceB === 'touch' ? into.holdB : 0;
    into.stanceA = 'coat';
    into.holdA = 1;
    into.stanceB = reach > 0 ? 'touch' : undefined;
    into.holdB = reach;
  }
  for (const k of [0, 1] as const) {
    const o = k === 0 ? F.left : F.right, a = into.ankles[k];
    a.x = f(o);
    a.y = f(o + 1);
    a.z = f(o + 2);
    a.yaw = f(o + 3);
    a.pitch = f(o + 4);
    a.toes = f(o + 5);
    into.air[k] = f(F.air + k);
  }
  return into;
}
