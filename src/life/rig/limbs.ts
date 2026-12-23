/** Two bones and a hinge: puts an ankle on its tread, or a hand on a phone, by turning the thigh and shin or the upper arm and forearm. */
import { fromAxes } from './quat.js';

export interface Reach {
  /** Where the hinge came to lie. */
  x: number;
  y: number;
  z: number;
}

const knee: Reach = { x: 0, y: 0, z: 0 };

/**
 * World turns for a leg from the hip at `h` to the ankle at `a`: `thigh` and `shin` are the bones' lengths and `f` is the way the knee points.
 * Writes the thigh to `out[i]` and the shin to `out[j]`. A leg too short for its target stays straight and points at it.
 */
export function leg(out: Float32Array, i: number, j: number, hx: number, hy: number, hz: number, ax: number, ay: number, az: number, thigh: number, shin: number, fx: number, fy: number, fz: number): Reach {
  let dx = ax - hx, dy = ay - hy, dz = az - hz;
  const far = Math.sqrt(dx * dx + dy * dy + dz * dz), long = Math.min((thigh + shin) * 0.9995, Math.max(Math.abs(thigh - shin) * 1.02, far));
  dx /= far;
  dy /= far;
  dz /= far;
  const cos = (thigh * thigh + long * long - shin * shin) / (2 * thigh * long), sin = Math.sqrt(Math.max(0, 1 - cos * cos));
  // The part of the knee's direction that is square to the line from hip to ankle.
  const p = fx * dx + fy * dy + fz * dz;
  let kx = fx - dx * p, ky = fy - dy * p, kz = fz - dz * p;
  const kl = Math.sqrt(kx * kx + ky * ky + kz * kz) + 1e-9;
  kx /= kl;
  ky /= kl;
  kz /= kl;
  // The hinge: up the leg crossed with the way the knee points, which is the wearer's left.
  const nx = -(dy * kz - dz * ky), ny = -(dz * kx - dx * kz), nz = -(dx * ky - dy * kx);
  knee.x = hx + (dx * cos + kx * sin) * thigh;
  knee.y = hy + (dy * cos + ky * sin) * thigh;
  knee.z = hz + (dz * cos + kz * sin) * thigh;
  const ex = hx + dx * long, ey = hy + dy * long, ez = hz + dz * long;
  bone(out, i, (hx - knee.x) / thigh, (hy - knee.y) / thigh, (hz - knee.z) / thigh, nx, ny, nz);
  bone(out, j, (knee.x - ex) / shin, (knee.y - ey) / shin, (knee.z - ez) / shin, nx, ny, nz);
  return knee;
}

/** A bone whose Y runs along `y` and whose X is the hinge. */
function bone(out: Float32Array, i: number, yx: number, yy: number, yz: number, nx: number, ny: number, nz: number): void {
  fromAxes(out, i, nx, ny, nz, yx, yy, yz, ny * yz - nz * yy, nz * yx - nx * yz, nx * yy - ny * yx);
}

/**
 * World turns for an arm from the shoulder at `s` to the wrist at `w`; `e` is the way the elbow points. On the left arm the bones run along +X and the elbow folds about −Y; on the right (`side` −1) along −X and about +Y.
 */
export function arm(out: Float32Array, i: number, j: number, side: number, sx: number, sy: number, sz: number, wx: number, wy: number, wz: number, upper: number, fore: number, ex: number, ey: number, ez: number): void {
  let dx = wx - sx, dy = wy - sy, dz = wz - sz;
  const far = Math.sqrt(dx * dx + dy * dy + dz * dz), long = Math.min((upper + fore) * 0.998, Math.max(Math.abs(upper - fore) * 1.05, far));
  dx /= far;
  dy /= far;
  dz /= far;
  const cos = (upper * upper + long * long - fore * fore) / (2 * upper * long), sin = Math.sqrt(Math.max(0, 1 - cos * cos));
  const p = ex * dx + ey * dy + ez * dz;
  let kx = ex - dx * p, ky = ey - dy * p, kz = ez - dz * p;
  const kl = Math.sqrt(kx * kx + ky * ky + kz * kz) + 1e-9;
  kx /= kl;
  ky /= kl;
  kz /= kl;
  const mx = sx + (dx * cos + kx * sin) * upper, my = sy + (dy * cos + ky * sin) * upper, mz = sz + (dz * cos + kz * sin) * upper;
  const tx = sx + dx * long, ty = sy + dy * long, tz = sz + dz * long;
  // Both bones share the hinge as their Y: square to the plane of the arm.
  const hx = (dy * kz - dz * ky) * side, hy = (dz * kx - dx * kz) * side, hz = (dx * ky - dy * kx) * side;
  along(out, i, ((mx - sx) / upper) * side, ((my - sy) / upper) * side, ((mz - sz) / upper) * side, hx, hy, hz);
  along(out, j, ((tx - mx) / fore) * side, ((ty - my) / fore) * side, ((tz - mz) / fore) * side, hx, hy, hz);
}

/** A bone whose X runs along `x` and whose Y is the hinge. */
function along(out: Float32Array, i: number, xx: number, xy: number, xz: number, yx: number, yy: number, yz: number): void {
  fromAxes(out, i, xx, xy, xz, yx, yy, yz, xy * yz - xz * yy, xz * yx - xx * yz, xx * yy - xy * yx);
}
