/**
 * Shapes of the Lehman Wing's joinery and hangings on the fit-out's geometry (lehman-fit.ts): casings round openings, mouldings wrapped round a block, drawn
 * panels, turned work and draped cloth.
 */
import { MAIN_FLOOR_Y } from '../frame.js';
import type { Fit } from './lehman-fit.js';
import { Run, type Skin, type V3 } from './lehman-run.js';
import type { P2 } from './poly.js';

/**
 * A casing round an opening from s0 to s1 and up to y1, mitred at its upper corners. `profile` lists (out from the opening, out of the wall) from the
 * opening's edge outward.
 */
export function casing(fit: Fit, run: Run, s0: number, s1: number, y0: number, y1: number, profile: readonly P2[], skin: Skin | ((i: number) => Skin)): void {
  /** The casing at a point of its profile: its four corners from the left foot over the opening to the right foot, and the places of its feet and its heads. */
  const line = (p: P2, girth: number) => {
    const e = p[0];
    const top = y1 + e;
    return {
      p, girth, left: run.at(s0 - e, y0, p[1]), leftTop: run.at(s0 - e, top, p[1]), rightTop: run.at(s1 + e, top, p[1]), right: run.at(s1 + e, y0, p[1]),
      foot: [y0 - MAIN_FLOOR_Y, girth] as P2, head: [top - MAIN_FLOOR_Y, girth] as P2,
    };
  };
  const none: P2 = [0, 0];
  let a = line(profile[0] ?? none, 0);
  for (let i = 1; i < profile.length; i++) {
    const p = profile[i] ?? none;
    const b = line(p, a.girth + Math.hypot(p[0] - a.p[0], p[1] - a.p[1]));
    const own = typeof skin === 'function' ? skin(i - 1) : skin;
    fit.quad(b.left, a.left, a.leftTop, b.leftTop, own, b.foot, a.foot, a.head, b.head);
    fit.quad(a.right, b.right, b.rightTop, a.rightTop, own, a.foot, b.foot, b.head, a.head);
    fit.quad(a.leftTop, a.rightTop, b.rightTop, b.leftTop, own, [s0 - a.p[0], a.girth], [s1 + a.p[0], a.girth], [s1 + p[0], b.girth], [s0 - p[0], b.girth]);
    if (p[0] > a.p[0]) {
      fit.quad(run.at(s0 - p[0], y0, 0), run.at(s0 - a.p[0], y0, 0), a.left, b.left, own, none, none, none, none);
      fit.quad(run.at(s1 + a.p[0], y0, 0), run.at(s1 + p[0], y0, 0), b.right, a.right, own, none, none, none, none);
    }
    a = b;
  }
}

/** A moulding round the front and both sides of a block that stands `depth` out of the wall between s0 and s1; `profile` as for `Fit.moulding`. */
export function wrap(fit: Fit, run: Run, s0: number, s1: number, depth: number, profile: readonly P2[], skin: Skin | ((i: number) => Skin), from = 0): void {
  const p = (s: number, d: number): P2 => run.plan(s, d);
  const side = depth - from;
  fit.moulding(new Run(p(s0, from), p(s0, depth)), 0, side, profile, skin, [0, -1]);
  fit.moulding(new Run(p(s0, depth), p(s1, depth)), 0, s1 - s0, profile, skin, [-1, -1]);
  fit.moulding(new Run(p(s1, depth), p(s1, from)), 0, side, profile, skin, [-1, 0]);
}

/** A flat face from s0 to s1 and y0 to y1 with one framed panel drawn on it, its middle at (s, y), `w` wide and `h` high (finish `panel`). */
export function panel(fit: Fit, run: Run, face: readonly [number, number, number, number], d: number, at: { readonly s: number; readonly y: number; readonly w: number; readonly h: number }, skin: Skin): void {
  const [s0, s1, y0, y1] = face;
  const [v0, v1] = [y0 - MAIN_FLOOR_Y, y1 - MAIN_FLOOR_Y];
  fit.quad(run.at(s0, y0, d), run.at(s1, y0, d), run.at(s1, y1, d), run.at(s0, y1, d), skin, [s0, v0], [s1, v0], [s1, v1], [s0, v1], at, undefined, s0, s1);
}

/**
 * Turned work standing on a wall or free: `profile` lists (radius, y) from the foot up, swept from angle a0 to a1 about the point (s, d) of a run, 0 being
 * straight out of the wall. Smooth round, with a crease at each point of the profile. Its foot and its top are closed.
 */
