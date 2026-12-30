/** One visitor's body as the simulation knows it: where it is, how it moves and what it is doing. Seconds, metres, radians; yaw 0 faces +Z and a quarter turn faces +X. */
import { aloft } from '../rig/gait.js';
import type { Shoe } from '../rig/gait.js';
import type { Motion } from '../motions/names.js';
import type { Stance } from '../rig/stance-names.js';
import { Feet } from './feet.js';
import type { Mover } from './feet.js';
import type { Point } from './routes.js';

/** What the simulation needs of a person's build. */
export interface Frame {
  readonly height: number;
  /** Hip joint to ankle. */
  readonly leg: number;
  readonly shoe: Shoe;
  readonly radius: number;
  /** Preferred speed on the level, m/s. */
  readonly speed: number;
  readonly stride: number;
  /** What this person's arms can do besides hanging: it depends on what they carry and wear. */
  readonly ways: readonly Stance[];
  /** What they do instead of hanging, on the way too: a full cup is held level, a tote's straps are held. */
  readonly holds?: Stance;
}

/** The numbers a person is drawn from. A renderer reads them before and after a step and goes between. */
export const F = {
  x: 0, y: 1, z: 2, yaw: 3, phase: 4, walk: 5, amount: 6, sit: 7, seat: 8, shift: 9, lookYaw: 10, lookPitch: 11, gazeX: 12, gazeY: 13,
  holdA: 14, holdB: 15, talk: 16, clip: 17, left: 18, right: 24, crouch: 30, low: 31, air: 32, drawn: 34,
  // The last four choices of whom to look at. Zero for no face and one plus the visitor number otherwise.
  partner: 35,
} as const;
export const FIELDS = F.partner + 4;

/** What someone at rest is up to. */
export type Act = 'rest' | 'look' | 'photo' | 'phone' | 'map' | 'call' | 'pose' | 'talk' | 'serve' | 'wait' | 'touch' | 'kneel';

export const TURN = 2 * Math.PI;
export const wrap = (a: number): number => a - Math.round(a / TURN) * TURN;
export const ease = (t: number): number => t * t * (3 - 2 * t);

/** A place far from the museum, metres. */
const NOWHERE = -1e4;

/** How the walk starts and stops, m/s². */
export const SPEED_UP = 0.95;
export const SLOW_DOWN = 0.85;

export class Person implements Mover {
  x = 0;
  z = 0;
  /** Height the body moves at. */
  y = 0;
  yaw = 0;
  turn = 0;
  vx = 0;
  vz = 0;
  /** The walk's own speed and direction, and what others push it off by. */
  pace = 0;
  way = 0;
  ux = 0;
  uz = 0;
  left = 0;
  readonly height: number;
  readonly leg: number;
  readonly shoe: Shoe;
  readonly stride: number;
  readonly track: number;
  readonly toeOut: number;
  readonly radius: number;
  readonly speed: number;
  readonly ways: readonly Stance[];
  readonly holds: Stance | undefined;
  /** Where the feet belong, in a seat too; and this person's own way of standing. */
  readonly stand = new Float64Array(6);
  readonly own = new Float64Array(6);
  readonly feet = new Feet();
  /** Corners still to pass; the last is where to stop. Empty: stand. */
  route: Point[] = [];
  corner = 0;
  /** Held up by someone who comes towards them and has the right of way. */
  yields = false;
  /** Corners before this one lead round people and are not cut, though the building would let them be. */
  round = 0;
  /** Where this person stands or is going, and how far they have stepped aside for the visitor. */
  homeX = 0;
  homeZ = 0;
  asideX = 0;
  asideZ = 0;
  /** Where the last step left the body. */
  lastX = 0;
  lastZ = 0;
  /** Fastest speed that keeps a distance from whoever walks ahead. */
  cap = Infinity;
  /** Which way to face when standing, and whether anything says so. */
  face = 0;
  /** Multiplies the preferred speed. */
  hurry = 1;
  /** Seated, or on the way: 0 standing, 1 sat. `sitting` is where it is heading. */
  sit = 0;
  sitting = false;
  seat = 0;
  /** Where the body stands before it sits and where it sits. */
  readonly rise = { x: 0, z: 0 };
  readonly rest = { x: 0, z: 0 };
  /** On one knee, or on the way: 0 standing, 1 down. `lowering` is where it is heading. */
  low = 0;
  lowering = false;
  /** Weight from one leg to the other, where it is going, and seconds to the next change. */
  shift = 0;
  shiftTo = 0;
  shiftIn = 0;
  /** Where the head is turned against the body and how fast, and where the eyes go beyond it. */
  lookYaw = 0;
  lookPitch = 0;
  headTurn = 0;
  headNod = 0;
  gazeX = 0;
  gazeY = 0;
  /** What is looked at: a place, or someone by number; none of these: straight ahead. */
  see: readonly [x: number, y: number, z: number] | undefined;
  who = -1;
  /** Seconds until something else comes to mind, and the wish of the moment. */
  until = 0;
  act: Act = 'rest';
  /** Seconds a passing visitor is looked at. */
  glance = 0;
  glanced = false;
  /** A walker the eyes are following, as sampled by Meeting. Hold the last
   * point as the head returns. Keep these samples out of the body tracks. */
  readonly watching = { x: 0, y: 0, z: 0, amount: 0 };
  readonly watched = { ...this.watching };

