/**
 * Holds the light field against rays (npm run light -- --check): at places drawn evenly over the surfaces of a region, the light the page would read from the probes
 * and the light a few hundred rays find there. It measures what the grids cannot say: light leaking through a wall, and shade narrower than a probe's step.
 * No imports at run time.
 */
import type { LightScene } from './scene.js';
import type { TriangleSet } from './tracer.js';

interface Region { readonly name: string; readonly inside: (x: number, y: number, z: number) => boolean }

const REGIONS: readonly Region[] = [
  { name: 'front', inside: (x, y, z) => Math.abs(x) < 33 && y > 4 && y < 27 && z > -0.6 && z < 3.6 },
  { name: 'vestibule and Great Hall', inside: (x, y, z) => Math.abs(x) < 31 && y > 4.05 && y < 21 && z > -31.5 && z < -1.9 },
  { name: 'galleries', inside: () => true },
];

/** `count` places a region, six numbers each: the place, a little off its surface, and the way it faces. */
export function surfacePoints(set: TriangleSet, rooms: LightScene['rooms'], seed: number, count: number): { points: Float32Array; regions: string[] } {
  const { triangles, words } = set;
  const total = words.length;
  let state = seed >>> 0;
  const chance = (): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  const inRoom = (x: number, y: number, z: number): boolean => {
    const i = Math.floor((x - rooms.minX) / rooms.cell);
    const j = Math.floor((z - rooms.minZ) / rooms.cell);
    if (i < 0 || j < 0 || i >= rooms.width || j >= rooms.depth) return false;
    return rooms.floors.some((f) => y > f.level + 0.05 && y < f.level + 3.4 && f.cells[i + rooms.width * j] === 1);
  };
  const points = new Float32Array(REGIONS.length * count * 6);
  REGIONS.forEach((region, r) => {
    const inside = region.name === 'galleries' ? inRoom : region.inside;
    const sums = new Float64Array(total);
    let sum = 0;
    for (let i = 0; i < total; i += 1) {
      const t = i * 9;
      const [e1x, e1y, e1z] = [triangles[t + 3] ?? 0, triangles[t + 4] ?? 0, triangles[t + 5] ?? 0];
      const [e2x, e2y, e2z] = [triangles[t + 6] ?? 0, triangles[t + 7] ?? 0, triangles[t + 8] ?? 0];
      // Whole triangles near the region count; the point itself is tested below.
      if (((words[i] ?? 0) >>> 24) <= 1) {
        const near = [0.33, 0.1, 0.8].some((u) => [0.33, 0.1].some((v) => inside((triangles[t] ?? 0) + e1x * u + e2x * v, (triangles[t + 1] ?? 0) + e1y * u + e2y * v, (triangles[t + 2] ?? 0) + e1z * u + e2z * v)));
        if (near) sum += Math.hypot(e1y * e2z - e1z * e2y, e1z * e2x - e1x * e2z, e1x * e2y - e1y * e2x);
      }
      sums[i] = sum;
    }
    for (let k = 0; k < count; k += 1) {
      for (let tries = 0; tries < 200; tries += 1) {
        const want = chance() * sum;
        let lo = 0;
        let hi = total - 1;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if ((sums[mid] ?? 0) < want) lo = mid + 1;
          else hi = mid;
        }
        const t = lo * 9;
        let [u, v] = [chance(), chance()];
        if (u + v > 1) [u, v] = [1 - u, 1 - v];
        const e1 = [triangles[t + 3] ?? 0, triangles[t + 4] ?? 0, triangles[t + 5] ?? 0] as const;
        const e2 = [triangles[t + 6] ?? 0, triangles[t + 7] ?? 0, triangles[t + 8] ?? 0] as const;
        const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]] as const;
        const l = Math.hypot(...n) || 1;
        const p = [0, 1, 2].map((a) => (triangles[t + a] ?? 0) + (e1[a] ?? 0) * u + (e2[a] ?? 0) * v + ((n[a] ?? 0) / l) * 4e-3) as [number, number, number];
        if (!inside(...p)) continue;
        points.set([...p, n[0] / l, n[1] / l, n[2] / l], (r * count + k) * 6);
        break;
      }
    }
  });
  return { points, regions: REGIONS.map((r) => r.name) };
}

const at = (sorted: readonly number[], share: number): number => sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] ?? NaN;

/** A line for each region: how the field's light compares, and the worst places. */
export function report(points: Float32Array, pairs: Float32Array, regions: readonly string[]): string[] {
  const each = pairs.length / 2 / regions.length;
  return regions.flatMap((name, r) => {
    const rows: { readonly ratio: number; readonly field: number; readonly rays: number; readonly at: string }[] = [];
    for (let i = r * each; i < (r + 1) * each; i += 1) {
      const rays = pairs[2 * i + 1] ?? 0;
      if (rays <= 0) continue;
      const p = [...points.subarray(6 * i, 6 * i + 6)].map((v) => v.toFixed(1));
      rows.push({ field: pairs[2 * i] ?? 0, rays, ratio: 0, at: `(${p.slice(0, 3).join(', ')}) facing (${p.slice(3).join(', ')})` });
    }
    const typical = at(rows.map((q) => q.rays).sort((a, b) => a - b), 0.5);
    // Against a floor of a tenth of the region's usual light: in the dark a ratio says nothing the eye sees.
    const ratios = rows.map((q) => ({ ...q, ratio: (q.field + 0.1 * typical) / (q.rays + 0.1 * typical) }));
    const sorted = ratios.map((q) => q.ratio).sort((a, b) => a - b);
    const share = (test: (v: number) => boolean): string => `${((100 * sorted.filter(test).length) / sorted.length).toFixed(1)} %`;
    const worst = [...ratios].sort((a, b) => Math.abs(Math.log(b.ratio)) - Math.abs(Math.log(a.ratio))).slice(0, 4);
    return [
      `${name}: ${String(sorted.length)} places, usual light ${typical.toFixed(3)}; field over rays ${[0.05, 0.25, 0.5, 0.75, 0.95].map((q) => at(sorted, q).toFixed(2)).join(' ')} at 5, 25, 50, 75, 95 %; ` +
        `within a quarter ${share((v) => v > 0.8 && v < 1.25)}, over twice ${share((v) => v > 2)}, under half ${share((v) => v < 0.5)}`,
      ...worst.map((q) => `    ${q.field.toFixed(3)} for ${q.rays.toFixed(3)} at ${q.at}`),
    ];
  });
}
