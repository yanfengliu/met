/**
 * Geometry of the Lehman Wing's fit-out: walls with their openings, mouldings, boards, floors, half columns. Every face carries its finish, its colour and
 * the pictures beside it as vertex attributes, so one material (lehman-finish.ts) and one mesh a step draw stone, cloth, wood, gilding and carpet together.
 * A wall is cut into one grid of columns and rows, so no face's edge ends in the middle of another's. Heights are world metres; the shading reads them from
 * the main floor, so stone courses line up from wall to wall.
 */
import { BufferAttribute, BufferGeometry, Matrix4, ShapeUtils, Vector2 } from 'three';

import { MAIN_FLOOR_Y } from '../frame.js';
import type { Band, Pool, Run, Skin, V3, WallSpec } from './lehman-run.js';
import type { P2 } from './poly.js';

/** Which faces of a box are built. */
export const FACE = { front: 1, back: 2, left: 4, right: 8, top: 16, bottom: 32 } as const;
const ALL = 63;
/** A box standing against a wall: no back. */
export const ON_WALL = ALL - FACE.back;

const NO_POOLS: readonly Pool[] = [];
const sorted = (values: readonly number[]): number[] => {
  const out: number[] = [];
  for (const v of [...values].sort((p, q) => p - q)) if (out.length === 0 || v - (out.at(-1) ?? 0) > 1e-6) out.push(v);
  return out;
};

/**
 * The traced field's probes stand 1.25 m apart, so in a room's corner the nearest ones are the neighbours'. A room's faces ask for their light this share of
 * the way toward the room's middle, where all round them are its own.
 */
const INWARD = 0.3;

/** The share of the day's light that a face looking this way misses at a place. */
export type Shade = (at: V3, nx: number, ny: number, nz: number) => number;

/** How much a fit-out held at some moment, so that what was built between two of them can be built again (`Fit.again`). */
export interface Mark {
  readonly vertices: number;
  readonly indices: number;
}

/** Writes what a vertex needs to know of a picture beside it: how far off its middle lies along the wall and up it, and half its size. */
function lampAt(data: Float32Array, at: number, pool: Pool, s: number, y: number): void {
  data[at] = s - pool.s;
  data[at + 1] = y - pool.y;
  data[at + 2] = pool.w / 2;
  data[at + 3] = pool.round ? -pool.h / 2 : pool.h / 2;
}

/** The same numbers in a list twice as long. */
function doubled(data: Float32Array<ArrayBuffer>): Float32Array<ArrayBuffer> {
  const next = new Float32Array(2 * data.length);
  next.set(data);
  return next;
}

export class Fit {
  private room: number;
  /** In double precision, so that a copy's corners fall on the very points its neighbours are drawn to, and no hairline opens between them. */
  private position: Float64Array<ArrayBuffer>;
  private normal: Float32Array<ArrayBuffer>;
  private color: Float32Array<ArrayBuffer>;
  private make: Float32Array<ArrayBuffer>;
  private lampA: Float32Array<ArrayBuffer>;
  private lampB: Float32Array<ArrayBuffer>;
  private inward: Float32Array<ArrayBuffer>;
  private readonly index: number[] = [];
  private count = 0;
  private middle: P2 | null = null;
  private shade: Shade | null = null;

  /** `room` is how many vertices to make room for: the lists double when it is used up, so a large fit-out saves time by saying what it needs. */
  constructor(room = 256) {
    this.room = room;
    this.position = new Float64Array(3 * room);
    this.normal = new Float32Array(3 * room);
    this.color = new Float32Array(3 * room);
    this.make = new Float32Array(4 * room);
    this.lampA = new Float32Array(4 * room);
    this.lampB = new Float32Array(4 * room);
    this.inward = new Float32Array(2 * room);
  }

  get triangles(): number {
    return this.index.length / 3;
  }

  /** What is built from here on belongs to the room with this middle, or with null to no room. */
  within(middle: P2 | null): void {
    this.middle = middle;
  }

