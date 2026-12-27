/** Joiners' and turners' pieces that the galleries' things share: boards with bevelled edges and a grain, legs, mouldings, frames, scrolls and pots. Worker-safe. */
import { add, basisFrom, I3, mix, norm, noise, rotY, sub } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import type { Cast, GridOptions, Turned, V2 } from './cast.js';

/** A board or block between two corners, its edges bevelled by `cut`; `cell` divides its large faces so that grain and stains show. */
export function board(cast: Cast, lo: V3, hi: V3, cut = 0.004, cell = 0.12): void {
  const size = sub(hi, lo), c = Math.min(cut, 0.3 * Math.min(size[0], size[1], size[2])), n = (v: number): number => Math.max(2, Math.min(7, 1 + Math.round((v * cast.fine) / cell)));
  /** A face spanned by `u` and `v` (axes), at the side `s` of axis `k`. */
  const face = (k: 0 | 1 | 2, s: -1 | 1): void => {
    const u = ((k + 1) % 3) as 0 | 1 | 2, v = ((k + 2) % 3) as 0 | 1 | 2, nu = n(size[u]), nv = n(size[v]);
    cast.grid(nv, nu, (i, j) => { const p: [number, number, number] = [0, 0, 0]; p[k] = s > 0 ? hi[k] : lo[k]; p[u] = mix(lo[u] + c, hi[u] - c, j / (nu - 1)); p[v] = mix(lo[v] + c, hi[v] - c, i / (nv - 1)); return p; }, { flip: s < 0 });
  };
  for (const k of [0, 1, 2] as const) { face(k, 1); face(k, -1); }
  if (c <= 0) return;
  // The bevels along the twelve edges.
  for (const k of [0, 1, 2] as const) {
    const u = ((k + 1) % 3) as 0 | 1 | 2, v = ((k + 2) % 3) as 0 | 1 | 2;
    for (const su of [-1, 1] as const) for (const sv of [-1, 1] as const) {
      const at = (along: number, side: 0 | 1): V3 => { const p: [number, number, number] = [0, 0, 0]; p[k] = along; p[u] = su > 0 ? hi[u] - (side ? c : 0) : lo[u] + (side ? c : 0); p[v] = sv > 0 ? hi[v] - (side ? 0 : c) : lo[v] + (side ? 0 : c); return p; };
      const nn: [number, number, number] = [0, 0, 0];
      nn[u] = su; nn[v] = sv;
      const [a, b, d, e] = [at(lo[k] + c, 0), at(hi[k] - c, 0), at(hi[k] - c, 1), at(lo[k] + c, 1)].map((p) => cast.vertex(p[0], p[1], p[2], nn[0], nn[1], nn[2])) as [number, number, number, number];
      if (su * sv > 0) cast.quad(a, e, d, b); else cast.quad(a, b, d, e);
    }
  }
  // A broad bevel leaves a facet at each corner that is seen.
  if (c < 0.02 * Math.max(size[0], size[1], size[2])) return;
  for (const sx of [-1, 1] as const) for (const sy of [-1, 1] as const) for (const sz of [-1, 1] as const) {
    const o: V3 = [sx > 0 ? hi[0] : lo[0], sy > 0 ? hi[1] : lo[1], sz > 0 ? hi[2] : lo[2]], [a, b, d] = [[0, 1, 1], [1, 0, 1], [1, 1, 0]].map(([x = 0, y = 0, z = 0]) => cast.vertex(o[0] - sx * c * x, o[1] - sy * c * y, o[2] - sz * c * z, sx, sy, sz)) as [number, number, number];
    if (sx * sy * sz > 0) cast.tri(a, b, d); else cast.tri(a, d, b);
  }
}

