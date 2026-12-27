/**
 * MeshBuilder: the one place parts turn points into triangles.
 *
 * Every part builds into a MeshBuilder and calls `build()`, which returns an indexed BufferGeometry with `position`, `normal` (unit length) and `uv` attributes and its bounds computed.
 * Winding is counter-clockwise seen from the front, as three.js expects. Normals are explicit per vertex: flat faces give their own normal, smooth patches average the faces around each vertex, so creases stay sharp where a part asks for them.
 */
import * as THREE from 'three';

import { bounded } from './bounds.js';

export type V2 = readonly [number, number];
export type V3 = readonly [number, number, number];

const scratchA = new THREE.Vector3();
const scratchB = new THREE.Vector3();
const scratchC = new THREE.Vector3();

/** The numbers of an attribute, one vertex after the other. */
function numbers(of: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): ArrayLike<number> {
  if (of instanceof THREE.BufferAttribute && !of.normalized) return of.array;
  return Float64Array.from({ length: of.count * of.itemSize }, (_, k) => of.getComponent(Math.floor(k / of.itemSize), k % of.itemSize));
}

/** Whether two corners are one point: nearer than a nanometre, less than a turn about an axis leaves of a radius of nothing. */
const alike = (p: THREE.Vector3 | undefined, q: THREE.Vector3 | undefined): boolean =>
  p !== undefined && q !== undefined && Math.abs(p.x - q.x) < 1e-9 && Math.abs(p.y - q.y) < 1e-9 && Math.abs(p.z - q.z) < 1e-9;

/** Newell's normal of a polygon given counter-clockwise from its front; zero for a degenerate polygon. */
export function polygonNormal(points: readonly THREE.Vector3[], target = new THREE.Vector3()): THREE.Vector3 {
  target.set(0, 0, 0);
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    if (a === undefined || b === undefined) continue;
    target.x += (a.y - b.y) * (a.z + b.z);
    target.y += (a.z - b.z) * (a.x + b.x);
    target.z += (a.x - b.x) * (a.y + b.y);
  }
  const length = target.length();
  return length > 1e-12 ? target.divideScalar(length) : target.set(0, 0, 0);
}

export interface GridOptions {
  /** The last column joins the first (a closed loop across u). */
  wrapU?: boolean;
  /** One normal per quad instead of smooth averaging. */
  flat?: boolean;
  /** Reverse the winding (the grid's front is the other side). */
  flip?: boolean;
  /** Split each quad along the diagonal that folds it least, not always along one: a strongly curved patch then folds no quad through itself. Flat grids too. */
  flattest?: boolean;
}

/** Numbers that a vertex takes: its position, its normal and its uv. */
const EACH = 8;
/** Rooms that builders have outgrown, by their size, for the next ones: taking new memory costs more than writing the vertices. */
const outgrown = new Map<number, Float64Array[]>();

/** Room for `size` numbers, which may hold old ones. */
const roomFor = (size: number): Float64Array => outgrown.get(size)?.pop() ?? new Float64Array(size);

export class MeshBuilder {
  /** The vertices, EACH numbers for every one, and room for more: it doubles when it is full. */
  private data = roomFor(96 * EACH);
  private used = 0;
  private readonly indices: number[] = [];
  /** Runs of `indices` that `back` added. */
  private readonly backs: [number, number][] = [];

  /** Vertices added so far; use it as a mark for `transform`. */
  get vertexCount(): number {
    return this.used;
  }

  get triangleCount(): number {
    return this.indices.length / 3;
  }