  /** What is built from here on, and no picture lights, misses this much of the day (`shaded`), or with null nothing. */
  under(shade: Shade | null): void {
    this.shade = shade;
  }

  private grow(): void {
    const places = new Float64Array(2 * this.position.length);
    places.set(this.position);
    this.position = places;
    this.normal = doubled(this.normal);
    this.color = doubled(this.color);
    this.make = doubled(this.make);
    this.lampA = doubled(this.lampA);
    this.lampB = doubled(this.lampB);
    this.inward = doubled(this.inward);
    this.room *= 2;
  }

  /** One vertex: its place, the way it faces, its finish and its place on the finish (metres along and up). Written out number by number: it runs 60,000 times. */
  vertex(p: V3, nx: number, ny: number, nz: number, skin: Skin, along: number, up: number, a?: Pool, b?: Pool, s = 0): number {
    const n = this.count;
    this.count = n + 1;
    if (n === this.room) this.grow();
    const three = 3 * n;
    const four = 4 * n;
    const { position, normal, color, make, inward, middle } = this;
    const { rgb } = skin;
    position[three] = p[0];
    position[three + 1] = p[1];
    position[three + 2] = p[2];
    normal[three] = nx;
    normal[three + 1] = ny;
    normal[three + 2] = nz;
    color[three] = rgb[0];
    color[three + 1] = rgb[1];
    color[three + 2] = rgb[2];
    make[four] = skin.code;
    make[four + 1] = along;
    make[four + 2] = up;
    make[four + 3] = skin.seed ?? 0;
    if (middle) {
      inward[2 * n] = INWARD * (middle[0] - p[0]);
      inward[2 * n + 1] = INWARD * (middle[1] - p[2]);
    }
    if (a) lampAt(this.lampA, four, a, s, p[1]);
    else if (this.shade) this.shaded(n, this.shade(p, nx, ny, nz));
    if (b) lampAt(this.lampB, four, b, s, p[1]);
    return n;
  }

  /** The share of the day's light a vertex misses under an arch or a ledge near it, which the field's probes stand too far apart to know; for faces no picture hangs on. */
  private shaded(vertex: number, missed: number): void {
    this.lampA[4 * vertex] = missed;
    this.lampA[4 * vertex + 2] = -1;
  }

  get mark(): Mark {
    return { vertices: this.count, indices: this.index.length };
  }

  /** Writes the vertices built between two marks once more, just as they are, and gives the first of the new ones. */
  private copied(from: Mark, until: Mark): number {
    const first = this.count;
    this.count = first + until.vertices - from.vertices;
    while (this.count > this.room) this.grow();
    for (const [data, size] of [
      [this.position, 3], [this.normal, 3], [this.color, 3], [this.make, 4], [this.lampA, 4], [this.lampB, 4], [this.inward, 2],
    ] as const) data.copyWithin(first * size, from.vertices * size, until.vertices * size);
    return first;
  }

  /**
   * Repeats what was built between two marks, turned by `turn` about the upright through `at` and moved so that this stands on `to` and `rise` higher, in the
   * room `within` names now, or if none is named with its own room moved along: far quicker than building its like anew. `slide` is how far its finish runs on.
   */
  again(from: Mark, until: Mark, at: P2, to: P2, turn: number, slide = 0, rise = 0): void {
    const first = this.copied(from, until);
    const { position, normal, make, inward, middle, count } = this;
    // three's own loops, which the rest of the model has long warmed up.
    const moved = new Matrix4().makeRotationY(turn).setPosition(to[0], rise, to[1]).multiply(new Matrix4().makeTranslation(-at[0], 0, -at[1]));
    new BufferAttribute(position.subarray(3 * first, 3 * count), 3).applyMatrix4(moved);
    if (turn !== 0) new BufferAttribute(normal.subarray(3 * first, 3 * count), 3).transformDirection(moved);
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    for (let i = first; i < count; i++) {
      make[4 * i + 1] = (make[4 * i + 1] ?? 0) + slide;
      const [x, z] = [inward[2 * i] ?? 0, inward[2 * i + 1] ?? 0];
      inward[2 * i] = middle ? INWARD * (middle[0] - (position[3 * i] ?? 0)) : c * x + s * z;
      inward[2 * i + 1] = middle ? INWARD * (middle[1] - (position[3 * i + 2] ?? 0)) : c * z - s * x;
    }
    for (let i = from.indices; i < until.indices; i++) this.index.push((this.index[i] ?? 0) - from.vertices + first);
  }

