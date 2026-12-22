/** Smooth the cut from one facet to the next while keeping creases sharp
 * where a finger meets the palm, or the edge of the lip turns under. */
import type { Out } from './out.js';

type Mask = (x: number, y: number, z: number) => number;

export function polish(o: Out, first: number, index: number, mask: Mask): void {
  if (o.far) return;
  const n = o.vertexCount - first;
  const weight = new Float32Array(n), sum = new Float32Array(3 * n), count = new Float32Array(n);
  let lo = o.idx.length, hi = 0;
  for (let i = 0; i < n; i++) {
    const k = (i + first) * 3;
    weight[i] = mask(o.pos[k] ?? 0, o.pos[k + 1] ?? 0, o.pos[k + 2] ?? 0);
  }
  for (let i = index; i < o.idx.length; i++) {
    if (weight[(o.idx[i] ?? 0) - first]) { lo = Math.min(lo, i - i % 3); hi = i + 3 - i % 3; }
  }
  const link = (i: number, j: number): void => {
    const k = i - first;
    if (!weight[k]) return;
    count[k] = (count[k] ?? 0) + 1;
    for (let c = 0; c < 3; c++) {
      const m = 3 * k + c;
      sum[m] = (sum[m] ?? 0) + (o.nor[3 * j + c] ?? 0);
    }
  };
  for (let pass = 0; pass < 3; pass++) {
    count.fill(0);
    sum.fill(0);
    for (let i = lo; i < hi; i += 3) {
      const a = o.idx[i] ?? 0, b = o.idx[i + 1] ?? 0, c = o.idx[i + 2] ?? 0;
      link(a, b);
      link(b, c);
      link(c, a);
    }
    for (let i = 0; i < n; i++) {
      const w = weight[i] ?? 0, total = count[i] ?? 0;
      if (!w || !total) continue;
      const k = (i + first) * 3;
      const nx = (o.nor[k] ?? 0) * (1 - w) + (sum[3 * i] ?? 0) * w / total;
      const ny = (o.nor[k + 1] ?? 0) * (1 - w) + (sum[3 * i + 1] ?? 0) * w / total;
      const nz = (o.nor[k + 2] ?? 0) * (1 - w) + (sum[3 * i + 2] ?? 0) * w / total;
      const s = 1 / Math.hypot(nx, ny, nz);
      o.nor[k] = Math.fround(nx * s);
      o.nor[k + 1] = Math.fround(ny * s);
      o.nor[k + 2] = Math.fround(nz * s);
    }
  }
}
