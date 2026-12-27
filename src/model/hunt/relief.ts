/**
 * Relief carving: smooth grids that find their own hollows, and the closed solids the front's heads, shells and scrolls are built from.
 * A carved grid leaves a little dirt in its hollows by itself: where a vertex lies below the plane of its neighbours, as at the foot of a groove, rain does
 * not rinse the stone. The measure is that depth over the grid's own spacing, so a part keeps its look at any size. The shade there is the light's work.
 * Every solid is closed and wound outward; parts of one carving may overlap (docs/design/spec.md, Build-step API: Solids and sheets).
 */
import * as THREE from 'three';

import { LEAF, leafMark, type LeafKind } from '../finish-carving.js';
import { studInto, type CarvedBuilder } from './carve.js';

export type Vec2 = readonly [number, number];
type Rows = readonly (readonly THREE.Vector3[])[];

export interface CarveOptions {
  /** The last column joins the first. */
  wrapU?: boolean;
  /** The grid's front is the other side. */
  flip?: boolean;
  /** Soot on level stone, 0 to 1. */
  soot?: number;
  /** How strongly a hollow gathers more. */
  gain?: number;
  /** The flat back of a lens or a slab shows, from behind or past its edge. Otherwise it lies in the stone, and is left out where it stands upright (src/model/lib/builder.ts `back`). */
  backShows?: boolean;
}

/** The flat back at z = `back` of a piece whose rim there is `behind`, counter-clockwise from the front. */
function flatBackInto(b: CarvedBuilder, behind: readonly THREE.Vector3[], back: number, shows: boolean): void {
  const held = b.soot;
  b.soot = 0.1;
  const add = (): void => { b.planar(behind.map((p) => [-p.x, p.y] as const).reverse(), [], new THREE.Vector3(0, 0, back), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0)); };
  if (shows) add();
  else b.back(add);
  b.soot = held;
}

/** A smooth grid patch (src/model/lib/builder.ts `grid`), sooted by its own hollows. */
export function carvedGridInto(b: CarvedBuilder, rows: Rows, options: CarveOptions = {}): void {
  const nv = rows.length;
  const nu = rows[0]?.length ?? 0;
  const wrap = options.wrapU === true;
  const base = options.soot ?? 0.08;
  const gain = options.gain ?? 0.9;
  const at = (i: number, j: number): THREE.Vector3 | undefined => (j < 0 || j >= nv || (!wrap && (i < 0 || i >= nu)) ? undefined : rows[j]?.[((i % nu) + nu) % nu]);
  const level = new Float64Array(nu * nv);
  const n = new THREE.Vector3();
  const [e, f, mean] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const p = at(i, j) ?? n;
      const near = [at(i - 1, j), at(i + 1, j), at(i, j - 1), at(i, j + 1)];
      e.subVectors(near[1] ?? p, near[0] ?? p);
      f.subVectors(near[3] ?? p, near[2] ?? p);
      n.crossVectors(e, f).normalize();
      if (options.flip === true) n.negate();
      let hollow = 0;
      // Across and along apart, so a groove counts whole though the other direction runs level.
      for (const [a, c] of [[near[0], near[1]], [near[2], near[3]]] as const) {
        if (a === undefined || c === undefined) continue;
        const span = a.distanceTo(c);
        if (span > 1e-6) hollow = Math.max(hollow, mean.addVectors(a, c).multiplyScalar(0.5).sub(p).dot(n) / span);
      }
      level[j * nu + i] = Math.min(1, base + gain * hollow);
    }
  }
  let k = 0;
  const held = b.soot;
  b.soot = () => level[k++] ?? base;
  // Each quad folds along its flatter diagonal, so a face or a flower is the same on both sides.
  b.grid(rows, { wrapU: wrap, flip: options.flip === true, flattest: true });
  b.soot = held;
}

/**
 * A smooth grid whose dirt is told vertex by vertex, for carving too fine to find its own. Its `pierced` cells were drilled: each is black right up to its edges,
 * where a vertex shared with its neighbours would only fade.
 */