  /** Repeats what was built between two marks, its room with it, as a mirror across X at `x` shows it; `along` is the mirror's place on a finish that runs on through it. */
  mirrored(from: Mark, until: Mark, x = 0, along = 0): void {
    const first = this.copied(from, until);
    const { position, normal, make, inward, count } = this;
    for (let i = first; i < count; i++) {
      position[3 * i] = 2 * x - (position[3 * i] ?? 0);
      normal[3 * i] = -(normal[3 * i] ?? 0);
      make[4 * i + 1] = 2 * along - (make[4 * i + 1] ?? 0);
      inward[2 * i] = -(inward[2 * i] ?? 0);
    }
    const at = (i: number): number => (this.index[i] ?? 0) - from.vertices + first;
    for (let i = from.indices; i < until.indices; i += 3) this.index.push(at(i), at(i + 2), at(i + 1));
  }

  triangle(a: number, b: number, c: number): void {
    this.index.push(a, b, c);
  }

  /** A flat quad, counter-clockwise from its front, with each corner's place on the finish. */
  quad(p: V3, q: V3, r: V3, t: V3, skin: Skin, pu: P2, qu: P2, ru: P2, tu: P2, a?: Pool, b?: Pool, s0 = 0, s1 = 0): void {
    // The diagonals' cross product faces out of the quad however it is skewed.
    const ax = r[0] - p[0];
    const ay = r[1] - p[1];
    const az = r[2] - p[2];
    const bx = t[0] - q[0];
    const by = t[1] - q[1];
    const bz = t[2] - q[2];
    let nx = ay * bz - az * by;
    let ny = az * bx - ax * bz;
    let nz = ax * by - ay * bx;
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (l < 1e-12) return;
    nx /= l;
    ny /= l;
    nz /= l;
    const i = this.vertex(p, nx, ny, nz, skin, pu[0], pu[1], a, b, s0);
    this.vertex(q, nx, ny, nz, skin, qu[0], qu[1], a, b, s1);
    this.vertex(r, nx, ny, nz, skin, ru[0], ru[1], a, b, s1);
    this.vertex(t, nx, ny, nz, skin, tu[0], tu[1], a, b, s0);
    this.index.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }

  /**
   * A flat face with these corners, counter-clockwise from its front, the first of which sees every other, and their places on the finish; `missed` is the
   * share of the day's light each corner misses (`shaded`).
   */
  face(corners: readonly V3[], places: readonly P2[], skin: Skin, missed?: readonly number[]): void {
    // Newell's sum points out of the front however many corners lie in one line.
    let [nx, ny, nz] = [0, 0, 0];
    let p = corners.at(-1) ?? [0, 0, 0];
    for (const q of corners) {
      nx += (p[1] - q[1]) * (p[2] + q[2]);
      ny += (p[2] - q[2]) * (p[0] + q[0]);
      nz += (p[0] - q[0]) * (p[1] + q[1]);
      p = q;
    }
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (l < 1e-12) return;
    const first = this.count;
    corners.forEach((q, i) => {
      const n = this.vertex(q, nx / l, ny / l, nz / l, skin, places[i]?.[0] ?? 0, places[i]?.[1] ?? 0);
      if (missed) this.shaded(n, missed[i] ?? 0);
    });
    for (let i = 1; i + 1 < corners.length; i++) this.index.push(first, first + i, first + i + 1);
  }

