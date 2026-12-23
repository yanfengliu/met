/** Ways round the solids of one floor: corners that see each other, and the shortest walk over them. */
import { away, blocks, isRound } from './shapes.js';
import type { Away, Solid } from './shapes.js';

export interface Point {
  readonly x: number;
  readonly z: number;
}

/** Metres a planned walk keeps from solids: half a body and a hand's breadth. */
export const ROOM = 0.42;

/** Side of a square of floor that keeps a list of what is near, metres. */
const CELL = 2;

export class Routes {
  private readonly nodes: Point[] = [];
  /** The corners each corner sees, found when a search first comes to it: all of them at once would hold the page up while it loads. */
  private readonly links: (readonly { readonly to: number; readonly far: number }[] | undefined)[] = [];
  private readonly away: Away = { d: 0, nx: 0, nz: 0 };
  /** Solids near each square of the floor, found when someone first comes there. */
  private readonly cells = new Map<number, readonly Solid[]>();

  /** `inside` says where the floor is. */
  constructor(readonly solids: readonly Solid[], private readonly inside: (x: number, z: number) => boolean) {
    const out = ROOM + 0.04;
    for (const s of solids) {
      const corners: Point[] = isRound(s)
        ? Array.from({ length: 8 }, (_, i) => {
          // An eight-sided ring whose sides clear the column.
          const a = ((i + 0.5) * Math.PI) / 4, r = (s.r + out) / Math.cos(Math.PI / 8);
          return { x: s.x + Math.cos(a) * r, z: s.z + Math.sin(a) * r };
        })
        : [{ x: s.x0 - out, z: s.z0 - out }, { x: s.x1 + out, z: s.z0 - out }, { x: s.x0 - out, z: s.z1 + out }, { x: s.x1 + out, z: s.z1 + out }];
      for (const c of corners) if (this.open(c.x, c.z)) this.nodes.push(c);
    }
  }

  private seenFrom(i: number): readonly { readonly to: number; readonly far: number }[] {
    const known = this.links[i], a = this.nodes[i];
    if (known !== undefined || a === undefined) return known ?? [];
    return this.links[i] = this.nodes.flatMap((b, to) => (to !== i && this.clear(a.x, a.z, b.x, b.z) ? [{ to, far: Math.hypot(a.x - b.x, a.z - b.z) }] : []));
  }

  /** The solids within a metre of a place, and perhaps some others. */
  nearby(x: number, z: number): readonly Solid[] {
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL), key = (i + 512) * 1024 + j + 512;
    let list = this.cells.get(key);
    if (list === undefined) {
      const cx = (i + 0.5) * CELL, cz = (j + 0.5) * CELL;
      list = this.solids.filter((s) => away(s, cx, cz, this.away).d < CELL * 0.71 + 1);
      this.cells.set(key, list);
    }
    return list;
  }

  /** Room to stand. */
  open(x: number, z: number, room = ROOM): boolean {
    return this.inside(x, z) && this.solids.every((s) => away(s, x, z, this.away).d >= room);
  }

  /** A straight walk with room on both sides. */
  clear(ax: number, az: number, bx: number, bz: number, room = ROOM): boolean {
    return !this.solids.some((s) => blocks(s, ax, az, bx, bz, room - 1e-6));
  }

  /** The corners to pass on the shortest walk from a to b, and b itself. Where no walk is clear the straight line is given. */
  find(ax: number, az: number, bx: number, bz: number): Point[] {
    const goal = { x: bx, z: bz };
    if (this.clear(ax, az, bx, bz)) return [goal];
    const n = this.nodes.length, cost = new Float64Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), done = new Uint8Array(n);
    const rest = this.nodes.map((p) => Math.hypot(p.x - bx, p.z - bz)), last = new Uint8Array(n);
    // Someone pressed against a wall still finds the way out of it.
    for (const room of [ROOM, 0.2, 0]) {
      this.nodes.forEach((p, i) => {
        if (this.clear(ax, az, p.x, p.z, room)) cost[i] = Math.hypot(p.x - ax, p.z - az);
        if (this.clear(p.x, p.z, bx, bz, room)) last[i] = 1;
      });
      if (cost.some((c) => c < Infinity) && last.some((v) => v === 1)) break;
    }
    let best = Infinity, end = -1;
    for (;;) {
      let at = -1, least = best;
      for (let i = 0; i < n; i++) {
        const c = (cost[i] ?? Infinity) + (rest[i] ?? 0);
        if (done[i] === 0 && c < least) {
          least = c;
          at = i;
        }
      }
      if (at < 0) break;
      done[at] = 1;
      if (last[at] === 1 && (cost[at] ?? Infinity) + (rest[at] ?? 0) < best) {
        best = (cost[at] ?? Infinity) + (rest[at] ?? 0);
        end = at;
      }
      for (const { to, far } of this.seenFrom(at)) {
        const c = (cost[at] ?? Infinity) + far;
        if (c < (cost[to] ?? Infinity)) {
          cost[to] = c;
          from[to] = at;
        }
      }
    }
    if (end < 0) return [goal];
    const way: Point[] = [goal];
    for (let i = end; i >= 0; i = from[i] ?? -1) {
      const p = this.nodes[i];
      if (p !== undefined) way.push(p);
    }
    return way.reverse();
  }
}