export function stainedGridInto(b: CarvedBuilder, rows: Rows, soot: (i: number, j: number) => number, options: { wrapU?: boolean; flip?: boolean; pierced?: (i: number, j: number) => boolean; mark?: (i: number, j: number) => number } = {}): void {
  const [nu, wrap, way] = [rows[0]?.length ?? 0, options.wrapU === true, options.flip === true ? -1 : 1];
  const cells = wrap ? nu : nu - 1;
  if (nu < 2 || rows.length < 2) return;
  const points: THREE.Vector3[] = [];
  for (const row of rows) points.push(...row);
  const normals = points.map(() => new THREE.Vector3());
  const [e, f, zero] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const face = (n: THREE.Vector3, p: number, q: number, r: number): THREE.Vector3 =>
    n.crossVectors(e.subVectors(points[q] ?? zero, points[p] ?? zero), f.subVectors(points[r] ?? zero, points[p] ?? zero)).multiplyScalar(way);
  const bend = (m: THREE.Vector3, n: THREE.Vector3): number => m.dot(n) / Math.max(1e-30, m.length() * n.length());
  const [ac, ag, cd, ca] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const faces: number[] = [];
  const add = (p: number, q: number, r: number, n: THREE.Vector3, offset: number): void => {
    normals[p]?.add(n);
    normals[q]?.add(n);
    normals[r]?.add(n);
    faces.push(offset + p, offset + q, offset + r);
  };
  // Keep the two normals on the flatter diagonal. A drilled cell shares the smooth normals but takes its corners from a second, black copy.
  let drilled = false;
  for (let j = 0; j + 1 < rows.length; j++) {
    for (let i = 0; i < cells; i++) {
      const a = j * nu + i, c = j * nu + ((i + 1) % nu), d = c + nu, g = a + nu;
      const offset = options.pierced?.(i, j) === true ? points.length : 0;
      if (offset > 0) drilled = true;
      if (bend(face(cd, c, d, g), face(ca, c, g, a)) > bend(face(ac, a, c, d), face(ag, a, d, g))) {
        add(c, d, g, cd, offset);
        add(c, g, a, ca, offset);
      } else {
        add(a, c, d, ac, offset);
        add(a, d, g, ag, offset);
      }
    }
  }
  const held = b.soot, mark = b.leaf, base = b.vertexCount;
  for (let copy = 0; copy < (drilled ? 2 : 1); copy++) {
    for (let k = 0; k < points.length; k++) {
      const i = k % nu, j = Math.floor(k / nu);
      b.soot = copy === 0 ? soot(i, j) : 1;
      b.leaf = options.mark?.(i, j);
      b.vertexAt(points[k] ?? zero, normals[k] ?? zero);
    }
  }
  [b.soot, b.leaf] = [held, mark];
  for (let k = 0; k < faces.length; k += 3) {
    const p = faces[k] ?? 0, q = faces[k + 1] ?? 0, r = faces[k + 2] ?? 0;
    b.triangle(base + p, base + (way === 1 ? q : r), base + (way === 1 ? r : q));
  }
}

/** A smooth grid of a leaf whose cuts the finish draws (src/model/finish-carving.ts): `place` tells how far across the leaf from its middle each point lies and how far along from its foot, in metres. */
export function leafGridInto(b: CarvedBuilder, kind: LeafKind, rows: Rows, place: (i: number, j: number) => Vec2, options: { flip?: boolean; wrapU?: boolean } = {}): void {
  stainedGridInto(b, rows, (i, j) => place(i, j)[1] / LEAF.along, { ...options, mark: (i, j) => leafMark(kind, place(i, j)[0]) });
}

/** Marks as such a leaf whatever `add` adds, `place` telling how far across and along each point of it lies. */
export function drawnAs(b: CarvedBuilder, kind: LeafKind, place: (x: number, y: number, z: number) => Vec2, add: () => void): void {
  const held = b.soot;
  b.soot = (x, y, z) => place(x, y, z)[1] / LEAF.along;
  b.leaf = (x, y, z) => leafMark(kind, place(x, y, z)[0]);
  add();
  [b.soot, b.leaf] = [held, undefined];
}

/**
 * A lens: a solid lying in the XY plane, bounded by `rim` (closed, counter-clockwise from the front), whose face rises toward +Z. `face(k, t)` is the
 * point of spoke `k` at `t` from the centre (0) to the rim (1), at each of `rings`; its back is flat at `back`, or `behind(k, t)` when given.
 */