  /** A face bent between corners, counter-clockwise from its front, each with the way the surface faces there, its place on the finish and the light it misses. */
  bent(corners: readonly (readonly [at: V3, way: V3, place: P2, missed: number])[], skin: Skin): void {
    const first = this.count;
    for (const [at, way, place, missed] of corners) this.shaded(this.vertex(at, way[0], way[1], way[2], skin, place[0], place[1]), missed);
    for (let i = 1; i + 1 < corners.length; i++) this.index.push(first, first + i, first + i + 1);
  }

  /** A wall with its openings: see WallSpec. */
  wall(w: WallSpec): void {
    const { run, y0, y1, depth, front, back } = w;
    const s0 = w.s0 ?? 0;
    const s1 = w.s1 ?? run.length;
    const holes = w.holes ?? [];
    const pools = [...(w.pools ?? NO_POOLS)].sort((p, q) => p.s - q.s);
    const rear = [...(w.rearPools ?? NO_POOLS)].sort((p, q) => p.s - q.s);
    const inside = (v: number, lo: number, hi: number): boolean => v > lo + 1e-6 && v < hi - 1e-6;
    const xs = sorted([s0, s1, ...[...holes.flatMap((h) => [h.s0, h.s1]), ...pools.map((p) => p.s), ...rear.map((p) => p.s)].filter((v) => inside(v, s0, s1))]);
    const ys = sorted([y0, y1, ...[...holes.flatMap((h) => [h.y0, h.y1]), ...front.map((b) => b.to), ...(back ?? []).map((b) => b.to), ...(w.levels ?? [])].filter((v) => inside(v, y0, y1))]);
    const reveal = w.reveal ?? front[0]?.skin;
    if (!reveal) throw new Error('Fit.wall: a wall needs at least one band on its front.');
    const jamb = w.jamb ?? reveal;
    const [k0, k1] = w.cut ?? [0, 0];
    const n = xs.length - 1;
    const m = ys.length - 1;
    const X = (i: number): number => xs[i] ?? 0;
    const Y = (j: number): number => ys[j] ?? 0;
    // Along the run at depth d behind the front: the ends move with their cut.
    const S = (i: number, d: number): number => (i === 0 ? s0 + k0 * d : i === n ? s1 - k1 * d : X(i));
    const open = (i: number, j: number): boolean => {
      const x = (X(i) + X(i + 1)) / 2;
      const y = (Y(j) + Y(j + 1)) / 2;
      return holes.some((h) => x > h.s0 && x < h.s1 && y > h.y0 && y < h.y1);
    };
    const skinAt = (bands: readonly Band[], j: number): Skin => {
      const y = (Y(j) + Y(j + 1)) / 2;
      return (bands.find((b) => y < b.to) ?? bands.at(-1))?.skin ?? reveal;
    };
    const o = w.from ?? 0;
    const beside = (list: readonly Pool[], i: number): [Pool | undefined, Pool | undefined] => {
      const x = (X(i) + X(i + 1)) / 2;
      const after = list.findIndex((p) => p.s > x);
      return [list[(after < 0 ? list.length : after) - 1], list[after]];
    };
    const P = (i: number, y: number, d: number): V3 => run.at(S(i, d), y, -d);
    const flat = (i: number, y: number, up: boolean, skin: Skin): void => {
      const f = (k: number, d: number): P2 => [o + S(k, d), d];
      if (up) this.quad(P(i, y, 0), P(i + 1, y, 0), P(i + 1, y, depth), P(i, y, depth), skin, f(i, 0), f(i + 1, 0), f(i + 1, depth), f(i, depth));
      else this.quad(P(i, y, depth), P(i + 1, y, depth), P(i + 1, y, 0), P(i, y, 0), skin, f(i, depth), f(i + 1, depth), f(i + 1, 0), f(i, 0));
    };
    /** An upright face across the wall at break i, facing along the run (+1) or back along it (−1). */
    const cross = (i: number, j: number, way: 1 | -1, skin: Skin): void => {
      const [lo, hi] = [Y(j), Y(j + 1)];
      const f = (d: number, y: number): P2 => [o + S(i, d) + way * d, y - MAIN_FLOOR_Y];
      if (way > 0) this.quad(P(i, lo, 0), P(i, lo, depth), P(i, hi, depth), P(i, hi, 0), skin, f(0, lo), f(depth, lo), f(depth, hi), f(0, hi));
      else this.quad(P(i, lo, depth), P(i, lo, 0), P(i, hi, 0), P(i, hi, depth), skin, f(depth, lo), f(0, lo), f(0, hi), f(depth, hi));
    };
    for (let i = 0; i < n; i++) {
      const [a, b] = beside(pools, i);
      const [c, e] = beside(rear, i);
      for (let j = 0; j < m; j++) {
        if (open(i, j)) continue;
        const lo = Y(j);
        const hi = Y(j + 1);
        const vlo = lo - MAIN_FLOOR_Y;
        const vhi = hi - MAIN_FLOOR_Y;
        const l = S(i, 0);
        const r = S(i + 1, 0);
        this.quad(P(i, lo, 0), P(i + 1, lo, 0), P(i + 1, hi, 0), P(i, hi, 0), skinAt(front, j), [o + l, vlo], [o + r, vlo], [o + r, vhi], [o + l, vhi], a, b, l, r);
        if (back) {
          const bl = S(i, depth);
          const br = S(i + 1, depth);
          this.quad(P(i + 1, lo, depth), P(i, lo, depth), P(i, hi, depth), P(i + 1, hi, depth), skinAt(back, j), [o - br, vlo], [o - bl, vlo], [o - bl, vhi], [o - br, vhi], c, e, br, bl);
        }
        if (j === m - 1 || open(i, j + 1)) flat(i, hi, true, j === m - 1 ? skinAt(front, j) : reveal);
        if (j === 0 || open(i, j - 1)) flat(i, lo, false, j === 0 ? skinAt(front, j) : reveal);
        const ends = w.ends ?? [reveal, reveal];
        if (i === 0) {
          if (ends[0]) cross(0, j, -1, ends[0]);
        } else if (open(i - 1, j)) cross(i, j, -1, jamb);
        if (i === n - 1) {
          if (ends[1]) cross(n, j, 1, ends[1]);
        } else if (open(i + 1, j)) cross(i + 1, j, 1, jamb);
      }
    }
  }

