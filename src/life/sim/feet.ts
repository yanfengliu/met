/** Footsteps. A foot stays put until the body has moved too far. A walk sets both feet in a cycle and a turn in place calls for single steps. */
import { DEEP, OVER, OVER_DOWN, TIPTOE, aloft, ankleOf, aside, copy, dipOf, dutyAt, heading, plant, sinks, stepLength, treadStep } from '../rig/gait.js';
import type { Ankle, Foot, Plant, Shoe } from '../rig/gait.js';
import { liftHeels } from './heel.js';
import type { Floor } from './floor.js';
import { clearRisers } from './riser.js';

/** What the feet need to know of the body. */
export interface Mover {
  x: number;
  z: number;
  yaw: number;
  /** Velocity over the ground and turning speed. */
  vx: number;
  vz: number;
  turn: number;
  /** Metres left before a planned stop; Infinity on the way. */
  left: number;
  readonly height: number;
  readonly leg: number;
  readonly shoe: Shoe;
  /** Length of this person's steps against an ordinary one's. */
  readonly stride: number;
  /** Half the distance between the feet's lines, and how far the toes turn out, radians. */
  readonly track: number;
  readonly toeOut: number;
  /** Where the feet belong when standing: to the left, ahead and the toes' turn, for each foot. */
  readonly stand: Float64Array;
}

/** Shares of the cycle's stance in which the sole lies flat. */
const FLAT = 0.4;
/** Seconds a single step takes, and the heel before it to leave the ground. */
const SHUFFLE = 0.42, HEEL = 0.12;
/** Metres the hips of someone 1.76 m tall sink for a foot that is hard to reach (../rig/pose.ts). */
const GIVES = 0.045;
/** Metres a second at which a foot in the air changes its mind, and at which hips come up again after a foot that drew them down has left the ground. */
const REEL = 2.2, RISE = 0.7;
/** Cycles a second that feet on a flight take at least when they are a tenth of a cycle behind: a body that waits for them would only slow them down. */
const CATCH = 0.8;
/** Shares of the cycle by which a foot can leave sooner, for every second in which its leg is too short. */
const ROLL = 1.5;
/** Cycles a second of the first step out of a stand, which has to catch up with the body: its swing takes 0.38 of one. */
const HASTE = 1;
/** Share of the cycle by which the lower foot leaves its tread sooner on the way up: the body rises away from it, and no leg is long enough to stay. */
const SOONER = 0.055;
const wrap = (a: number): number => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
/** Goes a `share` of the way from `a` to `b`, and gets there in the end: a micrometre is no way to go. */
export const near = (a: number, b: number, share: number): number => (Math.abs(b - a) < 1e-6 ? b : a + (b - a) * share);

