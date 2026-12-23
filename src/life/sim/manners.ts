/** What a person does with their head, eyes, arms and weight while they stand, sit or walk. Times and shares are choices, made by watching. */
import type { Stance } from '../rig/stance-names.js';
import type { Dice } from './dice.js';
import { wrap } from './person.js';
import type { Act, Person } from './person.js';
import type { Visitor } from './steer.js';
import { STEP } from './walkers.js';

/** Seconds each act lasts, from and to. */
const LASTS: Readonly<Record<Act, readonly [number, number]>> = {
  rest: [4, 11], look: [3, 8], photo: [5, 11], phone: [9, 30], map: [10, 24], call: [18, 40], pose: [8, 14], talk: [3, 8], serve: [4, 10], wait: [4, 12],
};
/** Arm positions for each act; the first a person's things allow, starting anywhere in the list. */
const ARMS: Readonly<Record<Act, readonly (Stance | undefined)[]>> = {
  rest: ['pockets', 'strap', 'behind', 'pocket', undefined, 'folded', 'front', 'hip', undefined],
  look: [undefined, 'behind', 'strap', 'pocket', 'front', 'hip', undefined, 'cup'],
  photo: ['photo'],
  phone: ['phone', 'phoneTwo'],
  map: ['map'],
  call: ['call'],
  pose: [undefined, 'hip', 'strap', undefined],
  talk: ['pocket', undefined, 'strap', 'folded', undefined, 'pockets', 'cup'],
  serve: [undefined, 'front'],
  wait: ['phone', 'strap', 'pockets', undefined, 'folded', 'front', 'phoneTwo'],
};
/** Arm positions that need a lap or a step to rest on. */
const RESTING: readonly (Stance | undefined)[] = ['lap', 'clasped', 'elbows', 'leanBack'];
const SEATED: Readonly<Partial<Record<Act, readonly Stance[]>>> = {
  rest: ['clasped', 'lap', 'elbows', 'leanBack', 'clasped'],
  look: ['elbows', 'leanBack', 'lap', 'clasped'],
  phone: ['phoneTwo', 'phone'],
  talk: ['lap', 'clasped', 'elbows'],
  map: ['map'],
};

export function begin(p: Person, act: Act, dice: Dice): void {
  const [from, to] = LASTS[act], list = (p.sit > 0 || p.sitting ? SEATED[act] ?? SEATED.rest : ARMS[act]) ?? [undefined], start = dice.below(list.length);
  p.act = act;
  p.until = dice.range(from, to);
  p.arms = p.sit > 0 || p.sitting ? 'lap' : undefined;
  for (let i = 0; i < list.length; i++) {
    const s = list[(start + i) % list.length];
    if (s !== undefined && !p.can(s)) continue;
    p.arms = s;
    break;
  }
}