  /** A box along a run, from s0 to s1, y0 to y1, and from d0 out to d1 in front of it. */
  box(run: Run, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number, skin: Skin, faces: number = ALL, topSkin: Skin = skin): void {
    const v0 = y0 - MAIN_FLOOR_Y;
    const v1 = y1 - MAIN_FLOOR_Y;
    // Its foot's corners from the back left round the front, and its top's over them.
    const a = run.at(s0, y0, d0);
    const b = run.at(s0, y0, d1);
    const c = run.at(s1, y0, d1);
    const e = run.at(s1, y0, d0);
    const over = (p: V3): V3 => [p[0], y1, p[2]];
    const p = over(a);
    const q = over(b);
    const r = over(c);
    const t = over(e);
    if (faces & FACE.front) this.quad(b, c, r, q, skin, [s0, v0], [s1, v0], [s1, v1], [s0, v1]);
    if (faces & FACE.back) this.quad(e, a, p, t, skin, [s1, v0], [s0, v0], [s0, v1], [s1, v1]);
    if (faces & FACE.left) this.quad(a, b, q, p, skin, [s0 + d0, v0], [s0 + d1, v0], [s0 + d1, v1], [s0 + d0, v1]);
    if (faces & FACE.right) this.quad(c, e, t, r, skin, [s1 + d1, v0], [s1 + d0, v0], [s1 + d0, v1], [s1 + d1, v1]);
    if (faces & FACE.top) this.quad(q, r, t, p, topSkin, [s0, d1], [s1, d1], [s1, d0], [s0, d0]);
    if (faces & FACE.bottom) this.quad(a, e, c, b, skin, [s0, d0], [s1, d0], [s1, d1], [s0, d1]);
  }

