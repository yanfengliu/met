/**
 * Walls of separate stone blocks, laid course by course as the mastaba of Perneb is (docs/research/interior-images.md #131, #132). A block has its own worn
 * outline, a groove round its face where it meets its neighbours, flakes gone from some of its corners, and a face a hair out of true. Where a wall breaks
 * off, its last block ends in a rough face through the whole thickness.
 * ./stone.ts draws them and reads uv: uv.x is 1 in the joints and falls to 0 two centimetres from them (lower still on a flake), and 2 on a broken face;
 * uv.y is the block's own number, 0 to 1, plus its `kind`.
 */
import type { MeshBuilder } from '../lib/index.js';
import { seededRandom } from '../lib/organic.js';

/** A wall's frame: `u` metres along it from (x, z) in the direction (ux, uz), to the right as one faces it, `y` up from its foot, `o` out of its face. */
interface WallFrame {
  readonly x: number;
  readonly foot: number;
  readonly z: number;
  readonly ux: number;
  readonly uz: number;
  /** How far the face leans back for each metre it rises. */
  readonly lean?: number;
}

export interface Block {
  /** Its two ends along the wall at its foot, then at its top where they differ. */
  readonly ends: readonly [number, number] | readonly [number, number, number, number];
  readonly y: readonly [number, number];
  /** How far behind the wall's face it reaches. */
  readonly deep: number;
  /** An end one can see: dressed, or broken, with how much farther the stone reaches at the back than at its face. */
  readonly left?: 'dressed' | number;
  readonly right?: 'dressed' | number;
  /** What the stone is (./stone.ts `STONE`). */
  readonly kind?: number;
  /** Its back, its foot or its top is seen too: a wall's other side, the underside of a lintel, a sill. */
  readonly through?: boolean;
  readonly under?: boolean;
  readonly over?: boolean;
  /** How far its face stands out from its groove more than the others' do, and how far all of it stands out from the wall (less than 0: back from it). */
  readonly proud?: number;
  readonly set?: number;
}

/** The depth of the groove between two blocks, and the mean distance between the points of a sound edge. */
const GROOVE = 0.012;
const STEP = 0.42;
/** How often a corner has lost a flake, and how often a metre of edge has. */
const FLAKED = { corner: 0.24, edge: 0.32 } as const;

/** Along the wall, up, out. */
type P = readonly [u: number, y: number, o: number];
/** A broken end's edges in the top and in the foot of its block, from the face to just before the back. */
interface Broken {
  readonly top: readonly P[];
  readonly foot: readonly P[];
}

export class Masonry {
  private readonly random: () => number;
  private readonly ox: number;
  private readonly oz: number;
  private readonly lean: number;
  /** The points round the face under work: on the face, at the groove's lip and at its floor. */
  private readonly inner: number[] = [];
  private readonly lip: number[] = [];
  private readonly line: number[] = [];

  constructor(private readonly b: MeshBuilder, private readonly frame: WallFrame, seed: number, private readonly step = STEP) {
    this.random = seededRandom(seed);
    this.ox = -frame.uz;
    this.oz = frame.ux;
    this.lean = frame.lean ?? 0;
  }

  /** The point (u, y, o) with the normal (nu, ny, no); `s` and `t` are its uv. */
  private vertex(u: number, y: number, o: number, nu: number, ny: number, no: number, s: number, t: number): number {
    const { frame, ox, oz, lean } = this;
    const out = o - lean * y;
    return this.b.vertex(frame.x + frame.ux * u + ox * out, frame.foot + y, frame.z + frame.uz * u + oz * out, frame.ux * nu + ox * no, ny + lean * no, frame.uz * nu + oz * no, s, t);
  }

