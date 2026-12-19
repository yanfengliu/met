/**
 * Lofts and plates. A loft is a body's surface as cross-sections along a spine: each section has a half width, a front depth and a back depth of its
 * own, an exponent for the front and one for the back (2 is an ellipse, lower is a pointed prow, higher a flat box) and a medial ridge.
 * A plate is a patch of that surface, a range along the spine by a range of angles, standing off it by a few millimetres with a turned-in edge, so
 * that plates lap one another with a step. `lames` lays a run of narrow plates, each tucked under its neighbour's proud edge.
 * Angles run from the front (0) to the figure's left (π/2), the back (π) and the right (−π/2).
 */
import { Vector3 } from './vec.js';

import { curves, span } from './curve.js';
import { farGrid, meanBands, MID_SCALE } from './grid.js';
import type { Sculpt } from './sculpt.js';

/** One cross-section, placed: centre, side axis (the figure's left) and front axis, and the section's numbers. */
export interface Ring {
  readonly c: Vector3;
  readonly s: Vector3;
  readonly f: Vector3;
  readonly w: number;
  readonly fd: number;
  readonly bd: number;
  readonly nf: number;
  readonly nb: number;
  readonly ridge: number;
}

export interface Loft {
  ring(t: number): Ring;
}

/** A section table's row: `[t, w, front, back, cz, cx, nf, nb, ridge]`; the last five default to 0, 0, 2, 2, 0. */
export type SectionRow = readonly number[];
const DEFAULTS = [0, 0.1, 0.1, 0.1, 0, 0, 2, 2, 0];

function table(rows: readonly SectionRow[]): (t: number) => number[] {
  const full = rows.map((r) => DEFAULTS.map((d, k) => r[k] ?? d)).sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0));
  return curves(full);
}

const X = new Vector3(1, 0, 0);
const Z = new Vector3(0, 0, 1);

function ringOf(v: readonly number[], c: Vector3, s: Vector3, f: Vector3): Ring {
  const [w = 0.1, fd = 0.1, bd = 0.1, cz = 0, cx = 0, nf = 2, nb = 2, ridge = 0] = v;
  c.addScaledVector(s, cx).addScaledVector(f, cz);
  return { c, s, f, w, fd, bd, nf, nb, ridge };
}

/** A loft standing up: the section at `t` is centred at height `t`. */
export function upright(rows: readonly SectionRow[]): Loft {
  const at = table(rows);
  return { ring: (t) => ringOf(at(t), new Vector3(0, t, 0), X, Z) };
}

/** A loft hanging down from the origin, as a limb from its joint: the section at `t` is centred `t` below it. */
export function hanging(rows: readonly SectionRow[]): Loft {
  const at = table(rows);
  return { ring: (t) => ringOf(at(t), new Vector3(0, -t, 0), X, Z) };
}

/** A loft along a curved spine (`[t, x, y, z]` rows): each section is square to the spine, its side and front axes as near the two hints as that allows. */
export function along(spine: readonly (readonly number[])[], rows: readonly SectionRow[], side: Vector3 = X, front: Vector3 = Z): Loft {
  const at = table(rows);
  const path = curves([...spine].sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0)));
  const point = (t: number): Vector3 => {
    const [x = 0, y = 0, z = 0] = path(t);
    return new Vector3(x, y, z);
  };
  const t0 = Math.min(...spine.map((r) => r[0] ?? 0));
  const t1 = Math.max(...spine.map((r) => r[0] ?? 0));
  const h = (t1 - t0) * 1e-3;
  return {
    ring: (t) => {
      const a = point(Math.max(t0, Math.min(t1, t) - h));
      const b = point(Math.min(t1, Math.max(t0, t) + h));
      const tangent = b.sub(a).normalize();
      const s = side.clone().addScaledVector(tangent, -side.dot(tangent)).normalize();
      const f = front.clone().addScaledVector(tangent, -front.dot(tangent));
      f.addScaledVector(s, -f.dot(s)).normalize();
      return ringOf(at(t), point(t), s, f);
    },
  };
}