export function turned(fit: Fit, run: Run, s: number, d: number, profile: readonly P2[], segments: number, skin: Skin | ((i: number) => Skin), a0 = -Math.PI / 2, a1 = Math.PI / 2): void {
  // Out of the wall is the run's front; to its right is along the run.
  const rays = Array.from({ length: segments + 1 }, (_, k) => {
    const a = a0 + ((a1 - a0) * k) / segments;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    return { a, q: [x, z] as P2, nx: run.ux * x - run.uz * z, nz: run.uz * x + run.ux * z };
  });
  const at = (r: number, y: number, q: P2): V3 => run.at(s + r * q[0], y, d + r * q[1]);
  for (let i = 0; i + 1 < profile.length; i++) {
    const [r0, y0] = profile[i] ?? [0, 0];
    const [r1, y1] = profile[i + 1] ?? [0, 0];
    const own = typeof skin === 'function' ? skin(i) : skin;
    const l = Math.hypot(r1 - r0, y1 - y0);
    if (l < 1e-9) continue;
    const [out, up] = [(y1 - y0) / l, (r0 - r1) / l];
    const reach = Math.max(r0, r1);
    let last: [number, number] | null = null;
    for (const { a, q, nx, nz } of rays) {
      const along = reach * a;
      const next: [number, number] = [
        fit.vertex(at(r0, y0, q), nx * out, up, nz * out, own, along, y0 - MAIN_FLOOR_Y),
        fit.vertex(at(r1, y1, q), nx * out, up, nz * out, own, along, y1 - MAIN_FLOOR_Y),
      ];
      if (last) {
        if (r0 > 1e-6) fit.triangle(last[0], next[0], next[1]);
        if (r1 > 1e-6) fit.triangle(last[0], next[1], last[1]);
      }
      last = next;
    }
  }
  const ends = [[profile[0], -1, 0], [profile.at(-1), 1, profile.length - 2]] as const;
  for (const [end, up, i] of ends) {
    if (!end || end[0] < 1e-6) continue;
    const own = typeof skin === 'function' ? skin(Math.max(0, i)) : skin;
    const centre = fit.vertex(run.at(s, end[1], d), 0, up, 0, own, 0, 0);
    const rim = rays.map(({ q }) => fit.vertex(at(end[0], end[1], q), 0, up, 0, own, end[0] * q[0], end[0] * q[1]));
    for (let k = 0; k < segments; k++) {
      const [a, b] = [rim[k] ?? 0, rim[k + 1] ?? 0];
      if (up > 0) fit.triangle(centre, a, b);
      else fit.triangle(centre, b, a);
    }
  }
}

/**
 * A hanging cloth: a grid of points over (0..nu, 0..nv), i to the viewer's right and j up, shaded smooth, with a back `thick` behind it along the run's
 * depth and closed round its edges.
 */
export function drape(fit: Fit, run: Run, nu: number, nv: number, point: (i: number, j: number) => V3, thick: number, skin: Skin, place: (i: number, j: number) => P2): void {
  const grid = Array.from({ length: nv + 1 }, (_, j) => Array.from({ length: nu + 1 }, (_, i) => point(i, j)));
  const p = (i: number, j: number): V3 => grid[Math.min(nv, Math.max(0, j))]?.[Math.min(nu, Math.max(0, i))] ?? [0, 0, 0];
  const off: V3 = [run.uz * thick, 0, -run.ux * thick];
  const back = (q: V3): V3 => [q[0] + off[0], q[1], q[2] + off[2]];
  const ids: [number, number][][] = grid.map((row, j) => row.map((q, i) => {
    const a = p(i - 1, j);
    const b = p(i + 1, j);
    const c = p(i, j - 1);
    const d = p(i, j + 1);
    const nx = (b[1] - a[1]) * (d[2] - c[2]) - (b[2] - a[2]) * (d[1] - c[1]);
    const ny = (b[2] - a[2]) * (d[0] - c[0]) - (b[0] - a[0]) * (d[2] - c[2]);
    const nz = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    const at = place(i, j);
    return [fit.vertex(q, nx / l, ny / l, nz / l, skin, at[0], at[1]), fit.vertex(back(q), -nx / l, -ny / l, -nz / l, skin, at[0], at[1])];
  }));
  const id = (i: number, j: number, side: 0 | 1): number => ids[j]?.[i]?.[side] ?? 0;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    fit.triangle(id(i, j, 0), id(i + 1, j, 0), id(i + 1, j + 1, 0));
    fit.triangle(id(i, j, 0), id(i + 1, j + 1, 0), id(i, j + 1, 0));
    fit.triangle(id(i, j, 1), id(i + 1, j + 1, 1), id(i + 1, j, 1));
    fit.triangle(id(i, j, 1), id(i, j + 1, 1), id(i + 1, j + 1, 1));
  }
  const strip = (a: V3, b: V3, u: P2, v: P2): void => {
    fit.quad(a, b, back(b), back(a), skin, u, v, v, u);
  };
  for (let i = 0; i < nu; i++) {
    strip(p(i, nv), p(i + 1, nv), place(i, nv), place(i + 1, nv));
    strip(p(i + 1, 0), p(i, 0), place(i + 1, 0), place(i, 0));
  }
  for (let j = 0; j < nv; j++) {
    strip(p(0, j), p(0, j + 1), place(0, j), place(0, j + 1));
    strip(p(nu, j + 1), p(nu, j), place(nu, j + 1), place(nu, j));
  }
}
