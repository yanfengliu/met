/**
 * Moves people over the floors: along their routes, out of each other's way, up and down steps, into and out of a seat. What they want to do is the matter of ../crowd.ts, ./group.ts and ./manners.ts.
 * Limits: walkers take up a disc, seated people a capsule from hips to feet. Nobody turns sideways to slip through a gap or steps over anything. Only a walker held up by stationary people plans a route round them, and heights matter only for the feet, so a floor has one level at each place.
 */
import { treadStep } from '../rig/gait.js';
import { near } from './feet.js';
import type { Floor } from './floor.js';
import type { Permits } from './permits.js';
import { SLOW_DOWN, SPEED_UP, ease, wrap } from './person.js';
import type { Person } from './person.js';
import { ROOM } from './routes.js';
import type { Point } from './routes.js';
import { Steering } from './steer.js';
import type { Visitor } from './steer.js';

/** Seconds of one step. */
export const STEP = 1 / 60;
/** Share of the level speed on a flight, up and down. Nobody takes more than two treads a second there, or 2.6 steps where a tread takes both feet. */
const UPSTAIRS = 0.58, DOWNSTAIRS = 0.62;
/** Seconds it takes to sit down or get up, and to go down on one knee or come up. */
const SITTING = 1.5, KNEELING = 1.25;
/** How far behind the body of someone on one knee the other foot is, and the room it needs, metres. */
export const BEHIND = 0.45, BESIDE = 0.42;
/** Where the feet stand for that, in lengths of the leg: the left one ahead, the right one, whose heel comes up, behind. */
const LUNGE = [0.1, 0.37, 0.06, -0.09, -0.54, -0.12] as const;
/** Metres round someone who is held up in which they see who is in the way. */
const AROUND = 6;
/** Fastest turn on the way and on the spot, rad/s; and how hard a stride may bend to the side, m/s²: feet that are down cannot follow a sharper one. */
const TURNING = 2.6, BENDING = 1.3;

export class Walkers {
  readonly steering: Steering;
  ticks = 0;

  constructor(readonly people: readonly Person[], readonly floors: readonly Floor[], groupOf: (person: number) => number, private readonly permits?: Permits) {
    this.steering = new Steering(people, groupOf, floors);
  }

  floorOf(p: Person): Floor {
    const f = this.floors[p.floor];
    if (f === undefined) throw new Error(`No floor ${String(p.floor)}`);
    return f;
  }

  /** Stands a person at a place, at rest. */
  put(p: Person, x: number, z: number, yaw: number): void {
    const floor = this.floorOf(p);
    p.x = p.homeX = x;
    p.z = p.homeZ = z;
    p.yaw = p.face = p.way = yaw;
    p.y = floor.slope(x, z);
    p.pace = p.vx = p.vz = p.ux = p.uz = p.turn = 0;
    p.route = [];
    p.sit = 0;
    p.sitting = false;
    p.low = 0;
    p.lowering = false;
    p.feet.held = false;
    p.feet.place(p, floor);
    p.y += p.feet.lift;
    p.record();
    p.was.set(p.now);
  }

  /** Sends a person on their way; `face` is how to stand there. */
  send(p: Person, x: number, z: number, face: number): void {
    if (!p.going) {
      // Whoever stood sets out the way they face; a small step to the side is not yet a walk.
      p.pace *= Math.max(0, Math.cos(p.way - p.yaw));
      p.way = p.yaw;
    }
    p.route = this.floorOf(p).trip(p.x, p.z, x, z);
    p.corner = p.round = 0;
    p.homeX = x;
    p.homeZ = z;
    p.face = face;
    p.asideX = p.asideZ = 0;
    p.tries = p.near = p.stuck = p.astray = 0;
    p.left = Infinity;
  }