export function lensInto(b: CarvedBuilder, spokes: number, rings: readonly number[], face: (k: number, t: number) => THREE.Vector3, back: number | { rings: readonly number[]; at: (k: number, t: number) => THREE.Vector3 }, options: CarveOptions = {}): void {
  const rows = [0, ...rings].map((t) => Array.from({ length: spokes }, (_, k) => face(k, t)));
  // Rows run outward and columns counter-clockwise, so ∂u × ∂v looks to −Z: turn the front round.
  carvedGridInto(b, rows, { ...options, wrapU: true, flip: true });
  const rim = rows.at(-1) ?? [];
  const behind = typeof back === 'number' ? rim.map((p) => p.clone().setZ(back)) : Array.from({ length: spokes }, (_, k) => back.at(k, 1));
  carvedGridInto(b, [rim, behind], { ...options, wrapU: true, flip: true, gain: 0 });
  if (typeof back === 'number') {
    flatBackInto(b, behind, back, options.backShows === true);
    return;
  }
  carvedGridInto(b, [behind, ...[...back.rings, 0].map((t) => Array.from({ length: spokes }, (_, k) => back.at(k, t)))], { ...options, wrapU: true, flip: true });
}

/** The edge of a grid whose rows run left to right from the lowest up, counter-clockwise from the front. */
function around(rows: Rows): THREE.Vector3[] {
  const side = (end: 0 | -1): THREE.Vector3[] => rows.slice(1, -1).map((row) => row.at(end) ?? new THREE.Vector3());
  return [...(rows[0] ?? []), ...side(-1), ...[...(rows.at(-1) ?? [])].reverse(), ...side(0).reverse()];
}

/** Relief on whatever stands behind it: a stained grid, its rows running left to right from the lowest up, or with `wrapU` round it from the rim to the middle, and what closes it down to the plane z = `back`. */
export function reliefInto(b: CarvedBuilder, rows: Rows, soot: (i: number, j: number) => number, back: number, options: { pierced?: (i: number, j: number) => boolean; mark?: (i: number, j: number) => number; wrapU?: boolean } = {}): void {
  stainedGridInto(b, rows, soot, options);
  const loop = options.wrapU === true ? (rows[0] ?? []) : around(rows);
  b.soot = 0.8;
  b.back(() => { b.grid([loop, loop.map((p) => p.clone().setZ(back))], { wrapU: true, flat: true, flip: true }); });
}

/** A piece of relief: a grid whose rows run left to right from the lowest up, its front toward +Z, closed by a skirt down to a flat back at `back`. */
export function slabInto(b: CarvedBuilder, rows: Rows, back: number, options: CarveOptions = {}): void {
  carvedGridInto(b, rows, options);
  const loop = around(rows);
  const behind = loop.map((p) => p.clone().setZ(back));
  carvedGridInto(b, [loop, behind], { ...options, wrapU: true, flip: true, gain: 0 });
  flatBackInto(b, behind, back, options.backShows === true);
}

/** A volute's section from its eye out: radius and height as shares. The eye, the groove about it, the last turn's roll, and its edge. */
const VOLUTE: readonly Vec2[] = [[0, 0.68], [0.4, 0.36], [0.72, 0.92], [1, 0.4]];

/**
 * The end of a scroll seen from the front: a round boss of `radius` about (x, y) standing from `z0`, with an eye, a groove and one roll whose radius grows
 * by a fifth round the turn, so it reads as wound. `hand` is +1 when it opens counter-clockwise; `start` is the angle where the turn begins.
 */
export function voluteInto(b: CarvedBuilder, x: number, y: number, z0: number, radius: number, height: number, hand: 1 | -1, options: { spokes?: number; start?: number; backShows?: boolean } = {}): void {
  const spokes = options.spokes ?? 8;
  const start = options.start ?? 0;
  lensInto(b, spokes, VOLUTE.slice(1).map(([t]) => t), (k, t) => {
    const a = start + (2 * Math.PI * k) / spokes;
    const r = radius * t * (1 + hand * (0.2 * (k / spokes) - 0.1));
    return new THREE.Vector3(x + r * Math.cos(a), y + r * Math.sin(a), z0 + height * table(VOLUTE, t));
  }, z0 - 0.02, { backShows: options.backShows === true });
}

