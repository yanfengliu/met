/**
 * Leaving out the vertices whose loss no one can see (./thin.ts), on shapes whose surface is known: a ball, a finely divided box, and a ball inside a box.
 * What is left is made of given vertices and closed, and no given vertex is over two limits from it: each loss keeps the limit where it is made, and later ones near
 * it add up as lengths at right angles do, so where all go one way, as on a ball, the furthest vertex ends 1.7 limits off (3 finenesses, 5 limits). What is inside
 * another part may lose more.
 * Bound: the distance is measured at the given vertices. Who sees a shape from where is its caller's (./shown.ts, ../collection/sculpture/thin.ts).
 */
import { BoxGeometry, Triangle, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { kept, thin } from './thin.js';
import type { Limits, Surface } from './thin.js';

/** A ball of radius r about the origin, its vertices shared by the triangles round them. */
function ball(wide: number, high: number, r = 1): Surface {
  const normal = [0, 1, 0];
  for (let j = 1; j < high; j++) {
    for (let i = 0; i < wide; i++) {
      const [a, b] = [(2 * Math.PI * i) / wide, (Math.PI * j) / high];
      normal.push(Math.sin(b) * Math.cos(a), Math.cos(b), -Math.sin(b) * Math.sin(a));
    }
  }
  normal.push(0, -1, 0);
  const last = normal.length / 3 - 1;
  const at = (i: number, j: number): number => (j === 0 ? 0 : j === high ? last : 1 + (j - 1) * wide + (i % wide));
  const index: number[] = [];
  for (let j = 0; j < high; j++) {
    for (let i = 0; i < wide; i++) {
      if (j + 1 < high) index.push(at(i, j), at(i, j + 1), at(i + 1, j + 1));
      if (j > 0) index.push(at(i, j), at(i + 1, j + 1), at(i + 1, j));
    }
  }
  return { position: Float32Array.from(normal, (v) => v * r), normal: Float32Array.from(normal), index };
}

/** The sides of triangles, by the places they join, that no other triangle runs along the other way. */
function open({ position }: Surface, index: ArrayLike<number>): number {
  const place = (v: number): string => [0, 1, 2].map((j) => position[3 * v + j]).join();
  const sides = new Map<string, number>();
  for (let c = 0; c < index.length; c++) {
    const [a, b] = [place(index[c] ?? 0), place(index[c % 3 === 2 ? c - 2 : c + 1] ?? 0)];
    const [side, way] = a < b ? [`${a}|${b}`, 1] : [`${b}|${a}`, -1];
    sides.set(side, (sides.get(side) ?? 0) + way);
  }
  return [...sides.values()].filter((n) => n !== 0).length;
}

/** The furthest that a given vertex is from the triangles that are left. */
function furthest({ position }: Surface, index: ArrayLike<number>): number {
  const at = (v: number): Vector3 => new Vector3().fromArray(position, 3 * v);
  const faces = Array.from({ length: index.length / 3 }, (_, t) => new Triangle(at(index[3 * t] ?? 0), at(index[3 * t + 1] ?? 0), at(index[3 * t + 2] ?? 0)));
  const near = new Vector3();
  let far = 0;
  for (let v = 0; v < position.length / 3; v++) {
    const p = at(v);
    far = Math.max(far, Math.min(...faces.map((face) => face.closestPointToPoint(p, near).distanceTo(p))));
  }
  return far;
}

const LIMITS: Limits = { move: 0.01, turn: 0.65, tint: 0.1, size: 0.5, under: 0 };

describe('thin', () => {
  it('leaves a ball closed and near all its vertices, and takes more the wider the limit', () => {
    const whole = ball(48, 24);
    const counts = [0.0025, 0.01, 0.04].map((move) => {
      const index = thin(whole, { ...LIMITS, move });
      expect(open(whole, index)).toBe(0);
      expect(furthest(whole, index)).toBeLessThan(2 * move);
      return index.length / 3;
    });
    expect(counts[0]).toBeLessThan(whole.index.length / 3);
    expect(counts[1]).toBeLessThan((counts[0] ?? 0) / 2);
    expect(counts[2]).toBeLessThan((counts[1] ?? 0) / 2);
  });

  it('keeps the vertices where the tone changes, and those that are near', () => {
    const whole = ball(48, 24);
    const count = whole.position.length / 3;
    const all = thin(whole, LIMITS).length;
    // Every other vertex is darker by more than the limit.
    expect(thin(whole, LIMITS, Float32Array.from({ length: count }, (_, v) => 0.5 * (v % 2))).length).toBeGreaterThan(2 * all);
    // A tenth of the limits holds on the upper half.
    const near = Float32Array.from({ length: count }, (_, v) => ((whole.position[3 * v + 1] ?? 0) > 0 ? 0.1 : 1));
    const index = thin(whole, LIMITS, undefined, near);
    const above = index.filter((v) => (whole.position[3 * v + 1] ?? 0) > 0.05).length;
    expect(above).toBeGreaterThan(2 * index.filter((v) => (whole.position[3 * v + 1] ?? 0) < -0.05).length);
  });

  it('takes the points out of flat faces and leaves the edges and corners of a box', () => {
    const box = new BoxGeometry(1, 2, 3, 4, 8, 6);
    const whole: Surface = { position: Float32Array.from(box.getAttribute('position').array), normal: Float32Array.from(box.getAttribute('normal').array), index: box.index?.array ?? [] };
    const index = thin(whole, { ...LIMITS, move: 1e-4, size: 5e-4 });
    expect(open(whole, index)).toBe(0);
    expect(furthest(whole, index)).toBeLessThan(1e-6);
    expect(index.length).toBeLessThan(whole.index.length / 5);
  });

  it('lets what is inside another part lose more, once it lies deeper than the limit', () => {
    const [inner, box] = [ball(32, 16, 0.3), new BoxGeometry(2, 2, 2)];
    const count = inner.position.length / 3;
    const whole: Surface = {
      position: Float32Array.from([...inner.position, ...box.getAttribute('position').array]),
      normal: Float32Array.from([...inner.normal, ...box.getAttribute('normal').array]),
      index: [...Array.from(inner.index), ...Array.from(box.index?.array ?? [], (v) => v + count)],
    };
    const left = (under: number): number => thin(whole, { ...LIMITS, under }).filter((v) => v < count).length;
    expect(left(0.1)).toBeLessThan(left(0) / 2);
  });

  it('gives the same triangles every time', () => {
    expect(thin(ball(40, 20), LIMITS)).toEqual(thin(ball(40, 20), LIMITS));
  });
});

describe('kept', () => {
  it('numbers the vertices in use in their order and takes their entries of any list', () => {
    const { index, pick } = kept(Uint32Array.of(5, 1, 3, 3, 1, 4), 6);
    expect([...index]).toEqual([3, 0, 1, 1, 0, 2]);
    expect([...pick([0, 0, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51], 2)]).toEqual([10, 11, 30, 31, 40, 41, 50, 51]);
  });
});
