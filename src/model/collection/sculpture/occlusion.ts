/** Self-shading for sculpture under diffuse skylight. Integrate the cosine-weighted
 * visible sky of the carving from a deterministic spiral of orthographic depth maps.
 * Bake once, in the builder. No camera data, texture upload or per-frame pass. */
import type { Sculpture } from './installation.js';
import { clamp } from './vec.js';

/** Bounds of a closed shell. */
export function boundsOf(points: Float32Array): { min: number[]; max: number[] } {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const p = points[i + j] ?? 0;
      min[j] = Math.min(p, min[j] ?? Infinity);
      max[j] = Math.max(p, max[j] ?? -Infinity);
    }
  }
  return { min, max };
}

/** For each texel centre inside a front-facing triangle, keep the closest surface. */
export function raster(x: Float32Array, y: Float32Array, z: Float32Array, index: Uint32Array | Uint16Array, size: number, depth: Float32Array): void {
  depth.fill(-Infinity);
  for (let i = 0; i < index.length; i += 3) {
    const ia = index[i] ?? 0, ib = index[i + 1] ?? 0, ic = index[i + 2] ?? 0;
    const ax = x[ia] ?? 0, ay = y[ia] ?? 0;
    const bx = x[ib] ?? 0, by = y[ib] ?? 0;
    const cx = x[ic] ?? 0, cy = y[ic] ?? 0;
    const dx = bx - ax, dy = by - ay, ex = cx - ax, ey = cy - ay;
    const area = dx * ey - dy * ex;
    if (area <= .00001) continue;
    const left = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), right = Math.min(size - 1, Math.floor(Math.max(ax, bx, cx)));
    const bottom = Math.max(0, Math.ceil(Math.min(ay, by, cy))), top = Math.min(size - 1, Math.floor(Math.max(ay, by, cy)));
    if (left > right || bottom > top) continue;
    const az = z[ia] ?? 0, bz = z[ib] ?? 0, cz = z[ic] ?? 0;
    const u = (bz - az) / area, v = (cz - az) / area;
    for (let row = bottom; row <= top; row++) {
      let b = (left - ax) * ey - (row - ay) * ex;
      let c = (row - ay) * dx - (left - ax) * dy;
      let pixel = row * size + left;
      for (let col = left; col <= right; col++, pixel++, b += ey, c -= dy) {
        if (b < 0 || c < 0 || b + c > area) continue;
        const d = az + b * u + c * v;
        if (d > (depth[pixel] ?? -Infinity)) depth[pixel] = d;
      }
    }
  }
}

/** One edge-aware averaging pass, entirely within each connected part. */
function diffuse(shade: Float32Array, index: Uint32Array, normal: Float32Array): void {
  const sum = new Float32Array(shade.length), weight = new Float32Array(shade.length);
  const add = (a: number, b: number): void => {
    let w = 0;
    for (let j = 0; j < 3; j++) w += (normal[a * 3 + j] ?? 0) * (normal[b * 3 + j] ?? 0);
    if (w <= .36) return;
    sum[a] = (sum[a] ?? 0) + w * (shade[b] ?? 0);
    weight[a] = (weight[a] ?? 0) + w;
  };
  for (let j = 0; j < index.length; j += 3) {
    const a = index[j] ?? 0, b = index[j + 1] ?? 0, c = index[j + 2] ?? 0;
    add(a, b);
    add(b, c);
    add(c, a);
  }
  for (let i = 0; i < shade.length; i++) shade[i] = (1.9 * (shade[i] ?? 0) + (sum[i] ?? 0)) / (1.9 + (weight[i] ?? 0));
}

/** Axis of the gallery's local lamp. Also used to cast the shadow onto the stand. */
export const KEY = [-.46, .8, .39] as const;

export function incidentSky({ mesh }: Sculpture, samples: number, size: number): Float32Array {
  const { position, normal, index } = mesh;
  const { min, max } = boundsOf(position);
  const [mx = 0, my = 0, mz = 0] = max.map((v, j) => (v + (min[j] ?? 0)) * .5);
  const scale = (size - 4) / Math.hypot(...max.map((v, j) => v - (min[j] ?? 0)));
  const n = position.length / 3, depth = new Float32Array(size * size);
  const weight = new Float32Array(n), shadow = new Float32Array(n);
  const x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n);
  for (let s = 0; s < samples; s++) {
    const a = s * 2.399963229728653, h = (s + .5) * 2 / samples - 1;
    const r = Math.sqrt(1 - h * h), u = Math.sin(a), v = Math.cos(a);
    const dx = r * u, dz = r * v;
    for (let j = 0; j < n; j++) {
      const px = ((position[3 * j] ?? 0) - mx) * scale;
      const py = ((position[3 * j + 1] ?? 0) - my) * scale;
      const pz = ((position[3 * j + 2] ?? 0) - mz) * scale;
      x[j] = px * v - pz * u + size * .5;
      y[j] = r * py - h * (u * px + v * pz) + size * .5;
      z[j] = dx * px + h * py + dz * pz;
    }
    raster(x, y, z, index, size, depth);
    const lamp = Math.max(0, dx * KEY[0] + h * KEY[1] + dz * KEY[2]);
    const light = 1 + .36 * h + 3.8 * lamp ** 6;
    for (let j = 0; j < n; j++) {
      const f = (normal[3 * j] ?? 0) * dx + (normal[3 * j + 1] ?? 0) * h + (normal[3 * j + 2] ?? 0) * dz;
      if (f <= 0) continue;
      const w = f * light;
      weight[j] = (weight[j] ?? 0) + w;
      const k = Math.round(y[j] ?? 0) * size + Math.round(x[j] ?? 0);
      const gap = (depth[k] ?? -Infinity) - (z[j] ?? 0);
      // The texel is up to a half diagonal off the vertex. Allow more depth on a grazing surface.
      const beyond = gap - .74 / f;
      if (beyond <= 0) continue;
      const opacity = Math.min(1, beyond * .7) / (1 + gap * gap * 9 / (size * size));
      shadow[j] = (shadow[j] ?? 0) + w * opacity;
    }
  }
  for (let j = 0; j < n; j++) shadow[j] = (shadow[j] ?? 0) / Math.max(.001, weight[j] ?? 0);
  diffuse(shadow, index, normal);
  diffuse(shadow, index, normal);
  return shadow;
}

/** Leave some bounce in deep cavities. The finish is slightly duller in a recess. */
export function shadeSurface(sculpture: Sculpture, near: boolean): void {
  const occlusion = incidentSky(sculpture, near ? 28 : 10, near ? 356 : 128);
  const { colour, finish } = sculpture;
  for (let j = 0; j < occlusion.length; j++) {
    const amount = clamp(occlusion[j] ?? 0, 0, 1);
    const shade = .12 + .88 * (1 - amount) ** 1.62;
    colour[j * 3] = (colour[j * 3] ?? 0) * (shade + .04 * amount);
    colour[j * 3 + 1] = (colour[j * 3 + 1] ?? 0) * shade;
    colour[j * 3 + 2] = (colour[j * 3 + 2] ?? 0) * (shade - .045 * amount);
    finish[j * 2] = Math.min(.97, (finish[j * 2] ?? 0) + .12 * amount);
  }
}