/** Sections for stems, counter-clockwise from the side to the front to the other side, in shares of the radius: a round, and a flat-backed strap of three strands. */
export const ROUND: readonly Vec2[] = Array.from({ length: 6 }, (_, i) => [Math.cos((Math.PI * i) / 3), Math.sin((Math.PI * i) / 3)] as const);
export const STRANDS: readonly Vec2[] = [[1, 0], [0.72, 0.76], [0.34, 0.5], [0, 1], [-0.34, 0.5], [-0.72, 0.76], [-1, 0]];

/** A stem along a path, closed at both ends: `section` carried along it at the radius given at each point, its front toward `reference`. For arms, scrolls and locks of hair; the finish draws the cuts along a `drawn` one. */
export function stemInto(b: CarvedBuilder, path: readonly THREE.Vector3[], radius: (k: number) => number, section: readonly Vec2[], options: CarveOptions & { reference?: THREE.Vector3; drawn?: LeafKind } = {}): void {
  const reference = options.reference ?? new THREE.Vector3(0, 0, 1);
  const tangent = new THREE.Vector3();
  // Its ends are fans about a point inside the section, off a strap's flat back.
  const middle = section.reduce((sum, [, w]) => sum + w, 0) * (0.4 / section.length);
  const middles: THREE.Vector3[] = [];
  const rows = path.map((p, k) => {
    tangent.subVectors(path[Math.min(path.length - 1, k + 1)] ?? p, path[Math.max(0, k - 1)] ?? p).normalize();
    const side = new THREE.Vector3().crossVectors(tangent, reference).normalize();
    const out = new THREE.Vector3().crossVectors(side, tangent).normalize();
    middles.push(p.clone().addScaledVector(out, radius(k) * middle));
    return section.map(([u, w]) => p.clone().addScaledVector(side, radius(k) * u).addScaledVector(out, radius(k) * w));
  });
  const ring = (p: THREE.Vector3 | undefined): THREE.Vector3[] => section.map(() => (p ?? tangent).clone());
  const all = [ring(middles[0]), ...rows, ring(middles.at(-1))];
  if (options.drawn === undefined) {
    carvedGridInto(b, all, { ...options, wrapU: true, flip: true });
    return;
  }
  // How far along it each row lies, from its first end.
  const come = all.map((_, j) => path.slice(1, j).reduce((sum, p, k) => sum + p.distanceTo(path[k] ?? p), 0));
  leafGridInto(b, options.drawn, all, (i, j) => [(section[i]?.[0] ?? 0) * radius(Math.min(path.length, Math.max(1, j)) - 1), Math.min(LEAF.along, come[j] ?? 0)], { wrapU: true, flip: true });
}

/** 0 below `a`, 1 above `c`, smooth between. */
export function ramp(a: number, c: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (c - a)));
  return t * t * (3 - 2 * t);
}

/** Straight-line interpolation through a table of [t, value] pairs. */
export function table(points: readonly Vec2[], t: number): number {
  let lower = 0, upper = points.length;
  while (lower + 1 < upper) {
    const mid = (lower + upper) >>> 1;
    if ((points[mid]?.[0] ?? 0) < t) lower = mid;
    else upper = mid;
  }
  const from = points[lower], to = points[upper];
  if (from === undefined || to === undefined) return from?.[1] ?? 0;
  return from[1] + ((to[1] - from[1]) * (t - from[0])) / Math.max(1e-9, to[0] - from[0]);
}

/** One level of a mask: how high (−1 the chin's underside, 1 the hairline), how wide there, and how far out at each of COLUMNS from the middle to the edge. */
export type MaskRow = readonly [y: number, half: number, z: readonly [number, number, number, number, number]];
const COLUMNS = [0, 0.22, 0.48, 0.78, 1] as const;

