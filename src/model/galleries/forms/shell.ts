/**
 * The skin of a solid field (../../collection/sculpture/field.ts) read by rays from a line through its middle, so that a torso, a limb or a cloth gets just the
 * rows and columns it needs. Flesh is read from within, to the first way out; cloth from without, and then hangs from what holds it out, bridges the hollows
 * and folds. Rays are few and dear; the finished surface lies on a smooth curve through them, and its rows may run along the folds. Worker-safe.
 */
import type { Field } from '../../collection/sculpture/field.js';
import { basisFrom, clamp, norm } from '../../collection/sculpture/vec.js';
import type { M3, V3 } from '../../collection/sculpture/vec.js';
import type { Cast, Paint } from './cast.js';

/** One ring's place on the line: its middle, and its axes: x to the figure's left, y along the line, z to the front. */
export interface Ring {
  readonly o: V3;
  readonly m: M3;
  /** Its rays rise along the line by this angle, radians: rings about one point make a cap. */
  readonly e?: number;
}

/** A line through `points`, smooth, its rings' fronts as near `front` as they can lie. */
export function spine(points: readonly V3[], front: V3 = [0, 0, 1]): (t: number) => Ring {
  const last = points.length - 1;
  const at = (t: number): V3 => {
    const x = clamp(t, 0, 1) * last, n = Math.min(last - 1, Math.floor(x)), f = x - n;
    const [p, a, b, q] = [points[Math.max(0, n - 1)], points[n], points[n + 1], points[Math.min(last, n + 2)]] as [V3, V3, V3, V3];
    const on = (k: 0 | 1 | 2): number => { const u = a[k], v = b[k], m0 = (v - p[k]) / 2, m1 = (q[k] - u) / 2; return u + f * (m0 + f * (3 * (v - u) - 2 * m0 - m1 + f * (2 * (u - v) + m0 + m1))); };
    return [on(0), on(1), on(2)];
  };
  return (t) => {
    const o = at(t), a = at(t - 0.04), b = at(t + 0.04);
    return { o, m: basisFrom(norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), front) };
  };
}

/** A line through places that each say where their front is. */
export function path(places: readonly (readonly [o: V3, front: V3])[]): (t: number) => Ring {
  const line = spine(places.map(([o]) => o)), fronts = spine(places.map(([, f]) => f)), last = Math.max(1, places.length - 1);
  return (t) => {
    const { o } = line(t), a = line(t - 0.3 / last).o, b = line(t + 0.3 / last).o;
    return { o, m: basisFrom(norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), norm(fronts(t).o)) };
  };
}

export interface ShellOptions {
  readonly rows: number;
  readonly cols: number;
  /** Rays up the line and round it; about half the rows and columns unless given. */
  readonly rays?: readonly [number, number];
  /** From where to where round the line, degrees: 0 the front, 90 the figure's left. */
  readonly from?: number;
  readonly to?: number;
  /** How far from the line the surface may lie, metres. */
  readonly out: number;
  /** Cloth: rays from without, `grow` over the skin. */
  readonly cloth?: { readonly grow: number; /** How fast it may fall in under what holds it out, metres a metre. */ readonly cling?: number | ((t: number) => number); /** How taut it spans hollows, 0 to 1. */ readonly taut?: number };
  /** From which to which share of the line the surface runs at an angle: a slanting edge. */
  readonly span?: (a: number) => readonly [number, number];
  /** Moves a row along the line at an angle, a share of it: rows that droop or slant as the folds do. */
  readonly warp?: (t: number, a: number) => number;
  /** Metres outward, at a place's share of the rows, its angle in radians and its point: folds, muscles. */
  readonly fold?: (t: number, a: number, r: number, p: V3) => number;
  readonly shade?: (t: number, a: number) => number;
  /** Metres its end dips under the skin beside it, by the share of the rows; its light stays, so that no seam is seen where the two cross. */
  readonly sink?: (t: number, p: V3) => number;
  /** A field whose slope lights the skin instead of its own, as far as `by` says at a share of the rows and a place: two skins that cross are lit alike there. */
  readonly lit?: { readonly field: Field; readonly by: (t: number, p: V3) => number };
  /** Turns the last row in, as a hem that has a thickness, metres. */
  readonly hem?: number;
  /** Turns the sides of an open cloth in, metres. */
  readonly lip?: number;
  /** Closes the first and the last ring to a point this far along the line, metres. */
  readonly capped?: readonly [number | null, number | null];
  readonly paint?: Paint;
  /** The height it is pressed flat at from below: the belly of what lies on the ground. */
  readonly ground?: number;
}

