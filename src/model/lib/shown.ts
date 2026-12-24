/**
 * Finished shapes without what no one can see of them from where people stand (./thin.ts): every closed part stays closed along vertical lines, and what is
 * left keeps its place, normals, colours and coordinates.
 */
import { BufferAttribute, BufferGeometry } from 'three';

import { bounded } from './bounds.js';
import { kept, PIXEL, thin } from './thin.js';
import type { Limits } from './thin.js';

/** Metres within which a face lies on a plane, and how much an upright one may look up or down. */
const ON = 0.001;
const UPRIGHT = 1e-4;

/** At a metre: a pixel less a twentieth, a turn of 38 degrees at one point of a face five pixels across, and a centimetre and a half inside another part. No part of a building is as thin as `stout`. */
const LIMITS: Limits = { move: 0.95 * PIXEL, turn: 0.65, tint: 0.13, size: 5 * PIXEL, under: 0.015, stout: 0.0025 };

/** Where people see a shape from: their eyes' height over its origin and how near they come to it in plan, on every side or, if it stands against a `wall`, only before it, toward +Z. */
export interface Stand {
  readonly eyes: number;
  readonly out: number;
  readonly wall?: boolean;
}

/** The most metres that count: from further off the page shows the building whole. */
const FAR = 45;

/**
 * A closed shape that is placed at its own size, without the vertices that no one can miss from where people stand. The two numbers of a stand were fitted to
 * lines of sight between the shapes of the finished model and every place where a visitor can go.
 */
export const seenAt = (shape: BufferGeometry, ...stands: readonly Stand[]): BufferGeometry => seen(shape, stands, LIMITS);

/** The same for a shape whose parts hardly run into one another: it does not look for what lies hidden inside, which takes most of the time. */
export const seenPlain = (shape: BufferGeometry, ...stands: readonly Stand[]): BufferGeometry => seen(shape, stands, { ...LIMITS, under: 0 });

/** A closed shape thinned to limits of its own, the same all over, for a work that is looked at from one distance. */
export const thinnedTo = (shape: BufferGeometry, limits: Limits): BufferGeometry => seen(shape, [], limits);

function seen(shape: BufferGeometry, stands: readonly Stand[], limits: Limits): BufferGeometry {
  const triangles = shape.getIndex();
  if (triangles === null) return shape;
  const [position, normal] = [Float32Array.from(shape.getAttribute('position').array), Float32Array.from(shape.getAttribute('normal').array)];
  const [count, index] = [position.length / 3, triangles.array];
  const colour = shape.hasAttribute('color') ? shape.getAttribute('color') : undefined;
  const tone = colour === undefined ? undefined : new Float32Array(count);
  if (colour !== undefined && tone !== undefined) for (let i = 0; i < count; i++) tone[i] = 0.3 * Math.sqrt(colour.getX(i)) + 0.6 * Math.sqrt(colour.getY(i)) + 0.1 * Math.sqrt(colour.getZ(i));
  return only(shape, thin({ position, normal, index }, limits, tone, stands.length === 0 ? undefined : metresTo(position, index, stands)));
}

/** Metres to each vertex from the nearest eye: it is seen from where any face at it is. */
function metresTo(position: Float32Array, index: ArrayLike<number>, stands: readonly Stand[]): Float32Array {
  const count = position.length / 3;
  const [metres, least, face] = [new Float32Array(count).fill(FAR), new Float32Array(count).fill(FAR), new Float64Array(3)];
  for (const { eyes, out } of stands) {
    for (let i = 0; i < count; i++) {
      const drop = eyes - (position[3 * i + 1] ?? 0), near = Math.sqrt(out * out + drop * drop);
      if (near < (least[i] ?? 0)) least[i] = near;
    }
  }
  /** Whether some eye may be nearer to it than those found. */
  const open = (i: number): boolean => (metres[i] ?? 0) > (least[i] ?? 0);
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] ?? 0, index[t + 1] ?? 0, index[t + 2] ?? 0];
    if (!open(a) && !open(b) && !open(c)) continue;
    faceOf(position, index, t, face);
    for (let k = t; k < t + 3; k++) {
      const i = index[k] ?? 0;
      if (open(i)) for (const stand of stands) metres[i] = Math.min(metres[i] ?? FAR, seenFrom(stand, position[3 * i + 1] ?? 0, face[0] ?? 0, face[1] ?? 0, face[2] ?? 0));
    }
  }
  return metres;
}