  noticing(share: number): number {
    return ease(this.watched.amount + share * (this.watching.amount - this.watched.amount));
  }
  /** Two arm positions, one fading into the other, and what the arms should be doing. */
  stanceA: Stance | undefined;
  stanceB: Stance | undefined;
  holdA = 0;
  holdB = 0;
  arms: Stance | undefined;
  /** A talker's gestures: which motion, how much of it, whether they have the word, and the seconds the motions have run. */
  motion: Motion = 'talking';
  talk = 0;
  talking = false;
  clip = 0;
  /** Never leaves its place, whoever pushes: for those behind the counter. */
  fixed = false;
  /** Holds still at the edge of a lane; and the lane they may cross, by number, until they are over. */
  waiting = false;
  pass = -1;
  /** Seconds a walk has made no headway, and the turn off the way that gets it going again, with the seconds left of it. */
  stuck = 0;
  detour = 0;
  astray = 0;
  /** Detours on this walk so far, and the seconds spent close to its end. */
  tries = 0;
  near = 0;
  now = new Float64Array(FIELDS);
  was = new Float64Array(FIELDS);

  constructor(readonly id: number, readonly floor: number, frame: Frame, chance: () => number) {
    this.height = frame.height;
    this.leg = frame.leg;
    this.shoe = frame.shoe;
    this.radius = frame.radius;
    this.speed = frame.speed;
    this.stride = frame.stride;
    this.ways = frame.ways;
    this.holds = frame.holds;
    const k = frame.height / 1.75;
    this.track = (0.042 + 0.02 * chance()) * k;
    this.toeOut = 0.06 + 0.13 * chance();
    // Nobody stands with the feet side by side: one is a little ahead and turned out more.
    const lead = chance() < 0.5 ? 1 : -1, open = 0.09 + 0.05 * chance(), ahead = 0.02 + 0.09 * chance();
    this.own.set([open * k, lead * ahead * k, 0.1 + 0.25 * chance(), -open * k, -lead * ahead * k, -0.1 - 0.25 * chance()]);
    this.stand.set(this.own);
  }