/** Moves head, eyes, arms and weight on by one step toward what they should be doing. */
export function carry(p: Person, people: readonly Person[], visitor: Visitor | undefined, dice: Dice): void {
  const dt = STEP;
  // Someone who comes close is looked at for a moment, once.
  if (visitor !== undefined && visitor.floor === p.floor) {
    const d2 = (visitor.x - p.x) ** 2 + (visitor.z - p.z) ** 2;
    if (!p.glanced && d2 < 7.5 && p.act !== 'photo' && p.act !== 'serve') {
      p.glanced = true;
      p.glance = dice.next() < 0.6 ? dice.range(0.8, 1.8) : 0;
    } else if (d2 > 30) p.glanced = false;
  }
  p.glance = Math.max(0, p.glance - dt);
  const down = p.arms === 'phone' || p.arms === 'phoneTwo' || p.arms === 'map', eye = p.eye;
  const ahead = p.going ? -0.07 : -0.04;
  let yaw = 0, pitch = ahead;
  let tx = 0, ty = 0, tz = 0, aims = false;
  const friend = p.who >= 0 ? people[p.who] : undefined;
  if (p.glance > 0 && visitor !== undefined) {
    [tx, ty, tz, aims] = [visitor.x, p.y + 1.6, visitor.z, true];
  } else if (down) {
    yaw = 0;
    pitch = -0.62;
  } else if (friend !== undefined) {
    [tx, ty, tz, aims] = [friend.x, friend.eye, friend.z, true];
  } else if (p.see !== undefined) {
    [tx, ty, tz] = p.see;
    aims = true;
  }
  if (aims) {
    const dx = tx - p.x, dz = tz - p.z;
    yaw = wrap(Math.atan2(dx, dz) - p.yaw);
    pitch = Math.atan2(ty - eye, Math.max(0.3, Math.sqrt(dx * dx + dz * dz)));
    // Nobody looks behind their own back: they turn there first.
    if (Math.abs(yaw) > 1.75) [yaw, pitch] = [0, ahead];
  }
  const headYaw = Math.max(-1.1, Math.min(1.1, yaw * 0.84)), headPitch = Math.max(-0.68, Math.min(0.62, pitch * 0.86));
  // A head comes round in about half a second and stops softly; the eyes are there first.
  const pull = 62, drag = 15;
  p.headTurn += ((headYaw - p.lookYaw) * pull - p.headTurn * drag) * dt;
  p.headNod += ((headPitch - p.lookPitch) * pull - p.headNod * drag) * dt;
  p.lookYaw += p.headTurn * dt;
  p.lookPitch += p.headNod * dt;
  const gx = Math.max(-0.5, Math.min(0.5, yaw - p.lookYaw)), gy = Math.max(-0.3, Math.min(0.3, pitch - p.lookPitch)), quick = Math.min(1, dt * 22);
  p.gazeX += (gx - p.gazeX) * quick;
  p.gazeY += (gy - p.gazeY) * quick;
  hold(p, dt);
  // Weight goes from one leg to the other, never quite evenly.
  p.shiftIn -= dt;
  if (p.shiftIn <= 0) {
    p.shiftIn = dice.range(5, 16);
    p.shiftTo = (p.shiftTo > 0 ? -1 : 1) * dice.range(0.35, 1);
  }
  const to = p.going || p.sit > 0 || p.feet.still < 0.3 ? 0 : p.shiftTo;
  p.shift += (to - p.shift) * Math.min(1, dt * 2.2);
  const talks = p.talking && !p.going && !down && p.arms !== 'folded';
  if (p.talk === 0) p.motion = p.sit > 0 ? 'sitting-talking' : 'talking';
  p.talk += Math.max(-dt * 1.3, Math.min(dt * 1.3, (talks ? 0.85 : 0) - p.talk));
  p.clip += dt;
}

/** What the arms can do now: hands lie on the thighs while a body goes down or comes up, and come off them once it stands. */
function wanted(p: Person): Stance | undefined {
  const { arms } = p, rests = RESTING.includes(arms);
  if (p.sit > 0.45) return p.sitting && (rests || arms === 'phone' || arms === 'phoneTwo' || arms === 'map') ? arms : 'lap';
  if (rests) return p.holds;
  const busy = p.talk > 0.05 || p.talking;
  return (busy && arms !== 'phone' && arms !== 'cup' && arms !== 'pocket' && arms !== 'strap' ? undefined : arms) ?? p.holds;
}

/** Someone who is there from the start already holds what they hold. */
export function inPlace(p: Person): void {
  p.stanceA = wanted(p);
  p.holdA = p.stanceA === undefined ? 0 : 1;
  p.record();
  p.was.set(p.now);
}

/** The arms go from one stance to the next through two that fade into each other. */
function hold(p: Person, dt: number): void {
  const want = wanted(p);
  let a = 0, b = 0;
  if (want !== undefined) {
    if (p.stanceA === want) a = 1;
    else if (p.stanceB === want) b = 1;
    else if (p.holdA === 0) {
      p.stanceA = want;
      a = 1;
    } else if (p.holdB === 0) {
      p.stanceB = want;
      b = 1;
    }
  }
  // The second lies over the first, so the first only lets go once the second is all there.
  const rate = dt / (p.sit > 0.5 ? 1.6 : 0.85);
  p.holdB = Math.max(0, Math.min(1, p.holdB + (b === 1 ? rate : -rate)));
  if (a === 1) p.holdA = Math.min(1, p.holdA + rate);
  else if (b === 0 || p.holdB === 1) p.holdA = Math.max(0, p.holdA - rate);
  if (p.holdA === 0 && a === 0) p.stanceA = undefined;
  if (p.holdB === 0 && b === 0) p.stanceB = undefined;
}
