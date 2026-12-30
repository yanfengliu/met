/**
 * How people keep out of each other's way. Each looks a few seconds ahead: two who would touch veer off sooner the closer in time that is
 * (the power law of pedestrians' interaction, Karamouzas, Skinner and Guy, Physical Review Letters 113, 2014). What that leaves is settled by contact: each body takes up a disc that stretches from hips to feet for a sitter.
 */
import { away } from './shapes.js';
import type { Away } from './shapes.js';
import type { Person } from './person.js';
import type { Floor } from './floor.js';

export interface Visitor {
  readonly x: number;
  /** Recorded eye height in world coordinates. A path given in plan alone omits it. */
  readonly y?: number;
  readonly z: number;
  readonly vx: number;
  readonly vz: number;
  readonly floor: number;
}

/** Nobody looks farther than this, metres: people are sorted into squares of that size, and only those in the squares round one matter to them. The hall and the plaza lie farther apart, and between them people meet in the doorways. */
const SIGHT = 7, ACROSS = 34, DEEP = 14;
/** The visitor's body, with elbow room. */
export const VISITOR_RADIUS = 0.42;
const HORIZON = 4, FADE = 2.2, STRENGTH = 1.15;
/** Strongest push, m/s². */
const HARD = 3.2;
/** Fastest that someone gives way: standing, m/s, and the share of their pace that comes to it when they walk. */
const EASY = 0.12, SIDESTEP = 0.55;
/** How fast someone about to cross the visitor's path can take one step back, m/s. */
const BACKSTEP = 0.4;
/** Seconds to close a gap and the extra time left for a stride when following in file. */
const CATCH_UP = 0.55, FOLLOW = 0.4;

const near: Away = { d: 0, nx: 0, nz: 0 };

/** Push on a walker at `w` from someone, whose touching distance is `r`, that it meets with relative velocity `v`. */
function meeting(wx: number, wz: number, vx: number, vz: number, r: number, k: number, out: [number, number]): void {
  const c = wx * wx + wz * wz - r * r;
  if (c <= 0.0001) return;
  const a = vx * vx + vz * vz, b = wx * vx + wz * vz, disc = b * b - a * c;
  if (a < 0.002 || disc <= 0 || b <= 0) return;
  const d = Math.sqrt(disc), t = (b - d) / a;
  if (t <= 0 || t > HORIZON) return;
  const soon = Math.max(0.18, t), f = (k * Math.exp(-soon / FADE) * (2 / soon + 1 / FADE)) / (a * soon * soon);
  out[0] -= f * (vx - (b * vx - a * wx) / d);
  out[1] -= f * (vz - (b * vz - a * wz) / d);
}

export class Steering {
  private readonly push: [number, number] = [0, 0];
  private readonly pairs: number[] = [];
  private readonly contact = { x: 0, z: 0 };

  /** Offset from p to q, measured to the nearest part of a seated person's legs. Their feet stay at
   * the spot where they stood up to two treads ahead of their hips. The same shape guides steering and contact. */
  private offset(p: Person, q: Person): void {
    let x = q.x - p.x, z = q.z - p.z;
    if (q.sit > 0 || p.sit > 0) {
      const sitter = q.sit > 0 ? q : p, sign = sitter === q ? 1 : -1;
      const dx = sign * (sitter.rise.x - sitter.x), dz = sign * (sitter.rise.z - sitter.z);
      const t = Math.min(1, Math.max(0, -(x * dx + z * dz) / Math.max(1e-8, dx * dx + dz * dz)));
      x += t * dx;
      z += t * dz;
    }
    this.contact.x = x;
    this.contact.z = z;
  }
  /** The first person in each square, and after each person the next one in theirs. */
  private readonly first = new Int16Array(ACROSS * DEEP);
  private readonly next: Int16Array;

  constructor(private readonly people: readonly Person[], private readonly groupOf: (person: number) => number, private readonly floors: readonly Floor[]) {
    this.next = new Int16Array(people.length);
  }

  private sort(): void {
    const { people, first, next } = this;
    first.fill(-1);
    for (let i = people.length - 1; i >= 0; i--) {
      const p = people[i];
      if (p === undefined) continue;
      const at = square(column(p.x), row(p.z));
      next[i] = first[at] ?? -1;
      first[at] = i;
    }
  }