/** Rings a line is laid out in before anything is read along it. */
const LAID = 48;

/** The surface round a line. Rows run along the line; its first ring is the first row. Gives back where the surface lies at a share of the rows and an angle. */
export function shell(cast: Cast, field: Field, ring: (t: number) => Ring, o: ShellOptions): (t: number, a: number) => V3 {
  const { rows, cols, out, span, warp, fold, cloth } = o, a0 = ((o.from ?? -180) * Math.PI) / 180, a1 = ((o.to ?? 180) * Math.PI) / 180, whole = a1 - a0 > 6.28, da = a1 - a0;
  const [R, C] = o.rays ?? [Math.max(5, Math.min(18, Math.round(rows * 0.55))), Math.max(8, Math.min(24, Math.round(cols * 0.6)))], nc = whole ? C : C + 1;
  // The line's rings, thirteen numbers each: middle, three axes, and the rays' rise.
  const laid = new Float64Array((LAID + 1) * 13), now = new Float64Array(13);
  for (let i = 0; i <= LAID; i += 1) { const { o: c, m, e = 0 } = ring(i / LAID); laid.set([...c, ...m[0], ...m[1], ...m[2], e], i * 13); }
  const along = (t: number, a: number): void => {
    let u = warp ? clamp(t + warp(t, a), 0, 1) : t;
    if (span) { const [lo, hi] = span(a); u = lo + (hi - lo) * u; }
    const x = clamp(u, 0, 1) * LAID, n = Math.min(LAID - 1, Math.floor(x)), f = x - n, p = n * 13;
    for (let k = 0; k < 13; k += 1) now[k] = (laid[p + k] ?? 0) + ((laid[p + 13 + k] ?? 0) - (laid[p + k] ?? 0)) * f;
  };
  /** The way of the ray at an angle in the ring at hand. */
  const way = new Float64Array(3);
  const aim = (a: number): void => {
    const e = now[12] ?? 0, ce = Math.cos(e), se = Math.sin(e), s = Math.sin(a) * ce, k = Math.cos(a) * ce;
    for (let i = 0; i < 3; i += 1) way[i] = (now[3 + i] ?? 0) * s + (now[6 + i] ?? 0) * se + (now[9 + i] ?? 0) * k;
  };
  const list = new Int32Array(field.count), all = field.all(), radius = new Float64Array((R + 1) * nc), sheared = span !== undefined || warp !== undefined;
  for (let i = 0; i <= R; i += 1) {
    along(i / R, 0);
    const n = sheared ? 0 : field.cull(now[0] ?? 0, now[1] ?? 0, now[2] ?? 0, out * 1.05 + (cloth?.grow ?? 0), list), use = n > 0 ? list : all, many = n > 0 ? n : field.count;
    for (let j = 0; j < nc; j += 1) {
      const a = a0 + (da * j) / C;
      along(i / R, a);
      aim(a);
      const [x = 0, y = 0, z = 0] = now, [dx = 0, dy = 0, dz = 0] = way;
      let r = cloth ? out : 0.006;
      for (let q = 0; q < 13; q += 1) {
        const d = field.evalList(use, many, x + dx * r, y + dy * r, z + dz * r);
        if (cloth) {
          if (d - cloth.grow < 0.0015) break;
          r -= (d - cloth.grow) * 0.95;
          if (r <= 0.004) { r = 0.004; break; }
        } else {
          if (d > -0.001) break;
          r += 0.0004 - d * 0.92;
          if (r >= out) { r = out; break; }
        }
      }
      radius[i * nc + j] = r;
    }
  }
  if (cloth) hang(radius, R, C, nc, whole, da / C, ring, cloth.cling ?? 1, cloth.taut ?? 0.7);
  const get = (i: number, j: number): number => radius[Math.min(R, Math.max(0, i)) * nc + (whole ? (j + 2 * C) % C : Math.min(C, Math.max(0, j)))] ?? 0;
  const cubic = (p: number, a: number, b: number, q: number, f: number): number => a + 0.5 * f * (b - p + f * (2 * p - 5 * a + 4 * b - q + f * (3 * (a - b) + q - p)));
  const across = (i: number, j: number, f: number): number => cubic(get(i, j - 1), get(i, j), get(i, j + 1), get(i, j + 2), f);
  /** Leaves the ring and the ray at hand, for a cap. */
  const place = (t: number, a: number): V3 => {
    const x = t * R, i = Math.min(R - 1, Math.floor(x)), y = ((a - a0) / da) * C, j = Math.floor(y), f = x - i, g = y - j;
    let r = cubic(across(i - 1, j, g), across(i, j, g), across(i + 1, j, g), across(i + 2, j, g), f);
    along(t, a);
    aim(a);
    const [x0 = 0, y0 = 0, z0 = 0] = now, [dx = 0, dy = 0, dz = 0] = way;
    if (fold) r += fold(t, a, r, [x0 + dx * r, y0 + dy * r, z0 + dz * r]);
    if (!whole && o.lip !== undefined) r -= o.lip * (Math.max(0, 1 - ((a - a0) / da) * (cols - 1)) + Math.max(0, 1 - ((a1 - a) / da) * (cols - 1)));
    r = Math.max(0.001, r);
    return [x0 + dx * r, y0 + dy * r, z0 + dz * r];
  };
  const caps = o.capped ?? [null, null], hem = o.hem ?? 0, before = caps[0] === null ? 0 : 1, after = caps[1] !== null || hem > 0 ? 1 : 0, high = rows + before + after;
  const share = (i: number): number => clamp((i - before) / (rows - 1), 0, 1), angle = (j: number): number => a0 + (da * j) / (whole ? cols : cols - 1);
  // A cap closes in one point: as far along the line as its ring reaches on the whole.
  const reachOf = (t: number): number => { let sum = 0; for (let j = 0; j < cols; j += 1) { const p = place(t, angle(j)); sum += Math.hypot(p[0] - (now[0] ?? 0), p[1] - (now[1] ?? 0), p[2] - (now[2] ?? 0)) * Math.sin(now[12] ?? 0); } return sum / cols; };
  const ends = [caps[0] === null ? 0 : reachOf(0), caps[1] === null ? 0 : reachOf(1)] as const;
  const low = o.ground, rest = (p: V3): V3 => (low === undefined || p[1] >= low ? p : [p[0], low, p[2]]);
  const make = (): void => {
    cast.lattice(high, cols, (i, j) => {
      const t = share(i), a = angle(j), p = place(t, a), end = i < before ? before - i : i - (before + rows - 1);
      if (end <= 0) return rest(p);
      // Past the first or the last ring: a hem turned in, or a cap drawn to the line.
      const first = i < before, cap = first ? caps[0] : caps[1], k = cap === null ? 1 - Math.min(0.9, hem / 0.12) : 0, on = (first ? -(caps[0] ?? 0) : (caps[1] ?? 0)) * end, w = end * (1 - k), [x = 0, y = 0, z = 0] = now;
      const far = ends[first ? 0 : 1] + on, [ux, uy, uz] = [now[6] ?? 0, now[7] ?? 0, now[8] ?? 0];
      return rest([p[0] + (x + ux * far - p[0]) * w, p[1] + (y + uy * far - p[1]) * w, p[2] + (z + uz * far - p[2]) * w]);
    }, { wrap: whole, ...(whole || !cloth ? {} : { lined: 2 }), ...(o.sink ? { sink: (i: number, _: number, p: V3) => o.sink?.(share(i), p) ?? 0 } : {}), ...(o.lit ? { slope: lightOf(o.lit, share) } : {}), shade: (i, j) => (after > 0 && hem > 0 && i === high - 1 ? 0.45 : (o.shade?.(share(i), angle(j)) ?? 1)) });
  };
  if (o.paint) cast.as(o.paint, make);
  else make();
  return place;
}