  /** A board whose lower face has these corners, counter-clockwise from below, `thick` high measured upright; `sides` says which edges are closed. */
  board(corners: readonly [V3, V3, V3, V3], thick: number, skin: Skin, topSkin: Skin = skin, sides: readonly boolean[] = [true, true, true, true]): void {
    const up = ([x, y, z]: V3): V3 => [x, y + thick, z];
    const [p, q, r, t] = corners;
    const long = Math.hypot(q[0] - p[0], q[2] - p[2]);
    const wide = Math.hypot(t[0] - p[0], t[1] - p[1], t[2] - p[2]);
    this.quad(p, q, r, t, skin, [0, 0], [long, 0], [long, wide], [0, wide]);
    this.quad(up(t), up(r), up(q), up(p), topSkin, [0, wide], [long, wide], [long, 0], [0, 0]);
    corners.forEach((a, i) => {
      if (sides[i] === false) return;
      const b = corners[(i + 1) % 4] ?? a;
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
      this.quad(b, a, up(a), up(b), skin, [l, 0], [0, 0], [0, thick], [l, thick]);
    });
  }

  /** A bar whose underside's middle runs from a to b, `wide` in plan and `high` measured upright: a rail, level or sloping. */
  beam(a: V3, b: V3, wide: number, high: number, skin: Skin): void {
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const [x, z] = [((b[2] - a[2]) / l) * wide * 0.5, (-(b[0] - a[0]) / l) * wide * 0.5];
    this.board([[a[0] + x, a[1], a[2] + z], [b[0] + x, b[1], b[2] + z], [b[0] - x, b[1], b[2] - z], [a[0] - x, a[1], a[2] - z]], high, skin);
  }

  /**
   * A moulding along a run. `profile` lists (d, y) from its foot to its top with the body on the left; its ends are cut on the slant, moving inward by
   * `cut` for each metre out of the wall: 1 meets another run in the corner of a square room, −1 turns an outer corner, 0 is square.
   */
  moulding(run: Run, s0: number, s1: number, profile: readonly P2[], skin: Skin | ((i: number) => Skin), cut: readonly [number, number] = [0, 0], caps = false): void {
    /** The moulding's two ends at a point of its profile, and their places on its finish. */
    const line = (p: P2, girth: number) => {
      const l = s0 + cut[0] * p[0];
      const r = s1 - cut[1] * p[0];
      return { p, girth, left: run.at(l, p[1], p[0]), right: run.at(r, p[1], p[0]), leftAt: [l, girth] as P2, rightAt: [r, girth] as P2 };
    };
    let low = line(profile[0] ?? [0, 0], 0);
    for (let i = 1; i < profile.length; i++) {
      const p = profile[i] ?? low.p;
      const high = line(p, low.girth + Math.hypot(p[0] - low.p[0], p[1] - low.p[1]));
      this.quad(low.left, low.right, high.right, high.left, typeof skin === 'function' ? skin(i - 1) : skin, low.leftAt, low.rightAt, high.rightAt, high.leftAt);
      low = high;
    }
    if (!caps) return;
    const own = typeof skin === 'function' ? skin(0) : skin;
    const faces = ShapeUtils.triangulateShape(profile.map(([d, y]) => new Vector2(d, y)), []);
    for (const [s, way] of [[s0, -1], [s1, 1]] as const) {
      const ids = profile.map(([d, y]) => this.vertex(run.at(s, y, d), run.ux * way, 0, run.uz * way, own, d, y - MAIN_FLOOR_Y));
      for (const face of faces) this.oriented(ids, profile, face, way);
    }
  }