  block(spec: Block): void {
    const { random, inner, lip, line } = this;
    const a0 = spec.ends[0], b0 = spec.ends[1], a1 = spec.ends[2] ?? a0, b1 = spec.ends[3] ?? b0;
    const y0 = spec.y[0], y1 = spec.y[1];
    const h = y1 - y0;
    const own = Math.min(0.999, random()) + (spec.kind ?? 0);
    const set = spec.set ?? 0;
    const floor = set - GROOVE;
    const proud = set + (spec.proud ?? 0) + (random() - 0.5) * 0.008;
    const cu = [a0, b0, b1, a1], cy = [y0, y0, y1, y1];
    const wide = (b0 + b1 - a0 - a1) / 2;
    const most = 0.24 * Math.min(h, wide);
    // Out of true by less than 4 mm across a block.
    const tu = ((random() - 0.5) * 0.007) / Math.max(0.4, wide);
    const ty = ((random() - 0.5) * 0.007) / Math.max(0.3, h);
    const mu = (a0 + b0 + a1 + b1) / 4;
    const my = (y0 + y1) / 2;
    inner.length = lip.length = line.length = 0;
    const hub = this.vertex(mu, my, proud, -tu, -ty, 1, 0, own);
    // What each corner has lost: how far along the edge before it, and along the one after it.
    const lost: number[] = [];
    for (let k = 0; k < 4; k += 1) {
      const gone = random() < FLAKED.corner;
      lost.push(gone ? Math.min(most, 0.03 + 0.1 * random() ** 2) : 0, gone ? Math.min(most, 0.03 + 0.1 * random() ** 2) : 0);
    }
    const starts = [0, 0, 0, 0];
    for (let k = 0; k < 4; k += 1) {
      const u = cu[k] ?? 0, y = cy[k] ?? 0, v = cu[(k + 1) & 3] ?? 0, w = cy[(k + 1) & 3] ?? 0, pu = cu[(k + 3) & 3] ?? 0, py = cy[(k + 3) & 3] ?? 0;
      const long = Math.sqrt((v - u) * (v - u) + (w - y) * (w - y));
      const before = Math.sqrt((u - pu) * (u - pu) + (y - py) * (y - py));
      // The ways into the block from this edge and from the one before it.
      const iu = -(w - y) / long, iy = (v - u) / long;
      const ju = -(y - py) / before, jy = (u - pu) / before;
      const point = (t: number, worn: number, beside: number): void => {
        const eu = u + ((v - u) * t) / long, ey = y + ((w - y) * t) / long;
        const fu = eu + iu * worn + ju * beside, fy = ey + iy * worn + jy * beside;
        const fo = proud + tu * (fu - mu) + ty * (fy - my);
        const su = -(iu + (beside > 0 ? ju : 0)) * GROOVE, sy = -(iy + (beside > 0 ? jy : 0)) * GROOVE;
        inner.push(this.vertex(fu, fy, fo, -tu, -ty, 1, 0, own));
        lip.push(this.vertex(fu, fy, fo, su, sy, worn, 1 - worn / 0.02, own));
        line.push(this.vertex(eu, ey, floor, su, sy, worn, 1, own));
      };
      const from = lost[2 * k + 1] ?? 0, there = lost[(2 * k + 2) & 7] ?? 0;
      starts[k] = inner.length;
      point(0, from > 0 ? 0.42 * (lost[2 * k] ?? 0) : 0.0035 + 0.0045 * random(), from > 0 ? 0.42 * from : 0.0035 + 0.0045 * random());
      const to = long - there;
      if (from > 0) point(from, 0.0035 + 0.0045 * random(), 0);
      const count = Math.max(1, Math.round((to - from) / this.step));
      for (let i = 1; i < count; i += 1) {
        const t = from + ((to - from) * (i + (random() - 0.5) * 0.5)) / count;
        if (random() < FLAKED.edge * this.step) {
          const size = 0.02 + 0.05 * random();
          point(t - size * (0.7 + 0.5 * random()), 0.0035 + 0.0045 * random(), 0);
          point(t, Math.min(most, size * (0.35 + 0.4 * random())), 0);
          point(t + size * (0.7 + 0.5 * random()), 0.0035 + 0.0045 * random(), 0);
        } else point(t, 0.0035 + 0.0045 * random(), 0);
      }
      if (there > 0) point(to, 0.0035 + 0.0045 * random(), 0);
    }
    const points = inner.length;
    for (let i = 0; i < points; i += 1) {
      const j = i + 1 === points ? 0 : i + 1;
      this.b.triangle(hub, inner[i] ?? 0, inner[j] ?? 0);
      this.b.quad(line[i] ?? 0, line[j] ?? 0, lip[j] ?? 0, lip[i] ?? 0);
    }
    const d = set - spec.deep;
    if (typeof spec.left === 'number' || typeof spec.right === 'number') this.torn(spec, own, floor, d);
    else {
      // The unseen sides share the groove's corners and four points at the back.
      const front = starts.map((i) => line[i] ?? 0);
      const rear = cu.map((u, k) => this.vertex(u, cy[k] ?? 0, d, 0, 0, -1, 1, own));
      const seen = [spec.under, spec.right !== undefined, spec.over, spec.left !== undefined];
      for (let k = 0; k < 4; k += 1) if (seen[k] !== true) this.b.quad(front[k] ?? 0, rear[k] ?? 0, rear[(k + 1) & 3] ?? 0, front[(k + 1) & 3] ?? 0);
      if (spec.through !== true) this.b.quad(rear[0] ?? 0, rear[3] ?? 0, rear[2] ?? 0, rear[1] ?? 0);
      else this.side([b0, y0, d], [a0, y0, d], [a1, y1, d], [b1, y1, d], 0, -1, own);
      if (spec.under) this.level([[a0, y0, d], [b0, y0, d], [b0, y0, floor], [a0, y0, floor]], -1, own, true);
      if (spec.over) this.level([[b1, y1, d], [a1, y1, d], [a1, y1, floor], [b1, y1, floor]], 1, own, true);
      if (spec.right !== undefined) this.side([b0, y0, floor], [b0, y0, d], [b1, y1, d], [b1, y1, floor], 1, 0, own);
      if (spec.left !== undefined) this.side([a0, y0, d], [a0, y0, floor], [a1, y1, floor], [a1, y1, d], -1, 0, own);
    }
  }