export class Feet {
  readonly foot: readonly [Foot, Foot] = [{ from: plant(), to: plant(), cycle: FLAT * 0.62, fall: 0 }, { from: plant(), to: plant(), cycle: FLAT * 0.62, fall: 0 }];
  readonly ankle: readonly [Ankle, Ankle] = [{ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, toes: 0 }, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, toes: 0 }];
  /** The left foot's cycles so far; the right foot's run half a cycle behind. */
  phase = 0;
  walking = false;
  duty = 0.62;
  /** Size of the steps against a natural one, and how much of a walk this is; both change slowly. */
  amount = 0;
  walk = 0;
  /** How far the knees bend more than on the level, metres: on a flight all the time, and as a foot goes to a place that a straight leg would not reach. */
  crouch = 0;
  private bent = 0;
  /** How far the body is over the straight line through the flight, metres: who crosses its treads keeps to the line, and who stands on it or goes along them is as high as the treads under their feet. */
  lift = 0;
  /** How far the feet draw the hips down, metres, and have drawn them down a moment ago: those come up more slowly than a foot leaves the ground. */
  drawn = 0;
  /** Seconds since either foot moved. */
  still = 0;
  /** The feet stay where they are, whatever the body does: for sitting. */
  held = false;
  /** The foot whose heel is leaving the ground for a step out of a stand, or −1. */
  private rising = -1;
  /** The foot that came down or stepped last: the other one is next. */
  private latest = -1;
  /** Which feet have been sent on their way. The cycle alone does not say: the share of it that a foot stays down changes with the speed. */
  private readonly sent: [boolean, boolean] = [false, false];
  /** By how many cycles the feet are behind the body: it had better wait for them. */
  lag = 0;
  /** Both feet come down on every tread, and which feet were the second to come down on theirs. */
  private twice = false;
  private readonly second: [boolean, boolean] = [false, false];
  private readonly next: Plant = plant();
  /** Feet, knees and hips have come to rest under a body that stands or sits as `under` says: they stay as they are until it moves. Most people in a crowd are like that. */
  calm = false;
  private readonly under = new Float64Array(10);
  /** For each foot that has been sent elsewhere in the air: how far its old way lay from its new one, east, up, south and in its turn, and the share of the swing at which that was. */
  private readonly off = new Float64Array(10);

  /** Sets both feet down where a standing person's belong. */
  place(b: Mover, floor: Floor): void {
    for (const k of [0, 1] as const) {
      const f = this.foot[k];
      this.home(b, k, f.from);
      floor.fit(f.from, f.from, 0, b.shoe);
      copy(f.from, f.to);
      f.cycle = FLAT * 0.62;
      f.fall = 0;
      this.sent[k] = this.second[k] = false;
    }
    this.walking = this.held = this.twice = this.calm = false;
    this.rising = this.latest = -1;
    this.walk = this.amount = this.phase = this.still = this.crouch = this.bent = this.lift = this.lag = this.drawn = 0;
    this.duty = 0.62;
    this.raise(b, floor, false, 1);
    this.settle(b, floor);
  }

  /** Where a standing foot belongs once the body has turned on for some seconds. */
  private home(b: Mover, k: 0 | 1, into: Plant, seconds = 0): void {
    const yaw = b.yaw + b.turn * seconds, s = Math.sin(yaw), c = Math.cos(yaw), left = b.stand[k * 3] ?? 0, ahead = b.stand[k * 3 + 1] ?? 0;
    into.x = b.x + c * left + s * ahead;
    into.z = b.z - s * left + c * ahead;
    into.yaw = yaw + (b.stand[k * 3 + 2] ?? 0);
  }

  /** Metres the farther of both standing feet is from where it belongs. */
  astray(b: Mover): number {
    let most = 0;
    for (const k of [0, 1] as const) {
      this.home(b, k, this.next);
      most = Math.max(most, Math.hypot(this.next.x - this.foot[k].from.x, this.next.z - this.foot[k].from.z));
    }
    return most;
  }
  /** How far a body that turns to the left (1) or the right (−1) has already turned past a foot that is down, radians. */
  twisted(yaw: number, side: number): number {
    let most = 0;
    for (const f of this.foot) if (f.cycle < this.duty) most = Math.max(most, wrap(yaw - f.from.yaw) * side);
    return most;
  }
  /** Whether the body is as it was when `keep` last wrote that down. */
  private same(b: Mover, keep: boolean): boolean {
    const { under: u } = this;
    let same = u[0] === b.x && u[1] === b.z && u[2] === b.yaw && u[3] === Number(this.held);
    for (let k = 0; same && k < 6; k++) same = u[4 + k] === b.stand[k];
    if (keep && !same) {
      u.set([b.x, b.z, b.yaw, Number(this.held)]);
      u.set(b.stand, 4);
    }
    return same;
  }

  step(b: Mover, floor: Floor, dt: number): void {
    if (this.calm && this.same(b, false)) {
      this.still += dt;
      return;
    }
    const { amount, walk, crouch, bent, lift, drawn, foot: [l, r] } = this, left = l.cycle, right = r.cycle, speed = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
    if (this.walking && (this.held || speed < 0.17)) {
      this.walking = false;
      this.latest = l.cycle < r.cycle ? 0 : 1;
    } else if (!this.walking && !this.held && speed > 0.27) this.start(b, speed);
    let long = stepLength(Math.max(0.3, speed), b.height) * b.stride, travel = 0, crosses = false;
    this.lag = 0;
    if (this.walking) {
      const flight = floor.flight;
      if (flight !== undefined && floor.onStairs(b.x, b.z)) {
        const [dx, dz] = flight.way(b.x, b.z);
        travel = b.vx * dx + b.vz * dz;
        const depth = floor.depth(b.x, b.z), steep = Math.abs(travel) / Math.max(0.01, speed), on = treadStep(depth, steep, b.leg, this.twice);
        crosses = depth > DEEP && steep > 0.35;
        // Whoever goes along the treads more than across them walks as on the level.
        if (on.twice && on.long > long) travel = 0;
        else long = on.long;
        this.twice = on.twice;
      } else this.twice = false;
      const over = travel > 0.15 ? OVER_DOWN : OVER, ground = floor.slope(b.x, b.z) + this.lift;
      const up = travel < -0.15 ? 1 : Math.min(1, Math.max(0, l.cycle < this.duty ? ground - l.from.y : 0, r.cycle < this.duty ? ground - r.from.y : 0) / 0.1);
      this.duty += (dutyAt(speed) - SOONER * up - this.duty) * Math.min(1, dt * 8);
      const usual = speed / (2 * long), late = this.late(b, speed, 2 * long, over);
      const rate = Math.abs(travel) > 0.15 ? this.keepUp(b, floor, travel, (2 * long * Math.abs(travel)) / speed, over, late, usual) : this.pace(b, speed, usual, 2 * long * over) + Math.min(Math.max(usual, HASTE - usual), late / 0.15);
      this.phase += rate * dt;
      for (const k of [0, 1] as const) {
        const f = this.foot[k], other = this.foot[1 - k as 0 | 1], was = f.cycle, c = this.phase + k * 0.5;
        f.cycle = c - Math.floor(c);
        if (was > 0.5 && f.cycle < 0.5) {
          f.fall = f.to.y - f.from.y;
          copy(f.to, f.from);
          this.sent[k] = false;
          this.second[k] = Math.abs(f.from.y - other.from.y) < 0.02;
        }
        // Once the other foot is down this one leaves as soon as its leg is too short to stay: it rolls off over its toes, only quicker.
        if (f.cycle > 0.5 && f.cycle < this.duty && this.strained(b, k, floor)) this.duty = Math.max(f.cycle, this.duty - ROLL * dt);
        if (f.cycle >= this.duty) {
          const t = (f.cycle - this.duty) / (1 - this.duty), first = !this.sent[k];
          this.sent[k] = true;
          if (first || t < 0.7) this.aim(b, k, speed, rate, 2 * long * over, travel, first ? 1 : t < 0.35 ? 0.5 : 0.22, other, floor);
          this.reel(b, k, (1 - f.cycle) / Math.max(0.2, rate), floor, dt);
        }
      }
      // Down a tread with every step the knees stay bent; with two to a tread they hardly need to.
      this.bend(travel > 0.15 ? (this.twice ? 0.035 : 0.078) : 0.03 * up, this.reach(b, floor, rate), dt);
      this.still = 0;
    } else this.shuffle(b, floor, dt);
    const natural = this.walking ? Math.min(1.12, long / (0.42 * b.height)) : 0.22;
    this.amount = near(this.amount, natural, Math.min(1, dt * 7));
    this.walk = near(this.walk, this.walking ? Math.min(1, speed / 0.55) : 0, Math.min(1, dt * (this.walking ? 4 : 6)));
    this.raise(b, floor, crosses || Math.abs(travel) > 0.15, dt * 5);
    this.settle(b, floor);
    this.draw(b, floor, dt, lift, crouch);
    this.calm = this.same(b, true) && this.still > 0.8 && this.rising < 0 && amount === this.amount && walk === this.walk && crouch === this.crouch && bent === this.bent && lift === this.lift && drawn === this.drawn && left === l.cycle && right === r.cycle;
  }

  private draw(b: Mover, floor: Floor, dt: number, lift: number, crouch: number): void {
    const { high, ball } = b.shoe, size = b.height / 1.76, s = Math.sin(b.yaw), c = Math.cos(b.yaw), y = floor.slope(b.x, b.z) + this.lift;
    const hip = y + high + b.leg - (this.walk * dipOf(this.amount, (0.5 + 0.5 * Math.cos(4 * Math.PI * this.phase - 0.3)) ** 2) + this.crouch) * size;
    let most = 0;
    for (const k of [0, 1] as const) {
      const at = this.ankle[k], side = (k === 0 ? 0.085 : -0.085) * size, x = at.x - b.x - c * side, z = at.z - b.z + s * side;
      const want = (hip - at.y - Math.sqrt(Math.max(0, b.leg * b.leg - x * x - z * z))) * (1 - aloft(this.foot[k].cycle, this.duty)), below = Math.max(0, y - at.y + high * Math.cos(at.pitch) - ball * Math.sin(Math.min(0, at.pitch)));
      // Until the sole is down the heel cannot lift to help. Remember the full dip so the hips come back up gradually.
      most = Math.max(most, at.pitch > 0 ? want : sinks(want, below, x * s + z * c, this.walk, size));
    }
    // Straightening the knees and rising to the next tread already bring the hips up part of that distance.
    this.drawn = Math.max(most, this.drawn - Math.max(0, RISE * dt - Math.max(0, this.lift - lift + (crouch - this.crouch) * size)));
    if (this.walk > 0) liftHeels(this, b, hip - this.drawn, s, c);
  }

  /** By how many cycles a foot comes down before the body is halfway over it, against one that has its tread to itself: of two on a tread, the first comes down sooner and the second later. */
  private early(second: boolean): number { return this.twice ? (second ? -0.25 : 0.25) : 0; }

  /** On a flight the next tread is where it is, so the pace gives way: the foot on its way, or else the one that came down last, is to land when the body has come far enough; or the other one is `left` behind. */
  private keepUp(b: Mover, floor: Floor, travel: number, round: number, over: number, left: number, usual: number): number {
    const { flight } = floor, [l, r] = this.foot, up = l.cycle >= this.duty || r.cycle >= this.duty, k = up === l.cycle < r.cycle ? 1 : 0, f = this.foot[k];
    if (flight === undefined || floor.depth(b.x, b.z) > DEEP) return usual;
    const at = up ? f.to : f.from, ahead = (flight.down(at.x, at.z) - flight.down(b.x, b.z)) * Math.sign(travel), second = Math.abs(at.y - this.foot[1 - k as 0 | 1].from.y) < 0.02;
    this.lag = Math.max(over + this.early(second) - f.cycle + (up ? 1 : 0) - ahead / round, left);
    return Math.max(usual * Math.max(0.6, Math.min(1.8, 1 + 3 * this.lag)), CATCH * Math.min(1, this.lag / 0.1));
  }

  /** Before a stop the last steps come closer together, so there too the pace gives way: the foot lands when the body has come far enough. */
  private pace(b: Mover, speed: number, rate: number, lead: number): number {
    for (const k of [0, 1] as const) {
      const f = this.foot[k];
      if (f.cycle < this.duty) continue;
      const ahead = ((f.to.x - b.x) * b.vx + (f.to.z - b.z) * b.vz) / speed, go = ahead - lead, wanted = ((1 - f.cycle) * speed) / Math.max(0.02, go);
      return Math.min(rate * 1.5, Math.max(rate * 0.6, wanted));
    }
    return rate;
  }

  /** Cycles by which the body has left a standing foot farther behind than that foot's cycle says, or to the side: after a start out of single steps, or in a sharp turn. It lifts the sooner. */
  private late(b: Mover, speed: number, round: number, over: number): number {
    let late = 0;
    for (const k of [0, 1] as const) {
      const f = this.foot[k];
      if (f.cycle >= this.duty) continue;
      const x = b.x - f.from.x, z = b.z - f.from.z, behind = (x * b.vx + z * b.vz) / speed, aside = Math.abs(x * b.vz - z * b.vx) / speed;
      late = Math.max(late, behind / round - (f.cycle - over) + this.early(this.second[k]) - 0.06, (aside - b.track - 0.12) / round);
    }
    return late;
  }

  /**
   * Keeps the body within reach of its feet: of a step from `x`, `z` to where it is now, what leads away from a foot that stands, or is about to, is taken back once that leg is too short, hips lowered and all.
   * Whoever is stopped on a flight and goes on has both feet somewhere; without this the body would leave one behind and drag it.
   */
  hold(b: Mover, x: number, z: number, floor: Floor): void {
    for (const k of [0, 1] as const) {
      const f = this.foot[k], at = f.cycle < this.duty ? f.from : f.cycle > 0.8 ? f.to : undefined;
      if (at === undefined || !this.short(b, k, at, floor, GIVES * (b.height / 1.76))) continue;
      const ax = b.x - at.x, az = b.z - at.z, far = Math.sqrt(ax * ax + az * az), away = ((b.x - x) * ax + (b.z - z) * az) / Math.max(0.01, far);
      if (away <= 0) continue;
      b.x -= (ax / Math.max(0.01, far)) * away;
      b.z -= (az / Math.max(0.01, far)) * away;
    }
  }

  /** A foot in the air whose body has been stopped, or turns off, comes down nearer: where the leg will reach the ground in `time` seconds, on the same tread if it can. */
  private reel(b: Mover, k: 0 | 1, time: number, floor: Floor, dt: number): void {
    const { to } = this.foot[k], n = this.next, x = b.x + b.vx * time, z = b.z + b.vz * time, over = this.beyond(b, k, to, x, z, floor);
    // A little inside of that, since the hips take a moment to sink.
    if (over <= -0.04) return;
    const side = (k === 0 ? 0.085 : -0.085) * (b.height / 1.76), dx = x + Math.cos(b.yaw) * side - to.x, dz = z - Math.sin(b.yaw) * side - to.z, far = Math.sqrt(dx * dx + dz * dz);
    for (const go of [Math.min(over + 0.04, REEL * dt), over + 0.04]) {
      copy(to, n);
      n.x += (dx / far) * go;
      n.z += (dz / far) * go;
      floor.fit(n, n, 0, b.shoe);
      if (Math.abs(n.y - to.y) < 0.02) {
        copy(n, to);
        return;
      }
    }
    this.swerve(b, k, n, time, floor);
  }

  /** Metres a place on the ground lies beyond what the leg reaches from a body at `x`, `z`, its hips lowered as far as they go. */
  private beyond(b: Mover, k: 0 | 1, at: Plant, x: number, z: number, floor: Floor): number {
    const size = b.height / 1.76, side = (k === 0 ? 0.085 : -0.085) * size, dx = x + Math.cos(b.yaw) * side - at.x, dz = z - Math.sin(b.yaw) * side - at.z;
    const up = floor.slope(x, z) + this.lift - at.y + b.leg - (this.walk * dipOf(this.amount, 1) + this.crouch + GIVES) * size;
    return Math.sqrt(dx * dx + dz * dz) - Math.sqrt(Math.max(0, b.leg * b.leg - up * up));
  }

  /** Sends a foot in the air to `n`, on another tread, if the one it was going to has come out of reach and this one has not. It goes there from where it is, without a jump. */
  private swerve(b: Mover, k: 0 | 1, n: Plant, time: number, floor: Floor): void {
    const f = this.foot[k], x = b.x + b.vx * time, z = b.z + b.vz * time, over = this.beyond(b, k, f.to, x, z, floor), part = (f.cycle - this.duty) / (1 - this.duty);
    if (part > 0.75 || over < 0.02 || this.beyond(b, k, n, x, z, floor) > over - 0.03) return;
    this.settle(b, floor);
    const { x: ax, y: ay, z: az, yaw } = this.ankle[k];
    copy(n, f.to);
    this.off.fill(0, k * 5, k * 5 + 5);
    this.settle(b, floor);
    const now = this.ankle[k];
    this.off.set([ax - now.x, ay - now.y, az - now.z, wrap(yaw - now.yaw), part], k * 5);
  }

  /** Whether the hip has gone too far from a standing foot for the leg, even on tiptoe, which takes the ankle up and ahead over the ball. */
  private strained(b: Mover, k: 0 | 1, floor: Floor): boolean {
    return this.short(b, k, this.foot[k].from, floor, 0);
  }

  private short(b: Mover, k: 0 | 1, from: Plant, floor: Floor, gives: number): boolean {
    const { high, ball } = b.shoe, size = b.height / 1.76, side = (k === 0 ? 0.085 : -0.085) * size, s = -Math.sin(TIPTOE), c = Math.cos(TIPTOE);
    const x = b.x + Math.cos(b.yaw) * side - from.x, z = b.z - Math.sin(b.yaw) * side - from.z, fx = Math.sin(from.yaw), fz = Math.cos(from.yaw);
    // A heel that lifts brings the ankle up and ahead, which helps a leg only when the hip is ahead of the foot; the hips sink less for such a foot.
    const ahead = x * fx + z * fz, over = ball * (1 - c) + high * s, up = Math.min(1, Math.max(0, ahead / over)), along = ahead - up * over, across = x * fz - z * fx;
    const under = floor.slope(b.x, b.z) + this.lift - from.y + b.leg - (this.walk * dipOf(this.amount, 1) + this.crouch) * size + up * (high * (1 - c) - ball * s) - gives * (1 - 0.6 * up);
    return along * along + across * across + under * under > (b.leg + 0.01) ** 2;
  }

  /** Goes a `share` of the way to the height that the feet give the body: that of the foot it is passing over, and between two of them from one to the other. */
  private raise(b: Mover, floor: Floor, crosses: boolean, share: number): void {
    let to = 0;
    if (!crosses && floor.onStairs(b.x, b.z)) {
      to = -floor.slope(b.x, b.z);
      for (const { cycle, from, to: next } of this.foot) to += (this.walking ? 1 - 2 * Math.abs(cycle - OVER - Math.round(cycle - OVER)) : 0.5) * (cycle < OVER + 0.5 ? from : next).y;
    }
    this.lift = near(this.lift, to, share);
  }

  private bend(to: number, more: number, dt: number): void {
    const dip = this.crouch - this.bent;
    this.bent = near(this.bent, to, Math.min(1, dt * 5));
    // Anticipate a lower tread by up to 20 mm per tick. A planted foot can draw the hips down further in draw().
    this.crouch = this.bent + Math.min(dip + 1.2 * dt, near(dip, Math.max(0, more - this.bent), Math.min(1, dt * 9)));
  }

  /** How far the hips will have to come down for the foot that is on its way, when it lands, beyond what a step on the level takes; and in a stand for the one that is down, so that they come up again slowly once it leaves. */
  private reach(b: Mover, floor: Floor, rate: number): number {
    let most = 0;
    for (const k of [0, 1] as const) {
      const f = this.foot[k], up = f.cycle >= this.duty, at = up ? f.to : f.from, time = up ? (1 - f.cycle) / Math.max(0.2, rate) : 0;
      if (!up && this.walking) continue;
      const x = b.x + b.vx * time, z = b.z + b.vz * time, side = up ? 0 : (k === 0 ? 0.085 : -0.085) * (b.height / 1.76), long2 = (x + Math.cos(b.yaw) * side - at.x) ** 2 + (z - Math.sin(b.yaw) * side - at.z) ** 2;
      const below = floor.slope(x, z) + this.lift - at.y;
      most = Math.max(most, below + b.leg - Math.sqrt(Math.max(0, b.leg * b.leg - long2)) - (up && below < 0.02 ? 0.05 : 0.02));
    }
    // The poser scales the crouch to the person's height. A child must still come down by the height of an entire riser.
    return Math.min(0.18, most * (1.76 / b.height));
  }

  /** Out of a stand into a walk: the foot that is farther behind or points farther off the way lifts its heel, and once it is up the cycle begins with its swing. One that is about to come down from a single step does so first, and then it is the other one's turn. */
  private start(b: Mover, speed: number): void {
    const [l, r] = this.foot, k = l.cycle >= this.duty ? 0 : r.cycle >= this.duty ? 1 : -1;
    if (k < 0) {
      const way = Math.atan2(b.vx, b.vz), left = Math.sin(way - b.yaw), behind = (f: Foot): number => ((b.x - f.from.x) * b.vx + (b.z - f.from.z) * b.vz) / speed + 0.3 * Math.abs(wrap(f.from.yaw - way));
      if (this.rising < 0) this.rising = this.still < 0.3 && this.latest >= 0 ? 1 - this.latest : Math.abs(left) > 0.6 ? Number(left < 0) : behind(l) > behind(r) ? 0 : 1;
      return;
    }
    const { cycle } = k === 0 ? l : r, lead = k === 0 ? cycle : cycle - 0.5;
    if (cycle > (1 + this.duty) / 2) return;
    this.phase = Math.floor(this.phase) + 1 + lead - Math.floor(lead);
    this.rising = this.latest = -1;
    this.walking = true;
  }

  /** Moves a place of foot `k` under hips that face `yaw` to that foot's own side of the other one, or `part` of the way there: legs go round each other. Returns how far, metres. */
  private clear(b: Mover, k: 0 | 1, at: { x: number; z: number }, yaw: number, part = 1): number {
    const other = this.foot[1 - k as 0 | 1], o = other.cycle < this.duty ? other.from : other.to, side = k === 0 ? 1 : -1, s = Math.sin(yaw), c = Math.cos(yaw), x = at.x - o.x, z = at.z - o.z;
    // Feet that belong closer together than this, as some do in front of a seat, may stand there.
    const by = aside(side * (x * c - z * s), x * s + z * c, Math.min(1.6 * b.track, 0.95 * ((b.stand[0] ?? 0) - (b.stand[3] ?? 0)))) * part;
    at.x += c * side * by;
    at.z -= s * side * by;
    return by;
  }

  /** Sends a swinging foot to where the body will want it when it lands. */
  private aim(b: Mover, k: 0 | 1, speed: number, rate: number, lead: number, travel: number, share: number, other: Foot, floor: Floor): void {
    const f = this.foot[k], n = this.next, time = Math.min(0.9, (1 - f.cycle) / Math.max(0.2, rate)), side = k === 0 ? 1 : -1;
    // Steps follow the way the body goes and, when it turns, a little of the turn to come.
    const bend = Math.max(-0.5, Math.min(0.5, b.turn * time * 0.6)), way = Math.atan2(b.vx, b.vz) + bend;
    const toes = heading(b.yaw, way);
    const go = Math.min(speed * time + lead, b.left + 0.05);
    n.x = b.x + Math.sin(way) * go + Math.cos(toes) * side * b.track;
    n.z = b.z + Math.cos(way) * go - Math.sin(toes) * side * b.track;
    n.yaw = toes + side * b.toeOut;
    this.clear(b, k, n, b.yaw + bend);
    const stands = other.cycle >= this.duty ? other.to : other.from, flight = floor.flight;
    if (flight !== undefined) {
      // The first step on to a flight is taken while the body is still short of it.
      const [dx, dz] = flight.way(n.x, n.z), down = travel === 0 && floor.onStairs(n.x, n.z) ? b.vx * dx + b.vz * dz : travel;
      floor.fit(n, stands, down, b.shoe, treadStep(floor.depth(n.x, n.z), Math.abs(down) / speed, b.leg, this.twice).twice);
    } else n.y = floor.height(n.x, n.z);
    if (share >= 1) {
      copy(n, f.to);
      return;
    }
    // Late in its swing a foot hardly changes its mind, and its tread only if it must.
    if (Math.abs(n.y - f.to.y) > 0.02) {
      this.swerve(b, k, n, time, floor);
      return;
    }
    f.to.x += (n.x - f.to.x) * share;
    f.to.z += (n.z - f.to.z) * share;
    f.to.yaw += wrap(n.yaw - f.to.yaw) * share;
    f.to.y = n.y;
  }

  private shuffle(b: Mover, floor: Floor, dt: number): void {
    const { foot, duty, next } = this;
    this.bend(0, this.reach(b, floor, (1 - duty) / SHUFFLE), dt);
    let up = false;
    for (const k of [0, 1] as const) {
      const f = foot[k], flat = FLAT * duty;
      if (f.cycle < duty) {
        if (this.rising === k && !this.held) {
          up = true;
          f.cycle += ((duty - flat) / HEEL) * dt;
          if (f.cycle < duty) continue;
          f.cycle = duty;
          this.rising = -1;
          this.latest = k;
          this.home(b, k, f.to, SHUFFLE / 2);
          this.clear(b, k, f.to, b.yaw);
          floor.fit(f.to, f.to, 0, b.shoe);
          this.sent[k] = true;
        } else {
          // Heel and toe come down.
          const gap = flat - f.cycle;
          f.cycle += Math.sign(gap) * Math.min(Math.abs(gap), dt * 0.9);
        }
        continue;
      }
      up = true;
      const t = (f.cycle - duty) / (1 - duty);
      if (t < 0.6 && !this.held) {
        this.home(b, k, next, (SHUFFLE * (1 - t)) / 2);
        next.x += b.vx * 0.2;
        next.z += b.vz * 0.2;
        this.clear(b, k, next, b.yaw);
        const o = foot[1 - k as 0 | 1];
        floor.fit(next, o.from, 0, b.shoe);
        if (Math.abs(next.y - f.to.y) < 0.02) copy(next, f.to);
        else this.swerve(b, k, next, SHUFFLE * (1 - t), floor);
      }
      // Whoever steps apart on level ground to go down on one knee means to.
      if (floor.onStairs(b.x, b.z) || b.vx * b.vx + b.vz * b.vz > 0.01) this.reel(b, k, SHUFFLE * (1 - t), floor, dt);
      f.cycle += ((1 - duty) / SHUFFLE) * dt;
      if (f.cycle >= 1) {
        f.fall = f.to.y - f.from.y;
        copy(f.to, f.from);
        f.cycle = 0;
        this.latest = k;
        this.sent[k] = this.second[k] = false;
      }
    }
    this.still = up ? 0 : this.still + dt;
    if (up || this.held) return;
    let worst = -1, most = this.still > 0.8 ? 0.05 : 0.1;
    for (const k of [0, 1] as const) {
      const f = foot[k];
      this.home(b, k, next);
      // Whose place lies beyond the other foot lets that one go first.
      const free = this.clear(b, k, next, b.yaw) > 0.01 ? 0.6 : 1;
      floor.fit(next, next, 0, b.shoe);
      // Feet take turns: the one that has just stepped goes again only if it is much the farther off.
      const off = (Math.hypot(next.x - f.from.x, next.z - f.from.z) + 0.13 * Math.abs(wrap(next.yaw - f.from.yaw))) * (k === this.latest && this.still < 0.8 ? 0.5 : 1) * free;
      if (off > most) {
        most = off;
        worst = k;
      }
    }
    if (worst >= 0) this.rising = worst;
  }
  private settle(b: Mover, floor: Floor): void {
    for (const k of [0, 1] as const) {
      const { cycle } = this.foot[k], at = ankleOf(this.foot[k], this.duty, this.amount, b.leg, b.shoe, this.ankle[k]), i = k * 5, { off } = this;
      if (cycle < this.duty) {
        off.fill(0, i, i + 5);
        continue;
      }
      const part = (cycle - this.duty) / (1 - this.duty), from = off[i + 4] ?? 0;
      if (from !== 0) {
        const t = Math.min(1, Math.max(0, (part - from) / Math.max(0.05, 1 - from))), left = 1 - t * t * (3 - 2 * t);
        at.x += (off[i] ?? 0) * left;
        at.y += (off[i + 1] ?? 0) * left;
        at.z += (off[i + 2] ?? 0) * left;
        at.yaw += (off[i + 3] ?? 0) * left;
      }
      // Between leaving the ground and landing it goes round the foot that stands.
      const round = Math.min(1, 5.6 * part * Math.max(0, 1 - part));
      this.clear(b, k, at, b.yaw, round * round * (3 - 2 * round));
      clearRisers(floor, at, b.shoe, part);
    }
  }
}