  step(visitor?: Visitor): void {
    const { people, steering } = this, dt = STEP;
    steering.look(dt, visitor);
    for (const p of people) {
      p.lastX = p.x;
      p.lastZ = p.z;
      if (p.sit > 0 || p.sitting) this.seat(p, dt);
      else if (p.low > 0 || p.lowering) this.kneel(p, dt);
      else if (p.fixed) p.pace = 0;
      else if (p.going) this.walk(p, dt);
      else this.rest(p, dt, visitor);
    }
    steering.settle(visitor);
    // A walker held at the edge may still touch the person who pushed them there.
    if (this.permits !== undefined) {
      let held = false;
      for (const p of people) if (this.permits.limit(p, visitor)) held = true;
      if (held) steering.settle(visitor);
    }
    for (const p of people) this.follow(p, dt, visitor);
    this.ticks++;
  }

  private walk(p: Person, dt: number): void {
    const floor = this.floorOf(p), last = p.route.length - 1, turnNow = (this.ticks + p.id * 7) % 12 === 0;
    let at = p.route[p.corner];
    if (at === undefined) return;
    let dx = at.x - p.x, dz = at.z - p.z, d = Math.sqrt(dx * dx + dz * dz);
    while (p.corner < last) {
      const next = p.route[p.corner + 1];
      if (next === undefined || !(d < 0.35 || (turnNow && p.corner >= p.round && floor.routes.clear(p.x, p.z, next.x, next.z, ROOM * 0.9)))) break;
      p.corner++;
      at = next;
      dx = at.x - p.x;
      dz = at.z - p.z;
      d = Math.sqrt(dx * dx + dz * dz);
    }
    // Pushed behind something: look for the way again.
    if (turnNow && d > 0.6 && !floor.routes.clear(p.x, p.z, at.x, at.z, 0.12)) {
      p.route = floor.trip(p.x, p.z, p.homeX, p.homeZ);
      p.corner = p.round = 0;
      at = p.route[0] ?? at;
      dx = at.x - p.x;
      dz = at.z - p.z;
      d = Math.sqrt(dx * dx + dz * dz);
    }
    let left = d;
    for (let i = p.corner; i < p.route.length - 1; i++) {
      const a = p.route[i], b = p.route[i + 1];
      if (a !== undefined && b !== undefined) left += Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2);
    }
    p.left = left;
    p.astray = Math.max(0, p.astray - dt);
    const close = left < 0.5, aim = Math.atan2(dx, dz) + (p.astray > 0 ? p.detour : 0), off = wrap(aim - p.way), turn = dt * Math.min(TURNING, BENDING / Math.max(0.1, p.pace));
    p.way += close ? off * Math.min(1, dt * 8) : Math.max(-turn, Math.min(turn, off * Math.min(1, dt * 7)));
    // Someone who has to turn round does that before striding out, and a sharp corner is taken slowly.
    let most = p.speed * p.hurry * (close ? 1 : Math.max(0.12, Math.min(1, (Math.min(Math.cos(off), Math.cos(p.way - p.yaw)) + 0.35) / 1.2)));
    const after = p.route[p.corner + 1];
    if (after !== undefined) {
      const sharp = Math.abs(wrap(Math.atan2(after.x - at.x, after.z - at.z) - aim)), slow = p.speed * Math.max(0.3, Math.cos(Math.min(1.2, sharp / 2)) ** 2);
      most = Math.min(most, Math.sqrt(slow * slow + 2 * SLOW_DOWN * d));
    }
    const flight = floor.flight;
    if (flight !== undefined) {
      const [fx, fz] = flight.way(p.x, p.z), down = Math.sin(p.way) * fx + Math.cos(p.way) * fz, short = floor.short(p.x, p.z);
      // They are down to that speed when they come to its first tread.
      if (short * down <= 0) {
        const step = treadStep(floor.depth(p.x, p.z), Math.abs(down), p.leg), there = Math.min(most * (1 - (1 - (down > 0 ? DOWNSTAIRS : UPSTAIRS)) * Math.min(1, Math.abs(down) * 1.6)), step.long * (step.twice ? 2.6 : 2));
        most = Math.min(most, Math.sqrt(there * there + (2 * SLOW_DOWN * Math.abs(short)) / Math.max(0.05, Math.abs(down))));
      }
    }
    // On the steps nobody can go on without their feet.
    most *= Math.max(0.3, 1 - 2.5 * Math.max(0, p.feet.lag - 0.08));
    if (p.waiting) most = 0;
    most = Math.min(most, Math.max(0, p.cap));
    // Fastest speed from which a stop at the end is still an even one.
    const b = SLOW_DOWN, stop = Math.sqrt(b * b * dt * dt + 2 * b * left) - b * dt;
    most = Math.min(most, stop);
    // Someone in the way makes for a harder stop than a planned one.
    const drop = p.waiting || p.cap < p.pace ? 2.2 : b * 1.02;
    p.pace = p.pace < most ? Math.min(most, p.pace + SPEED_UP * dt) : Math.max(most, p.pace - drop * dt);
    const go = Math.min(p.pace * dt, d + 1e-9);
    p.x += Math.sin(p.way) * go + p.ux * dt;
    p.z += Math.cos(p.way) * go + p.uz * dt;
    p.stuck = p.waiting || p.astray > 0 || p.vx * p.vx + p.vz * p.vz > 0.0625 ? 0 : p.stuck + dt;
    const blocked = p.stuck > 1.2;
    if (blocked && left > (p.tries < 2 ? 0.9 : 1.6)) {
      // First to one side, next time to the other; near the end of the way that is enough.
      p.detour = p.detour > 0 ? -1.1 : 1.1;
      p.astray = 1.1;
      p.stuck = 0;
      if (++p.tries < 2) return;
      // Neither side helped. In a gap too narrow for both, one party goes back a few steps and lets the other through.
      if (p.yields) {
        p.detour *= 2.4;
        p.astray = 2.6;
      } else if (p.tries % 3 === 2) this.goRound(p, floor);
      return;
    }
    p.near = left < 0.6 ? p.near + dt : 0;
    const crowded = blocked || p.near > 3;
    if (left < 0.012 || (left < 0.06 && p.pace < 0.06) || crowded) {
      // Those who cannot reach the very spot, because someone stands on it, stay where they are.
      if (crowded) {
        p.homeX = p.x;
        p.homeZ = p.z;
      }
      p.route = [];
      p.pace = 0;
      p.stuck = 0;
      p.left = 0;
    }
  }

  /** Plans the next metres anew, round everybody who does not move: routes know the building alone. */
  private goRound(p: Person, floor: Floor): void {
    const still = this.people.filter((q) => q !== p && !q.going && Math.hypot(q.x - p.x, q.z - p.z) < AROUND);
    // Whoever they already touch is a little slimmer, or there would be no first step.
    const around = (x: number, z: number, radius: number) => ({ x, z, r: Math.max(0, Math.min(radius, Math.hypot(x - p.x, z - p.z) - 0.21)) });
    const bodies = still.map((q) => around(q.x, q.z, q.radius));
    for (const q of still) if (q.sit > 0) bodies.push(around(q.rise.x, q.rise.z, q.radius));
    const routes = floor.routes.round(bodies, p.x, p.z, AROUND, 0.3), ahead: (Point & { next: number })[] = [];
    // Places along the way, half a metre apart.
    for (let next = p.corner, { x, z } = p; next < p.route.length; next++) {
      const at = p.route[next] ?? { x, z }, n = Math.ceil(2 * Math.hypot(at.x - x, at.z - z));
      for (let k = 1; k <= n; k++) ahead.push({ x: x + ((at.x - x) * k) / n, z: z + ((at.z - z) * k) / n, next: k === n ? next + 1 : next });
      ({ x, z } = at);
    }
    // The farthest one with room to stand that there is a way to.
    for (const to of ahead.filter((a) => Math.hypot(a.x - p.x, a.z - p.z) < AROUND - 0.5 && routes.open(a.x, a.z)).reverse()) {
      const way = routes.find(p.x, p.z, to.x, to.z);
      // One straight line may also mean that there is no way.
      if (way.length < 2 && !routes.clear(p.x, p.z, to.x, to.z, 0.2)) continue;
      p.route.splice(0, to.next, ...way);
      p.corner = p.astray = 0;
      p.round = way.length - 1;
      return;
    }
  }

  /** Standing: back to one's place after a shove, and out of the visitor's path. */
  private rest(p: Person, dt: number, visitor: Visitor | undefined): void {
    let wantX = 0, wantZ = 0;
    if (visitor !== undefined) {
      const wx = p.homeX - visitor.x, wz = p.homeZ - visitor.z, far = Math.sqrt(wx * wx + wz * wz), v = Math.sqrt(visitor.vx * visitor.vx + visitor.vz * visitor.vz);
      if (far < 3.5 && v > 0.2) {
        const dx = visitor.vx / v, dz = visitor.vz / v, ahead = wx * dx + wz * dz, side = wx * dz - wz * dx, room = p.radius + 0.42 + 0.3;
        if (ahead > -0.3 && ahead < v * 1.7 + 0.5 && Math.abs(side) < room) {
          const s = (side >= 0 ? 1 : -1) * (room - Math.abs(side));
          wantX = dz * s;
          wantZ = -dx * s;
        }
      } else if (far < p.radius + 0.75) {
        const k = (p.radius + 0.75 - far) / Math.max(0.05, far);
        wantX = wx * k;
        wantZ = wz * k;
      }
    }
    // Out of the way at once, back again without haste.
    const hurry = Math.abs(wantX) + Math.abs(wantZ) > 0.01 ? 3.4 : 0.9;
    p.asideX = near(p.asideX, wantX, Math.min(1, dt * hurry));
    p.asideZ = near(p.asideZ, wantZ, Math.min(1, dt * hurry));
    const dx = p.homeX + p.asideX - p.x, dz = p.homeZ + p.asideZ - p.z, d = Math.sqrt(dx * dx + dz * dz), most = Math.min(0.62, d * 2.4);
    p.pace = p.pace < most ? Math.min(most, p.pace + 1.6 * dt) : Math.max(most, p.pace - 1.6 * dt);
    p.left = d;
    if (d < 1e-6) return;
    p.way = Math.atan2(dx, dz);
    p.x += (dx / d) * Math.min(d, p.pace * dt);
    p.z += (dz / d) * Math.min(d, p.pace * dt);
  }

  private seat(p: Person, dt: number): void {
    p.pace = 0;
    p.ux = p.uz = 0;
    p.sit = Math.min(1, Math.max(0, p.sit + (p.sitting ? dt : -dt) / SITTING));
    p.feet.held = p.sit > 0;
    const t = ease(p.sit);
    p.x = p.rise.x + (p.rest.x - p.rise.x) * t;
    p.z = p.rise.z + (p.rest.z - p.rise.z) * t;
    p.homeX = p.rise.x;
    p.homeZ = p.rise.z;
  }

  /** Down on one knee once the feet have stepped apart, and up again before they come back together. */
  private kneel(p: Person, dt: number): void {
    p.pace = p.ux = p.uz = 0;
    if (p.lowering && p.low === 0 && (p.feet.still < 0.1 || p.feet.astray(p) > 0.06)) return;
    p.low = Math.min(1, Math.max(0, p.low + (p.lowering ? dt : -dt) / KNEELING));
    p.feet.held = p.low > 0;
    if (!p.lowering && p.low === 0) p.stand.set(p.own);
  }

  /** Whatever the body did, the way it faces, the feet, the height and the record follow. */
  private follow(p: Person, dt: number, visitor: Visitor | undefined): void {
    const floor = this.floorOf(p), moved = p.x !== p.lastX || p.z !== p.lastZ;
    // At rest, facing the way they mean to: as in the last step.
    if (!moved && p.feet.calm && p.vx === 0 && p.vz === 0 && p.turn === 0 && (p.settled || (!p.going && wrap(p.face - p.yaw) === 0))) {
      p.feet.step(p, floor, dt);
      p.record();
      return;
    }
    if (!p.settled && moved) {
      p.feet.hold(p, p.lastX, p.lastZ, floor);
      // Contact and even the pull of a planted foot can change the final direction.
      this.permits?.limit(p, visitor);
    }
    const k = Math.min(1, dt * 14);
    p.vx = near(p.vx, (p.x - p.lastX) / dt, k);
    p.vz = near(p.vz, (p.z - p.lastZ) / dt, k);
    const real = Math.sqrt(p.vx * p.vx + p.vz * p.vz);
    // Held up by others: do not go on pushing.
    if (p.going && p.pace > real + 0.25) p.pace = Math.max(real + 0.25, p.pace - 3 * dt);
    if (!p.settled) {
      const goes = p.going && !(p.left < 0.45) && real > 0.12, want = goes ? Math.atan2(Math.sin(p.way) * Math.max(0.3, p.pace) + p.ux * 0.7, Math.cos(p.way) * Math.max(0.3, p.pace) + p.uz * 0.7) : p.going && p.left >= 0.45 ? p.way : p.face;
      // Hips turn only so far over a foot that stands: then they wait for it to follow.
      const off = wrap(want - p.yaw), free = Math.max(0.12, Math.min(1, 2.1 - 1.6 * p.feet.twisted(p.yaw, Math.sign(off)))), rate = Math.max(-2.3, Math.min(2.3, off * 4.2)) * free, most = 11 * dt;
      // The last hundredth of a degree is not turned: whoever faces the right way stands still.
      const there = Math.abs(off) < 2e-4 && Math.abs(p.turn) < 2e-3;
      p.turn = there ? 0 : p.turn + Math.max(-most, Math.min(most, rate - p.turn));
      p.yaw = wrap(there ? want : p.yaw + p.turn * dt);
      p.y = floor.slope(p.x, p.z) + p.feet.lift;
    } else p.turn = 0;
    p.feet.step(p, floor, dt);
    p.record();
  }

  /** Sits a person down on a tread behind them, or gets them up again. Those whose legs would not reach their feet's places sit nearer its edge. */
  sitDown(p: Person, restX: number, restZ: number, seat: number): void {
    const dx = p.x - restX, dz = p.z - restZ, size = p.height / 1.76;
    let near = Math.min(0.06, Math.max(0, (0.8 - p.leg) * 0.8));
    for (const k of [0, 1] as const) {
      const at = p.feet.foot[k].from, side = (k === 0 ? 0.085 : -0.085) * size, x = at.x - restX - Math.cos(p.yaw) * side, z = at.z - restZ + Math.sin(p.yaw) * side, down = seat + 0.075 * size - at.y - p.shoe.high;
      near = Math.max(near, Math.sqrt(x * x + z * z) - 0.97 * Math.sqrt(Math.max(0, p.leg * p.leg - down * down)));
    }
    near = Math.min(0.12, near) / Math.max(0.1, Math.sqrt(dx * dx + dz * dz));
    p.rise.x = p.x;
    p.rise.z = p.z;
    p.rest.x = restX + dx * near;
    p.rest.z = restZ + dz * near;
    p.seat = seat;
    p.sitting = true;
  }

  getUp(p: Person): void {
    p.sitting = false;
  }

  /** Whether somebody who stands could go down on one knee where they are: on level ground, and with nobody close behind. */
  canKneel(p: Person): boolean {
    const floor = this.floorOf(p), s = Math.sin(p.yaw), c = Math.cos(p.yaw);
    if (p.going || p.settled || p.feet.walking || Math.abs(wrap(p.face - p.yaw)) > 0.06 || p.feet.still < 0.4 || !p.can('kneel')) return false;
    if ([0.62, 0.3, -0.35, -0.7].some((d) => !floor.routes.open(p.x + s * d, p.z + c * d, 0.1) || Math.abs(floor.height(p.x + s * d, p.z + c * d) - floor.height(p.x, p.z)) > 0.02)) return false;
    return !this.people.some((q) => q !== p && q.floor === p.floor && Math.hypot(q.x - p.x + s * BEHIND, q.z - p.z + c * BEHIND) < BESIDE);
  }

  kneelDown(p: Person): void {
    LUNGE.forEach((v, k) => { p.stand[k] = k % 3 === 2 ? v : v * p.leg; });
    p.lowering = true;
  }
}
