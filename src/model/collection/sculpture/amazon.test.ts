/** 32.11.4, in the three collection photographs. Compare the contour at
 * actual image rows. No camera is refitted to the model under test.
 * See docs/research/amazon.md for how these poses were estimated. */
import { BufferAttribute, BufferGeometry, DoubleSide, Line3, Matrix4, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { describe, expect, it } from 'vitest';
import { amazon } from './amazon.js';
import type { Built } from './out.js';

type Row = readonly [y: number, left: number, right: number, gapStart?: number, gapEnd?: number];
interface Plate {
  id: string;
  camera: readonly [width: number, height: number, yaw: number, pitch: number, distance: number, x: number, y: number, scale: number];
  rows: readonly Row[];
}
const plates: readonly Plate[] = [
  {
    id: 'DP277772',
    camera: [403, 624, -.249, 4.1077, 4350.82, -86.814, 1021.39, .273558],
    rows: [
      [60, 108, 225], [75, 110, 227, 140, 159], [86, 113, 228, 148, 161],
      [105, 119, 222, 158, 177], [120, 128, 226], [136, 139, 250], [147, 144, 272],
      [167, 144, 279], [187, 146, 280], [208, 143, 284], [222, 143, 286],
      [238, 138, 291, 245, 260], [247, 130, 288], [264, 130, 292], [290, 122, 291],
      [327, 117, 292, 241, 256], [348, 116, 292, 242, 256], [372, 116, 292],
      [412, 143, 292, 179, 190], [425, 146, 292, 178, 191], [447, 146, 292, 182, 198],
      [474, 150, 292, 186, 208], [516, 160, 292, 182, 218],
    ],
  },
  {
    id: 'DP278756',
    camera: [364, 623, 40.5155, 5.1273, 4931.64, -32.24, 976.97, .251676],
    rows: [
      [60, 96, 188], [75, 81, 191], [86, 84, 192, 115, 130], [105, 96, 189],
      [120, 106, 188], [136, 121, 215], [147, 127, 229], [167, 119, 237],
      [187, 116, 240], [208, 114, 245], [222, 113, 246], [238, 99, 245], [247, 95, 241],
      [264, 97, 242], [290, 93, 242], [327, 93, 242], [348, 95, 242], [372, 107, 242],
      [399, 117, 243, 172, 202], [412, 118, 244], [425, 120, 244], [447, 141, 244],
      [474, 139, 244, 158, 200], [516, 130, 249],
    ],
  },
  {
    id: 'DP278757',
    camera: [367, 625, -44.826, 7.0619, 5225.78, -.144, 994.02, .252087],
    rows: [
      [49, 140, 178], [60, 130, 185], [75, 127, 198], [86, 125, 201], [105, 124, 195],
      [120, 122, 195], [136, 121, 191], [147, 126, 198], [167, 124, 215], [187, 124, 225],
      [208, 127, 218], [222, 129, 218], [238, 138, 245], [247, 135, 242], [264, 128, 239],
      [290, 123, 239], [327, 126, 239], [348, 127, 239], [372, 126, 239],
      [399, 142, 239], [412, 142, 239], [425, 140, 239], [447, 134, 239],
      [474, 136, 236, 171, 198], [516, 141, 252],
    ],
  },
];

function offsets({ mesh: { position, index } }: Built, { camera, rows }: Plate): number[] {
  const [width, height, yaw, pitch, distance, dx, dy, scale] = camera;
  const a = yaw * Math.PI / 180, b = pitch * Math.PI / 180;
  const u = new Float64Array(position.length / 3), v = new Float64Array(u.length);
  for (let j = 0; j < u.length; j++) {
    const x = (position[j * 3] ?? 0) * 1000 - dx, y = (position[j * 3 + 1] ?? 0) * 1000 - dy;
    const z = (position[j * 3 + 2] ?? 0) * 1000;
    const depth = Math.sin(a) * x + Math.cos(a) * z;
    const f = scale / (1 - (Math.sin(b) * y + Math.cos(b) * depth) / distance);
    u[j] = width / 2 + f * (Math.cos(a) * x - Math.sin(a) * z);
    v[j] = height / 2 - f * (Math.cos(b) * y - Math.sin(b) * depth);
  }
  const errors: number[] = [];
  for (const [h, left, right, start, end] of rows) {
    let low = Infinity, high = -Infinity, first = -Infinity, last = Infinity;
    const centre = ((start ?? 0) + (end ?? 0)) / 2;
    // The outermost crossings of the silhouette define its width. Any
    // triangle covering the centre of a measured opening closes that gap.
    for (let t = 0; t < index.length; t += 3) {
      const p = index[t] ?? 0, q = index[t + 1] ?? 0, r = index[t + 2] ?? 0;
      const yp = v[p] ?? 0, yq = v[q] ?? 0, yr = v[r] ?? 0;
      if ((yp < h) === (yq < h) && (yp < h) === (yr < h)) continue;
      const hits: number[] = [];
      for (const [i, j] of [[p, q], [q, r], [r, p]] as const) {
        const yi = v[i] ?? 0, yj = v[j] ?? 0;
        if ((yi < h) === (yj < h)) continue;
        const xi = u[i] ?? 0;
        hits.push(xi + (h - yi) * ((u[j] ?? 0) - xi) / (yj - yi));
      }
      const lo = Math.min(...hits), hi = Math.max(...hits);
      low = Math.min(lo, low);
      high = Math.max(hi, high);
      if (lo < centre) first = Math.max(first, Math.min(hi, centre));
      if (hi > centre) last = Math.min(last, Math.max(lo, centre));
    }
    errors.push(low - left, high - right);
    if (start !== undefined && end !== undefined) {
      expect(last - first, 'opening at image row ' + String(h)).toBeGreaterThan(.8);
      errors.push(first - start, last - end);
    }
  }
  return errors;
}

function support(figure: Built): void {
  const trees = new Map<string, MeshBVH>();
  const tree = (name: string): MeshBVH => {
    const cached = trees.get(name);
    if (cached) return cached;
    const block = figure.partRanges[name]?.[0];
    if (!block) throw new Error('Missing ' + name);
    const [first, end] = block;
    const g = new BufferGeometry();
    const { position, index } = figure.mesh;
    g.setAttribute('position', new BufferAttribute(position.subarray(3 * first, 3 * end), 3));
    g.setIndex(Array.from(index.filter(v => v >= first && v < end), v => v - first));
    const bvh = new MeshBVH(g);
    trees.set(name, bvh);
    return bvh;
  };
  function join(a: string, b: string, at: (p: Vector3) => boolean) {
    const line = new Line3();
    const crosses = tree(a).bvhcast(tree(b), new Matrix4(), {
      intersectsTriangles: (p, q) => p.intersectsTriangle(q, line) && at(line.start),
    });
    expect(crosses, a + ' touching ' + b).toBe(true);
  }
  join('torso', 'head', p => p.y > 1.9);
  join('torso', 'head', p => p.y < 1.82);
  join('torso', 'pier crown', p => p.y > 1.2);
  join('pier crown', 'pier foot', p => Math.abs(p.y - .978) < .003);
  join('pier foot', 'plinth', p => p.x > 0);
  join('straight shin', 'plinth', p => p.z > .1);
  join('bent shin', 'plinth', p => p.z < -.025);
  // A mottled patch on the returning folds was the top of the shin
  // breaking through, visible only from behind. Cast a fan of rays at
  // three heights just inside the hem. Both meshes must hide the leg.
  for (const [leg, cloth, x, heights] of [
    ['bent shin', 'short hem', -.058, [.79, .81, .835]],
    ['straight shin', 'long hem', -.246, [.831, .842, .856]],
  ] as const) {
    for (const y of heights) {
      let hits = 0;
      for (let i = -15; i <= 15; i++) {
        const dir = new Vector3(Math.sin(i * .073), 0, Math.cos(i * .073));
        const ray = new Ray(new Vector3(x, y, .022).addScaledVector(dir, -1), dir);
        const depth = (tag: string) => tree(tag).raycastFirst(ray, DoubleSide)?.distance ?? Infinity;
        const shin = depth(leg);
        if (Number.isFinite(shin)) {
          hits++;
          expect(Math.min(depth(cloth), depth('return')), leg + ' inside hem').toBeLessThan(shin);
        }
      }
      expect(hits).toBe(31);
    }
  }
  for (const bvh of trees.values()) bvh.geometry.dispose();
}

for (const near of [false, true]) {
  describe(near ? 'Amazon at arm’s length' : 'Amazon from the aisle', () => {
    const study = amazon(near);
    it('rests one hand on the head, the other arm on the pier, both feet on the slab', () => {
      support(study);
    });
    for (const view of plates) {
      it('keeps the contours and openings in ' + view.id, () => {
        const errors = offsets(study, view);
        const rms = Math.sqrt(errors.reduce((sum, e) => sum + e * e, 0) / errors.length);
        expect(rms).toBeLessThan(5);
        expect(Math.max(...errors.map(Math.abs))).toBeLessThan(12);
      });
    }
  });
}