  /** A cap's triangle, turned out: seen from the run's far end, d runs to the viewer's left. */
  private oriented(ids: readonly number[], profile: readonly P2[], face: readonly number[], way: number): void {
    const [a = 0, b = 0, c = 0] = face;
    const [p, q, r] = [profile[a] ?? [0, 0], profile[b] ?? [0, 0], profile[c] ?? [0, 0]];
    const area = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]);
    if (Math.abs(area) < 1e-12) return;
    const [i, j, k] = [ids[a] ?? 0, ids[b] ?? 0, ids[c] ?? 0];
    if (area * way < 0) this.triangle(i, j, k);
    else this.triangle(i, k, j);
  }

  /**
   * A flat piece over a plan outline (counter-clockwise, holes any way round) from y0 to y1. Its finish lies along `dir`; a hidden side is left out by
   * giving no side finish.
   */
  plate(outline: readonly P2[], holes: readonly (readonly P2[])[], y0: number, y1: number, top: Skin, bottom: Skin, side: Skin | null, dir: P2 = [1, 0]): void {
    const all = [...outline, ...holes.flat()];
    const corners = (ring: readonly P2[]): Vector2[] => ring.map(([x, z]) => new Vector2(x, z));
    const faces = all.length === 3 ? [[0, 1, 2]] : ShapeUtils.triangulateShape(corners(outline), holes.map(corners));
    const f = ([x, z]: P2): P2 => [x * dir[0] + z * dir[1], -x * dir[1] + z * dir[0]];
    for (const [y, up, skin] of [[y1, 1, top], [y0, -1, bottom]] as const) {
      const ids = all.map((p) => {
        const [u, v] = f(p);
        return this.vertex([p[0], y, p[1]], 0, up, 0, skin, u, v);
      });
      for (const [a = 0, b = 0, c = 0] of faces) {
        const [p, q, r] = [all[a] ?? [0, 0], all[b] ?? [0, 0], all[c] ?? [0, 0]];
        // Counter-clockwise in (x, z) turns clockwise seen from above, where z runs down the page.
        const area = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]);
        if (Math.abs(area) < 1e-12) continue;
        const [i, j, k] = [ids[a] ?? 0, ids[b] ?? 0, ids[c] ?? 0];
        if (area * up < 0) this.triangle(i, j, k);
        else this.triangle(i, k, j);
      }
    }
    if (!side) return;
    for (const [ring, way] of [[outline, 1], ...holes.map((h) => [h, -1] as const)] as const) {
      const turn = Math.sign(ring.reduce((sum, p, i) => {
        const q = ring[(i + 1) % ring.length] ?? p;
        return sum + p[0] * q[1] - q[0] * p[1];
      }, 0)) * way;
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length] ?? p;
        const [a, b] = turn > 0 ? [q, p] : [p, q];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const [v0, v1] = [y0 - MAIN_FLOOR_Y, y1 - MAIN_FLOOR_Y];
        this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], side, [0, v0], [l, v0], [l, v1], [0, v1]);
      });
    }
  }

  build(): BufferGeometry {
    const n = this.count;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.position.subarray(0, 3 * n)), 3));
    for (const [name, data, size] of [
      ['normal', this.normal, 3], ['color', this.color, 3], ['make', this.make, 4], ['lampA', this.lampA, 4], ['lampB', this.lampB, 4], ['inward', this.inward, 2],
    ] as const) {
      // Where little room is left over the list stays in place; copying it takes longer than the rest is worth.
      g.setAttribute(name, new BufferAttribute(n > 0.8 * this.room ? data.subarray(0, n * size) : data.slice(0, n * size), size));
    }
    g.setIndex(new BufferAttribute(n > 65535 ? new Uint32Array(this.index) : new Uint16Array(this.index), 1));
    g.computeBoundingBox();
    return g;
  }
}