/** A moulding whose section `[out, up]` runs along `path`, its corners mitred; `out` is the way out from the wall it stands on. */
export function moulding(cast: Cast, section: readonly V2[], path: readonly V3[], up: V3 = [0, 1, 0], closed = false): void {
  const n = path.length, at = (i: number): V3 => path[((i % n) + n) % n] ?? [0, 0, 0], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (let k = 0; k < (closed ? n : n - 1); k += 1) {
    const a = at(k), b = at(k + 1), way = norm(sub(b, a)), side = cross(up, way), mitre = (o: V3, prev: V3 | null, next: V3 | null): V3 => {
      if (!prev || !next) return side;
      const s0 = cross(up, norm(sub(o, prev))), s1 = cross(up, norm(sub(next, o))), m = norm(add(s0, s1)), c = Math.max(0.2, m[0] * s0[0] + m[1] * s0[1] + m[2] * s0[2]);
      return [m[0] / c, m[1] / c, m[2] / c];
    };
    const ma = mitre(a, closed || k > 0 ? at(k - 1) : null, b), mb = mitre(b, a, closed || k + 2 < n ? at(k + 2) : null);
    for (let i = 0; i + 1 < section.length; i += 1) {
      const [o0, u0] = section[i] ?? [0, 0], [o1, u1] = section[i + 1] ?? [0, 0], nx = u1 - u0, ny = o0 - o1;
      const p = (o: V3, m: V3, out: number, high: number): V3 => [o[0] + m[0] * out + up[0] * high, o[1] + m[1] * out + up[1] * high, o[2] + m[2] * out + up[2] * high], nn: V3 = [side[0] * nx + up[0] * ny, side[1] * nx + up[1] * ny, side[2] * nx + up[2] * ny];
      const [q, r, s, t] = [p(a, ma, o0, u0), p(b, mb, o0, u0), p(b, mb, o1, u1), p(a, ma, o1, u1)].map((v) => cast.vertex(v[0], v[1], v[2], nn[0], nn[1], nn[2])) as [number, number, number, number];
      cast.quad(q, t, s, r);
    }
  }
}

/** An upright frame round an opening `w` by `h` whose middle is `[x, y, z]`: `section` runs `[out from the opening, toward the front]`. */
export function frame(cast: Cast, [x, y, z]: V3, w: number, h: number, section: readonly V2[]): void {
  const path: V3[] = [[x - w / 2, y - h / 2, z], [x - w / 2, y + h / 2, z], [x + w / 2, y + h / 2, z], [x + w / 2, y - h / 2, z]];
  // Its section is read from the outer edge inward, so that its face looks out.
  moulding(cast, [...section].reverse(), path, [0, 0, 1], true);
}
/** The mouldings of picture and mirror frames, `s` wide. */
export const sectionOf = (kind: 'flat' | 'ogee' | 'hollow' | 'ripple', s: number): readonly V2[] => {
  const k = (pts: readonly V2[]): readonly V2[] => pts.map(([a, b]) => [a * s, b * s] as const);
  switch (kind) {
    case 'flat': return k([[0, -0.15], [0, 0.12], [0.1, 0.18], [0.85, 0.24], [1, 0.12], [1, -0.4]]);
    case 'hollow': return k([[0, -0.15], [0, 0.1], [0.12, 0.2], [0.2, 0.14], [0.45, 0.16], [0.7, 0.36], [0.86, 0.5], [1, 0.42], [1, -0.4]]);
    case 'ripple': return k([[0, -0.15], [0, 0.12], [0.1, 0.2], [0.18, 0.12], [0.3, 0.2], [0.4, 0.13], [0.55, 0.26], [0.65, 0.18], [0.8, 0.32], [1, 0.22], [1, -0.4]]);
    case 'ogee': return k([[0, -0.15], [0, 0.08], [0.08, 0.16], [0.16, 0.1], [0.3, 0.16], [0.48, 0.34], [0.62, 0.42], [0.78, 0.38], [0.88, 0.26], [1, 0.2], [1, -0.4]]);
  }
};

/** A curve through control points, `n` points on it, each held where `edge` marks a sharp one. */
export function curve(points: readonly V2[], n: number): V2[] {
  const m = points.length - 1, out: V2[] = [];
  for (let i = 0; i < n; i += 1) {
    const u = (i / (n - 1)) * m, k = Math.min(m - 1, Math.floor(u)), t = u - k, b = points[k] ?? [0, 0], c = points[k + 1] ?? b, a = points[k - 1] ?? b, d = points[k + 2] ?? c;
    const f = (e: 0 | 1): number => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3);
    out.push([Math.max(0, f(0)), f(1)]);
  }
  return out;
}