  /** Changes everyone's sideways speed by what they see coming. */
  look(dt: number, visitor: Visitor | undefined): void {
    const { people, push, pairs, first, next } = this, n = people.length;
    pairs.length = 0;
    this.sort();
    for (let i = 0; i < n; i++) {
      const p = people[i];
      if (p === undefined) continue;
      push[0] = push[1] = 0;
      p.cap = Infinity;
      p.yields = false;
      // Whoever comes to touch someone at rest finds them.
      if (asleep(p)) {
        p.ux = p.uz = 0;
        continue;
      }
      const ax = Math.sin(p.way), az = Math.cos(p.way);
      // Whoever does not walk only needs to know whom they touch.
      const walks = !p.settled && p.going, reach = walks ? SIGHT * SIGHT : 1.4;
      const cx = column(p.x), cz = row(p.z), party = this.groupOf(i), easy = Math.max(0, 1 - p.tries / 4);
      for (let at = 0; at < 9; at++) for (let j = first[square(cx + (at % 3) - 1, cz + Math.floor(at / 3) - 1)] ?? -1; j >= 0; j = next[j] ?? -1) {
        const q = people[j];
        if (q === undefined || i === j) continue;
        this.offset(p, q);
        const { x: wx, z: wz } = this.contact, far = wx * wx + wz * wz;
        if (far > reach) continue;
        if (far < 1.4 && (j > i || asleep(q))) pairs.push(Math.min(i, j), Math.max(i, j));
        if (!walks) continue;
        const other = this.groupOf(j), together = party === other;
        // Someone seated has their legs out before them.
        // The longer someone has been held up, the closer they pass.
        const r = p.radius + q.radius + (q.sit > 0.5 || q.low > 0 ? 0.24 : 0.07) * easy;
        // Whoever stands still does not give way, so the walker takes all of it.
        meeting(wx, wz, p.vx - q.vx, p.vz - q.vz, r, STRENGTH * (together ? 0.22 : q.going ? 1 : 1.6), push);
        if (far >= 1.7 * 1.7) continue;
        const l = Math.sqrt(far) + 1e-6, room = together ? 0.58 : 0.55 + 0.4 * easy, ahead = wx * ax + wz * az;
        if (ahead > 0.6 * l && l < 1.7) {
          const gap = Math.max(0, l - p.radius - q.radius - 0.12) / CATCH_UP;
          if (q.going && !q.waiting) {
            // Matching pace at arm's length still lets a toe catch the other person's heel.
            // Drop back while their paths overlap, leaving room for longer steps at speed.
            const forward = Math.max(0, q.vx * ax + q.vz * az), across = Math.abs(wx * az - wz * ax);
            const file = q.settled ? 0 : Math.max(0, Math.min(1, 2 * (1 - across / (p.radius + q.radius))));
            const stride = FOLLOW * Math.min(p.pace, forward) * file;
            p.cap = Math.min(p.cap, forward + gap - stride / CATCH_UP);
            // The party with the lower number goes first.
            if (gap < 1 && other < party && Math.sin(q.way) * ax + Math.cos(q.way) * az < -0.3) p.yields = true;
          } else {
            // Someone who stands there is walked round, on the side where less of them is in the way.
            const across = wx * az - wz * ax, side = Math.abs(across) > 0.02 ? Math.sign(across) : p.id % 2 === 0 ? 1 : -1, short = r + 0.08 - 0.05 * Math.min(3, p.tries) - Math.abs(across);
            p.cap = Math.min(p.cap, 0.4 + gap);
            if (short > 0) {
              const f = (2.6 * short * (1.7 - l)) / r;
              push[0] -= az * side * f;
              push[1] += ax * side * f;
            }
          }
        }
        if (l < room) {
          const f = (together ? 0.7 : 1.3) * (1 - l / room);
          push[0] -= (wx / l) * f;
          push[1] -= (wz / l) * f;
        }
      }
      let sideX = 0, sideZ = 0;
      if (visitor !== undefined && walks) {
        const wx = visitor.x - p.x, wz = visitor.z - p.z, far = wx * wx + wz * wz, v = Math.sqrt(visitor.vx * visitor.vx + visitor.vz * visitor.vz);
        if (far < 12 && v > 0.2) {
          // Whoever is about to be walked into steps out of the visitor's path, as those do who stand (./walkers.ts), and lets them by before crossing it.
          const dx = visitor.vx / v, dz = visitor.vz / v, ahead = -wx * dx - wz * dz, side = wz * dx - wx * dz, short = p.radius + VISITOR_RADIUS + 0.3 - Math.abs(side);
          if (short > 0 && ahead > -0.3 && ahead < v * 1.7 + 0.5) {
            // To the side they are on, unless a wall or a desk is there: then across, while there is time for it.
            const own = side >= 0 ? 1 : -1, over = short + 2 * Math.abs(side), to = ahead > v * 0.5 && !this.room(p, dz * own * short, -dx * own * short) && this.room(p, -dz * own * over, dx * own * over) ? -own : own;
            const f = to * Math.min(1, short * 3) * HARD;
            sideX = dz * f;
            sideZ = -dx * f;
            if (ax * sideX + az * sideZ < 0) p.cap = 0;
          }
        }
        if (far < 64) {
          meeting(wx, wz, p.vx - visitor.vx, p.vz - visitor.vz, p.radius + VISITOR_RADIUS + 0.22, STRENGTH * 3, push);
          const l = Math.sqrt(far) + 1e-6;
          if (wx * ax + wz * az > 0.5 * l) p.cap = Math.min(p.cap, Math.max(0, l - p.radius - VISITOR_RADIUS - 0.25) / 0.6);
          if (l < 1.25) {
            push[0] -= (wx / l) * 2.4 * (1 - l / 1.25);
            push[1] -= (wz / l) * 2.4 * (1 - l / 1.25);
          }
        }
      }
      if (!p.settled && p.going)
        for (const s of this.floors[p.floor]?.routes.nearby(p.x, p.z) ?? []) {
          away(s, p.x, p.z, near);
          const d = near.d - p.radius;
          if (d > 0.3) continue;
          const f = 1.6 * (1 - Math.max(0, d) / 0.3);
          push[0] += near.nx * f;
          push[1] += near.nz * f;
        }
      // At the end of the way it is the place that counts.
      const calm = p.left < 0.6 ? 0.35 : 1;
      push[0] *= calm;
      push[1] *= calm;
      const l = Math.hypot(push[0], push[1]);
      if (l > HARD) {
        push[0] *= HARD / l;
        push[1] *= HARD / l;
      }
      const fade = Math.exp(-dt / 0.55), aside = sideX !== 0 || sideZ !== 0;
      p.ux = (p.ux + (push[0] + sideX) * dt) * fade;
      p.uz = (p.uz + (push[1] + sideZ) * dt) * fade;
      // Only a deliberate step aside for the visitor may take someone back.
      // At right angles to the visitor a full stop alone leaves them in the way.
      const retreat = aside ? (BACKSTEP / HARD) * Math.max(0, -ax * sideX - az * sideZ) : 0;
      const back = p.ux * ax + p.uz * az + p.pace + retreat;
      if (back < 0) {
        p.ux -= ax * back;
        p.uz -= az * back;
      }
      const u = Math.hypot(p.ux, p.uz), most = EASY + SIDESTEP * (aside ? Math.max(1, p.pace) : p.pace);
      if (u > most) {
        p.ux *= most / u;
        p.uz *= most / u;
      }
    }
  }

