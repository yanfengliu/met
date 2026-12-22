/** Closed sculptural forms. Artists' dimensions are in mm, +Z faces the viewer. A ring starts
 * at the front and turns towards +X. The lower and upper fans share their rims exactly with
 * the profile. See docs/research/court-sculpture.md for the source of each set of sections. */
import type { Out } from './out.js';
import type { Built, Palette } from './out.js';
import { add, basisFrom, between, clamp, cross, dist, dot, I3, lerp, mad, mix, mm, mul, norm, rot, rotX, rotY, rotZ, sub, Y, Z } from './vec.js';
import type { M3, V3 } from './vec.js';

export const centre: V3 = [0, 0, 0];
export const turn = (yaw = 0, pitch = 0, roll = 0): M3 => mm(rotZ(roll), mm(rotY(yaw), rotX(pitch)));
export const TAU = 2 * Math.PI;
export const bell = (x: number): number => Math.exp(-x * x);
export const spot = (x: number, y: number): number => Math.exp(-x * x - y * y);
export const spow = (v: number, power: number): number => Math.abs(v) < 1e-12 ? 0 : Math.sign(v) * Math.pow(Math.abs(v), power);

/** A cubic through tabulated samples. Limit each slope to keep the curve monotone between
 * stations. In particular a row of a tapered hem can never slip behind its neighbour. */
export function curve(rows: readonly (readonly number[])[], u: number, column: number): number {
  const last = rows.length - 1;
  const i = Math.min(last - 1, Math.max(0, Math.floor(u)));
  const t = clamp(u - i, 0, 1);
  const b = rows[i]?.[column] ?? 0, c = rows[i + 1]?.[column] ?? b;
  const a = rows[i - 1]?.[column] ?? (2 * b - c), d = rows[i + 2]?.[column] ?? (2 * c - b);
  const tangent = (x: number, y: number): number => x * y <= 0 ? 0 : (2 * x * y) / (x + y);
  return b + t * t * (3 - 2 * t) * (c - b) + t * (1 - t) * ((1 - t) * tangent(b - a, c - b) - t * tangent(c - b, d - c));
}

/** (x,y,z, half width, half depth). */
export type Ring = readonly [number, number, number, number, number];
/** (x,y,z, radius), along a curving ridge or a fold. */
export type Node = readonly [number, number, number, number];
export type Warp = (p: V3, angle: number, t: number) => V3;
type Shade = (angle: number, t: number) => number;
type Pair = readonly [number, number];
type Position = (a: number, t: number) => V3;
const identity: Warp = p => p;
const tau = (i: number, n: number): number => i * TAU / n;

export function cap(out: Out, first: number, count: number, end: boolean, mid?: V3): void {
  const at = (i: number): V3 => [out.pos[i * 3] ?? 0, out.pos[i * 3 + 1] ?? 0, out.pos[i * 3 + 2] ?? 0];
  const points = Array.from({ length: count }, (_, i) => at(first + i));
  const c = mid ?? mul(points.reduce(add, centre), 1 / count);
  let normal: V3 = centre;
  for (let i = 0; i < count; i++) {
    normal = add(normal, cross(sub(points[i] ?? c, c), sub(points[(i + 1) % count] ?? c, c)));
  }
  if (!end) normal = mul(normal, -1);
  const k = out.vertex(...c, ...normal);
  for (const [j, p] of points.entries()) out.vertex(...p, ...normal, out.shade[first + j]);
  for (let i = 0; i < count; i++) {
    const u = k + 1 + i, v = k + 1 + (i + 1) % count;
    if (!end) out.tri(k, v, u);
    else out.tri(k, u, v);
  }
}

/** One closed grid with two caps. The caller controls the shape and, optionally, the
 * centres of the end faces for a strongly asymmetric or deeply fluted cross section. */
export function shell(out: Out, sides: number, steps: number, sample: Position, shade?: Shade, caps?: readonly [V3, V3]): void {
  const first = out.grid(sides, steps + 1, (i, j) => sample(tau(i, sides), j / steps), {
    wrap: true,
    ...(shade ? { shade: (i: number, j: number) => shade(tau(i, sides), j / steps) } : {}),
  });
  cap(out, first, sides, false, caps?.[0]);
  cap(out, first + steps * sides, sides, true, caps?.[1]);
}

/** Place one part drawn in its own frame. */
export function place(out: Out, p: V3, basis: M3, scale: number, build: () => void): void {
  const k = out.vertexCount;
  build();
  if (scale !== 1) for (let i = k * 3; i < out.pos.length; i++) out.pos[i] = (out.pos[i] ?? 0) * scale;
  out.transform(k, basis, p);
}

/** Sections in rising order, in a frame that can be rotated after modelling. */
export function loft(out: Out, rings: readonly Ring[], sides: Pair, warp: Warp = identity, shade?: Shade, samples = 3): void {
  const n = out.far ? sides[0] : sides[1], m = (rings.length - 1) * (out.far ? 1 : samples);
  const rows = Array.from({ length: m + 1 }, (_, j) => {
    const u = (rings.length - 1) * j / m;
    const v = (c: number): number => curve(rings, u, c);
    return [v(0), v(1), v(2), v(3), v(4)] as const;
  });
  shell(out, n, m, (a, t) => {
    const [x, y, z, w, d] = rows[Math.round(t * m)] ?? [0, 0, 0, 0, 0];
    return warp([x + w * Math.sin(a), y, z + d * Math.cos(a)], a, t);
  }, shade);
}

