/** Small vector and rotation helpers on plain tuples: the kit's bookkeeping maths (the hot loops work on scalars). */
export type V3 = readonly [number, number, number];

/** A colour '#rrggbb' in sRGB as its linear red, green and blue, as three.js's Color reads it (held by ./vec.test.ts). */
export function linearOfHex(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  const linear = (byte: number): number => {
    const c = byte / 255;
    return c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4);
  };
  return [linear((value >> 16) & 255), linear((value >> 8) & 255), linear(value & 255)];
}
/** A rotation as its three columns: where the local x, y and z axes point. */
export type M3 = readonly [V3, V3, V3];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const dist = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const mad = (a: V3, b: V3, s: number): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export function norm(a: V3): V3 {
  const l = len(a);
  return l > 1e-12 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0];
}

export const X: V3 = [1, 0, 0];
export const Y: V3 = [0, 1, 0];
export const Z: V3 = [0, 0, 1];
export const I3: M3 = [X, Y, Z];
export const RAD = Math.PI / 180;

/** Rotation applied to a vector: `m`'s columns weighted by `v`. */
export const rot = (m: M3, v: V3): V3 => [
  m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2],
  m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2],
  m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2],
];
/** a·b: first b, then a. */
export const mm = (a: M3, b: M3): M3 => [rot(a, b[0]), rot(a, b[1]), rot(a, b[2])];
export const transpose = (m: M3): M3 => [
  [m[0][0], m[1][0], m[2][0]],
  [m[0][1], m[1][1], m[2][1]],
  [m[0][2], m[1][2], m[2][2]],
];

/** Rotation by `angle` radians about a unit `axis` (right-handed). */
export function axisAngle(axis: V3, angle: number): M3 {
  const [x, y, z] = norm(axis);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;
  return [
    [t * x * x + c, t * x * y + s * z, t * x * z - s * y],
    [t * x * y - s * z, t * y * y + c, t * y * z + s * x],
    [t * x * z + s * y, t * y * z - s * x, t * z * z + c],
  ];
}
export const rotX = (deg: number): M3 => axisAngle(X, deg * RAD);
export const rotY = (deg: number): M3 => axisAngle(Y, deg * RAD);
export const rotZ = (deg: number): M3 => axisAngle(Z, deg * RAD);

/** An orthonormal basis whose y axis is `axis`, its z axis as near `front` as that allows (x = y × z). */
export function basisFrom(axis: V3, front: V3): M3 {
  const y = norm(axis);
  let z = sub(front, mul(y, dot(front, y)));
  if (len(z) < 1e-6) {
    const other: V3 = Math.abs(y[0]) < 0.9 ? X : Z;
    z = sub(other, mul(y, dot(other, y)));
  }
  z = norm(z);
  return [cross(y, z), y, z];
}

/** The shortest rotation taking unit vector `a` to unit vector `b`. */
export function between(a: V3, b: V3): M3 {
  const c = cross(a, b);
  const s = len(c);
  const d = dot(a, b);
  if (s < 1e-9) return d > 0 ? I3 : axisAngle(Math.abs(a[0]) < 0.9 ? cross(a, X) : cross(a, Z), Math.PI);
  return axisAngle(mul(c, 1 / s), Math.atan2(s, d));
}

export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export function smooth(a: number, b: number, v: number): number {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

/** A repeatable hash of an integer lattice point to 0..1. */
export function hash(i: number, j = 0, k = 0): number {
  let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(k | 0, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Smooth value noise in one, two or three dimensions, −1..1. */
export function noise(x: number, y = 0, z = 0): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const fx = x - xi;
  const fy = y - yi;
  const fz = z - zi;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const w = fz * fz * (3 - 2 * fz);
  const a = hash(xi, yi, zi), b = hash(xi, yi + 1, zi);
  const x00 = a + (hash(xi + 1, yi, zi) - a) * u;
  const x10 = b + (hash(xi + 1, yi + 1, zi) - b) * u;
  const y0 = x00 + (x10 - x00) * v;
  if (w === 0) return y0 * 2 - 1;
  const c = hash(xi, yi, zi + 1), d = hash(xi, yi + 1, zi + 1);
  const x01 = c + (hash(xi + 1, yi, zi + 1) - c) * u;
  const x11 = d + (hash(xi + 1, yi + 1, zi + 1) - d) * u;
  const y1 = x01 + (x11 - x01) * v;
  return (y0 + (y1 - y0) * w) * 2 - 1;
}