const power = (v: number, n: number): number => (v < 0 ? -1 : 1) * Math.abs(v) ** (2 / n);
let sx = 0;
let sz = 0;
function section(r: Ring, a: number): void {
  const s = Math.sin(a);
  const c = Math.cos(a);
  const front = c >= 0;
  const n = front ? r.nf : r.nb;
  sx = r.w * power(s, n);
  sz = (front ? r.fd : r.bd) * power(c, n);
  if (front && r.ridge !== 0) {
    // The keel rises over the middle 30% of the half width, steepest at the crest: a crisp line down the middle rather than a swell.
    const u = 1 - Math.abs(sx) / (0.3 * r.w);
    if (u > 0) sz += 1.4 * r.ridge * u * u;
  }
}

const EPS = 2e-3;
let nx = 0;
let nz = 0;
function normal2(r: Ring, a: number): void {
  section(r, a - EPS);
  const x0 = sx;
  const z0 = sz;
  section(r, a + EPS);
  const dx = sx - x0;
  const dz = sz - z0;
  const l = Math.hypot(dx, dz) || 1;
  nx = -dz / l;
  nz = dx / l;
}

/** The point of ring `r` at angle `a`, `off` metres outside the surface. */
export function ringPoint(r: Ring, a: number, off = 0, out = new Vector3()): Vector3 {
  if (off !== 0) normal2(r, a);
  section(r, a);
  const x = sx + (off !== 0 ? nx * off : 0);
  const z = sz + (off !== 0 ? nz * off : 0);
  return out.copy(r.c).addScaledVector(r.s, x).addScaledVector(r.f, z);
}

/** The outward direction of ring `r` at angle `a`, in the section's plane. */
export function ringNormal(r: Ring, a: number, out = new Vector3()): Vector3 {
  normal2(r, a);
  return out.set(0, 0, 0).addScaledVector(r.s, nx).addScaledVector(r.f, nz).normalize();
}

export interface PlateSpec {
  readonly loft: Loft;
  /** The rows' places along the loft and the columns' angles. */
  readonly ts: readonly number[];
  readonly as: readonly number[];
  /** The columns close on themselves (`as` then covers a turn without repeating its first angle). */
  readonly wrap?: boolean;
  /** How far the plate stands off the loft's surface. */
  readonly off?: number | ((t: number, a: number) => number);
  /** Where grid point (t, a) really lies on the loft: a dipped or scalloped edge, a slanted side. */
  readonly warp?: (t: number, a: number) => readonly [number, number];
  /** A last move of each point, in the loft's space: a flare, a flute. */
  readonly move?: (p: Vector3, t: number, a: number, normal: Vector3) => void;
  /** The role of the cell whose middle is (t, a); undefined keeps the current role, null leaves a hole. */
  readonly role?: (t: number, a: number) => string | null | undefined;
  readonly shade?: (t: number, a: number) => number;
  /** The flute coordinate at (t, a), 0 or more: the material draws one flute for each unit along it, so flutes run along its level lines. */
  readonly flutes?: (t: number, a: number) => number;
  /** The depth of the turned-in edge, and which edges have one: 's' the first row, 'e' the last, 'l' the first column, 'r' the last. */
  readonly edge?: number;
  readonly edges?: string;
  readonly edgeShade?: number;
  /** The radius of the roll along those edges (a turned border standing proud of the plate; 0 leaves a plain turned-in edge), and its sides: 3 a round roll, 2 a ridge. */
  readonly roll?: number;
  readonly rollSides?: 2 | 3;
  /** The most rows and columns the far form keeps (4 rows, and 8 columns round a closed plate or 6 across an open one), and the mid form ./grid.ts `MID_SCALE` times as many. */
  readonly farRows?: number;
  readonly farColumns?: number;
  /** True draws the mid form on the near form's grid too: a surface whose relief is its grid (a quilted panel), which thinned reads as a flat sheet. */
  readonly midFine?: boolean;
  /** False keeps the grid as given (a cloth or felt surface that should keep its folds), instead of splitting cells where the surface turns. */
  readonly smooth?: boolean;
  /** False keeps the grid as given but still smooths the normals across it (a quilted panel already gridded for its relief). */
  readonly refine?: boolean;
  /** A twisted rope along the turned edges' rolls, this many twists to the metre (the material draws it from the flute coordinate). */
  readonly roped?: number;
  /** An etched cell's own place in its ornament at grid point (t, a) of the cell whose middle is (ct, ca), or undefined (./built.ts `PatchOptions.place`). */
  readonly place?: (t: number, a: number, ct: number, ca: number) => readonly [number, number] | undefined;
  /** Which way its rows of scales point (./built.ts `PatchOptions.scaleSense`). */
  readonly scaleSense?: number;
}