  /** Whether a person has room to stand `x`, `z` from where they are. */
  private room(p: Person, x: number, z: number): boolean {
    for (const s of this.floors[p.floor]?.routes.nearby(p.x + x, p.z + z) ?? []) {
      away(s, p.x + x, p.z + z, near);
      if (near.d < p.radius) return false;
    }
    return true;
  }

  /** Moves apart whoever touches: the pairs `look` found near each other, the walls and the visitor. */
  settle(visitor: Visitor | undefined): void {
    const { people, pairs } = this;
    for (let round = 0; round < 4; round++) {
      let nudged = false;
      for (let k = 0; k < pairs.length; k += 2) {
        const p = people[pairs[k] ?? 0], q = people[pairs[k + 1] ?? 0];
        if (p === undefined || q === undefined) continue;
        this.offset(p, q);
        const { x: dx, z: dz } = this.contact, r = p.radius + q.radius, d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        const d = Math.sqrt(d2), a = weight(p), b = weight(q);
        if (a + b === 0) continue;
        nudged = true;
        // Two in the very same place part by their numbers.
        const nx = d > 1e-6 ? dx / d : Math.cos(p.id * 2.4 + q.id), nz = d > 1e-6 ? dz / d : Math.sin(p.id * 2.4 + q.id), move = (r - d) / (a + b);
        p.x -= nx * move * a;
        p.z -= nz * move * a;
        q.x += nx * move * b;
        q.z += nz * move * b;
      }
      for (const p of people) {
        if (weight(p) === 0) continue;
        if (visitor !== undefined) {
          const dx = p.x - visitor.x, dz = p.z - visitor.z, r = p.radius + VISITOR_RADIUS, d = Math.hypot(dx, dz);
          if (d < r) {
            nudged = true;
            const nx = d > 1e-6 ? dx / d : Math.cos(p.id), nz = d > 1e-6 ? dz / d : Math.sin(p.id);
            p.x = visitor.x + nx * r;
            p.z = visitor.z + nz * r;
          }
        }
        // The walls are as far as they were from someone who has not moved.
        if (p.x === p.lastX && p.z === p.lastZ) continue;
        for (const s of this.floors[p.floor]?.routes.nearby(p.x, p.z) ?? []) {
          away(s, p.x, p.z, near);
          const deep = p.radius - near.d;
          if (deep <= 0) continue;
          nudged = true;
          p.x += near.nx * deep;
          p.z += near.nz * deep;
        }
      }
      // Only a correction can introduce a new contact for another pass to resolve.
      if (!nudged) break;
    }
  }
}

const column = (x: number): number => Math.floor(x / SIGHT) + ACROSS / 2, row = (z: number): number => Math.floor(z / SIGHT) + 7;
/** Its number in the list; whoever is beyond the last square counts as in it. */
const square = (i: number, j: number): number => Math.min(ACROSS - 1, Math.max(0, i)) * DEEP + Math.min(DEEP - 1, Math.max(0, j));

/** At rest where they stand or sit. */
const asleep = (p: Person): boolean => p.feet.calm && !p.going;

/** Share of a shove a person takes: those who sit take none, those who stand less than those who walk. */
const weight = (p: Person): number => (p.fixed || p.settled ? 0 : p.going ? 1 : 0.45);
