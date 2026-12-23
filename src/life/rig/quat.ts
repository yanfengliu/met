/** Turns in flat arrays, four numbers each: x, y, z, w. */

export function setAxis(out: Float32Array, i: number, x: number, y: number, z: number, angle: number): void {
  const s = Math.sin(angle / 2);
  out[i] = x * s;
  out[i + 1] = y * s;
  out[i + 2] = z * s;
  out[i + 3] = Math.cos(angle / 2);
}

/** `out[k]` = `a[i]` then `b[j]`, in the frame `a` makes. `out` may be either. */
export function multiply(a: Float32Array, i: number, b: Float32Array, j: number, out: Float32Array, k: number): void {
  const ax = a[i] ?? 0, ay = a[i + 1] ?? 0, az = a[i + 2] ?? 0, aw = a[i + 3] ?? 0, bx = b[j] ?? 0, by = b[j + 1] ?? 0, bz = b[j + 2] ?? 0, bw = b[j + 3] ?? 0;
  out[k] = aw * bx + ax * bw + ay * bz - az * by;
  out[k + 1] = aw * by - ax * bz + ay * bw + az * bx;
  out[k + 2] = aw * bz + ax * by - ay * bx + az * bw;
  out[k + 3] = aw * bw - ax * bx - ay * by - az * bz;
}

/** `out[k]` = `a[i]` undone, then `b[j]`: what `b` is as seen from `a`. */
export function within(a: Float32Array, i: number, b: Float32Array, j: number, out: Float32Array, k: number): void {
  const ax = -(a[i] ?? 0), ay = -(a[i + 1] ?? 0), az = -(a[i + 2] ?? 0), aw = a[i + 3] ?? 0, bx = b[j] ?? 0, by = b[j + 1] ?? 0, bz = b[j + 2] ?? 0, bw = b[j + 3] ?? 0;
  out[k] = aw * bx + ax * bw + ay * bz - az * by;
  out[k + 1] = aw * by - ax * bz + ay * bw + az * bx;
  out[k + 2] = aw * bz + ax * by - ay * bx + az * bw;
  out[k + 3] = aw * bw - ax * bx - ay * by - az * bz;
}

export function normalize(q: Float32Array, i: number): void {
  const l = Math.sqrt((q[i] ?? 0) ** 2 + (q[i + 1] ?? 0) ** 2 + (q[i + 2] ?? 0) ** 2 + (q[i + 3] ?? 0) ** 2);
  if (l < 1e-6) {
    q[i] = q[i + 1] = q[i + 2] = 0;
    q[i + 3] = 1;
    return;
  }
  for (let c = 0; c < 4; c++) q[i + c] = (q[i + c] ?? 0) / l;
}

/** `out[k]` = from `a[i]` a share `t` of the way to `b[j]`, the short way round. */
export function between(a: Float32Array, i: number, b: Float32Array, j: number, t: number, out: Float32Array, k: number): void {
  const dot = (a[i] ?? 0) * (b[j] ?? 0) + (a[i + 1] ?? 0) * (b[j + 1] ?? 0) + (a[i + 2] ?? 0) * (b[j + 2] ?? 0) + (a[i + 3] ?? 0) * (b[j + 3] ?? 0), s = dot < 0 ? -t : t;
  for (let c = 0; c < 4; c++) out[k + c] = (a[i + c] ?? 0) * (1 - t) + (b[j + c] ?? 0) * s;
  normalize(out, k);
}

/** A turn from three axes that stand square to each other: where X, Y and Z go. */
export function fromAxes(out: Float32Array, k: number, xx: number, xy: number, xz: number, yx: number, yy: number, yz: number, zx: number, zy: number, zz: number): void {
  const trace = xx + yy + zz;
  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1);
    out[k + 3] = 0.25 / s;
    out[k] = (yz - zy) * s;
    out[k + 1] = (zx - xz) * s;
    out[k + 2] = (xy - yx) * s;
  } else if (xx > yy && xx > zz) {
    const s = 2 * Math.sqrt(1 + xx - yy - zz);
    out[k + 3] = (yz - zy) / s;
    out[k] = 0.25 * s;
    out[k + 1] = (yx + xy) / s;
    out[k + 2] = (zx + xz) / s;
  } else if (yy > zz) {
    const s = 2 * Math.sqrt(1 + yy - xx - zz);
    out[k + 3] = (zx - xz) / s;
    out[k] = (yx + xy) / s;
    out[k + 1] = 0.25 * s;
    out[k + 2] = (zy + yz) / s;
  } else {
    const s = 2 * Math.sqrt(1 + zz - xx - yy);
    out[k + 3] = (xy - yx) / s;
    out[k] = (zx + xz) / s;
    out[k + 1] = (zy + yz) / s;
    out[k + 2] = 0.25 * s;
  }
}
