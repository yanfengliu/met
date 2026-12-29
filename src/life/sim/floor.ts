/** The floors people walk on: how high each place is, and where on a flight of steps a whole foot fits. */
import type { Point, Routes } from './routes.js';
import type { Plant, Shoe } from '../rig/gait.js';

/** One tread, measured down the flight from its top: the edge above it, its own edge, and its height. */
export interface Tread {
  readonly from: number;
  readonly to: number;
  readonly y: number;
}

export interface Flight {
  /** Metres down the flight at a place: negative on the floor at its top. */
  readonly down: (x: number, z: number) => number;
  /** Which way is down, as a unit vector. */
  readonly way: (x: number, z: number) => readonly [number, number];
  /** Top to bottom, without the floors at its ends. */
  readonly treads: readonly Tread[];
}

/** Something thin that lies on a floor, a mat or a bed of gravel, and how high over it. Soles sink that far into it. */
export interface Cover {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  readonly high: number;
}

/** A tread this deep takes more than one step, and one as deep as `LANDING` is a floor of its own between two flights. */
const DEEP = 0.7, LANDING = 3;

/** Places that everyone passes on the way from one part of a floor to another, in order. */
export type Past = (ax: number, az: number, bx: number, bz: number) => readonly Point[];

export class Floor {
  private readonly bends: readonly (readonly [u: number, y: number])[];

  /** `level` is the height of the ground away from the flight's treads. */
  constructor(readonly routes: Routes, private readonly level: (x: number, z: number) => number, readonly flight?: Flight, private readonly past: Past = () => [],
    private readonly covers: readonly Cover[] = []) {
    const bends: (readonly [number, number])[] = [];
    for (const t of flight?.treads ?? []) {
      if (t.to - t.from < DEEP) bends.push([(t.from + t.to) / 2, t.y]);
      else bends.push([t.from + 0.2, t.y], [t.to - 0.2, t.y]);
    }
    this.bends = bends;
  }

  /** The corners to pass on the walk from a to b, and b itself. */
  trip(ax: number, az: number, bx: number, bz: number): Point[] {
    const way: Point[] = [];
    let x = ax, z = az;
    for (const p of [...this.past(ax, az, bx, bz), { x: bx, z: bz }]) {
      way.push(...this.routes.find(x, z, p.x, p.z));
      x = p.x;
      z = p.z;
    }
    return way;
  }

  /** The tread under a place, or −1 on the level. */
  treadAt(x: number, z: number): number {
    const f = this.flight;
    if (f === undefined) return -1;
    return this.index(f.down(x, z));
  }

