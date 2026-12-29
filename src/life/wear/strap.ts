/** What is strapped over clothes: a line pulled tight over a garment, a band laid along it, and the padded shapes that hang from it. */
import type { V3 } from '../rig/skeleton.js';
import type { Hold } from '../rig/weights.js';
import type { Hit } from '../body/tube.js';
import { addGrid } from '../draw/mesh.js';
import type { MeshBuilder } from '../draw/mesh.js';
import type { Solid } from './cloth.js';
import { ribbon, unit } from './trim.js';

export const add = (a: V3, b: V3, s = 1): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const mix = (a: V3, b: V3, t: number): V3 => add(a, sub(b, a), t);
const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** How near a point of cloth has to be to be felt. */
const FEEL = 0.036;

/** A settled garment as something solid: the planes of the points nearby, the nearest weighing most. */
export class Over implements Solid {
  private readonly cells = new Map<number, number[]>();
  /** For each cell asked about, the points in it and in the 26 round it: a strap that is being pulled tight asks at the same places again and again. */
  private readonly round = new Map<number, Int32Array>();

  constructor(private readonly x: Float64Array, private readonly n: Float64Array, points: Iterable<number>) {
    for (const i of new Set(points)) {
      const k = this.cell(x[i * 3] ?? 0, x[i * 3 + 1] ?? 0, x[i * 3 + 2] ?? 0), list = this.cells.get(k);
      if (list === undefined) this.cells.set(k, [i]);
      else list.push(i);
    }
  }

  private cell(x: number, y: number, z: number): number {
    return (Math.floor(x / FEEL) + 64) * 65536 + (Math.floor(y / FEEL) + 8) * 256 + Math.floor(z / FEEL) + 64;
  }

  private near(px: number, py: number, pz: number): Int32Array {
    const k = this.cell(px, py, pz), had = this.round.get(k);
    if (had !== undefined) return had;
    const list: number[] = [];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const i of this.cells.get(k + a * 65536 + b * 256 + c) ?? []) list.push(i * 3);
    const all = Int32Array.from(list);
    this.round.set(k, all);
    return all;
  }

  hit(px: number, py: number, pz: number, into: Hit): Hit {
    const { x, n } = this, list = this.near(px, py, pz);
    let all = 0, d = 0, nx = 0, ny = 0, nz = 0;
    for (let q = 0; q < list.length; q++) {
      const i = list[q] ?? 0, dx = px - (x[i] ?? 0), dy = py - (x[i + 1] ?? 0), dz = pz - (x[i + 2] ?? 0), near = 1 - (dx * dx + dy * dy + dz * dz) / (FEEL * FEEL);
      if (near <= 0) continue;
      const w = near * near * near, fx = n[i] ?? 0, fy = n[i + 1] ?? 0, fz = n[i + 2] ?? 0;
      all += w;
      d += w * (dx * fx + dy * fy + dz * fz);
      nx += w * fx;
      ny += w * fy;
      nz += w * fz;
    }
    if (all < 1e-6) {
      into.d = 1;
      return into;
    }
    const l = Math.hypot(nx, ny, nz) + 1e-12;
    into.d = d / all;
    into.nx = nx / l;
    into.ny = ny / l;
    into.nz = nz / l;
    return into;
  }
}

/** Several solids as one: the nearest counts. */
export const any = (solids: readonly Solid[]): Solid => {
  const h: Hit = { d: 0, nx: 0, ny: 0, nz: 0 };
  return {
    hit(x, y, z, into) {
      into.d = 1;
      for (const s of solids) {
        s.hit(x, y, z, h);
        if (h.d >= into.d) continue;
        into.d = h.d;
        into.nx = h.nx;
        into.ny = h.ny;
        into.nz = h.nz;
      }
      return into;
    },
  };
};

const hit: Hit = { d: 0, nx: 0, ny: 0, nz: 0 };
const clear = (p: V3, solid: Solid, gap: number): V3 => {
  solid.hit(p[0], p[1], p[2], hit);
  return hit.d < gap ? add(p, [hit.nx, hit.ny, hit.nz], gap - hit.d) : p;
};

/** One place a line goes through; `pin` holds it there. */
export interface Stop {
  readonly p: V3;
  readonly pin?: boolean;
}