  /** A round beam from `from` to `to` along the wall, its axis at height `y` and `o` out of the wall's face. */
  drum([from, to]: readonly [number, number], y: number, o: number, radius: number, kind = 0): void {
    const own = 0.5 + kind;
    const around = 14;
    const turn = (i: number): readonly [number, number] => [Math.cos((2 * Math.PI * i) / around), Math.sin((2 * Math.PI * i) / around)];
    for (const [u, side] of [[from, -1], [to, 1]] as const) {
      const hub = this.vertex(u, y, o, side, 0, 0, 0, own);
      const ring = Array.from({ length: around }, (_, i) => this.vertex(u, y + radius * turn(i)[0], o + radius * turn(i)[1], side, 0, 0, 0, own));
      ring.forEach((id, i) => {
        const next = ring[(i + 1) % around] ?? 0;
        if (side > 0) this.b.triangle(hub, id, next);
        else this.b.triangle(hub, next, id);
      });
    }
    const line = (u: number): number[] => Array.from({ length: around }, (_, i) => this.vertex(u, y + radius * turn(i)[0], o + radius * turn(i)[1], 0, ...turn(i), 0, own));
    const [near, far] = [line(from), line(to)];
    for (let i = 0; i < around; i += 1) {
      const j = (i + 1) % around;
      this.b.quad(near[i] ?? 0, near[j] ?? 0, far[j] ?? 0, far[i] ?? 0);
    }
  }

  /** What is behind the face of a block with a broken end: the top and the bottom, the ends and the back. */
  private torn(spec: Block, own: number, f: number, d: number): void {
    const [a0, b0, a1 = a0, b1 = b0] = spec.ends;
    const [y0, y1] = spec.y;
    const l = typeof spec.left === 'number' ? spec.left : 0;
    const r = typeof spec.right === 'number' ? spec.right : 0;
    const left = l === 0 ? null : this.broken(-1, [a0, a1], [y0, y1], f, d, l, own);
    const right = r === 0 ? null : this.broken(1, [b0, b1], [y0, y1], f, d, r, own);
    // Both run from the back to the front along the left end, and from the front to the back along the right one.
    this.level([[a1 - l, y1, d], ...back(left?.top ?? [[a1, y1, f]]), ...(right?.top ?? [[b1, y1, f]]), [b1 + r, y1, d]], 1, own, spec.over === true);
    this.level([[b0 + r, y0, d], ...back(right?.foot ?? [[b0, y0, f]]), ...(left?.foot ?? [[a0, y0, f]]), [a0 - l, y0, d]], -1, own, spec.under === true);
    if (right === null) this.side([b0, y0, f], [b0, y0, d], [b1, y1, d], [b1, y1, f], 1, 0, own);
    if (left === null) this.side([a0, y0, d], [a0, y0, f], [a1, y1, f], [a1, y1, d], -1, 0, own);
    this.side([b0 + r, y0, d], [a0 - l, y0, d], [a1 - l, y1, d], [b1 + r, y1, d], 0, -1, own);
  }

