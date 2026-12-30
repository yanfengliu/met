/** What a person does with their head, eyes, arms and weight while they stand, sit or walk. Times and shares are choices, made by watching. */
import type { Stance } from '../rig/stance-names.js';
import type { Dice } from './dice.js';
import { wrap } from './person.js';
import type { Act, Person } from './person.js';
import type { Spot } from './plan.js';
import type { Visitor } from './steer.js';
import { STEP } from './walkers.js';

/** Seconds each act lasts, from and to. */
const LASTS: Readonly<Record<Act, readonly [number, number]>> = {
  rest: [4, 11], look: [3, 8], photo: [5, 11], phone: [9, 30], map: [10, 24], call: [18, 40], pose: [8, 14], talk: [3, 8], serve: [4, 10], wait: [4, 12], touch: [5, 13], kneel: [9, 18],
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
  wait: ['phone', 'folded', undefined, 'pockets', 'phoneTwo', 'hip', 'behind', 'strap', 'front'],
  touch: ['touch'],
  kneel: ['kneel'],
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

/** Starts an act. Two side by side who hold their arms alike look like copies, so what one of `beside` does already is taken only if nothing else is left. */
export function begin(p: Person, act: Act, dice: Dice, beside: readonly Person[] = []): void {
  const sat = p.sit > 0 || p.sitting, [from, to] = LASTS[act], list = (sat ? SEATED[act] ?? SEATED.rest : ARMS[act]) ?? [undefined], start = dice.below(list.length);
  p.act = act;
  p.until = dice.range(from, to);
  const can = list.map((_, i) => list[(start + i) % list.length]).filter((s) => s === undefined || p.can(s));
  const own = can.filter((s) => s === undefined || !beside.some((q) => q !== p && q.arms === s));
  p.arms = own.length > 0 ? own[0] : can.length > 0 ? can[0] : sat ? 'lap' : undefined;
}

/** Moves head, eyes, arms and weight on by one step toward what they should be doing. */
export function carry(p: Person, people: readonly Person[], visitor: Visitor | undefined, dice: Dice, around?: Spot['see']): void {
  const dt = STEP;
  // Someone who comes close is looked at for a moment, once: at 2.7 m if they only stand there, a metre sooner for each metre a second at which they come nearer.
  if (visitor !== undefined) {
    const dx = visitor.x - p.x, dz = visitor.z - p.z, d2 = dx * dx + dz * dz, d = Math.sqrt(d2), nearer = d > 0.01 ? -(visitor.vx * dx + visitor.vz * dz) / d : 0;
    if (!p.glanced && d < 2.74 + Math.max(0, Math.min(2, nearer)) && p.act !== 'photo' && p.act !== 'serve') {
      p.glanced = true;
      p.glance = dice.next() < 0.6 ? dice.range(0.8, 1.8) : 0;
    } else if (d2 > 30) p.glanced = false;
  }
  p.glance = Math.max(0, p.glance - dt);
  const down = p.arms === 'phone' || p.arms === 'phoneTwo' || p.arms === 'map', eye = p.eye;
  const ahead = p.going ? -0.07 : -0.04;
  let yaw = 0, pitch = ahead;
  let tx = 0, ty = 0, tz = 0, aims = false;
  let notice = false;
  const friend = p.who >= 0 ? people[p.who] : undefined;
  if (p.glance > 0 && visitor !== undefined) {
    tx = visitor.x;
    ty = visitor.y ?? p.y + 1.6;
    notice = visitor.y !== undefined;
    tz = visitor.z;
    aims = true;
  } else if (down) {
    yaw = 0;
    pitch = -0.62;
  } else if (friend !== undefined) {
    tx = friend.x;
    ty = friend.eye;
    tz = friend.z;
    aims = true;
  } else if (p.see !== undefined) {
    [tx, ty, tz] = p.see;
    aims = true;
  } else if (!p.going && (p.act === 'look' || p.act === 'wait')) {
    // Between looks along the line, linger on a hall landmark for two to three seconds. The pace varies by person, as the spacing does in line.ts.
    const turn = Math.floor(p.clip / (2 + ((p.id * 0.618034) % 1)));
    const sight = around !== undefined && around.length > 0 && turn % 2 === 1 ? around[(p.id + Math.floor(turn / 2)) % around.length] : undefined;
    if (sight !== undefined) {
      [tx, ty, tz] = sight;
      aims = true;
    } else {
      yaw = 0.48 * Math.sin(0.71 * p.clip) + 0.11 * Math.sin(1.38 * p.clip);
      pitch += 0.13 * Math.sin(0.82 * p.clip);
    }
  }
  const beside = p.act === 'talk' && friend !== undefined && !down && !(p.glance > 0 && visitor !== undefined);
  if (aims) {
    const dx = tx - p.x, dz = tz - p.z;
    yaw = wrap(Math.atan2(dx, dz) - p.yaw);
    pitch = Math.atan2(ty - eye, Math.max(0.3, Math.sqrt(dx * dx + dz * dz)));
    // Neighbours on one tread can sit slightly behind one another. Let the shoulders help turn to a companion.
    if (Math.abs(yaw) > (beside ? 2 : 1.75)) {
      [yaw, pitch] = [0, ahead];
      notice = false;
    }
  }
  // Use the same sampled eye across the turn of the head and the last
  // few degrees of the pupils. Never refer to the live camera on hold.
  const { watched, watching } = p;
  if (notice || watching.amount > 0 || watched.amount > 0) {
    Object.assign(watched, watching);
    if (notice) {
      watching.x = tx;
      watching.y = ty;
      watching.z = tz;
      if (watched.amount === 0) Object.assign(watched, watching);
    }
    watching.amount = Math.max(0, Math.min(1, watched.amount + (notice ? 1 : -1) / 16));
  }
  const turn = beside ? 1.75 : 1.1;
  const headYaw = Math.max(-turn, Math.min(turn, yaw * (beside ? 0.875 : 0.84))), headPitch = Math.max(-0.68, Math.min(0.62, pitch * 0.86));
  // A head comes round in about half a second and stops softly; the eyes are there first.
  // Seated shoulders take slightly longer to turn while the hands are resting on the knees.
  const speed = 1 - 0.1 * p.sit, pull = 62 * speed * speed, drag = 15 * speed;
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
  const to = p.going || p.settled || p.feet.still < 0.3 ? 0 : p.shiftTo;
  p.shift += (to - p.shift) * Math.min(1, dt * 2.2);
  // A speaker can keep their arms folded. The hold takes over the arms
  // from the talking clip while the face and shoulders continue to move.
  const talks = p.talking && !p.going && !down;
  if (p.talk === 0) p.motion = p.sit > 0 ? 'sitting-talking' : 'talking';
  p.talk += Math.max(-dt * 1.3, Math.min(dt * 1.3, (talks ? 0.85 : 0) - p.talk));
  p.clip += dt;
}

/** What the arms can do now: hands lie on the thighs while a body goes down or comes up, and come off them once it stands. */
function wanted(p: Person): Stance | undefined {
  const { arms } = p, rests = RESTING.includes(arms);
  if (p.sit > 0.45) return p.sitting && (rests || arms === 'phone' || arms === 'phoneTwo' || arms === 'map') ? arms : 'lap';
  if (rests || (arms === 'kneel' && p.low < 0.25)) return p.holds;
  if (arms === 'folded') return arms;
  const busy = p.talk > 0.05 || p.talking;
  return (busy && arms !== 'phone' && arms !== 'cup' && arms !== 'pocket' && arms !== 'strap' && arms !== 'kneel' ? undefined : arms) ?? p.holds;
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
  // Most hands already hold the chosen pose and have no second pose to fade out.
  if (p.stanceB === undefined && p.holdB === 0 && p.stanceA === want && p.holdA === (want === undefined ? 0 : 1)) return;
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