const va = new Vector3();
const vb = new Vector3();
const vc = new Vector3();

/** Adds one plate to `sc`, facing outward whatever the order of its rows and columns. */
/**
 * How fine the near form's grid is: a cell is split until its chord bows at most `MAX_SAG` metres off the true surface (0.35 px at 1 m in the
 * page's walking view) and the surface turns at most `MAX_TURN` radians across it (so that a highlight runs smoothly over it).
 */
const MAX_SAG = 0.0006;
const MAX_TURN = (25 * Math.PI) / 180;
/** The most cells one cell of the given grid is split into, each way. */
const MAX_SPLIT = 5;

/**
 * The grid made fine enough to show no facet: between two neighbouring columns (rows), as many evenly spaced columns (rows) are put as the worst
 * cell between them over all rows (columns) needs. The given values all stay, so that a band or a crease set on them keeps its place; the
 * surface is the plate's own, through its warp, stand-off and move.
 */
function refine(spec: PlateSpec, ts: readonly number[], as: readonly number[], wrap: boolean, maxSag = MAX_SAG): [number[], number[]] {
  const nt = ts.length;
  const na = as.length;
  const point = (t0: number, a0: number, out: Vector3): Vector3 => {
    const [t, a] = spec.warp?.(t0, a0) ?? [t0, a0];
    const ring = spec.loft.ring(t);
    const off = typeof spec.off === 'function' ? spec.off(t0, a0) : (spec.off ?? 0);
    ringPoint(ring, a, off, out);
    if (spec.move !== undefined) spec.move(out, t0, a0, ringNormal(ring, a));
    return out;
  };
  const tSpan = Math.abs((ts[nt - 1] ?? 0) - (ts[0] ?? 0)) || 1;
  const aSpan = wrap ? 2 * Math.PI : Math.abs((as[na - 1] ?? 0) - (as[0] ?? 0)) || 1;
  const dt = tSpan * 2e-4;
  const da = aSpan * 2e-4;
  const p0 = new Vector3();
  const p1 = new Vector3();
  const p2 = new Vector3();
  const p3 = new Vector3();
  const normal = (t: number, a: number): Vector3 => {
    point(t - dt, a, p0);
    point(t + dt, a, p1);
    point(t, a - da, p2);
    point(t, a + da, p3);
    const n = new Vector3().crossVectors(p1.sub(p0), p3.sub(p2));
    const l = n.length();
    return l > 1e-14 ? n.multiplyScalar(1 / l) : n.set(0, 0, 0);
  };
  const aAt = (i: number): number => (wrap && i === na ? (as[0] ?? 0) + 2 * Math.PI : (as[i] ?? 0));
  const columns = wrap ? na : na - 1;
  const width = na + (wrap ? 1 : 0);
  const normals: Vector3[][] = ts.map((t) => Array.from({ length: width }, (_, i) => normal(t, aAt(i))));
  const points: Vector3[][] = ts.map((t) => Array.from({ length: width }, (_, i) => point(t, aAt(i), new Vector3())));
  // The splits a cell needs from its two corners' normals and places.
  const need = (n0: Vector3 | undefined, n1: Vector3 | undefined, q0: Vector3 | undefined, q1: Vector3 | undefined): number => {
    if (n0 === undefined || n1 === undefined || q0 === undefined || q1 === undefined || n0.lengthSq() === 0 || n1.lengthSq() === 0) return 1;
    const turn = Math.acos(Math.max(-1, Math.min(1, n0.dot(n1))));
    const sag = (q0.distanceTo(q1) * turn) / 8;
    return Math.min(MAX_SPLIT, Math.max(1, Math.ceil(Math.sqrt(sag / maxSag) - 1e-9), Math.ceil(turn / MAX_TURN - 1e-9)));
  };
  const outAs: number[] = [];
  for (let i = 0; i < columns; i++) {
    let parts = 1;
    for (let j = 0; j < nt; j++) parts = Math.max(parts, need(normals[j]?.[i], normals[j]?.[i + 1], points[j]?.[i], points[j]?.[i + 1]));
    const a = aAt(i);
    const b = aAt(i + 1);
    for (let k = 0; k < parts; k++) outAs.push(a + ((b - a) * k) / parts);
  }
  if (!wrap) outAs.push(as[na - 1] ?? 0);
  const outTs: number[] = [];
  for (let j = 0; j < nt - 1; j++) {
    let parts = 1;
    for (let i = 0; i < na; i++) parts = Math.max(parts, need(normals[j]?.[i], normals[j + 1]?.[i], points[j]?.[i], points[j + 1]?.[i]));
    const a = ts[j] ?? 0;
    const b = ts[j + 1] ?? 0;
    for (let k = 0; k < parts; k++) outTs.push(a + ((b - a) * k) / parts);
  }
  outTs.push(ts[nt - 1] ?? 0);
  return [outTs, outAs];
}