  /** A level face, its points counter-clockwise from its front, fanned from its middle. */
  private level(points: readonly P[], up: 1 | -1, own: number, seen: boolean): void {
    const shade = seen ? 0 : 0.6;
    const share = 1 / points.length;
    let u = 0, o = 0;
    const ids = points.map((p) => {
      u += p[0] * share;
      o += p[2] * share;
      return this.vertex(p[0], p[1], p[2], 0, up, 0, shade, own);
    });
    const hub = this.vertex(u, points[0]?.[1] ?? 0, o, 0, up, 0, shade, own);
    ids.forEach((id, i) => { this.b.triangle(hub, id, ids[(i + 1) % ids.length] ?? 0); });
  }

  /** A flat end or back one can see, its four corners counter-clockwise from its front, the joints drawn along its edges. */
  private side(p: P, q: P, s: P, t: P, nu: number, no: number, own: number): void {
    const corners = [p, q, s, t];
    const wide = Math.hypot(q[0] - p[0], q[2] - p[2]);
    const tall = Math.abs(s[1] - q[1]);
    const rim = Math.min(0.012, 0.2 * Math.min(wide, tall));
    const [mu, my, mo] = [(p[0] + q[0] + s[0] + t[0]) / 4, (p[1] + q[1] + s[1] + t[1]) / 4, (p[2] + q[2] + s[2] + t[2]) / 4];
    const [kw, kt] = [1 - (2 * rim) / wide, 1 - (2 * rim) / tall];
    const [o0 = 0, o1 = 0, o2 = 0, o3 = 0] = corners.map((c) => this.vertex(c[0], c[1], c[2], nu, 0, no, 1, own));
    const [i0 = 0, i1 = 0, i2 = 0, i3 = 0] = corners.map((c) => this.vertex(mu + (c[0] - mu) * kw, my + (c[1] - my) * kt, mo + (c[2] - mo) * kw, nu, 0, no, 0, own));
    this.b.quad(i0, i1, i2, i3);
    this.b.quad(o0, o1, i1, i0);
    this.b.quad(o1, o2, i2, i1);
    this.b.quad(o2, o3, i3, i2);
    this.b.quad(o3, o0, i0, i3);
  }

  /** A broken end, from the dressed face's edge back to `reach` farther along: it leaves the face steeply, bulges between its courses and is rough all over. */
  private broken(side: 1 | -1, [u0, u1]: readonly [number, number], [y0, y1]: readonly [number, number], f: number, d: number, reach: number, own: number): Broken {
    const { random } = this;
    const rows = Math.max(2, Math.round((y1 - y0) / 0.1));
    const cols = 6;
    const grid: P[][] = [];
    for (let j = 0; j <= rows; j += 1) {
      const v = j / rows;
      const row: P[] = [];
      for (let i = 0; i <= cols; i += 1) {
        const w = i / cols;
        const ends = i === 0 || i === cols;
        const out = reach * Math.sqrt(w) + (ends ? 0 : 0.055 * (random() - 0.62) + 0.05 * Math.sin(Math.PI * v) - 0.03);
        const up = j === 0 || j === rows || ends ? v : v + ((random() - 0.5) * 0.5) / rows;
        const in_ = ends ? w : w + ((random() - 0.5) * 0.45) / cols;
        row.push([u0 + (u1 - u0) * v + side * out, y0 + (y1 - y0) * up, f + (d - f) * in_]);
      }
      grid.push(row);
    }
    const at = (j: number, i: number): P => grid[Math.max(0, Math.min(rows, j))]?.[Math.max(0, Math.min(cols, i))] ?? [0, 0, 0];
    const ids = grid.map((row, j) => row.map((p, i) => {
      const e = at(j, i + 1), w = at(j, i - 1), up = at(j + 1, i), down = at(j - 1, i);
      const ax = e[0] - w[0], ay = e[1] - w[1], az = e[2] - w[2];
      const bx = up[0] - down[0], by = up[1] - down[1], bz = up[2] - down[2];
      return this.vertex(p[0], p[1], p[2], side * (ay * bz - az * by), side * (az * bx - ax * bz), side * (ax * by - ay * bx), 2, own);
    }));
    for (let j = 0; j < rows; j += 1) {
      const lo = ids[j] ?? [], hi = ids[j + 1] ?? [];
      for (let i = 0; i < cols; i += 1) {
        const p = lo[i] ?? 0, q = lo[i + 1] ?? 0, s = hi[i + 1] ?? 0, t = hi[i] ?? 0;
        if (side > 0) this.b.quad(p, q, s, t);
        else this.b.quad(q, p, t, s);
      }
    }
    return { top: grid[rows]?.slice(0, cols) ?? [], foot: grid[0]?.slice(0, cols) ?? [] };
  }
}

const back = (points: readonly P[]): P[] => [...points].reverse();
