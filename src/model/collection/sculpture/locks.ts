/** A low carved ridge on the skull swept along each lock. Use the distance on the
 * projected head, so strokes turn naturally over the crown without adding a seam. */
import type { Node } from './carve.js';
import { clamp, mix, noise, smooth } from './vec.js';

type Segment = readonly [number, number, number, number, number, number, number, number, number];
export function crests(paths: readonly (readonly Node[])[], width = 1): (x: number, y: number, z: number) => number {
  const strokes: Segment[] = [];
  const project = ([x, y, z, r]: Node): Node => {
    const k = 92 / Math.hypot(x, y - 5, z + 12);
    return [k * x, k * (y - 5), k * (z + 12), r * width];
  };
  for (const path of paths) {
    const stations = path.map(project);
    for (const [i, [x, y, z, w]] of stations.entries()) {
      const p = stations[i + 1];
      if (!p) continue;
      const u = p[0] - x, v = p[1] - y, a = p[2] - z;
      const length = u * u + v * v + a * a;
      if (length > .001) strokes.push([x, y, z, u, v, a, 1 / length, w, p[3]]);
    }
  }
  // Work on one side of a parting. Give either side its own rhythm.
  return (x, y, z) => {
    const k = 92 / Math.hypot(x, y - 5, z + 12);
    const px = Math.abs(x) * k, py = (y - 5) * k + 2 * Math.sin(.23 * x + .15 * z), pz = (z + 12) * k;
    let value = 0;
    for (const e of strokes) {
      const dx = px - e[0], dy = py - e[1], dz = pz - e[2];
      if (dx * dx + dy * dy + dz * dz > 2500) continue;
      const t = clamp((dx * e[3] + dy * e[4] + dz * e[5]) * e[6], 0, 1);
      const r = mix(e[7], e[8], t);
      const d = ((dx - t * e[3]) ** 2 + (dy - t * e[4]) ** 2 + (dz - t * e[5]) ** 2) / (r * r);
      if (d >= 2.7) continue;
      value = Math.max(value, r * (1 - smooth(0, 1.96, d)) * (.78 + .25 * Math.cos(6 * d)));
    }
    return value * (1 + .11 * noise(x / 8, y / 8, z / 8));
  };
}