/** Metres to a point at height y from the nearest eye before the face there, whose unit normal is (nx, ny, nz): one that looks up is seen from further off the higher it is. */
function seenFrom({ eyes, out, wall = false }: Stand, y: number, nx: number, ny: number, nz: number): number {
  const drop = eyes - y;
  const level = Math.sqrt(nx * nx + nz * nz);
  // An eye at `drop` is before the face from this far out along the level part of its normal.
  const need = -ny * drop;
  let far = out;
  if (!wall) {
    if (need > out * level) far = level > 1e-6 ? need / level : FAR;
  } else if (need > out * nz) {
    if (need >= 0 && level > 1e-6 && need * nz >= out * level * level) far = need / level;
    else {
      const aside = Math.abs(nx) > 1e-6 ? (need - nz * out) / nx : FAR;
      far = Math.sqrt(out * out + aside * aside);
    }
  }
  return Math.min(FAR, Math.sqrt(far * far + drop * drop));
}

/**
 * A shape without its upright faces on the plane z = `wall`, or behind it, for one that stands against a wall there: a dentil on its frieze. What is left stays
 * closed along vertical lines.
 */
export function offWall(shape: BufferGeometry, wall = 0): BufferGeometry {
  const triangles = shape.getIndex();
  if (triangles === null) return shape;
  const position = Float32Array.from(shape.getAttribute('position').array);
  return only(shape, unwalled(position, Uint32Array.from(triangles.array), wall));
}

/**
 * Upright faces with other stone against them, which no one sees: the way they look and the plane they lie in, as a place on that axis; and where only part of
 * that plane is covered, from where to where along it and in height.
 */
export type Against = readonly [way: '+x' | '-x' | '+z' | '-z', at: number, along?: readonly [number, number] | undefined, up?: readonly [number, number] | undefined];

/** Metres within which a face lies in such a plane. */
const IN = 2e-4;

/** A shape without its faces that stand against something else. What is left stays closed along vertical lines, as a cut through the building needs (src/model/closure.test.ts). */
export function against(shape: BufferGeometry, ...faces: readonly Against[]): BufferGeometry {
  const left = beside(shape, faces);
  return left === undefined ? shape : only(shape, left);
}

/**
 * The same done to the shape itself, for a merge that its builder has just made and nothing else holds yet: it is still the one that its parts went into, which
 * is how src/build/window-parts.test.ts follows them.
 */
export function strip(shape: BufferGeometry, ...faces: readonly Against[]): BufferGeometry {
  const left = beside(shape, faces);
  return left === undefined ? shape : only(shape, left, shape);
}

/** The triangles of a shape that stand against none of `faces`; nothing if that is all of them. */
function beside(shape: BufferGeometry, faces: readonly Against[]): Uint32Array | undefined {
  const triangles = shape.getIndex();
  if (triangles === null) return undefined;
  const [p, index] = [shape.getAttribute('position').array, triangles.array];
  // Which of the planes each corner lies in, one bit for each.
  const held = new Uint32Array(p.length / 3);
  faces.forEach(([way, at, along = [-Infinity, Infinity], up = [-Infinity, Infinity]], bit) => {
    const [axis, other] = way.endsWith('x') ? [0, 2] : [2, 0];
    for (let i = 0; i < held.length; i++) {
      const [q, y] = [p[3 * i + other] ?? 0, p[3 * i + 1] ?? 0];
      if (Math.abs((p[3 * i + axis] ?? 0) - at) <= IN && q >= along[0] - IN && q <= along[1] + IN && y >= up[0] - IN && y <= up[1] + IN) held[i] = (held[i] ?? 0) | (1 << bit);
    }
  });
  const out = new Uint32Array(index.length);
  let n = 0;
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] ?? 0, index[t + 1] ?? 0, index[t + 2] ?? 0];
    const both = (held[a] ?? 0) & (held[b] ?? 0) & (held[c] ?? 0);
    if (both !== 0 && looks(p, a, b, c, faces[31 - Math.clz32(both)]?.[0] ?? '+x')) continue;
    out[n++] = a;
    out[n++] = b;
    out[n++] = c;
  }
  return n === index.length ? undefined : out.slice(0, n);
}