export function plate(sc: Sculpt, spec: PlateSpec): void {
  const { loft } = spec;
  const wrap = spec.wrap === true;
  // The far form keeps the plate's outline on a coarse grid; the near form is made fine enough to show no facet, and the mid form thins that grid.
  const fine = (): readonly [readonly number[], readonly number[]] => (spec.smooth === false || spec.refine === false ? [spec.ts, spec.as] : refine(spec, spec.ts, spec.as, wrap, sc.sag));
  // A far form that draws the bands as their mean tone keeps no line for them (Sculpt `meanBands`).
  const mean = sc.level === 'far' && sc.meanBands && spec.role !== undefined;
  const [ts, as] = sc.level === 'far' ? farGrid(spec, wrap, spec.ts, spec.as, 1, mean) : sc.level === 'mid' && spec.midFine !== true ? farGrid(spec, wrap, ...fine(), MID_SCALE) : fine();
  const nt = ts.length;
  const na = as.length;
  if (nt < 2 || na < 2) return;
  const rows: Vector3[][] = [];
  const normals: Vector3[][] = [];
  for (let j = 0; j < nt; j++) {
    const row: Vector3[] = [];
    const nrow: Vector3[] = [];
    let ring: Ring | undefined;
    let ringT = Number.NaN;
    for (let i = 0; i < na; i++) {
      const tj = ts[j] ?? 0;
      const ai = as[i] ?? 0;
      const [t, a] = spec.warp?.(tj, ai) ?? [tj, ai];
      if (ring === undefined || t !== ringT) {
        ring = loft.ring(t);
        ringT = t;
      }
      const off = typeof spec.off === 'function' ? spec.off(tj, ai) : (spec.off ?? 0);
      const n = ringNormal(ring, a);
      const p = ringPoint(ring, a, off);
      spec.move?.(p, tj, ai, n);
      row.push(p);
      nrow.push(n);
    }
    rows.push(row);
    normals.push(nrow);
  }
  // Which way the grid faces: its middle cell against the loft's outward direction there.
  const jm = Math.min(nt - 2, Math.floor(nt / 2));
  const im = Math.min(na - 2, Math.floor(na / 2));
  const p00 = rows[jm]?.[im];
  const p10 = rows[jm]?.[im + 1];
  const p01 = rows[jm + 1]?.[im];
  const nm = normals[jm]?.[im];
  if (p00 === undefined || p10 === undefined || p01 === undefined || nm === undefined) return;
  const flip = vc.crossVectors(va.subVectors(p10, p00), vb.subVectors(p01, p00)).dot(nm) < 0;
  const mid = (list: readonly number[], k: number, closing: boolean): number => {
    const a = list[k] ?? 0;
    const b = closing && k === list.length - 1 ? (list[0] ?? 0) + 2 * Math.PI : (list[k + 1] ?? a);
    return (a + b) / 2;
  };
  const role = spec.role;
  const shade = spec.shade;
  const flutes = spec.flutes;
  const surface = sc.vertexCount;
  const banding = mean ? meanBands(spec, wrap, ts, as) : undefined;
  sc.patch(rows, {
    wrap,
    flip,
    ...(flutes === undefined ? {} : { flute: (i: number, j: number) => flutes(ts[j] ?? 0, i >= na ? (as[0] ?? 0) + 2 * Math.PI : (as[i] ?? 0)) }),
    ...(role === undefined ? {} : { role: banding?.role ?? ((i: number, j: number) => role(mid(ts, j, false), mid(as, i, wrap))) }),
    ...(banding === undefined ? {} : { cover: banding.cover }),
    ...(shade === undefined ? {} : { shade: (i: number, j: number) => shade(ts[j] ?? 0, as[i] ?? 0) }),
    ...(spec.scaleSense === undefined ? {} : { scaleSense: spec.scaleSense }),
    ...(spec.place === undefined ? {} : { place: (i: number, j: number, ci: number, cj: number) => spec.place?.(ts[j] ?? 0, i >= na ? (as[0] ?? 0) + 2 * Math.PI : (as[i] ?? 0), mid(ts, cj, false), mid(as, ci, wrap)) }),
  });
  if (sc.level !== 'far' && spec.smooth !== false) sc.smoothFrom(surface);
  const depth = sc.level === 'far' ? 0 : (spec.edge ?? 0);
  if (depth <= 0) return;
  const which = spec.edges ?? (wrap ? 'se' : 'selr');
  const edgeShade = spec.edgeShade ?? 0.5;
  // The mid form keeps an edge's turn under, the plate's thickness, without its roll.
  const r = sc.far ? 0 : (spec.roll ?? 0.0022);
  const sides = spec.rollSides ?? 3;
  const on = { s: which.includes('s'), e: which.includes('e'), l: !wrap && which.includes('l'), r: !wrap && which.includes('r') };
  const point = (i: number, j: number): Vector3 => rows[j]?.[((i % na) + na) % na] ?? new Vector3();
  const normalAt = (i: number, j: number): Vector3 => normals[j]?.[((i % na) + na) % na] ?? nm;
  // The way out of the plate at an edge point, in the surface: at a corner, both edges' ways out, so that their rolls meet in a mitre.
  const outward = (i: number, j: number): Vector3 => {
    const p = point(i, j);
    const n = normalAt(i, j);
    const sum = new Vector3();
    const add = (q: Vector3): void => {
      const d = p.clone().sub(q);
      d.addScaledVector(n, -d.dot(n));
      if (d.lengthSq() > 1e-16) sum.add(d.normalize());
    };
    if (on.s && j === 0) add(point(i, 1));
    if (on.e && j === nt - 1) add(point(i, nt - 2));
    if (on.l && i === 0) add(point(1, j));
    if (on.r && i === na - 1) add(point(na - 2, j));
    return sum;
  };
  const strip = (given: readonly (readonly [number, number])[], ring: boolean): void => {
    // A roped ring is drawn open, its first place repeated at its end, so that the rope's twist runs on unbroken round it.
    const roping = (spec.roped ?? 0) > 0 && r > 0;
    const places = roping && ring && given[0] !== undefined ? [...given, given[0]] : given;
    const closed = ring && !roping;
    // The edge's section, from the plate's own edge: up over the roll and under, or straight under when there is no roll.
    const profile: readonly (readonly [number, number])[] =
      r <= 0
        ? [
            [0, 0],
            [0, -depth],
          ]
        : sides === 3
          ? [
              [0, 0],
              [0.55 * r, r],
              [1.45 * r, 0.2 * r],
              [0.9 * r, -Math.max(depth, r)],
            ]
          : [
              [0, 0],
              [0.6 * r, r],
              [0.9 * r, -Math.max(depth, r)],
            ];
    const lines = profile.map(([along, up]) => places.map(([i, j]) => point(i, j).clone().addScaledVector(outward(i, j), along).addScaledVector(normalAt(i, j), up)));
    const [i0, j0] = places[0] ?? [0, 0];
    const a = lines[0]?.[0];
    const b = lines[0]?.[1];
    const c = lines[1]?.[0];
    if (a === undefined || b === undefined || c === undefined) return;
    // The strip faces away from a point inside the roll (or, with no roll, behind the edge).
    const inside = a.clone().addScaledVector(outward(i0, j0), r <= 0 ? -1e-3 : 0.6 * r).addScaledVector(normalAt(i0, j0), -0.4 * depth);
    const middle = a.clone().add(b).add(c).multiplyScalar(1 / 3);
    const facing = vc.crossVectors(va.subVectors(b, a), vb.subVectors(c, a)).dot(middle.sub(inside));
    const last = lines.length - 1;
    // A roped roll: grooves running round it aslant, a twist every 1/`roped` metres along the edge.
    const run: number[] = [0];
    if (roping) for (let k = 1; k < places.length; k++) run.push((run[k - 1] ?? 0) + (lines[1]?.[k]?.distanceTo(lines[1][k - 1] ?? new Vector3()) ?? 0));
    // Round a ring, a whole number of twists.
    const total = run[run.length - 1] ?? 0;
    const twists = roping && ring && total > 0 ? Math.max(1, Math.round(total * (spec.roped ?? 0))) / total : (spec.roped ?? 0);
    sc.patch(lines, {
      wrap: closed,
      flip: facing < 0,
      shade: (_i, j) => (j === last ? edgeShade : 1),
      ...(roping ? { flute: (i: number, j: number) => 1 + (run[i] ?? 0) * twists + j * 0.3 } : {}),
    });
  };
  const row = (j: number): [number, number][] => Array.from({ length: na }, (_, i) => [i, j]);
  const column = (i: number): [number, number][] => Array.from({ length: nt }, (_, j) => [i, j]);
  if (on.s) strip(row(0), wrap);
  if (on.e) strip(row(nt - 1), wrap);
  if (on.l) strip(column(0), false);
  if (on.r) strip(column(na - 1), false);
}