/** Pulls a line tight over a solid, `gap` metres off it, and returns `count` places along it, evenly spaced between pins. */
export function pull(stops: readonly Stop[], solid: Solid, gap: number, count: number, closed = false): V3[] {
  let line = stops.map((s) => ({ p: s.p, pin: s.pin === true || (!closed && (s === stops[0] || s === stops[stops.length - 1])) }));
  for (const n of [Math.ceil(count / 4), Math.ceil(count / 2), count]) {
    line = spread(line, n, closed);
    for (let round = 0; round < 160; round++) {
      const old = line.map((q) => q.p);
      line = line.map((q, i) => {
        const a = old[closed ? (i + n - 1) % n : i - 1], b = old[closed ? (i + 1) % n : i + 1];
        return q.pin || a === undefined || b === undefined ? q : { p: clear(mix(q.p, mix(a, b, 0.5), 0.7), solid, gap), pin: false };
      });
    }
  }
  return line.map((q) => q.p);
}

interface Node {
  readonly p: V3;
  readonly pin: boolean;
}

/** The same line with `count` places on it; pinned ones stay. */
function spread(line: readonly Node[], count: number, closed: boolean): Node[] {
  const all = closed && line[0] !== undefined ? [...line, line[0]] : line;
  const at = [0];
  for (let i = 1; i < all.length; i++) at.push((at[i - 1] ?? 0) + far(all[i - 1]?.p ?? [0, 0, 0], all[i]?.p ?? [0, 0, 0]));
  const total = at[at.length - 1] ?? 1, last = closed ? count : count - 1, out: Node[] = [];
  let k = 0;
  for (let i = 0; i < count; i++) {
    const s = (total * i) / last;
    while (k < all.length - 2 && (at[k + 1] ?? 0) < s) k++;
    const a = all[k], b = all[k + 1];
    if (a === undefined || b === undefined) break;
    out.push({ p: mix(a.p, b.p, Math.min(1, (s - (at[k] ?? 0)) / Math.max(1e-9, (at[k + 1] ?? 0) - (at[k] ?? 0)))), pin: false });
  }
  // The nearest place takes each pin.
  all.forEach((q, i) => {
    if (!q.pin || (closed && i === all.length - 1)) return;
    const j = Math.round(((at[i] ?? 0) / total) * last);
    out[closed ? j % count : Math.min(count - 1, j)] = q;
  });
  return out;
}

export interface Band {
  /** Extra room over trim sewn onto the settled cloth, in metres along X. */
  readonly across?: (p: V3) => number;
  /** Half the width and the thickness, metres, by the share of the way along. */
  readonly half: (t: number, p: V3) => number;
  readonly thick: (t: number) => number;
  readonly slot: number;
  readonly second?: boolean;
  readonly hold: (p: V3, t: number) => Hold;
  /** Direction the tape faces when it is held clear of the cloth. */
  readonly facing?: (p: V3, up: V3) => V3;
}

/** Lays a flat band along a line. Where it touches the solid, its edges lie on it too. */
export function band(out: MeshBuilder, line: readonly V3[], solid: Solid, o: Band, every: number, closed = false): void {
  const n = line.length, at = (i: number): V3 => line[closed ? (i + n) % n : Math.min(n - 1, Math.max(0, i))] ?? [0, 0, 0];
  let up: V3 = [0, 0, 0];
  const ups = line.map((p, i) => {
    solid.hit(p[0], p[1], p[2], hit);
    // Off the cloth the band goes on facing the way it did.
    if (hit.d < 0.02) up = [hit.nx, hit.ny, hit.nz];
    else if (i === 0) up = unit([p[0], 0, p[2]]);
    return o.facing?.(p, up) ?? up;
  });
  const smooth = ups.map((_, i) => unit([-2, -1, 0, 1, 2].reduce<V3>((sum, k) => add(sum, ups[closed ? (i + k + n) % n : Math.min(n - 1, Math.max(0, i + k))] ?? [0, 0, 0]), [0, 0, 0])));
  const rows: V3[][] = [[], [], [], [], []];
  line.forEach((p, i) => {
    const t = i / (closed ? n : n - 1), way = unit(sub(at(i + 1), at(i - 1))), f = smooth[i] ?? [0, 1, 0], side = unit(cross(f, way)), face = unit(cross(way, side)), half = o.half(t, p), thick = o.thick(t);
    solid.hit(p[0], p[1], p[2], hit);
    const lies = hit.d < 0.008, across = o.across?.(p) ?? 0;
    [-1, -0.86, 0, 0.86, 1].forEach((u, r) => {
      let q = add(p, side, u * half);
      if (lies) {
        solid.hit(q[0], q[1], q[2], hit);
        if (Math.abs(hit.d) < 0.02) q = add(q, [hit.nx, hit.ny, hit.nz], 0.0015 - hit.d);
      }
      if (across !== 0) q = [q[0] + across, q[1], q[2]];
      rows[r]?.push(add(q, face, r === 0 || r === 4 ? 0 : thick * (r === 2 ? 1.12 : 1)));
    });
  });
  const holds = line.map((p, i) => o.hold(p, i / (closed ? n : n - 1)));
  ribbon(out, rows, closed, true, {
    slot: o.slot, sheet: 0, second: o.second ?? false, hold: (_r, j) => holds[(j + n) % n] ?? holds[0] ?? { bone: [0, 0, 0, 0], share: [1, 0, 0, 0] },
    shade: (r) => (r === 0 || r === 4 ? 0.55 : 1),
  }, every === 4 ? 2 : 1);
}

