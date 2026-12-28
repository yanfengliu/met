/** At most two people may cross a lane together. Among those who can cross before the visitor, the longest waiting goes first. */
import type { Person } from './person.js';
import type { Lane } from './plan.js';
import { VISITOR_RADIUS } from './steer.js';
import type { Visitor } from './steer.js';
import { STEP } from './walkers.js';

interface Request {
  readonly person: Person;
  lane: number;
  since: number;
  seen: number;
  held: boolean;
}

interface Crossing {
  readonly lane: Lane;
  readonly index: number;
  inside: number;
  first: Request | undefined;
  second: Request | undefined;
}

/** Honour a crossing already granted. Break ties between simultaneous arrivals by their numbers. */
function before(a: Request, b: Request | undefined): boolean {
  if (b === undefined) return true;
  if (a.held !== b.held) return a.held;
  return a.since < b.since || (a.since === b.since && a.person.id < b.person.id);
}

function admit(r: Request): void {
  r.person.pass = r.lane;
  r.person.waiting = false;
}

export class Permits {
  private readonly crossings: readonly Crossing[];
  private readonly requests: readonly Request[];

  constructor(lanes: readonly Lane[], people: readonly Person[]) {
    this.crossings = lanes.map((lane, index) => ({ lane, index, inside: 0, first: undefined, second: undefined }));
    this.requests = people.map((person) => ({ person, lane: -1, since: 0, seen: 0, held: false }));
  }

  clear(): void {
    for (const r of this.requests) {
      r.lane = r.person.pass = -1;
      r.person.waiting = false;
    }
  }

  /** As in Places.laneAt, those on the way from the plaza into the hall meet both floors' lanes. */
  private at(x: number, z: number): Crossing | undefined {
    for (const crossing of this.crossings) {
      const l = crossing.lane;
      if (x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1) return crossing;
    }
    return undefined;
  }

  /** Stop only the part of a step that crossed a lane edge without permission. Check even a sideways shove the walker did not see coming. */
  limit(p: Person, visitor?: Visitor): boolean {
    if (p.fixed || p.settled || (p.x === p.lastX && p.z === p.lastZ)) return false;
    const crossing = this.at(p.x, p.z);
    if (crossing === undefined || crossing.index === p.pass) return false;
    const l = crossing.lane, edgeX = p.lastX <= l.x0 ? l.x0 : p.lastX >= l.x1 ? l.x1 : undefined;
    const edgeZ = p.lastZ <= l.z0 ? l.z0 : p.lastZ >= l.z1 ? l.z1 : undefined;
    // From beyond a corner the step enters at the later of its two intersections. Whoever was already inside can leave.
    let x = p.x, z = p.z;
    if (edgeX !== undefined && (edgeZ === undefined || (edgeX - p.lastX) / (x - p.lastX) >= (edgeZ - p.lastZ) / (z - p.lastZ))) x = edgeX;
    else if (edgeZ !== undefined) z = edgeZ;
    else return false;
    // If the visitor pushes straight across the line, never push the walker back into them.
    if (visitor !== undefined) {
      const gap = (x - visitor.x) ** 2 + (z - visitor.z) ** 2;
      if (gap < (p.radius + VISITOR_RADIUS) ** 2 && gap < (p.x - visitor.x) ** 2 + (p.z - visitor.z) ** 2) return false;
    }
    p.x = x;
    p.z = z;
    return true;
  }

  step(tick: number, visitor?: Visitor): void {
    for (const c of this.crossings) {
      c.inside = 0;
      c.first = c.second = undefined;
    }
    for (const r of this.requests) {
      const p = r.person, pass = p.pass;
      p.pass = -1;
      p.waiting = false;
      if (!p.going) {
        r.lane = -1;
        continue;
      }
      const inside = this.at(p.x, p.z);
      if (inside !== undefined) {
        inside.inside++;
        p.pass = inside.index;
        r.lane = -1;
        continue;
      }
      const s = Math.sin(p.way), c = Math.cos(p.way), ahead = 0.35 + p.pace * p.pace * 0.24 + p.pace * 0.1, far = ahead + 0.35;
      let next = p.left > ahead ? this.at(p.x + s * ahead, p.z + c * ahead) : undefined;
      if (next === undefined && p.left > far) next = this.at(p.x + s * far, p.z + c * far);
      if (next === undefined) continue;
      // Braking shortens the look ahead. Keep the time of arrival through a momentary loss of sight of the lane.
      if (r.lane !== next.index || (tick - r.seen) * STEP > 1) r.since = tick;
      r.lane = next.index;
      r.seen = tick;
      r.held = pass === next.index;
      p.waiting = true;
      const lane = next.lane;
      if (!r.held && visitor !== undefined && visitor.floor === lane.floor && visitor.x > lane.x0 - 0.6 && visitor.x < lane.x1 + 0.6) {
        // Time to be across against the time the visitor needs to come here.
        const gap = Math.abs(visitor.z - (p.z + c * ahead)), toward = Math.max(1.2, Math.abs(visitor.vz)), across = (lane.x1 - lane.x0 + 0.8) / Math.max(0.5, p.speed);
        if (gap < 1.4 + toward * (across + 0.6)) continue;
      }
      if (before(r, next.first)) {
        next.second = next.first;
        next.first = r;
      } else if (before(r, next.second)) next.second = r;
    }
    // Count everyone already in the lane before giving away either place.
    for (const c of this.crossings) {
      if (c.inside < 2 && c.first !== undefined) admit(c.first);
      if (c.inside === 0 && c.second !== undefined) admit(c.second);
    }
  }
}
