/**
 * A patch's grid (./sculpt.ts `Sculpt.patch`), as plain functions of its points: each cell's diagonal and the smooth normals that the whole patch
 * shares, and the etched field's metric places on it.
 */
import { storedDistanceSq } from './stored.js';
import { Vector3 } from './vec.js';

const [a3, b3, c3] = [new Vector3(), new Vector3(), new Vector3()];

/**
 * Each cell's split, true along its b-d diagonal, row by row, and each grid point's smooth normal by its key: the sum of its cells' triangles'
 * normals (unnormalised, as their cross products), a pinched point taking its column's nearest row's, turned over for a flipped patch.
 */
export function gridShading(
  at: (i: number, j: number) => Vector3,
  key: (i: number, j: number) => number,
  nu: number,
  nv: number,
  cells: number,
  flip: boolean,
): { diagonal: boolean[]; normal: (k: number) => [number, number, number] } {
  const sums = new Float64Array(nu * nv * 3);
  const add = (k: number, n: Vector3): void => {
    sums[k * 3] = (sums[k * 3] ?? 0) + n.x;
    sums[k * 3 + 1] = (sums[k * 3 + 1] ?? 0) + n.y;
    sums[k * 3 + 2] = (sums[k * 3 + 2] ?? 0) + n.z;
  };
  const face = (ka: number, kb: number, kc: number, pa: Vector3, pb: Vector3, pc: Vector3): void => {
    a3.subVectors(pb, pa);
    b3.subVectors(pc, pa);
    c3.crossVectors(a3, b3);
    add(ka, c3);
    add(kb, c3);
    add(kc, c3);
  };
  const diagonal: boolean[] = [];
  for (let j = 0; j < nv - 1; j++) {
    for (let i = 0; i < cells; i++) {
      const [pa, pb, pc, pd] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const [ka, kb, kc, kd] = [key(i, j), key(i + 1, j), key(i + 1, j + 1), key(i, j + 1)];
      // Split along the shorter diagonal: a curved cell folds least across it. Measured on the corners as the form stores them (./stored.ts): a
      // cell square in its plane has two equal ones, which in float64 each engine may split its own way (review 2 of work unit 35, F0).
      const bd = storedDistanceSq(pb, pd) < storedDistanceSq(pa, pc);
      diagonal.push(bd);
      if (bd) {
        face(ka, kb, kd, pa, pb, pd);
        face(kb, kc, kd, pb, pc, pd);
      } else {
        face(ka, kb, kc, pa, pb, pc);
        face(ka, kc, kd, pa, pc, pd);
      }
    }
  }
  const normal = (k: number): [number, number, number] => {
    let [x, y, z] = [sums[k * 3] ?? 0, sums[k * 3 + 1] ?? 0, sums[k * 3 + 2] ?? 0];
    if (Math.hypot(x, y, z) < 1e-16) {
      // A pinched point: take the nearest row's normal in the same column.
      const i = k % nu;
      const j = Math.floor(k / nu);
      for (let d = 1; d < nv && Math.hypot(x, y, z) < 1e-16; d++) {
        for (const jj of [j + d, j - d]) {
          if (jj < 0 || jj >= nv) continue;
          const kk = jj * nu + i;
          [x, y, z] = [sums[kk * 3] ?? 0, sums[kk * 3 + 1] ?? 0, sums[kk * 3 + 2] ?? 0];
          if (Math.hypot(x, y, z) >= 1e-16) break;
        }
      }
    }
    return flip ? [-x, -y, -z] : [x, y, z];
  };
  return { diagonal, normal };
}

/**
 * The field's metric places (./roles.ts FIELD_PERIOD): each grid point's distance along its row from the middle column and up its column from the
 * first row, in metres, two floats a point by (j * (nu + 1) + i).
 */
export function fieldMetric(at: (i: number, j: number) => Vector3, nu: number, nv: number): Float64Array {
  const m = new Float64Array((nu + 1) * nv * 2);
  const middle = Math.floor(nu / 2);
  const x = (i: number, j: number): number => (j * (nu + 1) + i) * 2;
  for (let j = 0; j < nv; j++) {
    for (let i = middle + 1; i <= nu; i++) m[x(i, j)] = (m[x(i - 1, j)] ?? 0) + at(i, j).distanceTo(at(i - 1, j));
    for (let i = middle - 1; i >= 0; i--) m[x(i, j)] = (m[x(i + 1, j)] ?? 0) - at(i, j).distanceTo(at(i + 1, j));
  }
  for (let i = 0; i <= nu; i++) for (let j = 1; j < nv; j++) m[x(i, j) + 1] = (m[x(i, j - 1) + 1] ?? 0) + at(i, j).distanceTo(at(i, j - 1));
  return m;
}