  private index(u: number): number {
    const list = this.flight?.treads ?? [], first = list[0], last = list[list.length - 1];
    if (first === undefined || last === undefined || u < first.from || u >= last.to) return -1;
    let lo = 0, hi = list.length - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if ((list[m]?.to ?? 0) > u) hi = m;
      else lo = m + 1;
    }
    return lo;
  }

  /** Height underfoot. */
  height(x: number, z: number): number {
    const t = this.flight?.treads[this.treadAt(x, z)];
    return t?.y ?? this.level(x, z);
  }

  /** How far over the floor the highest cover lies that a square reaches, `reach` metres each way from a place. */
  over(x: number, z: number, reach: number): number {
    let high = 0;
    for (const c of this.covers) if (c.high > high && x + reach > c.x0 && x - reach < c.x1 && z + reach > c.z0 && z - reach < c.z1) high = c.high;
    return high;
  }

  /** Height the body moves at: the line through the middles of the treads. */
  slope(x: number, z: number): number {
    const f = this.flight;
    if (f === undefined) return this.level(x, z);
    const u = f.down(x, z), { bends } = this, first = bends[0], last = bends[bends.length - 1], t0 = f.treads[0];
    if (first === undefined || last === undefined || t0 === undefined || u <= t0.from - 0.2) return this.level(x, z);
    if (u < first[0]) {
      const top = this.level(x, z), y0 = u < t0.from ? top : first[1] + (this.rise(0));
      const a = t0.from - 0.2;
      return y0 + (first[1] - y0) * ((u - a) / (first[0] - a));
    }
    if (bends.length > 1 && u <= last[0]) {
      let lo = 1, hi = bends.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (u > (bends[mid]?.[0] ?? 0)) lo = mid + 1;
        else hi = mid;
      }
      const p = bends[lo - 1] ?? first, q = bends[lo] ?? last;
      return p[1] + (q[1] - p[1]) * ((u - p[0]) / (q[0] - p[0]));
    }
    const end = (f.treads[f.treads.length - 1]?.to ?? 0) + 0.2;
    if (u >= end) return this.level(x, z);
    const [dx, dz] = f.way(x, z), foot = this.level(x + dx * (end - u), z + dz * (end - u));
    return last[1] + (foot - last[1]) * ((u - last[0]) / (end - last[0]));
  }

  /** The riser above tread `i`. */
  private rise(i: number): number {
    const a = this.flight?.treads[i], b = this.flight?.treads[i + 1];
    return a === undefined || b === undefined ? 0 : a.y - b.y;
  }

  /** Depth down the flight of the tread at a place; Infinity on the level. */
  depth(x: number, z: number): number {
    const t = this.flight?.treads[this.treadAt(x, z)];
    return t === undefined ? Infinity : t.to - t.from;
  }

  /** How much the ground rises for each metre along x and z: pavements fall toward the curb and with the street, treads are level. */
  tilt(x: number, z: number, out: [number, number]): void {
    out[0] = out[1] = 0;
    if (this.treadAt(x, z) >= 0) return;
    const y = this.level(x, z), rise = (dx: number, dz: number): number => {
      const on = this.level(x + dx, z + dz) - y, back = y - this.level(x - dx, z - dz);
      // Where one side is another floor, the other tells.
      return (Math.abs(on) < Math.abs(back) ? on : back) * 4;
    };
    out[0] = rise(0.25, 0);
    out[1] = rise(0, 0.25);
  }

  /** How far the floor goes on level round a place, at most `reach` metres each way: x from and to, z from and to. Steps that rise are no edge. */
  flat(x: number, z: number, reach: number, out: [number, number, number, number]): void {
    out[0] = x - reach;
    out[1] = x + reach;
    out[2] = z - reach;
    out[3] = z + reach;
    const f = this.flight, first = f?.treads[0];
    if (f === undefined || first === undefined) return;
    const u = f.down(x, z), tread = f.treads[this.index(u)];
    if (tread !== undefined) {
      const [dx, dz] = f.way(x, z), a = tread.from - u, b = tread.to - u;
      if (dx !== 0) {
        out[0] = Math.max(out[0], x + Math.min(a * dx, b * dx));
        out[1] = Math.min(out[1], x + Math.max(a * dx, b * dx));
      } else {
        out[2] = Math.max(out[2], z + Math.min(a * dz, b * dz));
        out[3] = Math.min(out[3], z + Math.max(a * dz, b * dz));
      }
    } else if (u < first.from) {
      // On the floor at the top: up to the first edge in every direction.
      out[0] += Math.max(0, f.down(x - reach, z) - first.from);
      out[1] -= Math.max(0, f.down(x + reach, z) - first.from);
      out[2] += Math.max(0, f.down(x, z - reach) - first.from);
      out[3] -= Math.max(0, f.down(x, z + reach) - first.from);
    }
  }

  /** Metres to the flight along the way down it: above 0 below its foot, under 0 above its top, 0 on it. On a landing between two flights, to the nearer one. */
  short(x: number, z: number): number {
    const f = this.flight;
    if (f === undefined) return 0;
    const u = f.down(x, z), from = (f.treads[0]?.from ?? 0) - 0.3, to = (f.treads[f.treads.length - 1]?.to ?? 0) + 0.3;
    if (u < from) return u - from;
    if (u > to) return u - to;
    const on = f.treads[this.index(u)];
    return on === undefined || on.to - on.from <= LANDING || u - on.from < 0.3 || on.to - u < 0.3 ? 0 : u - on.from < on.to - u ? u - on.from - 0.3 : u - on.to + 0.3;
  }

  onStairs(x: number, z: number): boolean {
    return this.flight !== undefined && this.short(x, z) === 0;
  }

  /**
   * Moves a landing foot to where all of it stands on one tread, and gives it its height. A foot that travels down or up a flight stays on the tread of the other foot or takes the one after it, whichever has its place nearer to where the foot was to go.
   * `travel` is metres a second down the flight; `other` is where the other foot stands; `free`: this foot may land anywhere on its tread.
   */
  fit(at: Plant, other: Plant, travel: number, shoe?: Shoe, free = false): void {
    const f = this.flight;
    if (f === undefined) {
      at.y = this.level(at.x, at.z);
      return;
    }
    const [dx, dz] = f.way(at.x, at.z), list = f.treads, count = list.length;
    /** −1 is the floor at the top, `count` the ground at the foot. */
    const order = (u: number): number => {
      const i = this.index(u);
      return i >= 0 ? i : u < (list[0]?.from ?? 0) ? -1 : count;
    };
    // How far the toes point down the flight says how much tread the foot needs on either side of the ankle.
    const u = f.down(at.x, at.z), sx = Math.sin(at.yaw), sz = Math.cos(at.yaw), facing = sx * dx + sz * dz, moves = Math.abs(travel) > 0.15;
    const above = 0.065 + 0.12 * Math.max(0, -facing), below = 0.065 + 0.13 * Math.max(0, facing);
    // The longest toe is 236 mm ahead of the ankle (wear/shoes.ts).
    // A rounded shoe also needs room when it crosses the steps obliquely.
    // Leave the heel clear of the 30 mm projection high on the riser.
    const scale = (shoe?.ball ?? 0.135) / 0.135;
    const up = Math.max(0, -facing);
    const foot = scale * (0.063 + 0.177 * up + 0.04 * Math.max(0, facing));
    // At toe-off the upper can swing into the 30 mm lip. The boot
    // reaches it farther forward and to the side than a low shoe.
    // Metres at standard size, checked on the bent meshes in roll.test.
    const upper = shoe?.highTop ? Math.min(0.212, 0.048 + 0.192 * up) : 0.036 + 0.145 * up;
    const room = shoe === undefined ? foot : Math.max(foot, 0.03 + scale * upper);
    const place = (k: number): number => {
      const t = list[k], from = k < 0 ? -Infinity : (t?.from ?? list[count - 1]?.to ?? 0) + above, to = k >= count ? Infinity : (t?.to ?? list[0]?.from ?? 0) - below, play = to - from - 0.05;
      if (from > to) return (from + to) / 2;
      // Whoever takes a tread with every step sets each foot at about the same place on it, so that body and treads keep in step: in the middle on the way up, at the edge on the way down.
      const usual = moves && !free && t !== undefined && t.to - t.from < DEEP && play > 0 ? Math.min(to - (travel < 0 ? play / 2 : 0), Math.max(from + (travel > 0 ? play : play / 2), u)) : Math.min(to, Math.max(from, u));
      return Math.min(to, Math.max(usual, from + (room - above)));
    };
    let k = order(u);
    if (moves) {
      const o = order(f.down(other.x, other.z)), next = Math.min(count, Math.max(-1, o + Math.sign(travel)));
      k = Math.abs(place(next) - u) < Math.abs(place(o) - u) ? next : o;
    }
    const v = place(k);
    at.x += dx * (v - u);
    at.z += dz * (v - u);
    // At a corner the next tread wraps round the side as well. The ankle and toe must clear both edges.
    if (k < count) {
      const edge = (list[k]?.to ?? list[0]?.from ?? 0) - 0.065;
      for (const length of [0, 0.13]) {
        const x = at.x + length * sx, z = at.z + length * sz, past = f.down(x, z) - edge;
        if (past <= 1e-9) continue;
        const [ax, az] = f.way(x, z);
        if (ax === dx && az === dz) continue;
        at.x -= ax * past;
        at.z -= az * past;
      }
    }
    at.y = k >= 0 && k < count ? (list[k]?.y ?? 0) : this.level(at.x, at.z);
  }
}