/** A skin's own way out `n` at a place, turned by a share `k` to the slope of a field there. */
export function lean(field: Field, p: V3, n: V3, k: number): V3 {
  if (k <= 0) return n;
  const list = field.all(), g: [number, number, number] = [0, 0, 0];
  // Four places about the point, at a cube's every second corner.
  for (const [x, y, z] of CORNERS) { const d = field.evalList(list, field.count, p[0] + x * 0.004, p[1] + y * 0.004, p[2] + z * 0.004); g[0] += x * d; g[1] += y * d; g[2] += z * d; }
  const l = Math.hypot(...g) || 1;
  return norm([n[0] + ((g[0] / l) - n[0]) * k, n[1] + ((g[1] / l) - n[1]) * k, n[2] + ((g[2] / l) - n[2]) * k]);
}
const lightOf = ({ field, by }: NonNullable<ShellOptions['lit']>, share: (i: number) => number) => (i: number, _: number, p: V3, n: V3): V3 => lean(field, p, n, clamp(by(share(i), p), 0, 1));
const CORNERS: readonly V3[] = [[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]];

/** Lets a cloth hang from its upper end: no place falls in faster than `cling` under the one over it, and none lies under the chord between its neighbours by more than its slackness. */
function hang(r: Float64Array, R: number, C: number, nc: number, whole: boolean, da: number, ring: (t: number) => Ring, cling: number | ((t: number) => number), taut: number): void {
  const at = (i: number, j: number): number => r[i * nc + (whole ? (j + 2 * C) % C : Math.min(C, Math.max(0, j)))] ?? 0, rings = Array.from({ length: R + 1 }, (_, i) => ring(i / R));
  const down = (rings[R]?.o[1] ?? 0) > (rings[0]?.o[1] ?? 0), row = (i: number): number => (down ? R - i : i);
  for (let pass = 0; pass < 2; pass += 1) {
    if (taut > 0) for (let i = 0; i <= R; i += 1) {
      for (const reach of [3, 2, 1]) {
        const w = reach * da, k = Math.sin(2 * w) / Math.sin(w);
        for (let j = 0; j < nc; j += 1) {
          if (!whole && (j < reach || j > C - reach)) continue;
          // Where the chord between two places `reach` columns off crosses this ray.
          const a = at(i, j - reach), b = at(i, j + reach), chord = (a * b * k) / Math.max(1e-6, a + b), own = at(i, j);
          if (chord > own) r[i * nc + j] = own + (chord - own) * taut;
        }
      }
    }
    for (let i = 1; i <= R; i += 1) {
      // Nothing hangs from ring to ring of a fan.
      const a = rings[row(i - 1)], b = rings[row(i)];
      if (!a || !b) continue;
      const ds = Math.hypot(b.o[0] - a.o[0], b.o[1] - a.o[1], b.o[2] - a.o[2]) + 99 * Math.abs((b.e ?? 0) - (a.e ?? 0)), k = typeof cling === 'number' ? cling : cling(row(i) / R);
      for (let j = 0; j < nc; j += 1) r[row(i) * nc + j] = Math.max(at(row(i), j), at(row(i - 1), j) - k * ds);
    }
  }
}