  /** Adds one vertex. The normal is normalised here; a zero normal falls back to +Y so no vertex ever carries NaN. */
  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, u = 0, v = 0): number {
    const k = EACH * this.used;
    if (k === this.data.length) {
      const [full, more] = [this.data, roomFor(2 * k)];
      more.set(full);
      this.data = more;
      const others = outgrown.get(k);
      if (others === undefined) outgrown.set(k, [full]);
      else others.push(full);
    }
    const d = this.data;
    const length = Math.sqrt(nx * nx + ny * ny + nz * nz);
    const some = length > 1e-12;
    d[k] = x;
    d[k + 1] = y;
    d[k + 2] = z;
    d[k + 3] = some ? nx / length : 0;
    d[k + 4] = some ? ny / length : 1;
    d[k + 5] = some ? nz / length : 0;
    d[k + 6] = u;
    d[k + 7] = v;
    return this.used++;
  }

  vertexAt(p: THREE.Vector3, n: THREE.Vector3, u = 0, v = 0): number {
    return this.vertex(p.x, p.y, p.z, n.x, n.y, n.z, u, v);
  }

  triangle(a: number, b: number, c: number): void {
    this.indices.push(a, b, c);
  }

  /** Quad a-b-c-d, counter-clockwise seen from the front. */
  quad(a: number, b: number, c: number, d: number): void {
    this.indices.push(a, b, c, a, c, d);
  }

  /**
   * Adds with `add` the back of a part that is let into whatever stands behind it, where no one sees it. Those of its triangles that stand upright in the finished
   * shape are left out: without them it is still closed along vertical lines, as a cut through the building needs (src/model/closure.test.ts). The others stay.
   */
  back(add: () => void): void {
    const from = this.indices.length;
    add();
    this.backs.push([from, this.indices.length]);
  }

  /** A flat convex polygon, counter-clockwise seen from the front, fan-triangulated with one shared normal. */
  polygon(points: readonly THREE.Vector3[], uvScale = 1): void {
    if (points.length < 3) return;
    const n = polygonNormal(points, scratchA.clone());
    if (n.lengthSq() === 0) return;
    const { u: axisU, v: axisV } = planeAxes(n);
    const ids = points.map((p) => this.vertex(p.x, p.y, p.z, n.x, n.y, n.z, p.dot(axisU) * uvScale, p.dot(axisV) * uvScale));
    const first = ids[0] ?? 0;
    for (let i = 1; i < ids.length - 1; i++) {
      // A pinched quad of a flat grid repeats a corner: its triangle there has no area.
      if (points.length === 4 && (alike(points[0], points[i]) || alike(points[i], points[i + 1]) || alike(points[i + 1], points[0]))) continue;
      this.triangle(first, ids[i] ?? 0, ids[i + 1] ?? 0);
    }
  }

  /**
   * A flat polygon with holes in a plane: 2D points (u, v) map to `origin + u·axisU + v·axisV`, and the front faces `axisU × axisV`.
   * Concave outlines are fine (earcut); holes must lie inside the outline.
   */
  planar(outline: readonly V2[], holes: readonly (readonly V2[])[], origin: THREE.Vector3, axisU: THREE.Vector3, axisV: THREE.Vector3): void {
    if (outline.length < 3) return;
    const contour = outline.map(([u, v]) => new THREE.Vector2(u, v));
    const holeLoops = holes.map((hole) => hole.map(([u, v]) => new THREE.Vector2(u, v)));
    const all = [...contour, ...holeLoops.flat()];
    const faces = THREE.ShapeUtils.triangulateShape(contour, holeLoops);
    const n = scratchA.crossVectors(axisU, axisV).normalize().clone();
    const base = this.vertexCount;
    for (const p of all) {
      const x = origin.x + p.x * axisU.x + p.y * axisV.x;
      const y = origin.y + p.x * axisU.y + p.y * axisV.y;
      const z = origin.z + p.x * axisU.z + p.y * axisV.z;
      this.vertex(x, y, z, n.x, n.y, n.z, p.x, p.y);
    }
    for (const face of faces) {
      const [a = 0, b = 0, c = 0] = face;
      const pa = all[a];
      const pb = all[b];
      const pc = all[c];
      if (pa === undefined || pb === undefined || pc === undefined) continue;
      const area = (pb.x - pa.x) * (pc.y - pa.y) - (pc.x - pa.x) * (pb.y - pa.y);
      if (Math.abs(area) < 1e-14) continue;
      if (area > 0) this.triangle(base + a, base + b, base + c);
      else this.triangle(base + a, base + c, base + b);
    }
  }

  /**
   * A grid patch from rows of points: `rows[j][i]`, with i across (u) and j along (v).
   * The front is the side `∂u × ∂v` points to (counter-clockwise when u runs right and v runs up), unless `flip`.
   * Smooth normals average the area-weighted faces around each vertex, across the seam too when `wrapU`.
   */
  grid(rows: readonly (readonly THREE.Vector3[])[], options: GridOptions = {}): void {
    const nv = rows.length;
    const nu = rows[0]?.length ?? 0;
    if (nv < 2 || nu < 2) return;
    const wrap = options.wrapU === true;
    const flip = options.flip === true;
    const cells = wrap ? nu : nu - 1;
    const at = (i: number, j: number): THREE.Vector3 => {
      const row = rows[j];
      const p = row?.[i === nu ? 0 : i];
      if (p === undefined) throw new Error(`MeshBuilder.grid: row ${String(j)} is shorter than row 0 (${String(nu)} points); every row needs the same count.`);
      return p;
    };
    // Each quad's diagonal: from its first corner to its third, or from its second to its fourth where `flattest` finds that folds it less.
    const across = (i: number, j: number): boolean => {
      if (options.flattest !== true) return false;
      const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const bend = (p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3, s: THREE.Vector3, t: THREE.Vector3, u: THREE.Vector3): number => {
        const m = scratchA.subVectors(q, p).cross(scratchC.subVectors(r, p));
        const n = scratchB.subVectors(t, s).cross(scratchC.subVectors(u, s));
        return m.dot(n) / Math.max(1e-30, m.length() * n.length());
      };
      return bend(b, c, d, b, d, a) > bend(a, b, c, a, c, d);
    };
    if (options.flat === true) {
      for (let j = 0; j < nv - 1; j++) {
        for (let i = 0; i < cells; i++) {
          const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
          // A polygon fans from its first corner, so it splits along the diagonal from there; flipped, a quad has always split from b to d.
          if (options.flattest !== true) this.polygon(flip ? [d, c, b, a] : [a, b, c, d]);
          else if (across(i, j)) this.polygon(flip ? [d, c, b, a] : [b, c, d, a]);
          else this.polygon(flip ? [c, b, a, d] : [a, b, c, d]);
        }
      }
      return;
    }
    // The points as plain numbers, row by row, and for each the sum of its faces' normals.
    const [xyz, sums] = [new Float64Array(nu * nv * 3), new Float64Array(nu * nv * 3)];
    for (let j = 0, k = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++, k += 3) {
        const p = at(i, j);
        xyz[k] = p.x;
        xyz[k + 1] = p.y;
        xyz[k + 2] = p.z;
      }
    }
    const way = flip ? -1 : 1;
    const add = (k: number, x: number, y: number, z: number): void => {
      sums[k] = (sums[k] ?? 0) + x;
      sums[k + 1] = (sums[k + 1] ?? 0) + y;
      sums[k + 2] = (sums[k + 2] ?? 0) + z;
    };
    const addFace = (a: number, b: number, c: number): void => {
      const x = xyz[a] ?? 0, y = xyz[a + 1] ?? 0, z = xyz[a + 2] ?? 0;
      const ex = (xyz[b] ?? 0) - x, ey = (xyz[b + 1] ?? 0) - y, ez = (xyz[b + 2] ?? 0) - z;
      const fx = (xyz[c] ?? 0) - x, fy = (xyz[c + 1] ?? 0) - y, fz = (xyz[c + 2] ?? 0) - z;
      const nx = way * (ey * fz - ez * fy), ny = way * (ez * fx - ex * fz), nz = way * (ex * fy - ey * fx);
      add(a, nx, ny, nz);
      add(b, nx, ny, nz);
      add(c, nx, ny, nz);
    };
    const splits = new Uint8Array(cells * (nv - 1));
    for (let j = 0; j < nv - 1; j++) {
      for (let i = 0; i < cells; i++) {
        const [a, b] = [3 * (j * nu + i), 3 * (j * nu + ((i + 1) % nu))];
        const [c, d] = [b + 3 * nu, a + 3 * nu];
        if (across(i, j)) {
          splits[j * cells + i] = 1;
          addFace(a, b, d);
          addFace(b, c, d);
        } else {
          addFace(a, b, c);
          addFace(a, c, d);
        }
      }
    }
    const base = this.vertexCount;
    for (let j = 0, k = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++, k += 3) {
        let nx = sums[k] ?? 0, ny = sums[k + 1] ?? 0, nz = sums[k + 2] ?? 0;
        if (Math.sqrt(nx * nx + ny * ny + nz * nz) < 1e-14) [nx, ny, nz] = this.fallbackNormal(rows, i, j, flip);
        this.vertex(xyz[k] ?? 0, xyz[k + 1] ?? 0, xyz[k + 2] ?? 0, nx, ny, nz, i / (nu - 1), j / (nv - 1));
      }
    }
    const one = (a: number, b: number): boolean => Math.abs((xyz[a] ?? 0) - (xyz[b] ?? 0)) < 1e-9 && Math.abs((xyz[a + 1] ?? 0) - (xyz[b + 1] ?? 0)) < 1e-9 && Math.abs((xyz[a + 2] ?? 0) - (xyz[b + 2] ?? 0)) < 1e-9;
    for (let j = 0; j < nv - 1; j++) {
      for (let i = 0; i < cells; i++) {
        const [p, q] = [j * nu + i, j * nu + ((i + 1) % nu)];
        const [a, b, c, d] = [base + p, base + q, base + q + nu, base + p + nu];
        // Where a row or a column is pinched to a point, two corners of a triangle are one: it has no area and is left out.
        const low = !one(3 * p, 3 * q), right = !one(3 * q, 3 * (q + nu)), high = !one(3 * (q + nu), 3 * (p + nu)), left = !one(3 * (p + nu), 3 * p);
        // Split from b to d: (a, b, d) and (b, c, d), wound the other way when flipped.
        if (splits[j * cells + i] === 1) {
          if (low && left) this.triangle(a, flip ? d : b, flip ? b : d);
          if (right && high) this.triangle(flip ? d : b, c, flip ? b : d);
        } else if (flip) {
          if (high && left) this.triangle(a, d, c);
          if (low && right) this.triangle(a, c, b);
        } else {
          if (low && right) this.triangle(a, b, c);
          if (high && left) this.triangle(a, c, d);
        }
      }
    }
  }

  /** The normal of the nearest non-degenerate quad, for vertices whose own faces have no area (a pole, a pinched edge). */
  private fallbackNormal(rows: readonly (readonly THREE.Vector3[])[], i: number, j: number, flip: boolean): [number, number, number] {
    for (let radius = 1; radius < rows.length + 4; radius++) {
      for (let dj = -radius; dj <= radius; dj++) {
        const r0 = rows[j + dj];
        const r1 = rows[j + dj + 1];
        if (r0 === undefined || r1 === undefined) continue;
        for (let di = -radius; di <= radius; di++) {
          const p0 = r0[i + di];
          const p1 = r0[i + di + 1];
          const p3 = r1[i + di];
          if (p0 === undefined || p1 === undefined || p3 === undefined) continue;
          scratchB.subVectors(p1, p0);
          scratchC.subVectors(p3, p0);
          scratchA.crossVectors(scratchB, scratchC);
          if (scratchA.lengthSq() > 1e-20) return flip ? [-scratchA.x, -scratchA.y, -scratchA.z] : [scratchA.x, scratchA.y, scratchA.z];
        }
      }
    }
    return [0, 1, 0];
  }

  /** An axis-aligned box with flat faces; `skip` leaves out hidden faces by their outward axis ('+x', '-y', ...). */
  box(min: V3, max: V3, skip: readonly string[] = []): void {
    const [x0, y0, z0] = min;
    const [x1, y1, z1] = max;
    if (!(x1 > x0 && y1 > y0 && z1 > z0)) return;
    // The three faces meeting at a corner read the same point. Each still emits its own normal and uv.
    const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y0, z0);
    const c = new THREE.Vector3(x1, y0, z1), d = new THREE.Vector3(x0, y0, z1);
    const e = new THREE.Vector3(x0, y1, z0), f = new THREE.Vector3(x1, y1, z0);
    const g = new THREE.Vector3(x1, y1, z1), h = new THREE.Vector3(x0, y1, z1);
    if (!skip.includes('+x')) this.polygon([c, b, f, g]);
    if (!skip.includes('-x')) this.polygon([a, d, h, e]);
    if (!skip.includes('+y')) this.polygon([h, g, f, e]);
    if (!skip.includes('-y')) this.polygon([a, b, c, d]);
    if (!skip.includes('+z')) this.polygon([d, c, g, h]);
    if (!skip.includes('-z')) this.polygon([b, a, e, f]);
  }

  /** Transforms the vertices added since `fromVertex` (a `vertexCount` mark). A mirroring matrix flips their triangles so fronts stay in front. */
  transform(fromVertex: number, matrix: THREE.Matrix4, fromIndex?: number): void {
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(matrix);
    const d = this.data;
    const [e, f] = [matrix.elements, normalMatrix.elements];
    for (let k = EACH * fromVertex; k < EACH * this.used; k += EACH) {
      const x = d[k] ?? 0, y = d[k + 1] ?? 0, z = d[k + 2] ?? 0, u = d[k + 3] ?? 0, v = d[k + 4] ?? 0, w = d[k + 5] ?? 0;
      const share = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
      d[k] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * share;
      d[k + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * share;
      d[k + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * share;
      const nx = f[0] * u + f[3] * v + f[6] * w, ny = f[1] * u + f[4] * v + f[7] * w, nz = f[2] * u + f[5] * v + f[8] * w;
      const unit = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
      d[k + 3] = nx * unit;
      d[k + 4] = ny * unit;
      d[k + 5] = nz * unit;
    }
    if (matrix.determinant() < 0) {
      const start = fromIndex ?? this.indices.findIndex((index) => index >= fromVertex);
      if (start < 0) return;
      for (let t = start; t + 2 < this.indices.length; t += 3) {
        const b = this.indices[t + 1] ?? 0;
        this.indices[t + 1] = this.indices[t + 2] ?? 0;
        this.indices[t + 2] = b;
      }
    }
  }

  /** Appends another builder's or geometry's triangles, optionally transformed. */
  append(source: MeshBuilder | THREE.BufferGeometry, matrix?: THREE.Matrix4): void {
    const geometry = source instanceof MeshBuilder ? source.build() : source;
    const position = geometry.getAttribute('position');
    const normal = geometry.getAttribute('normal');
    const uv = geometry.getAttribute('uv') as THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined;
    const fromVertex = this.vertexCount;
    const fromIndex = this.indices.length;
    const [p, n, t] = [numbers(position), numbers(normal), uv === undefined ? [] : numbers(uv)];
    for (let k = 0; k < position.count; k++) {
      const [i, j] = [3 * k, 2 * k];
      this.vertex(p[i] ?? 0, p[i + 1] ?? 0, p[i + 2] ?? 0, n[i] ?? 0, n[i + 1] ?? 0, n[i + 2] ?? 0, t[j] ?? 0, t[j + 1] ?? 0);
    }
    const index = geometry.getIndex()?.array;
    if (index !== undefined) for (let k = 0; k < index.length; k++) this.indices.push(fromVertex + (index[k] ?? 0));
    else for (let k = 0; k < position.count; k++) this.indices.push(fromVertex + k);
    if (matrix !== undefined) this.transform(fromVertex, matrix, fromIndex);
  }

  /** Leaves out the upright triangles that `back` added, and the vertices that only they had. */
  private dropBacks(): void {
    if (this.backs.length === 0) return;
    const { data: p, indices } = this;
    const gone = new Uint8Array(indices.length);
    for (const [from, to] of this.backs.splice(0)) {
      for (let t = from; t < to; t += 3) {
        const [a, b, c] = [EACH * (indices[t] ?? 0), EACH * (indices[t + 1] ?? 0), EACH * (indices[t + 2] ?? 0)];
        const [ex, ez] = [(p[b] ?? 0) - (p[a] ?? 0), (p[b + 2] ?? 0) - (p[a + 2] ?? 0)];
        const [fx, fz] = [(p[c] ?? 0) - (p[a] ?? 0), (p[c + 2] ?? 0) - (p[a + 2] ?? 0)];
        // Seen from above it is a line: no wider than a thousandth of a millimetre.
        if (Math.abs(ez * fx - ex * fz) <= 1e-6 * Math.max(Math.hypot(ex, ez), Math.hypot(fx, fz))) gone[t] = 1;
      }
    }
    if (!gone.includes(1)) return;
    const name = new Int32Array(this.vertexCount).fill(-1);
    let n = 0;
    for (let t = 0; t < indices.length; t += 3) {
      if (gone[t] === 1) continue;
      for (let k = t; k < t + 3; k++) {
        const v = indices[k] ?? 0;
        name[v] = 0;
        indices[n++] = v;
      }
    }
    indices.length = n;
    let used = 0;
    // Hidden backs leave long runs of neighbours together. Move each run once, in vertex order.
    for (let v = 0; v < name.length;) {
      if (name[v] === -1) {
        v++;
        continue;
      }
      const start = v, to = used;
      while (v < name.length && name[v] !== -1) name[v++] = used++;
      if (to !== start) p.copyWithin(EACH * to, EACH * start, EACH * v);
    }
    this.used = used;
    for (let k = 0; k < n; k++) indices[k] = name[indices[k] ?? 0] ?? 0;
  }

  /** The finished geometry: indexed, with position, unit normal and uv attributes and bounds computed. */
  build(): THREE.BufferGeometry {
    this.dropBacks();
    const { data: d, used: n } = this;
    const position = new Float32Array(3 * n), normal = new Float32Array(3 * n), uv = new Float32Array(2 * n);
    for (let v = 0; v < n; v++) {
      const [k, i] = [EACH * v, 3 * v];
      position[i] = d[k] ?? 0;
      position[i + 1] = d[k + 1] ?? 0;
      position[i + 2] = d[k + 2] ?? 0;
      normal[i] = d[k + 3] ?? 0;
      normal[i + 1] = d[k + 4] ?? 0;
      normal[i + 2] = d[k + 5] ?? 0;
      uv[2 * v] = d[k + 6] ?? 0;
      uv[2 * v + 1] = d[k + 7] ?? 0;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geometry.setIndex(this.vertexCount > 65535 ? new THREE.Uint32BufferAttribute(this.indices, 1) : new THREE.Uint16BufferAttribute(this.indices, 1));
    return bounded(geometry);
  }
}

/** Two unit axes spanning the plane with normal `n`, for uv coordinates in metres. */
export function planeAxes(n: THREE.Vector3): { u: THREE.Vector3; v: THREE.Vector3 } {
  const helper = Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const u = new THREE.Vector3().crossVectors(helper, n).normalize();
  const v = new THREE.Vector3().crossVectors(n, u).normalize();
  return { u, v };
}

/** Shorthand for a Vector3. */
export function vec(x: number, y: number, z: number): THREE.Vector3 {
  return new THREE.Vector3(x, y, z);
}