export interface LamesSpec extends Omit<PlateSpec, 'ts' | 'off'> {
  /** The run: `count` lames from `from` to `to` along the loft. */
  readonly from: number;
  readonly to: number;
  readonly count: number;
  /** The stand-off of the whole run, and how far each lame's proud edge stands above the next lame. */
  readonly base?: number | ((t: number, a: number) => number);
  readonly step?: number;
  /** How far a lame runs under its neighbour, as a share of a lame. */
  readonly lap?: number;
  /** Each lame's ends rounded into a tongue: past `from` (of the second coordinate's size) its rows are drawn toward the lame's middle, by up to
   * `share` at `to`. */
  readonly round?: { readonly from: number; readonly to: number; readonly share: number };
  /** Which edge of each lame is the proud, exposed one: the one nearer `to` (the default) or nearer `from`. */
  readonly proud?: 'to' | 'from';
  /** Cells along each lame's exposed height. */
  readonly cells?: number;
  /** A band along each lame's proud edge, as a share of a lame, in another role. */
  readonly border?: { readonly share: number; readonly role: string; readonly from?: number };
}

/** Adds a run of lames to `sc`: each tucked under its neighbour's proud edge, shaded where it goes under. */
export function lames(sc: Sculpt, spec: LamesSpec): void {
  const { from, to, count } = spec;
  const h = (to - from) / count;
  const step = spec.step ?? 0.007;
  const lap = spec.lap ?? 0.3;
  const cells = spec.cells ?? 1;
  const towardTo = (spec.proud ?? 'to') === 'to';
  const base = spec.base ?? 0;
  if (sc.level === 'far') {
    // One plate for the whole run, at the run's mean stand-off.
    const rows = Math.min(count, spec.farRows ?? 3);
    const off = (t: number, a: number): number => (typeof base === 'function' ? base(t, a) : base) + step * 0.5;
    const border = spec.border;
    if (border === undefined) {
      plate(sc, { ...spec, ts: span(from, to, rows), off, farRows: rows + 1 });
      return;
    }
    // The border bands stay, as stripes along each lame's proud edge on the one plate.
    // From the lame `border.from` on (counted from `from`), every lame if not given.
    const first = border.from ?? 0;
    const edges = Array.from({ length: count }, (_, k) => (towardTo ? from + (k + 1 - border.share) * h : from + (k + border.share) * h)).filter((_, k) => k >= first);
    // The rows at the lames' own boundaries, so that each stripe is a cell of its own: rows spread evenly over the run fell across the stripes,
    // and a lame whose stripe held no cell's middle lost it (22874's crinet and pauldrons, 35739's crinet; review 5 of work unit 35).
    const ts = [...span(from, to, count), ...edges].sort((p, q) => (to > from ? p - q : q - p));
    // Each edge with its own lame's proud edge: the edge `n` is the lame `first + n`'s.
    const inBorder = (t: number): boolean => edges.some((edge, n) => {
      const proud = towardTo ? from + (first + n + 1) * h : from + (first + n) * h;
      return (t - edge) * (t - proud) < 0;
    });
    const role = spec.role;
    plate(sc, { ...spec, ts, off, farRows: rows + 1, role: (t, a) => (inBorder(t) ? border.role : role?.(t, a)) });
    return;
  }
  for (let k = 0; k < count; k++) {
    // u runs from the tucked edge (0) to the proud edge (1) of this lame.
    const tucked = towardTo ? from + k * h : from + (k + 1) * h;
    const proud = towardTo ? from + (k + 1) * h : from + k * h;
    const first = towardTo ? k === 0 : k === count - 1;
    const start = first ? tucked : tucked - (proud - tucked) * lap;
    const us = [start, tucked + (proud - tucked) * 0.25];
    for (let c = 1; c <= cells; c++) us.push(tucked + (proud - tucked) * (0.25 + (0.75 * c) / cells));
    const border = spec.border !== undefined && k >= (spec.border.from ?? 0) ? spec.border : undefined;
    const edgeAt = border === undefined ? proud : proud - (proud - tucked) * border.share;
    if (border !== undefined) us.splice(us.length - 1, 0, edgeAt);
    const length = proud - start;
    const role = spec.role;
    const round = spec.round;
    const middle = (tucked + proud) / 2;
    const warp = spec.warp;
    const rounded =
      round === undefined
        ? warp
        : (t: number, a: number): readonly [number, number] => {
            const r = Math.min(1, Math.max(0, (Math.abs(a) - round.from) / (round.to - round.from)));
            const pulled = t + (middle - t) * round.share * r * r;
            return warp?.(pulled, a) ?? [pulled, a];
          };
    plate(sc, {
      ...spec,
      ...(rounded === undefined ? {} : { warp: rounded }),
      ts: us,
      off: (t, a) => (typeof base === 'function' ? base(t, a) : base) + step * ((t - start) / length),
      shade: (t, a) => (first ? 1 : Math.abs(t - start) < 1e-9 ? 0.4 : 1) * (spec.shade?.(t, a) ?? 1),
      role: (t, a) => (border !== undefined && Math.abs(t - proud) < Math.abs(edgeAt - proud) ? border.role : role?.(t, a)),
      edge: spec.edge ?? step,
      edges: 'e' + (spec.edges ?? 'lr'),
      roll: spec.roll ?? 0.0016,
      rollSides: spec.rollSides ?? 2,
    });
  }
}
