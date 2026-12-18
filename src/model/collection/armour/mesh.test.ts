/**
 * The armour kit's mesh builder (./mesh.ts) against the model's own (src/model/lib/builder.ts) and its tube (src/model/lib/organic.ts `tubeInto`), on
 * seeded random input: the same positions, normals and triangles, bit for bit, for grids open and closed, polygons, tubes and a mirroring move,
 * which turns the moved triangles over. Appending builds the source first in the model's builder, rounding it to 32-bit floats, where the kit's
 * keeps it whole, so an append is held to that rounding.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { MeshBuilder as ModelBuilder } from '../../lib/builder.js';
import { tubeInto as modelTube } from '../../lib/organic.js';
import { MeshBuilder, tubeInto } from './mesh.js';
import { Matrix4, Vector3 } from './vec.js';

function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Both builders' arrays: positions, normals and the index. */
function arrays(mine: MeshBuilder, theirs: ModelBuilder): { mine: number[][]; theirs: number[][] } {
  const built = mine.build();
  const geometry = theirs.build();
  const index = geometry.getIndex();
  return {
    mine: [[...built.position], [...built.normal], [...built.index]],
    theirs: [[...(geometry.getAttribute('position').array as Float32Array)], [...(geometry.getAttribute('normal').array as Float32Array)], index === null ? [] : Array.from(index.array as ArrayLike<number>)],
  };
}

/** A bumpy band of rows round an axis, or across a sheet: `rows` × `columns` points, some first rows pinched to a point. */
function rowsOf(next: () => number, rows: number, columns: number, round: boolean): [number, number, number][][] {
  return Array.from({ length: rows }, (_, j) => {
    const pole = j === 0 && next() < 0.3;
    return Array.from({ length: columns }, (_, i): [number, number, number] => {
      const a = (2 * Math.PI * i) / columns;
      const r = pole ? 0 : 0.5 + next() * 0.4;
      // A sheet's pinched row leaves its last point only triangles without area: its normal is the nearest quad's with one.
      if (!round) return pole ? [0, 0, 0] : [i * 0.1, next() * 0.08, j * 0.1 + next() * 0.02];
      return [Math.cos(a) * r, j * 0.2 + next() * 0.05, Math.sin(a) * r];
    });
  });
}

