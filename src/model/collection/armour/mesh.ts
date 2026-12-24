/**
 * The armour kit's mesh builder: the part of src/model/lib/builder.ts the kit uses (vertices, triangles, flat polygons, smooth grids, a tube, moving
 * what was added by a matrix), on the kit's own vectors (./vec.ts) and with no three.js, so the form worker can run it. Winding is counter-clockwise
 * seen from the front; normals are explicit per vertex, a smooth grid's the sum of its faces' around each vertex, made unit. `./mesh.test.ts` holds it
 * against src/model/lib/builder.ts on the same input.
 */
import { Vector3 } from './vec.js';
import type { Matrix4 } from './vec.js';

/** A built mesh: three floats a vertex for its positions and unit normals, and its triangles by an index. */
export interface MeshArrays {
  readonly position: Float32Array;
  readonly normal: Float32Array;
  readonly index: Uint16Array | Uint32Array;
}

const scratchA = new Vector3();
const scratchB = new Vector3();
const scratchC = new Vector3();

/** Whether two corners are one point, as the model's builder tells it. */
const alike = (p: Vector3, q: Vector3): boolean => Math.abs(p.x - q.x) < 1e-9 && Math.abs(p.y - q.y) < 1e-9 && Math.abs(p.z - q.z) < 1e-9;

/** Newell's normal of a polygon given counter-clockwise from its front; zero for a degenerate polygon. */
export function polygonNormal(points: readonly Vector3[], target = new Vector3()): Vector3 {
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

export class MeshBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly indices: number[] = [];

  /** Vertices added so far; use it as a mark for `transform`. */
  get vertexCount(): number {
    return this.positions.length / 3;
  }

  get triangleCount(): number {
    return this.indices.length / 3;
  }

  /** Adds one vertex. The normal is normalised here; a zero normal falls back to +Y so no vertex ever carries NaN. */
  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number): number {
    const length = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (length > 1e-12) this.normals.push(nx / length, ny / length, nz / length);
    else this.normals.push(0, 1, 0);
    this.positions.push(x, y, z);
    return this.vertexCount - 1;
  }

  triangle(a: number, b: number, c: number): void {
    this.indices.push(a, b, c);
  }

  /** Quad a-b-c-d, counter-clockwise seen from the front. */
  quad(a: number, b: number, c: number, d: number): void {
    this.indices.push(a, b, c, a, c, d);
  }

  /** A flat convex polygon, counter-clockwise seen from the front, fan-triangulated with one shared normal. */
  polygon(points: readonly Vector3[]): void {
    if (points.length < 3) return;
    const n = polygonNormal(points, scratchA.clone());
    if (n.lengthSq() === 0) return;
    const ids = points.map((p) => this.vertex(p.x, p.y, p.z, n.x, n.y, n.z));
    const first = ids[0] ?? 0;
    for (let i = 1; i < ids.length - 1; i++) this.triangle(first, ids[i] ?? 0, ids[i + 1] ?? 0);
  }

  /** A smooth grid of rows of points, each quad split from its first corner to its third; `wrapU` joins the last column to the first. */
  grid(rows: readonly (readonly Vector3[])[], wrapU = false): void {
    const nv = rows.length;
    const nu = rows[0]?.length ?? 0;
    if (nv < 2 || nu < 2) return;
    const cells = wrapU ? nu : nu - 1;
    const at = (i: number, j: number): Vector3 => {
      const p = rows[j]?.[((i % nu) + nu) % nu];
      if (p === undefined) throw new Error(`MeshBuilder.grid: row ${String(j)} is shorter than row 0 (${String(nu)} points); every row needs the same count.`);
      return p;
    };
    const sums = new Float64Array(nu * nv * 3);
    const addFace = (ids: readonly (readonly [number, number])[]): void => {
      const [i0, j0] = ids[0] ?? [0, 0];
      const [i1, j1] = ids[1] ?? [0, 0];
      const [i2, j2] = ids[2] ?? [0, 0];
      scratchB.subVectors(at(i1, j1), at(i0, j0));
      scratchC.subVectors(at(i2, j2), at(i0, j0));
      scratchA.crossVectors(scratchB, scratchC);
      for (const [i, j] of ids) {
        const k = (j * nu + (((i % nu) + nu) % nu)) * 3;
        sums[k] = (sums[k] ?? 0) + scratchA.x;
        sums[k + 1] = (sums[k + 1] ?? 0) + scratchA.y;
        sums[k + 2] = (sums[k + 2] ?? 0) + scratchA.z;
      }
    };
    for (let j = 0; j < nv - 1; j++) {
      for (let i = 0; i < cells; i++) {
        addFace([[i, j], [i + 1, j], [i + 1, j + 1]]);
        addFace([[i, j], [i + 1, j + 1], [i, j + 1]]);
      }
    }
    const base = this.vertexCount;
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const p = at(i, j);
        const k = (j * nu + i) * 3;
        let [nx, ny, nz] = [sums[k] ?? 0, sums[k + 1] ?? 0, sums[k + 2] ?? 0];
        if (Math.hypot(nx, ny, nz) < 1e-14) [nx, ny, nz] = fallbackNormal(rows, i, j);
        this.vertex(p.x, p.y, p.z, nx, ny, nz);
      }
    }
    for (let j = 0; j < nv - 1; j++) {
      for (let i = 0; i < cells; i++) {
        const i1 = (i + 1) % nu;
        const [a, b, c, d] = [base + j * nu + i, base + j * nu + i1, base + (j + 1) * nu + i1, base + (j + 1) * nu + i];
        const [pa, pb, pc, pd] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        // Where a row or a column is pinched to a point, two corners of a triangle are one: it has no area and is left out.
        if (!alike(pa, pb) && !alike(pb, pc)) this.triangle(a, b, c);
        if (!alike(pc, pd) && !alike(pd, pa)) this.triangle(a, c, d);
      }
    }
  }

  /** Moves the vertices added since `fromVertex` by `matrix`, their normals by its normal matrix; a mirroring matrix turns their triangles over. */
  transform(fromVertex: number, matrix: Matrix4, fromIndex?: number): void {
    const normalMatrix = matrix.normalMatrix();
    for (let k = fromVertex; k < this.vertexCount; k++) {
      scratchA.fromArray(this.positions, k * 3).applyMatrix4(matrix).toArray(this.positions, k * 3);
      scratchA.fromArray(this.normals, k * 3).applyMatrix3(normalMatrix).normalize().toArray(this.normals, k * 3);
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

  /** Appends another builder's triangles, optionally moved by `matrix`. */
  append(source: MeshBuilder, matrix?: Matrix4): void {
    const fromVertex = this.vertexCount;
    const fromIndex = this.indices.length;
    for (const value of source.positions) this.positions.push(value);
    for (const value of source.normals) this.normals.push(value);
    for (const index of source.indices) this.indices.push(fromVertex + index);
    if (matrix !== undefined) this.transform(fromVertex, matrix, fromIndex);
  }

  /** Moves the vertices from `fromVertex` up to `toVertex` by `move`, which rewrites each one's position and unit normal in place. */
  deform(fromVertex: number, toVertex: number, move: (position: Vector3, normal: Vector3) => void): void {
    for (let k = fromVertex; k < toVertex; k++) {
      scratchA.fromArray(this.positions, k * 3);
      scratchB.fromArray(this.normals, k * 3);
      move(scratchA, scratchB);
      scratchA.toArray(this.positions, k * 3);
      scratchB.toArray(this.normals, k * 3);
    }
  }

  /** The vertex at `k`, into `target`. */
  positionOf(k: number, target: Vector3): Vector3 {
    return target.fromArray(this.positions, k * 3);
  }

  /** The vertex an index entry names. */
  indexAt(t: number): number {
    return this.indices[t] ?? 0;
  }

  get indexCount(): number {
    return this.indices.length;
  }

  /** The finished arrays. */
  build(): MeshArrays {
    return {
      position: new Float32Array(this.positions),
      normal: new Float32Array(this.normals),
      index: this.vertexCount > 65535 ? new Uint32Array(this.indices) : new Uint16Array(this.indices),
    };
  }
}

/** The normal of the nearest quad with area, for a vertex whose own faces have none (a pole, a pinched edge). */
function fallbackNormal(rows: readonly (readonly Vector3[])[], i: number, j: number): [number, number, number] {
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
        if (scratchA.lengthSq() > 1e-20) return [scratchA.x, scratchA.y, scratchA.z];
      }
    }
  }
  return [0, 1, 0];
}