export interface PotOptions extends Pick<GridOptions, 'shade' | 'paint'> {
  readonly rows?: number;
  readonly cols?: number;
  /** Stands out from the wall: by the turn's share 0 to 1 (0 is the front) and the height's. */
  readonly relief?: (turn: number, high: number) => number;
  /** Radius by angle, for lobed, oval and square pots. */
  readonly plan?: (a: number) => number;
  /** How deep one looks into it, as a share of its height; 0 for a closed one. */
  readonly inside?: number;
}
/** A pot turned from a smooth outline `[radius, height]`, foot first. */
export function pot(cast: Cast, outline: readonly V2[], { rows = 26, cols = 40, relief, plan, inside = 0.5, shade, paint }: PotOptions = {}): void {
  const line = curve(outline, 2 * rows - 1), foot = line[0]?.[1] ?? 0, top = line[line.length - 1] ?? [0.1, 1], tall = top[1] - foot, at = (i: number, j: number): V3 => {
    const k = Math.max(0, Math.min(line.length - 1, Math.round(i * 2))), [r, y] = line[k] ?? [0, 0], u = ((j / cols) % 1 + 1) % 1, a = u * 2 * Math.PI, q = (r + (relief?.(u, (y - foot) / tall) ?? 0)) * (plan?.(a) ?? 1);
    return [q * Math.sin(a), y, q * Math.cos(a)];
  };
  cast.lattice(rows, cols, at, { wrap: true, ...(shade ? { shade } : {}), ...(paint ? { paint } : {}) });
  const [r1, y1] = top, round = r1 > 1.5 ? cols : Math.max(12, Math.round(cols / 2)), bend = plan ? { bend: (p: V3, a: number): V3 => { const k = plan(a); return [p[0] * k, p[1], p[2] * k]; } } : {}, wall = Math.min(0.12 * r1 + 0.004, 0.03);
  const [r0, y0] = line[0] ?? [0, 0];
  cast.turn([[0, y0], [r0, y0]].map(([r, y]) => [r ?? 0, (y ?? 0) + 0.002] as const).reverse(), round, bend);
  if (inside <= 0) { cast.turn([[r1, y1], [0, y1 + 0.2 * r1]], round, bend); return; }
  const down = Math.max(foot + 0.06 * tall, y1 - inside * tall), body = (y: number): number => { let best = r1; for (const [r, v] of line) if (Math.abs(v - y) < 0.04 * tall) best = r; return Math.max(0.02 * tall, best - wall); };
  cast.turn([[r1, y1], [r1 - wall * 0.5, y1 + wall * 0.35], [r1 - wall, y1 - wall * 0.2], [body(mix(y1, down, 0.35)), mix(y1, down, 0.35)], [body(mix(y1, down, 0.8)) * 0.8, mix(y1, down, 0.8)], [0, down]], round, bend);
}

