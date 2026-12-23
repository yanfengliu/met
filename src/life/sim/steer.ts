/**
 * How people keep out of each other's way. Each looks a few seconds ahead: two who would touch veer off sooner the closer in time that is
 * (the power law of pedestrians' interaction, Karamouzas, Skinner and Guy, Physical Review Letters 113, 2014). What that leaves is settled by contact: bodies are discs that push each other and the walls apart.
 */
import { away } from './shapes.js';
import type { Away } from './shapes.js';
import type { Person } from './person.js';
import type { Floor } from './floor.js';

export interface Visitor {
  readonly x: number;
  readonly z: number;
  readonly vx: number;
  readonly vz: number;
  readonly floor: number;
}

/** The visitor's body, with elbow room. */
export const VISITOR_RADIUS = 0.42;
const HORIZON = 4, FADE = 2.2, STRENGTH = 1.15;
/** Strongest push, m/s². */
const HARD = 3.2;
/** Fastest that someone gives way: standing, m/s, and the share of their pace that comes to it when they walk. */
const EASY = 0.12, SIDESTEP = 0.55;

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

  constructor(private readonly people: readonly Person[], private readonly groupOf: (person: number) => number, private readonly floors: readonly Floor[]) {}

  /** Changes everyone's sideways speed by what they see coming. */
  look(dt: number, visitor: Visitor | undefined): void {
    const { people, push, pairs } = this, n = people.length;
    pairs.length = 0;
    for (let i = 0; i < n; i++) {
      const p = people[i];
      if (p === undefined) continue;
      push[0] = push[1] = 0;
      p.cap = Infinity;
      const ax = Math.sin(p.way), az = Math.cos(p.way);
      const free = p.sit === 0 && !p.sitting;
      for (let j = 0; j < n; j++) {
        const q = people[j];
        if (q === undefined || i === j || q.floor !== p.floor) continue;
        const wx = q.x - p.x, wz = q.z - p.z, far = wx * wx + wz * wz;
        if (far > 49) continue;
        if (j > i && far < 1.4) pairs.push(i, j);
        if (!free || !p.going) continue;
        const together = this.groupOf(i) === this.groupOf(j);
        // Someone seated has their legs out before them.
        // The longer someone has been held up, the closer they pass.
        const easy = Math.max(0, 1 - p.tries / 4), r = p.radius + q.radius + (q.sit > 0.5 ? 0.24 : 0.07) * easy;
        // Whoever stands still does not give way, so the walker takes all of it.
        meeting(wx, wz, p.vx - q.vx, p.vz - q.vz, r, STRENGTH * (together ? 0.22 : q.going ? 1 : 1.6), push);
        const l = Math.sqrt(far) + 1e-6, room = together ? 0.58 : 0.55 + 0.4 * easy, ahead = wx * ax + wz * az;
        if (ahead > 0.6 * l && l < 1.7) {
          const gap = Math.max(0, l - p.radius - q.radius - 0.12) / 0.55;
          if (q.going && !q.waiting) p.cap = Math.min(p.cap, Math.max(0, q.vx * ax + q.vz * az) + gap);
          else {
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
      if (visitor !== undefined && visitor.floor === p.floor && free && p.going) {
        const wx = visitor.x - p.x, wz = visitor.z - p.z, far = wx * wx + wz * wz;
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
      if (free && p.going)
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
      const fade = Math.exp(-dt / 0.55);
      p.ux = (p.ux + push[0] * dt) * fade;
      p.uz = (p.uz + push[1] * dt) * fade;
      // Nobody is pushed backwards, and whoever goes slowly gives way slowly.
      const back = p.ux * ax + p.uz * az + p.pace;
      if (back < 0) {
        p.ux -= ax * back;
        p.uz -= az * back;
      }
      const u = Math.hypot(p.ux, p.uz), most = EASY + SIDESTEP * p.pace;
      if (u > most) {
        p.ux *= most / u;
        p.uz *= most / u;
      }
    }
  }

  /** Moves apart whoever touches: the pairs `look` found near each other, the walls and the visitor. */
  settle(visitor: Visitor | undefined): void {
    const { people, pairs } = this;
    for (let round = 0; round < 4; round++) {
      for (let k = 0; k < pairs.length; k += 2) {
        const p = people[pairs[k] ?? 0], q = people[pairs[k + 1] ?? 0];
        if (p === undefined || q === undefined) continue;
        const dx = q.x - p.x, dz = q.z - p.z, r = p.radius + q.radius, d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        const d = Math.sqrt(d2), a = weight(p), b = weight(q);
        if (a + b === 0) continue;
        // Two in the very same place part by their numbers.
        const nx = d > 1e-6 ? dx / d : Math.cos(p.id * 2.4 + q.id), nz = d > 1e-6 ? dz / d : Math.sin(p.id * 2.4 + q.id), move = (r - d) / (a + b);
        p.x -= nx * move * a;
        p.z -= nz * move * a;
        q.x += nx * move * b;
        q.z += nz * move * b;
      }
      for (const p of people) {
        if (weight(p) === 0) continue;
        if (visitor !== undefined && visitor.floor === p.floor) {
          const dx = p.x - visitor.x, dz = p.z - visitor.z, r = p.radius + VISITOR_RADIUS, d = Math.hypot(dx, dz);
          if (d < r) {
            const nx = d > 1e-6 ? dx / d : Math.cos(p.id), nz = d > 1e-6 ? dz / d : Math.sin(p.id);
            p.x = visitor.x + nx * r;
            p.z = visitor.z + nz * r;
          }
        }
        for (const s of this.floors[p.floor]?.routes.nearby(p.x, p.z) ?? []) {
          away(s, p.x, p.z, near);
          const deep = p.radius - near.d;
          if (deep <= 0) continue;
          p.x += near.nx * deep;
          p.z += near.nz * deep;
        }
      }
    }
  }
}

/** Share of a shove a person takes: those who sit take none, those who stand less than those who walk. */
const weight = (p: Person): number => (p.fixed || p.sit > 0 || p.sitting ? 0 : p.going ? 1 : 0.45);