/**
 * A tube along `path` into `builder`, `radii[i]` its radius at `path[i]`, with `sides` sides and flat caps; its rings stay square to the path and do
 * not twist (src/model/lib/organic.ts `tubeInto`).
 */
export function tubeInto(builder: MeshBuilder, path: readonly Vector3[], radii: readonly number[], sides: number): void {
  if (path.length < 2) return;
  const rings: Vector3[][] = [];
  const u = new Vector3();
  for (let i = 0; i < path.length; i++) {
    const p = path[i];
    const prev = path[Math.max(0, i - 1)];
    const next = path[Math.min(path.length - 1, i + 1)];
    if (p === undefined || prev === undefined || next === undefined) continue;
    const d = next.clone().sub(prev).normalize();
    if (i === 0) u.crossVectors(Math.abs(d.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0), d).normalize();
    else u.addScaledVector(d, -u.dot(d)).normalize();
    const v = new Vector3().crossVectors(d, u);
    const r = radii[i] ?? radii.at(-1) ?? 0;
    const ring: Vector3[] = [];
    for (let j = 0; j < sides; j++) {
      const theta = (2 * Math.PI * j) / sides;
      ring.push(p.clone().addScaledVector(u, r * Math.cos(theta)).addScaledVector(v, r * Math.sin(theta)));
    }
    rings.push(ring);
  }
  // Around the ring θ runs from u toward v and the rows run along the path, so the grid's front is outward.
  builder.grid(rings, true);
  const first = rings[0];
  const last = rings.at(-1);
  if (first !== undefined) builder.polygon([...first].reverse());
  if (last !== undefined) builder.polygon(last);
}
