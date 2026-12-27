/** Ways round the solids of one floor: corners that see each other, and the shortest walk over them. */
import { away, blocks, isRound } from './shapes.js';
import type { Away, Solid } from './shapes.js';

export interface Point {
  readonly x: number;
  readonly z: number;
}

/** Metres a planned walk keeps from solids: half a body and a hand's breadth. */
export const ROOM = 0.42;

/** What a search knows of a corner: only how far off it is, the shortest way to it so far, or that no shorter one can come. */
const GUESSED = 0, KNOWN = 1, DONE = 2;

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
  constructor(readonly solids: readonly Solid[], private readonly inside: (x: number, z: number) => boolean, private readonly room = ROOM) {
    const out = room + 0.04;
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

  /** The same floor within `reach` metres of a place, with something more in the way and less room beside it: for a detour round people. */
  round(more: readonly Solid[], x: number, z: number, reach: number, room: number): Routes {
    return new Routes([...this.solids.filter((s) => away(s, x, z, this.away).d < reach), ...more], this.inside, room);
  }

  /** Room to stand. */
  open(x: number, z: number, room = this.room): boolean {
    return this.inside(x, z) && this.solids.every((s) => away(s, x, z, this.away).d >= room);
  }

  /** A straight walk with room on both sides. */
  clear(ax: number, az: number, bx: number, bz: number, room = this.room): boolean {
    return !this.solids.some((s) => blocks(s, ax, az, bx, bz, room - 1e-6));
  }

  /** The corners to pass on the shortest walk from a to b, and b itself. Where no walk is clear the straight line is given. */
  find(ax: number, az: number, bx: number, bz: number): Point[] {
    const goal = { x: bx, z: bz };
    if (this.clear(ax, az, bx, bz)) return [goal];
    // Someone pressed against a wall still finds the way out of it.
    const room = [this.room, 0.2].find((r) => this.nodes.some((p) => this.clear(ax, az, p.x, p.z, r)) && this.nodes.some((p) => this.clear(p.x, p.z, bx, bz, r))) ?? 0;
    return this.search(ax, az, goal, room) ?? [goal];
  }

  /** The search always goes on from the corner over which the walk could be shortest. Whether the start sees a corner is only looked at when it is that one's turn: most never have one. */
  private search(ax: number, az: number, goal: Point, room: number): Point[] | undefined {
    const n = this.nodes.length, cost = new Float64Array(n), from = new Int32Array(n).fill(-1), over = new Float64Array(n).fill(Infinity), rest = new Float64Array(n), state = new Uint8Array(n);
    this.nodes.forEach((p, i) => {
      cost[i] = Math.hypot(p.x - ax, p.z - az);
      rest[i] = Math.hypot(p.x - goal.x, p.z - goal.z);
    });
    let end = -1;
    while (end < 0) {
      let at = -1, least = Infinity;
      for (let i = 0; i < n; i++) {
        const c = (cost[i] ?? Infinity) + (rest[i] ?? 0);
        if (state[i] !== DONE && c < least) {
          least = c;
          at = i;
        }
      }
      const p = this.nodes[at];
      if (p === undefined) return undefined;
      if (state[at] === GUESSED) {
        // Its cost so far is the straight line. Where that is blocked, the way over other corners counts.
        state[at] = KNOWN;
        if (this.clear(ax, az, p.x, p.z, room)) from[at] = -1;
        else cost[at] = over[at] ?? Infinity;
        continue;
      }
      state[at] = DONE;
      if (this.clear(p.x, p.z, goal.x, goal.z, room)) end = at;
      else for (const { to, far } of this.seenFrom(at)) {
        const c = (cost[at] ?? Infinity) + far;
        if (state[to] === DONE || c >= (over[to] ?? Infinity) || (state[to] === KNOWN && c >= (cost[to] ?? Infinity))) continue;
        over[to] = c;
        from[to] = at;
        if (state[to] === KNOWN) cost[to] = c;
      }
    }
    const way: Point[] = [goal];
    for (let i = end; i >= 0; i = from[i] ?? -1) {
      const p = this.nodes[i];
      if (p !== undefined) way.push(p);
    }
    return way.reverse();
  }
}