/** A classical face, sculpted by numbers: heights as shares of its half-height, widths of its half-width, depths of the nose's. */
export const FACE: readonly MaskRow[] = [
  [-1, 0.34, [0.3, 0.28, 0.2, 0.08, 0]],
  [-0.9, 0.56, [0.7, 0.67, 0.52, 0.26, 0]],
  [-0.72, 0.76, [0.63, 0.62, 0.55, 0.37, 0]],
  [-0.61, 0.82, [0.77, 0.72, 0.55, 0.4, 0]],
  [-0.53, 0.86, [0.62, 0.61, 0.56, 0.42, 0]],
  [-0.43, 0.9, [0.8, 0.74, 0.57, 0.44, 0]],
  [-0.3, 0.94, [0.76, 0.68, 0.6, 0.47, 0]],
  [-0.23, 0.96, [1, 0.74, 0.63, 0.5, 0]],
  [0.02, 0.99, [0.9, 0.63, 0.62, 0.52, 0]],
  [0.12, 1, [0.79, 0.54, 0.52, 0.45, 0]],
  [0.21, 1, [0.77, 0.56, 0.48, 0.45, 0]],
  [0.32, 1, [0.8, 0.75, 0.73, 0.58, 0]],
  [0.64, 0.95, [0.8, 0.78, 0.7, 0.5, 0]],
  [1, 0.8, [0.6, 0.58, 0.5, 0.32, 0]],
];

/** A lion's: the jaw hangs open under a broad, short muzzle, the brows overhang the eyes. */
export const LION: readonly MaskRow[] = [
  [-1, 0.5, [0.3, 0.3, 0.24, 0.12, 0]],
  [-0.84, 0.64, [0.56, 0.56, 0.48, 0.24, 0]],
  [-0.68, 0.74, [0.54, 0.57, 0.52, 0.28, 0]],
  [-0.58, 0.8, [0.16, 0.16, 0.18, 0.26, 0]],
  [-0.36, 0.86, [0.8, 0.86, 0.78, 0.4, 0]],
  [-0.14, 0.9, [0.9, 0.97, 0.84, 0.46, 0]],
  [0.02, 0.93, [1, 0.88, 0.66, 0.48, 0]],
  [0.18, 0.96, [0.86, 0.72, 0.46, 0.5, 0]],
  [0.32, 1, [0.78, 0.62, 0.3, 0.46, 0]],
  [0.46, 1, [0.74, 0.8, 0.76, 0.62, 0]],
  [0.74, 0.96, [0.64, 0.7, 0.64, 0.5, 0]],
  [1, 0.8, [0.46, 0.48, 0.44, 0.3, 0]],
];

/** The two eyes of a FACE of half-sizes `w` and `h` and reach `depth`: lids and ball as one almond in each socket. */
export function eyesInto(b: CarvedBuilder, w: number, h: number, depth: number, matrix?: THREE.Matrix4): void {
  const mark = b.vertexCount;
  for (const s of [-1, 1]) studInto(b, new THREE.Vector3(s * 0.46 * w, 0.155 * h, 0.48 * depth), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), 0.21 * w, 0.085 * h, 0.1 * depth, 6, { sink: 0.04 * depth, lean: 0.5 });
  if (matrix !== undefined) b.transform(mark, matrix);
}

/** A mask from its table, `w` and `h` its half-sizes and `depth` its reach, its edge about (0, 0) at z = 0 and its back a low cone behind. For a head whose hair or mane is modelled round it. */
export function maskInto(b: CarvedBuilder, table: readonly MaskRow[], w: number, h: number, depth: number, matrix?: THREE.Matrix4): void {
  const mark = b.vertexCount;
  const level = ([y, half, z]: MaskRow, lift: number): THREE.Vector3[] => [
    ...COLUMNS.slice(1).reverse().map((u, k) => new THREE.Vector3(-u * half * w, y * h, lift * depth * (z[4 - k] ?? 0))),
    ...COLUMNS.map((u, k) => new THREE.Vector3(u * half * w, y * h, lift * depth * (z[k] ?? 0))),
  ];
  const [first, last] = [table[0], table.at(-1)];
  if (first === undefined || last === undefined) return;
  // Its under- and upper sides drop straight to the back.
  const rows = [level(first, 0), ...table.map((row) => level(row, 1)), level(last, 0)];
  carvedGridInto(b, rows, { soot: 0.04 });
  const loop = [...(rows[0] ?? []), ...table.slice(1, -1).map((row) => level(row, 0).at(-1) ?? new THREE.Vector3()), ...[...(rows.at(-1) ?? [])].reverse(), ...table.slice(1, -1).map((row) => level(row, 0)[0] ?? new THREE.Vector3()).reverse()];
  carvedGridInto(b, [loop, loop.map(() => new THREE.Vector3(0, 0, -0.3 * depth))], { wrapU: true, flip: true, gain: 0 });
  if (matrix !== undefined) b.transform(mark, matrix);
}
