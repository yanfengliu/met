/**
 * Footsteps. A foot that is down stays where it was set; the other one is on its way to where the body will need it. The body moves first and the feet follow it: walking, by a cycle whose length grows with the distance covered; standing, by single steps taken when a foot has been left too far from where it belongs.
 */
import { OVER, OVER_DOWN, TIPTOE, ankleOf, dipOf, dutyAt, stepLength } from '../rig/gait.js';
import type { Ankle, Foot, Plant, Shoe } from '../rig/gait.js';
import type { Floor } from './floor.js';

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
/** Longest step on a flight, in lengths of the leg, and the depth of a tread that takes more than one step. */
const STRIDE = 0.74, DEEP = 0.7;
/** Cycles a second that feet on a flight take at least when they are a tenth of a cycle behind: a body that waits for them would only slow them down. */
const CATCH = 0.8;
/** Shares of the cycle by which a foot can leave sooner, for every second in which its leg is too short. */
const ROLL = 1.5;
/** Cycles a second of the first step out of a stand, which has to catch up with the body: its swing takes 0.38 of one. */
const HASTE = 1;
/** Share of the cycle by which the lower foot leaves its tread sooner on the way up: the body rises away from it, and no leg is long enough to stay. */
const SOONER = 0.055;

const plant = (): Plant => ({ x: 0, y: 0, z: 0, yaw: 0 });
const copy = (from: Plant, to: Plant): void => {
  to.x = from.x;
  to.y = from.y;
  to.z = from.z;
  to.yaw = from.yaw;
};
const wrap = (a: number): number => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;

/**
 * The step that treads `depth` deep ask of someone whose way goes `steep` metres up or down the flight for each metre: one tread each, or two steps a tread where that is too far for the legs.
 * A small child takes those, and whoever crosses a flight at a slant. `twice`: they take two now, and do not go to and fro between the two ways.
 */
export function treadStep(depth: number, steep: number, leg: number, twice = false): { readonly long: number; readonly twice: boolean } {
  const across = depth < DEEP ? depth / Math.max(0.01, steep) : Infinity, two = across > STRIDE * leg * (twice ? 0.95 : 1.05);
  return { long: two ? across / 2 : across, twice: two };
}