export interface Pillow {
  readonly c: V3;
  /** Across, up and outward, and half the size along each. */
  readonly axes: readonly [V3, V3, V3];
  readonly r: V3;
  /** Squareness of its outline seen from the front and from above: 2 is round, 6 a box with soft edges. */
  readonly square: readonly [number, number];
  /** Share by which it is fuller at the bottom than at the top. */
  readonly sag?: number;
  readonly slot: number;
  readonly second?: boolean;
  readonly hold: Hold;
  readonly rows?: number;
  readonly cols?: number;
  readonly shade?: (up: number, out: number) => number;
}

/** A stuffed shape: a box with rounded edges, or a ball. */
export function pillow(out: MeshBuilder, o: Pillow, every: number): void {
  const rows = o.rows ?? 12, cols = o.cols ?? 24, e1 = 2 / o.square[0], e2 = 2 / o.square[1], [ax, ay, az] = o.axes, sag = o.sag ?? 0;
  const pow = (v: number, e: number): number => Math.sign(v) * Math.abs(v) ** e;
  const angles = (i: number, j: number): readonly [number, number, number, number] => {
    const a = (i / rows) * Math.PI, b = (j / cols) * 2 * Math.PI;
    return [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b)];
  };
  addGrid(out, {
    rows: rows + 1, cols, closed: true, flip: dot(cross(ax, ay), az) < 0, slot: o.slot, sheet: 0, second: o.second ?? false,
    position: (i, j) => {
      const [s, c, sb, cb] = angles(i, j), k = pow(s, e1), h = pow(c, e1), full = 1 - sag * h;
      return add(add(add(o.c, ax, o.r[0] * k * pow(sb, e2) * (1 + (full - 1) * 0.4)), ay, o.r[1] * h), az, o.r[2] * k * pow(cb, e2) * full);
    },
    normal: (i, j) => {
      const [s, c, sb, cb] = angles(i, j), k = pow(s, 2 - e1);
      return unit(add(add(add([0, 0, 0], ax, (k * pow(sb, 2 - e2)) / o.r[0]), ay, pow(c, 2 - e1) / o.r[1]), az, (k * pow(cb, 2 - e2)) / o.r[2]));
    },
    hold: () => o.hold,
    shade: (i, j) => {
      const [s, c, , cb] = angles(i, j);
      return o.shade?.(pow(c, e1), pow(s, e1) * pow(cb, e2)) ?? 1;
    },
  }, every);
}

/** The place on a pillow's front, its third axis' side, at shares `u` and `v` of its first two half sizes: for what is printed or sewn on it. */
export function onPillow(o: Pillow, u: number, v: number, proud: number): V3 {
  const e1 = 2 / o.square[0], e2 = 2 / o.square[1], full = 1 - (o.sag ?? 0) * v;
  const k = Math.sqrt(1 - Math.min(1, Math.abs(v) ** (2 / e1))) ** e1, sb = Math.min(1, Math.abs(u) / (k * (1 + (full - 1) * 0.4) + 1e-9)) ** (1 / e2);
  return add(add(add(o.c, o.axes[0], o.r[0] * u), o.axes[1], o.r[1] * v), o.axes[2], o.r[2] * k * Math.sqrt(1 - sb * sb) ** e2 * full + proud);
}

/** A straight rod or drum from `a` to `b`, open at its ends unless `shut`. */
export function rod(out: MeshBuilder, a: V3, b: V3, ra: number, rb: number, cols: number, o: { slot: number; second?: boolean; hold: Hold; shut?: boolean; shade?: number }): void {
  const way = unit(sub(b, a)), u = unit(cross(Math.abs(way[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], way)), v = cross(way, u);
  const ring = (c: V3, r: number): V3[] => Array.from({ length: cols }, (_, j) => add(add(c, u, r * Math.cos((j / cols) * 2 * Math.PI)), v, r * Math.sin((j / cols) * 2 * Math.PI)));
  const side = [ring(a, ra), ring(b, rb)], how = { slot: o.slot, sheet: 0, second: o.second ?? false, hold: () => o.hold, shade: () => o.shade ?? 1 };
  ribbon(out, side, true, true, how, 1);
  if (o.shut !== true) return;
  for (const [c, r, f] of [[a, ra, false], [b, rb, true]] as const) ribbon(out, [ring(c, r), ring(c, r * 0.02)], true, f, how, 1);
}
