/**
 * Relief carving: smooth grids that find their own hollows, and the closed solids the front's heads, shells and scrolls are built from.
 * A carved grid leaves a little dirt in its hollows by itself: where a vertex lies below the plane of its neighbours, as at the foot of a groove, rain does
 * not rinse the stone. The measure is that depth over the grid's own spacing, so a part keeps its look at any size. The shade there is the light's work.
 * Every solid is closed and wound outward; parts of one carving may overlap (docs/design/spec.md, Build-step API: Solids and sheets).
 */
import * as THREE from 'three';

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

/** A piece of relief: a grid whose rows run left to right from the lowest up, its front toward +Z, closed by a skirt down to a flat back at `back`. */
export function slabInto(b: CarvedBuilder, rows: Rows, back: number, options: CarveOptions = {}): void {
  carvedGridInto(b, rows, options);
  const [first, last] = [rows[0] ?? [], rows.at(-1) ?? []];
  const side = (end: 0 | -1): THREE.Vector3[] => rows.slice(1, -1).map((row) => row.at(end) ?? new THREE.Vector3());
  const loop = [...first, ...side(-1), ...[...last].reverse(), ...side(0).reverse()];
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

/** A stem along a path, closed at both ends: `section` carried along it at the radius given at each point, its front toward `reference`. For arms, scrolls and locks of hair. */
export function stemInto(b: CarvedBuilder, path: readonly THREE.Vector3[], radius: (k: number) => number, section: readonly Vec2[], options: CarveOptions & { reference?: THREE.Vector3 } = {}): void {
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
  carvedGridInto(b, [ring(middles[0]), ...rows, ring(middles.at(-1))], { ...options, wrapU: true, flip: true });
}

/** 0 below `a`, 1 above `c`, smooth between. */
export function ramp(a: number, c: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (c - a)));
  return t * t * (3 - 2 * t);
}

/** Straight-line interpolation through a table of [t, value] pairs. */
export function table(points: readonly Vec2[], t: number): number {
  for (let k = 1; k < points.length; k++) {
    const [a, u] = points[k - 1] ?? [0, 0];
    const [c, v] = points[k] ?? [1, 0];
    if (t <= c) return u + ((v - u) * (t - a)) / Math.max(1e-9, c - a);
  }
  return points.at(-1)?.[1] ?? 0;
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