/** A box of one metre about the upright axis without its sides, for what lies in the ground. */
export const unsided = (box: BufferGeometry): BufferGeometry => against(box, ['+x', 0.5], ['-x', -0.5], ['+z', 0.5], ['-z', -0.5]);

/** `strip` for a window's metal (./window.ts), its frame and bars just merged, in an opening `width` wide: off go the outer sides of the frame, `frame` across, which are on the reveals, and the ends of the bars, which are on the frame. */
export const inOpening = (metal: BufferGeometry, width: number, frame: number): BufferGeometry =>
  strip(metal, ['-x', -width / 2], ['+x', width / 2], ['-x', frame - width / 2], ['+x', width / 2 - frame]);

/** Whether the triangle a, b, c, which lies in a plane across that axis, looks that way. */
function looks(p: ArrayLike<number>, a: number, b: number, c: number, way: Against[0]): boolean {
  const k = way.endsWith('x') ? 2 : 0;
  // The part of its normal along x is ey fz − ez fy, along z ex fy − ey fx.
  const at = (i: number, j: number): number => p[3 * i + j] ?? 0;
  const turn = (at(b, 1) - at(a, 1)) * (at(c, k) - at(a, k)) - (at(b, k) - at(a, k)) * (at(c, 1) - at(a, 1));
  return (k === 2 ? turn : -turn) * (way.startsWith('+') ? 1 : -1) > 0;
}

/** `index` without the upright faces that lie on the plane z = `wall` or behind it. */
function unwalled(position: Float32Array, index: Uint32Array, wall: number): Uint32Array {
  const face = new Float64Array(3);
  const out = new Uint32Array(index.length);
  let n = 0;
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] ?? 0, index[t + 1] ?? 0, index[t + 2] ?? 0];
    if (Math.max(position[3 * a + 2] ?? 0, position[3 * b + 2] ?? 0, position[3 * c + 2] ?? 0) <= wall + ON) {
      faceOf(position, index, t, face);
      if (Math.abs(face[1] ?? 0) <= UPRIGHT) continue;
    }
    out[n++] = a;
    out[n++] = b;
    out[n++] = c;
  }
  return out.slice(0, n);
}

/** The triangles `triangles` of a shape, with the vertices they use, in `out`, which may be the shape itself. */
function only(shape: BufferGeometry, triangles: Uint32Array, out = new BufferGeometry()): BufferGeometry {
  const { index, pick } = kept(triangles, shape.getAttribute('position').count);
  for (const [name, { array, itemSize, normalized }] of Object.entries(shape.attributes)) {
    const left = pick(array, itemSize);
    out.setAttribute(name, new BufferAttribute(array instanceof Uint8Array ? Uint8Array.from(left) : left, itemSize, normalized));
  }
  out.setIndex(new BufferAttribute(out.getAttribute('position').count > 65535 ? index : Uint16Array.from(index), 1));
  return bounded(out);
}

/** The unit normal of the triangle at `t`, into `n`. */
function faceOf(p: Float32Array, index: ArrayLike<number>, t: number, n: Float64Array): void {
  const a = 3 * (index[t] ?? 0), b = 3 * (index[t + 1] ?? 0), c = 3 * (index[t + 2] ?? 0);
  const ax = p[a] ?? 0, ay = p[a + 1] ?? 0, az = p[a + 2] ?? 0;
  const ex = (p[b] ?? 0) - ax, ey = (p[b + 1] ?? 0) - ay, ez = (p[b + 2] ?? 0) - az, fx = (p[c] ?? 0) - ax, fy = (p[c + 1] ?? 0) - ay, fz = (p[c + 2] ?? 0) - az;
  const x = ey * fz - ez * fy, y = ez * fx - ex * fz, z = ex * fy - ey * fx, long = Math.sqrt(x * x + y * y + z * z) || 1;
  n[0] = x / long;
  n[1] = y / long;
  n[2] = z / long;
}