  /** Back to someone who has just come into being, for a crowd that starts afresh; ../crowd.ts then puts them somewhere. */
  renew(chance: () => number): void {
    this.route = [];
    this.stand.set(this.own);
    // In nobody's way until they are put somewhere: those who are placed first must not make room for where the others stood before.
    this.x = this.z = NOWHERE;
    this.seat = this.rise.x = this.rise.z = this.rest.x = this.rest.z = 0;
    this.yields = false;
    this.corner = this.round = this.left = this.tries = this.near = this.stuck = this.detour = this.astray = 0;
    this.asideX = this.asideZ = 0;
    this.cap = Infinity;
    this.hurry = 1;
    this.shift = this.lookYaw = this.lookPitch = this.headTurn = this.headNod = this.gazeX = this.gazeY = 0;
    this.shiftIn = 9 * chance();
    // Nobody stands evenly on both feet for long.
    const lean = 2 * chance() - 1;
    this.shiftTo = lean + 0.35 * (Math.sign(lean) - lean);
    this.see = this.stanceA = this.stanceB = this.arms = undefined;
    this.holdA = this.holdB = this.talk = this.glance = this.until = 0;
    this.watching.x = this.watching.y = this.watching.z = this.watching.amount = 0;
    Object.assign(this.watched, this.watching);
    this.clip = 60 * chance();
    this.who = this.pass = -1;
    this.now.fill(0, F.partner);
    this.was.fill(0, F.partner);
    this.act = 'rest';
    this.low = 0;
    this.waiting = this.glanced = this.talking = this.fixed = this.lowering = false;
  }

  get going(): boolean {
    return this.route.length > 0;
  }

  /** Whether the feet have to stay where they are: in a seat, on one knee, or on the way there or back. */
  get settled(): boolean {
    return this.sit > 0 || this.sitting || this.low > 0 || this.lowering;
  }

  can(stance: Stance): boolean {
    return this.ways.includes(stance);
  }

  /** Height of the eyes. */
  get eye(): number {
    const up = this.height * (0.935 - 0.29 * this.low);
    return this.sit > 0 ? this.y + (this.seat + 0.43 * this.height - this.y) * this.sit + up * (1 - this.sit) : this.y + up;
  }

  /** Writes what is drawn into `now`, after keeping the last step's. */
  record(): void {
    // Every field is written below. Reuse the older of the two records.
    const n = this.was;
    this.was = this.now;
    this.now = n;
    n[F.x] = this.x;
    n[F.y] = this.y;
    n[F.z] = this.z;
    n[F.yaw] = this.yaw;
    n[F.phase] = this.feet.phase;
    n[F.walk] = this.feet.walk;
    n[F.amount] = this.feet.amount;
    n[F.sit] = this.sit;
    n[F.seat] = this.seat;
    n[F.shift] = this.shift;
    n[F.lookYaw] = this.lookYaw;
    n[F.lookPitch] = this.lookPitch;
    n[F.gazeX] = this.gazeX;
    n[F.gazeY] = this.gazeY;
    n[F.holdA] = this.holdA;
    n[F.holdB] = this.holdB;
    n[F.talk] = this.talk;
    n[F.clip] = this.clip;
    n[F.crouch] = this.feet.crouch;
    n[F.low] = this.low;
    n[F.drawn] = this.feet.drawn;
    n[F.partner] = this.act === 'talk' && this.glance <= 0 ? this.who + 1 : 0;
    for (let i = F.partner + 1; i < FIELDS; i++) n[i] = this.was[i - 1] ?? 0;
    for (const k of [0, 1] as const) {
      const a = this.feet.ankle[k], o = k === 0 ? F.left : F.right;
      n[o] = a.x;
      n[o + 1] = a.y;
      n[o + 2] = a.z;
      n[o + 3] = a.yaw;
      n[o + 4] = a.pitch;
      n[o + 5] = a.toes;
      n[F.air + k] = aloft(this.feet.foot[k].cycle, this.feet.duty);
    }
    // A walk that starts again picks its phase afresh while the arms still hang: nothing to go between.
    if (Math.abs((n[F.phase] ?? 0) - (this.was[F.phase] ?? 0)) > 0.2) this.was[F.phase] = n[F.phase] ?? 0;
  }
}

/** Puts a person a share `t` of the way from the last step to this one. Turns go the short way round. */
export function between(p: Person, t: number, out: Float64Array): void {
  const { was, now } = p;
  // Visitor numbers stay discrete. draw/eyes blends directions, never identities.
  for (let i = 0; i < F.partner; i++) {
    const a = was[i] ?? 0, b = now[i] ?? 0;
    out[i] = i === F.yaw || i === F.left + 3 || i === F.right + 3 ? a + wrap(b - a) * t : a + (b - a) * t;
  }
}
