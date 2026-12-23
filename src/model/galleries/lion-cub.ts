/** The Lion Cub, 66.99.2. See docs/research/galleries.md and The Met's DP244929 and DT8837.
 * Carve one continuous quartzite surface. Coordinates in mm, front paws towards +Z. */
import type { BufferGeometry } from 'three';

import { MeshBuilder } from '../lib/builder.js';

export const LION_CUB = 544077;

function blend(a: number, b: number, radius: number): number {
  const h = Math.max(radius - Math.abs(a - b), 0);
  return Math.min(a, b) - h * h * .25 / radius;
}

function oval(x: number, y: number, z: number, w: number, h: number, d: number): number {
  x /= w;
  y /= h;
  z /= d;
  return (Math.sqrt(x * x + y * y + z * z) - 1) * Math.min(w, h, d);
}

/** The lobes merge below the surface. The damaged ear, sloping cut across the brow and the
 * oblique vein through the muzzle are the easiest landmarks to pick out in the frontal view. */
function stone(x: number, y: number, z: number): number {
  const a = Math.sqrt(x * x + 6.25);
  let d = oval(x, y - 42, z + 2, 46, 40, 96);
  d = blend(d, oval(x, y - 45, z + 71, 52, 40, 46), 11);
  d = blend(d, oval(a - 27, y - 36, z + 71, 32, 35, 42), 9);
  d = blend(d, oval(a - 31, y - 12, z + 56, 23, 14, 35), 6);
  // The curl over the rump, flattening into the haunch toward the tip.
  if (z < -10) {
    const u = z + 74, v = x + 1;
    const arc = Math.sqrt(u * u + v * v) - 32;
    const tail = oval(arc, y - 79 + .007 * v * v + .013 * u * u, Math.max(0, v - 1.5 * u - 32), 8, 7, 14);
    d = blend(d, tail, 5);
  }
  d = blend(d, oval(x, y - 53, z - 33, 48, 46, 48), 15);
  d = blend(d, oval(a - 30, y - 34, z - 39, 22, 34, 42), 11);
  // Two low forelegs, widening again at the paws. The chin rests on the paws.
  d = blend(d, oval(a - 26, y - 15, z - 68, 24, 18, 46), 8);
  d = blend(d, oval(a - 23, y - 15, z - 95, 24, 17, 23), 8);
  if (z > -15) {
    let head = oval(x, y - 76, z - 60, 47, 44, 39);
    head = blend(head, oval(a - 20, y - 71, z - 72, 27, 30, 28), 7);
    head = blend(head, oval(x, y - 53, z - 88, 33, 23, 23), 8);
    head = blend(head, oval(x, y - 67 + .28 * (z - 98), z - 97, 19, 16, 18), 7);
    // Shallow sloping planes below the worn brows, with no invented pupils.
    head = -blend(-head, oval(a - 29, y - 78 + .5 * (a - 29), z - 105, 21, 11, 14), 3);
    let ear = oval(a - 48 - .13 * (y - 93), y - 91, z - 55, 14, 25, 20);
    if (x < 0) ear = -blend(-ear, 101 + .32 * (x + 49) - y, 5);
    d = blend(d, blend(head, ear, 7), 12);
  }
  // Broad contact on the deck. There is no plinth integral to the sculpture.
  return -blend(-d, y, 3);
}

/** Surface nets. One shared vertex per cut cell, pulled part way from its edge crossings to the centre to avoid needle tips.
 * Join the four neighbouring cells around each pierced grid edge with outward winding. */
function sculpt(): BufferGeometry {
  // The grid's lines pass through the eyes, which a wider mesh would else miss.
  const pitch = 6.2;
  const nx = 25, ny = 23, nz = 45;
  const stride = nx * ny;
  const samples = new Float32Array(stride * nz);
  const vertices = new Int32Array(samples.length).fill(-1);
  const builder = new MeshBuilder();
  const axes = [1, nx, stride] as const;
  const X = (x: number): number => x * pitch - 73.4;
  const Y = (y: number): number => y * pitch - 7.5;
  const Z = (z: number): number => z * pitch - 141.3;
  for (let z = 0; z < nz; z++) {
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) samples[x + y * nx + z * stride] = stone(X(x), Y(y), Z(z));
    }
  }

  function face(i: number, u: number, v: number, inside: boolean): void {
    const a = vertices[i] ?? -1, b = vertices[i - u] ?? -1;
    const c = vertices[i - u - v] ?? -1, d = vertices[i - v] ?? -1;
    if (Math.min(a, b, c, d) < 0) throw new Error('Open surface in the Lion Cub');
    if (inside) builder.quad(a, b, c, d);
    else builder.quad(a, d, c, b);
  }

  const corners = [0, 1, nx, nx + 1, stride, stride + 1, stride + nx, stride + nx + 1];
  const values = new Float32Array(8);
  for (let z = 0; z < nz - 1; z++) {
    for (let y = 0; y < ny - 1; y++) {
      for (let x = 0; x < nx - 1; x++) {
        const i = x + y * nx + z * stride;
        let mask = 0;
        for (let j = 0; j < 8; j++) {
          const v = samples[i + (corners[j] ?? 0)] ?? 0;
          values[j] = v;
          if (v < 0) mask |= 1 << j;
        }
        if (!mask || mask === 255) continue;
        let sx = 0, sy = 0, sz = 0, crossings = 0;
        for (let j = 0; j < 7; j++) {
          for (let bit = 1; bit < 8; bit *= 2) {
            if (bit & j) continue;
            const a = values[j] ?? 0, b = values[j + bit] ?? 0;
            if ((a < 0) === (b < 0)) continue;
            const t = a / (a - b);
            sx += bit === 1 ? t : j & 1;
            sy += bit === 2 ? t : (j >> 1) & 1;
            sz += bit === 4 ? t : (j >> 2) & 1;
            crossings++;
          }
        }
        const weight = .88 / crossings;
        const px = X(x + .06 + weight * sx), py = Y(y + .06 + weight * sy), pz = Z(z + .06 + weight * sz);
        // Average the slope over the four parallel edges on each axis.
        let dx = 0, dy = 0, dz = 0;
        for (let j = 0; j < 8; j++) {
          const sample = values[j] ?? 0;
          dx += j & 1 ? sample : -sample;
          dy += j & 2 ? sample : -sample;
          dz += j & 4 ? sample : -sample;
        }
        vertices[i] = builder.vertex(px, py, pz, dx, dy, dz);
        const inside = (mask & 1) !== 0;
        if (((mask & 2) !== 0) !== inside) face(i, axes[1], axes[2], inside);
        if (((mask & 4) !== 0) !== inside) face(i, axes[2], axes[0], inside);
        if (((mask & 16) !== 0) !== inside) face(i, axes[0], axes[1], inside);
      }
    }
  }
  const geometry = builder.build();
  const box = geometry.boundingBox;
  if (!box) throw new Error('Missing cub bounds');
  const { min, max } = box;
  const sx = 1 / (max.x - min.x), sy = 1 / (max.y - min.y), sz = 1 / (max.z - min.z);
  return geometry.translate(-(max.x + min.x) / 2, -min.y, -(max.z + min.z) / 2).scale(sx, sy, sz);
}

let cub: BufferGeometry | undefined;
export const lionCub = (): BufferGeometry => cub ??= sculpt();