describe('the kit’s mesh builder', () => {
  it('builds what the model’s builder builds: grids, polygons, tubes and a mirroring move', () => {
    const next = random(35);
    for (let k = 0; k < 60; k += 1) {
      const mine = new MeshBuilder();
      const theirs = new ModelBuilder();
      const round = k % 2 === 0;
      const rows = rowsOf(next, 2 + Math.floor(next() * 5), 3 + Math.floor(next() * 9), round);
      mine.grid(rows.map((row) => row.map((p) => new Vector3(...p))), round);
      theirs.grid(rows.map((row) => row.map((p) => new THREE.Vector3(...p))), { wrapU: round });
      const corners = 3 + Math.floor(next() * 6);
      const ring = Array.from({ length: corners }, (_, i): [number, number, number] => [Math.cos((2 * Math.PI * i) / corners), next() * 0.3, Math.sin((2 * Math.PI * i) / corners)]);
      mine.polygon(ring.map((p) => new Vector3(...p)));
      theirs.polygon(ring.map((p) => new THREE.Vector3(...p)));
      const path = Array.from({ length: 2 + Math.floor(next() * 5) }, (_, i): [number, number, number] => [next() * 0.2, i * 0.3, next() * 0.2 + (k % 3 === 0 ? i * 0.4 : 0)]);
      const radii = path.map(() => 0.02 + next() * 0.05);
      const sides = 3 + Math.floor(next() * 10);
      const mark = mine.vertexCount;
      tubeInto(mine, path.map((p) => new Vector3(...p)), radii, sides);
      modelTube(theirs, path.map((p) => new THREE.Vector3(...p)), radii, sides);
      const [x, y, z, angle] = [next() - 0.5, next() - 0.5, next() - 0.5, next() * 6];
      const mirror = k % 4 === 1 ? -1 : 1;
      mine.transform(mark, new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationY(angle)).multiply(new Matrix4().makeScale(mirror, 1, 1)));
      theirs.transform(mark, new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(angle)).multiply(new THREE.Matrix4().makeScale(mirror, 1, 1)));
      expect([mine.vertexCount, mine.triangleCount], `case ${String(k)}: counts`).toEqual([theirs.vertexCount, theirs.triangleCount]);
      const out = arrays(mine, theirs);
      expect(out.mine, `case ${String(k)}`).toEqual(out.theirs);
    }
  });

  it('appends a builder, moved and mirrored, as the model’s builder does to within its 32-bit rounding, the triangles turned over alike', () => {
    const next = random(36);
    for (let k = 0; k < 20; k += 1) {
      const rows = rowsOf(next, 3, 6, true);
      const part = new MeshBuilder();
      const modelPart = new ModelBuilder();
      part.grid(rows.map((row) => row.map((p) => new Vector3(...p))), true);
      modelPart.grid(rows.map((row) => row.map((p) => new THREE.Vector3(...p))), { wrapU: true });
      const mine = new MeshBuilder();
      const theirs = new ModelBuilder();
      mine.polygon([new Vector3(0, 0, 0), new Vector3(1, 0, 0), new Vector3(0, 0, -1)]);
      theirs.polygon([new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1)]);
      const s = k % 2 === 0 ? -1 : 1;
      mine.append(part, new Matrix4().makeScale(s, 1, 1).multiply(new Matrix4().makeRotationZ(k)));
      theirs.append(modelPart, new THREE.Matrix4().makeScale(s, 1, 1).multiply(new THREE.Matrix4().makeRotationZ(k)));
      const out = arrays(mine, theirs);
      expect(out.mine[2], `case ${String(k)}: the triangles`).toEqual(out.theirs[2]);
      for (const a of [0, 1]) {
        const worst = (out.mine[a] ?? []).reduce((w, v, i) => Math.max(w, Math.abs(v - (out.theirs[a]?.[i] ?? Number.NaN))), 0);
        expect(worst, `case ${String(k)}: ${a === 0 ? 'positions' : 'normals'}`).toBeLessThan(1e-6);
      }
    }
  });

  it('deforms the vertices of a range by a move, writing back each one’s position and normal, and leaves the others and the triangles alone', () => {
    const next = random(37);
    const mine = new MeshBuilder();
    mine.grid(rowsOf(next, 4, 7, true).map((row) => row.map((p) => new Vector3(...p))), true);
    const before = mine.build();
    const [from, to] = [5, 17];
    mine.deform(from, to, (p, n) => {
      p.set(p.x + 1, p.y * 2, -p.z);
      n.set(n.z, n.x, n.y);
    });
    const after = mine.build();
    expect(Array.from(after.index), 'the triangles').toEqual(Array.from(before.index));
    for (let k = 0; k < before.position.length / 3; k += 1) {
      const read = (list: ArrayLike<number>): number[] => [0, 1, 2].map((e) => list[k * 3 + e] ?? Number.NaN);
      const of = (list: readonly number[], i: number): number => list[i] ?? Number.NaN;
      const [p, n] = [read(before.position), read(before.normal)];
      const moved = k >= from && k < to;
      const want = moved ? [of(p, 0) + 1, of(p, 1) * 2, -of(p, 2), of(n, 2), of(n, 0), of(n, 1)] : [...p, ...n];
      const got = [...read(after.position), ...read(after.normal)];
      // Each value as the move made it, to within the arrays' 32-bit rounding.
      const worst = got.reduce((w, v, i) => Math.max(w, Math.abs(v - of(want, i))), 0);
      expect(worst, `vertex ${String(k)}`).toBeLessThan(1e-6);
    }
  });
});