/** Places drawn into a round bend by cutting their corners. */
export function rounded(points: readonly V3[], times = 2): V3[] {
  let line = [...points];
  for (let k = 0; k < times; k += 1) {
    const out: V3[] = [line[0] ?? [0, 0, 0]];
    for (let i = 0; i + 1 < line.length; i += 1) { const a = line[i] ?? [0, 0, 0], b = line[i + 1] ?? a, m = (t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; if (i > 0) out.push(m(0.25)); if (i + 2 < line.length) out.push(m(0.75)); }
    out.push(line[line.length - 1] ?? [0, 0, 0]);
    line = out;
  }
  return line;
}
/** A strap or loop handle at the side `s` of a pot in the plane of its silhouette, bending past places given as `[radius, height]`. */
export const handle = (cast: Cast, s: -1 | 1, at: readonly V2[], r: number, flat = 0.6, sides = 8): void => { const line = rounded(at.map(([x, y]): V3 => [s * x, y, 0])), n = line.length - 1; cast.bar(line, line.map((_, i) => r * (1 + 0.35 * Math.max(0, 1 - Math.min(i, n - i) / 1.5))), sides, { front: [0, 0, 1], flat: 1 / Math.max(0.3, flat) }); };

/** Leaves, petals or gadroons round a pot: how far a place stands out, `n` of them between two heights. */
export const lobes = (n: number, deep: number, low: number, high: number, twist = 0) => (u: number, v: number): number => (v < low || v > high ? 0 : deep * Math.abs(Math.sin(Math.PI * (n * u + twist * v))) * Math.min(1, (v - low) * 12, (high - v) * 12));

/** A leg from the floor to `top` at `(x, z)`, turned to face `out` degrees. */
export type Leg = 'taper' | 'cabriole' | 'turned' | 'square' | 'sabre' | 'fluted' | 'baluster' | 'ball' | 'horse';
export function leg(cast: Cast, kind: Leg, x: number, z: number, top: number, r: number, out: number): void {
  cast.put([x, 0, z], rotY(out), 1, () => {
    switch (kind) {
      case 'taper': cast.bar([[0, 0, 0], [0, top * 0.1, 0], [0, top, 0]], [r * 0.62, r * 0.62, r * 1.05], 4, { front: [1, 0, 1] }); break;
      case 'square': case 'horse': cast.bar([[0, 0, 0], [0, top * 0.06, kind === 'horse' ? r * 0.35 : 0], [0, top * 0.14, kind === 'horse' ? r * 0.1 : 0], [0, top, 0]], [r * (kind === 'horse' ? 1.25 : 1), r * (kind === 'horse' ? 1.1 : 1), r, r], 4, { front: [1, 0, 1] }); break;
      case 'cabriole': cast.stem([[0, top, -r * 0.3], [0, top * 0.84, r * 0.9], [0, top * 0.5, r * 0.15], [0, top * 0.16, -r * 0.5], [0, top * 0.04, r * 0.5], [0, 0, r * 1.1]], [r * 1.5, r * 1.6, r * 0.95, r * 0.6, r * 0.8, r * 0.9], 9, {}, 3); break;
      case 'ball': cast.stem([[0, top, -r * 0.3], [0, top * 0.84, r * 0.9], [0, top * 0.5, r * 0.15], [0, top * 0.2, -r * 0.5], [0, top * 0.1, r * 0.2]], [r * 1.5, r * 1.6, r * 0.95, r * 0.62, r * 0.7], 9, {}, 3); cast.ball([0, r * 0.75, r * 0.7], [r * 0.85, r * 0.8, r * 0.85], 10, 6); for (const a of [-50, 0, 50]) cast.put([0, r * 0.8, r * 0.7], rotY(a), 1, () => { cast.bar([[0, r * 0.7, 0], [0, r * 0.3, r * 0.85], [0, -r * 0.6, r * 0.8]], [r * 0.24, r * 0.26, r * 0.1], 5); }); break;
      case 'sabre': cast.stem([[0, top, 0], [0, top * 0.55, r * 0.6], [0, top * 0.2, r * 2], [0, 0, r * 4]], [r * 1.05, r * 0.95, r * 0.85, r * 0.75], 4, { front: [1, 0, 0] }, 3); break;
      case 'fluted': cast.turn([[r * 0.3, 0], [r * 0.5, top * 0.03], [r * 0.45, top * 0.07, 1], [r * 0.5, top * 0.09, 1], [r * 0.86, top * 0.72, 1], [r * 1.1, top * 0.74], [r * 1.05, top * 0.78, 1], [r * 0.8, top * 0.8, 1], [r * 1.15, top * 0.84, 1], [r * 1.15, top, 1]], 12); break;
      case 'turned': cast.turn([[r * 0.6, 0], [r * 0.9, top * 0.04], [r * 0.95, top * 0.1], [r * 0.5, top * 0.15, 1], [r * 0.7, top * 0.2], [r * 1.05, top * 0.42], [r * 0.6, top * 0.62], [r * 0.5, top * 0.66], [r * 1, top * 0.7], [r * 0.55, top * 0.74], [r * 1.05, top * 0.78, 1], [r * 1.05, top, 1]], 12); break;
      case 'baluster': cast.turn([[r * 1.1, 0], [r * 1.1, top * 0.08, 1], [r * 0.6, top * 0.1], [r * 0.5, top * 0.14], [r * 1.25, top * 0.34], [r * 1.1, top * 0.48], [r * 0.5, top * 0.7], [r * 0.9, top * 0.78], [r * 0.6, top * 0.82, 1], [r * 1.1, top * 0.84, 1], [r * 1.1, top, 1]], 12); break;
    }
  });
}

/** A C or S scroll in the plane that faces `front`: from `a` to `b`, its ends rolled. */
export function scroll(cast: Cast, a: V3, b: V3, r: number, bow: number, front: V3 = [0, 0, 1]): void {
  const m = basisFrom(sub(b, a), front), side: V3 = m[0], way = norm(sub(b, a)), long = Math.hypot(...sub(b, a)), at = (t: number, s: number): V3 => [a[0] + way[0] * long * t + side[0] * s * long, a[1] + way[1] * long * t + side[1] * s * long, a[2] + way[2] * long * t + side[2] * s * long];
  cast.stem([at(0.16, 0.1 * Math.sign(bow)), at(0.05, 0.13 * Math.sign(bow)), at(0, 0), at(0.2, -bow * 0.6), at(0.5, -bow), at(0.8, -bow * 0.6), at(1, 0), at(0.95, 0.13 * Math.sign(bow)), at(0.84, 0.1 * Math.sign(bow))], [r * 0.9, r * 0.8, r, r, r * 1.05, r, r, r * 0.8, r * 0.9], 7, { front, flat: 1.2 }, 3);
}

/** A small tuft: what ends a cord. */
export const tassel = (cast: Cast, o: V3, r: number, long: number): void => { cast.put(o, I3, 1, () => { cast.turn([[r * 1.05, -long], [r, -long * 0.6], [r * 0.6, -long * 0.32, 1], [r * 0.9, -long * 0.2], [r * 0.3, 0]], 10); }); };

/** A finial or a turned post from a list of `[radius, height]`. */
export const turned = (cast: Cast, o: V3, at: Turned, sides = 14): void => { cast.put(o, I3, 1, () => { cast.turn(at, sides); }); };

/** A cushion or a padded seat between two corners: its top crowned, its edges full. */
export function pad(cast: Cast, lo: V3, hi: V3, puff = 0.5, dip = 0): void {
  const n = 11, m = 9, w = hi[0] - lo[0], d = hi[2] - lo[2], h = hi[1] - lo[1], over = (s: number): number => (1 - Math.abs(2 * s - 1) ** 5) ** 0.4;
  cast.lattice(m, n, (i, j) => { const s = Math.max(0, Math.min(1, j / (n - 1))), t = Math.max(0, Math.min(1, i / (m - 1))), k = over(s) * over(t); return [lo[0] + w * s, lo[1] + h * (1 - puff) * (k > 0.02 ? 1 : 0.4) + h * puff * k - dip * k * (1 - 0.6 * Math.abs(2 * s - 1)), hi[2] - d * t]; }, { shade: (i, j) => 0.9 + 0.1 * noise(i * 0.9, j * 0.9) });
  for (const [a, b] of [[[lo[0], hi[2]], [hi[0], hi[2]]], [[hi[0], hi[2]], [hi[0], lo[2]]], [[hi[0], lo[2]], [lo[0], lo[2]]], [[lo[0], lo[2]], [lo[0], hi[2]]]] as const) {
    const ox = a[1] - b[1], oz = b[0] - a[0], l = Math.hypot(ox, oz) || 1;
    cast.grid(4, 5, (i, j) => { const t = j / 4, u = i / 3, bulge = 0.12 * h * Math.sin(Math.PI * u); return [mix(a[0], b[0], t) + (ox / l) * bulge, lo[1] + h * (1 - puff) * 0.42 * u, mix(a[1], b[1], t) + (oz / l) * bulge]; });
  }
}