export class Feet {
  readonly foot: readonly [Foot, Foot] = [{ from: plant(), to: plant(), cycle: FLAT * 0.62, fall: 0 }, { from: plant(), to: plant(), cycle: FLAT * 0.62, fall: 0 }];
  readonly ankle: readonly [Ankle, Ankle] = [
    { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, toes: 0 }, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, toes: 0 },
  ];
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
  /** Seconds since either foot moved. */
  still = 0;
  /** The feet stay where they are, whatever the body does: for sitting. */
  held = false;
  /** The foot whose heel is leaving the ground for a step out of a stand, or −1. */
  private rising = -1;
  /** The foot that took the last single step: the other one is next. */
  private latest = -1;
  /** Which feet have been sent on their way. The cycle alone does not say: the share of it that a foot stays down changes with the speed. */
  private readonly sent: [boolean, boolean] = [false, false];
  /** By how many cycles the feet are behind the body: it had better wait for them. */
  lag = 0;
  /** Both feet come down on every tread, and which feet were the second to come down on theirs. */
  private twice = false;
  private readonly second: [boolean, boolean] = [false, false];
  private readonly next: Plant = plant();

  /** Sets both feet down where a standing person's belong. */
  place(b: Mover, floor: Floor): void {
    for (const k of [0, 1] as const) {
      const f = this.foot[k];
      this.home(b, k, f.from);
      floor.fit(f.from, f.from, 0);
      copy(f.from, f.to);
      f.cycle = FLAT * 0.62;
      f.fall = 0;
      this.sent[k] = this.second[k] = false;
    }
    this.walking = this.held = this.twice = false;
    this.rising = this.latest = -1;
    this.walk = this.amount = this.phase = this.still = this.crouch = this.bent = this.lift = this.lag = 0;
    this.duty = 0.62;
    this.raise(b, floor, false, 1);
    this.settle(b);
  }

  /** Where a standing foot belongs once the body has turned on for some seconds. */
  private home(b: Mover, k: 0 | 1, into: Plant, seconds = 0): void {
    const yaw = b.yaw + b.turn * seconds, s = Math.sin(yaw), c = Math.cos(yaw), left = b.stand[k * 3] ?? 0, ahead = b.stand[k * 3 + 1] ?? 0;
    into.x = b.x + c * left + s * ahead;
    into.z = b.z - s * left + c * ahead;
    into.yaw = yaw + (b.stand[k * 3 + 2] ?? 0);
  }

  /** How far a body that turns to the left (1) or the right (−1) has already turned past a foot that is down, radians. */
  twisted(yaw: number, side: number): number {
    let most = 0;
    for (const f of this.foot) if (f.cycle < this.duty) most = Math.max(most, wrap(yaw - f.from.yaw) * side);
    return most;
  }

  step(b: Mover, floor: Floor, dt: number): void {
    const speed = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
    if (this.held) {
      this.walking = false;
    } else if (this.walking) {
      if (speed < 0.17) this.walking = false;
    } else if (speed > 0.27) this.start(b, speed);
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
      const over = travel > 0.15 ? OVER_DOWN : OVER;
      const up = travel < -0.15 ? 1 : Math.min(1, Math.max(0, ...this.foot.map((f) => (f.cycle < this.duty ? floor.slope(b.x, b.z) + this.lift - f.from.y : 0))) / 0.1);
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
        }
      }
      // Down a tread with every step the knees stay bent; with two to a tread they hardly need to.
      this.bend(travel > 0.15 ? (this.twice ? 0.035 : 0.078) : 0.03 * up, this.reach(b, floor, rate), dt);
      this.still = 0;
    } else this.shuffle(b, floor, dt);
    const natural = this.walking ? Math.min(1.12, long / (0.42 * b.height)) : 0.22;
    this.amount += (natural - this.amount) * Math.min(1, dt * 7);
    this.walk += ((this.walking ? Math.min(1, speed / 0.55) : 0) - this.walk) * Math.min(1, dt * (this.walking ? 4 : 6));
    this.raise(b, floor, crosses || Math.abs(travel) > 0.15, dt * 5);
    this.settle(b);
  }

  /** By how many cycles a foot comes down before the body is halfway over it, against one that has its tread to itself: of two on a tread, the first comes down sooner and the second later. */
  private early(second: boolean): number {
    return this.twice ? (second ? -0.25 : 0.25) : 0;
  }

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

  /** Whether the hip has gone too far from a standing foot for the leg, even on tiptoe, which takes the ankle up and ahead over the ball. */
  private strained(b: Mover, k: 0 | 1, floor: Floor): boolean {
    const { from } = this.foot[k], { high, ball } = b.shoe, size = b.height / 1.76, side = (k === 0 ? 0.085 : -0.085) * size, s = -Math.sin(TIPTOE), c = Math.cos(TIPTOE);
    const x = b.x + Math.cos(b.yaw) * side - from.x, z = b.z - Math.sin(b.yaw) * side - from.z, fx = Math.sin(from.yaw), fz = Math.cos(from.yaw);
    const ahead = x * fx + z * fz, along = Math.max(Math.min(0, ahead), ahead - ball * (1 - c) - high * s), across = x * fz - z * fx;
    const up = floor.slope(b.x, b.z) + this.lift - from.y + b.leg - (this.walk * dipOf(this.amount, 1) + this.crouch) * size + high * (1 - c) - ball * s;
    return along * along + across * across + up * up > (b.leg + 0.01) ** 2;
  }

  /** Goes a `share` of the way to the height that the feet give the body: that of the foot it is passing over, and between two of them from one to the other. */
  private raise(b: Mover, floor: Floor, crosses: boolean, share: number): void {
    let to = 0;
    if (!crosses && floor.onStairs(b.x, b.z)) {
      to = -floor.slope(b.x, b.z);
      for (const { cycle, from, to: next } of this.foot) to += (this.walking ? 1 - 2 * Math.abs(cycle - OVER - Math.round(cycle - OVER)) : 0.5) * (cycle < OVER + 0.5 ? from : next).y;
    }
    this.lift += (to - this.lift) * share;
  }

  private bend(to: number, more: number, dt: number): void {
    const dip = this.crouch - this.bent;
    this.bent += (to - this.bent) * Math.min(1, dt * 5);
    this.crouch = this.bent + dip + (Math.max(0, more - this.bent) - dip) * Math.min(1, dt * 9);
  }

  /** How far the hips will have to come down for the foot that is on its way, when it lands, beyond what a step on the level takes. */
  private reach(b: Mover, floor: Floor, rate: number): number {
    for (const f of this.foot) {
      if (f.cycle < this.duty) continue;
      const time = (1 - f.cycle) / Math.max(0.2, rate), x = b.x + b.vx * time, z = b.z + b.vz * time, long2 = (f.to.x - x) ** 2 + (f.to.z - z) ** 2;
      return Math.min(0.16, floor.slope(x, z) + this.lift - f.to.y + b.leg - Math.sqrt(Math.max(0, b.leg * b.leg - long2)) - 0.05);
    }
    return 0;
  }

  /** Out of a stand into a walk: the foot that is farther behind or points farther off the way lifts its heel, and once it is up the cycle begins with its swing. One that is about to come down from a single step does so first, and then it is the other one's turn. */
  private start(b: Mover, speed: number): void {
    const [l, r] = this.foot, k = l.cycle >= this.duty ? 0 : r.cycle >= this.duty ? 1 : -1;
    if (k < 0) {
      const way = Math.atan2(b.vx, b.vz), behind = (f: Foot): number => ((b.x - f.from.x) * b.vx + (b.z - f.from.z) * b.vz) / speed + 0.3 * Math.abs(wrap(f.from.yaw - way));
      if (this.rising < 0) this.rising = this.still < 0.3 && this.latest >= 0 ? 1 - this.latest : behind(l) > behind(r) ? 0 : 1;
      return;
    }
    const { cycle } = k === 0 ? l : r, lead = k === 0 ? cycle : cycle - 0.5;
    if (cycle > (1 + this.duty) / 2) return;
    this.phase = Math.floor(this.phase) + 1 + lead - Math.floor(lead);
    this.rising = this.latest = -1;
    this.walking = true;
  }

  /** Sends a swinging foot to where the body will want it when it lands. */
  private aim(b: Mover, k: 0 | 1, speed: number, rate: number, lead: number, travel: number, share: number, other: Foot, floor: Floor): void {
    const f = this.foot[k], n = this.next, time = Math.min(0.9, (1 - f.cycle) / Math.max(0.2, rate)), side = k === 0 ? 1 : -1;
    // Steps follow the way the body goes and, when it turns, a little of the turn to come.
    const bend = Math.max(-0.5, Math.min(0.5, b.turn * time * 0.6)), way = Math.atan2(b.vx, b.vz) + bend, s = Math.sin(way), c = Math.cos(way);
    const go = Math.min(speed * time + lead, b.left + 0.05);
    n.x = b.x + s * go + c * side * b.track;
    n.z = b.z + c * go - s * side * b.track;
    n.yaw = way + side * b.toeOut;
    const stands = other.cycle >= this.duty ? other.to : other.from, flight = floor.flight;
    if (flight !== undefined) {
      // The first step on to a flight is taken while the body is still short of it.
      const [dx, dz] = flight.way(n.x, n.z), down = travel === 0 && floor.onStairs(n.x, n.z) ? b.vx * dx + b.vz * dz : travel;
      floor.fit(n, stands, down, treadStep(floor.depth(n.x, n.z), Math.abs(down) / speed, b.leg, this.twice).twice);
    } else n.y = floor.height(n.x, n.z);
    if (share >= 1) {
      copy(n, f.to);
      return;
    }
    // Late in its swing a foot hardly changes its mind, and never its tread.
    if (Math.abs(n.y - f.to.y) > 0.02) return;
    f.to.x += (n.x - f.to.x) * share;
    f.to.z += (n.z - f.to.z) * share;
    f.to.yaw += wrap(n.yaw - f.to.yaw) * share;
    f.to.y = n.y;
  }

  private shuffle(b: Mover, floor: Floor, dt: number): void {
    const { foot, duty, next } = this;
    this.bend(0, 0, dt);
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
          floor.fit(f.to, f.to, 0);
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
        const o = foot[1 - k as 0 | 1];
        floor.fit(next, o.from, 0);
        if (Math.abs(next.y - f.to.y) < 0.02) copy(next, f.to);
      }
      f.cycle += ((1 - duty) / SHUFFLE) * dt;
      if (f.cycle >= 1) {
        f.fall = f.to.y - f.from.y;
        copy(f.to, f.from);
        f.cycle = 0;
        this.sent[k] = this.second[k] = false;
      }
    }
    this.still = up ? 0 : this.still + dt;
    if (up || this.held) return;
    let worst = -1, most = this.still > 0.8 ? 0.05 : 0.1;
    for (const k of [0, 1] as const) {
      const f = foot[k];
      this.home(b, k, next);
      floor.fit(next, next, 0);
      const off = Math.hypot(next.x - f.from.x, next.z - f.from.z) + 0.13 * Math.abs(wrap(next.yaw - f.from.yaw));
      if (off > most) {
        most = off;
        worst = k;
      }
    }
    if (worst >= 0) this.rising = worst;
  }

  private settle(b: Mover): void {
    for (const k of [0, 1] as const) ankleOf(this.foot[k], this.duty, this.amount, b.leg, b.shoe, this.ankle[k]);
  }
}