/** Ellipsoids have small flat faces at the poles to avoid a seam of vanishing triangles. */
export function oval(out: Out, c: V3, r: V3, basis = I3, sides: Pair = [8, 16], warp: Warp = identity): void {
  const n = out.far ? sides[0] : sides[1];
  const steps = Math.max(3, Math.round(n / 2));
  shell(out, n, steps, (a, t) => {
    const v = (t - .5) * (Math.PI - .75 / steps), k = Math.cos(v);
    return add(c, rot(basis, warp([r[0] * Math.sin(a) * k, r[1] * Math.sin(v), r[2] * Math.cos(a) * k], a, t)));
  });
}

/** Centripetal Catmull-Rom points and radii. Adjacent stations at different distances turn
 * smoothly at the joint, even along the small ridges that run across the headdress. */
function line(path: readonly Node[], steps: number): Node[] {
  const points: V3[] = path.map(([x, y, z]) => [x, y, z]);
  const at = (i: number): V3 => points[clamp(i, 0, points.length - 1)] ?? centre;
  const tangent = (i: number): V3 => {
    const prev = at(i - 1), mid = at(i), next = at(i + 1);
    const l = Math.sqrt(dist(mid, prev)), h = Math.sqrt(dist(mid, next));
    if (l < 1e-5) return mul(sub(next, mid), 1 / Math.max(1e-5, h));
    if (h < 1e-5) return mul(sub(mid, prev), 1 / l);
    return lerp(mul(sub(mid, prev), 1 / l), mul(sub(next, mid), 1 / h), l / (l + h));
  };
  const slopes = points.map((_, i) => tangent(i));
  return Array.from({ length: steps + 1 }, (_, j) => {
    const u = j * (points.length - 1) / steps, i = Math.min(points.length - 2, Math.floor(u)), t = u - i;
    const b = at(i), c = at(i + 1);
    const p = mad(lerp(b, c, t * t * (3 - 2 * t)), sub(mul(slopes[i] ?? centre, 1 - t), mul(slopes[i + 1] ?? centre, t)), t * (1 - t) * Math.sqrt(dist(b, c)));
    return [p[0], p[1], p[2], curve(path, u, 3)];
  });
}

export interface Sweep {
  readonly sides?: Pair;
  readonly steps?: number;
  /** The cross section's depth relative to its width. */
  readonly depth?: number;
  /** At the first point, this is the direction of depth. Subsequent rings parallel transport it. */
  readonly front?: V3;
  readonly warp?: Warp;
  readonly shade?: Shade;
}

/** A closed taper following a curved path. Limit local curvature inside a tight turn by
 * blending the frame towards its neighbours before sweeping the cross section. */
export function sweep(out: Out, path: readonly Node[], options: Sweep = {}): void {
  const { sides = [6, 10], front = Z, depth = 1, warp = identity, shade } = options;
  const steps = (path.length - 1) * (out.far ? 1 : options.steps ?? 3);
  const pathNodes = out.far ? path : line(path, steps);
  const centres: V3[] = pathNodes.map(([x, y, z]) => [x, y, z]);
  const at = (i: number): V3 => centres[clamp(i, 0, steps)] ?? centre;
  const directions = centres.slice(1).map((p, i) => norm(sub(p, at(i))));
  const diagonal = norm(sub(at(steps), at(0)));
  const axes = centres.map((_, i) => norm(add(directions[i - 1] ?? directions[0] ?? Y, directions[i] ?? directions[steps - 1] ?? Y)));
  const radius = (i: number): number => pathNodes[i]?.[3] ?? 0;
  // Broad features like a thigh can turn by more than their width allows. In these cases
  // cut the rings more obliquely. A fine strand almost always keeps the original tangent.
  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    for (let j = 0; j < steps; j++) {
      const a = axes[j] ?? Y, b = axes[j + 1] ?? Y, d = directions[j] ?? Y;
      const room = .86 * dist(at(j), at(j + 1)) * Math.max(.3, Math.min(dot(d, a), dot(d, b)));
      const turn = dist(a, b) * Math.max(radius(j), radius(j + 1)) * Math.max(1, depth);
      if (turn <= room) continue;
      const ratio = .5 - .38 * room / turn;
      axes[j] = norm(lerp(a, b, ratio));
      axes[j + 1] = norm(lerp(b, a, ratio));
      changed = true;
    }
    if (!changed) break;
  }
  let axis = axes[0] ?? diagonal, face = basisFrom(axis, front)[2];
  const frames = axes.map(u => {
    face = norm(rot(between(axis, u), face));
    axis = u;
    return [cross(axis, face), face] as const;
  });
  shell(out, out.far ? sides[0] : sides[1], steps, (a, t) => {
    const k = Math.round(t * steps);
    const [w, f] = frames[k] ?? [Y, Z], r = radius(k);
    return warp(mad(mad(at(k), w, r * Math.sin(a)), f, r * depth * Math.cos(a)), a, t);
  }, shade, [at(0), at(steps)]);
}

/** A disc with a bevelled rim, or a cut rectangular base with worn arrises. */
export function plinth(out: Out, w: number, d: number, h: number, bevel: number, power = 1, n = 40): void {
  const a = Math.min(h * .28, bevel);
  loft(out, [[0, 0, 0, w - a, d - a], [0, a, 0, w, d], [0, h - a, 0, w, d], [0, h, 0, w - a, d - a]], [n, n * 2],
    ([x, y, z], angle) => {
      const k = mix(1, 1 - a / w, Math.max(0, 1 - Math.min(y, h - y) / a));
      return power === 1 ? [x, y, z] : [w * k * spow(Math.sin(angle), power), y, d * k * spow(Math.cos(angle), power)];
    }, undefined, 1);
}

/** Convert from the artist's millimetres to the worker's metres. */
export function finish(out: Out, palette: Palette): Built {
  for (let i = 0; i < out.pos.length; i++) out.pos[i] = (out.pos[i] ?? 0) / 1000;
  return out.finish(palette);
}
