/** A taut strap used to slip behind the arm, leaving a hand holding nothing. Check both sides of the chest against the actual jacket. */
import { Ray, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { makeParts } from '../cast/parts.js';
import type { Mesh } from '../draw/mesh.js';
import { B } from '../rig/skeleton.js';
import { figureOf } from './figures.js';

/** How far forward the first surface is, looking straight at the chest. */
function front(mesh: Mesh, x: number, y: number): number {
  return outside(mesh, new Ray(new Vector3(x, y, 1), new Vector3(0, 0, -1)));
}

/** How far the nearest surface extends toward the viewer, measured from the world origin. */
function outside(mesh: Mesh, ray: Ray): number {
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), hit = new Vector3();
  const at = (v: Vector3, i: number): Vector3 => v.fromArray(mesh.position, 3 * (mesh.index[i] ?? 0));
  let z = -Infinity;
  for (let i = 0; i < mesh.index.length; i += 3) {
    if (ray.intersectTriangle(at(a, i), at(b, i + 1), at(c, i + 2), false, hit) !== null) z = Math.max(z, -hit.dot(ray.direction));
  }
  return z;
}

it.each(['man', 'woman'] as const)('keeps each zip on the pack and both shoulder straps on the jacket of a %s', (figure) => {
  const cut = figure === 'man' ? 'jacketM' : 'jacketW', k = figure === 'man' ? 1 : 0.93, { armpit } = figureOf(figure).body;
  const names = [`top.${cut}`, `bag.backpack.${cut}`] as const, parts = makeParts(names, () => 0);
  for (const level of [0, 1]) {
    const jacket = parts.get(names[0])?.meshes[level], bag = parts.get(names[1])?.meshes[level];
    if (jacket === undefined || bag === undefined) throw new Error('missing jacket or backpack');
    const [low, high] = distanceToCloth(bag, new Vector3(0, 0, 1), B.bag);
    expect.soft(low, 'zip over cloth').toBeGreaterThan(0);
    expect.soft(high, 'zip pull at most 5 mm off the pack').toBeLessThan(0.005);
    // A rolled collar used to poke 4 mm through the edge of the pad.
    if (figure === 'man') for (const sign of [-1, 1]) for (const z of [-0.024, -0.021, -0.018]) {
      const ray = new Ray(new Vector3(sign, armpit + 0.176, z), new Vector3(-sign, 0, 0));
      const gap = outside(bag, ray) - outside(jacket, ray);
      expect(gap).toBeGreaterThan(0.001);
      expect(gap).toBeLessThan(0.012);
    }
    for (const sign of [-1, 1]) for (const [out, up] of [[0.118, 0.06], [0.135, 0], [0.143, -0.052]] as const) {
      const x = sign * k * out, y = armpit + k * up, gap = front(bag, x, y) - front(jacket, x, y);
      expect(gap).toBeGreaterThan(0.002);
      expect(gap).toBeLessThan(0.03);
    }
  }
});

/** Look down at each ink or zipper triangle. Test its corners and centre
 * against the nearest cloth, including the coarser panels seen at a distance. */
function distanceToCloth(bag: Mesh, direction: Vector3, bone: number): readonly [number, number] {
  const cloth: [Vector3, Vector3, Vector3][] = [], on: Vector3[] = [];
  const point = (i: number): Vector3 => new Vector3().fromArray(bag.position, 3 * (bag.index[i] ?? 0));
  for (let i = 0; i < bag.index.length; i += 3) {
    const j = 4 * (bag.index[i] ?? 0);
    if (bag.bone[j] !== bone || bag.weight[j] !== 255) continue;
    const a = point(i), b = point(i + 1), c = point(i + 2);
    if (bag.kind[j + 3] === 3) on.push(a, b, c, a.clone().add(b).add(c).multiplyScalar(1 / 3));
    else cloth.push([a, b, c]);
  }
  expect(on.length).toBeGreaterThan(0);
  const ray = new Ray(new Vector3(), direction), hit = new Vector3();
  const gaps = on.map((p) => {
    ray.origin.copy(p).addScaledVector(direction, -1);
    let gap = Infinity;
    for (const [a, b, c] of cloth) {
      if (ray.intersectTriangle(a, b, c, false, hit)) gap = Math.min(gap, hit.sub(p).dot(direction));
    }
    return gap;
  });
  return [Math.min(...gaps), Math.max(...gaps)];
}

it('prints three open arches close to the canvas at all distances', () => {
  const name = 'bag.tote.teeW', tote = makeParts([name], () => 0).get(name);
  const { waist } = figureOf('woman').body, size = 0.93;
  if (!tote) throw new Error('Missing tote');
  expect(tote.meshes).toHaveLength(3);
  for (const mesh of tote.meshes) {
    const [low, high] = distanceToCloth(mesh, new Vector3(1, 0, 0), B.hips);
    expect.soft(low).toBeGreaterThan(0);
    expect.soft(high).toBeLessThan(0.002);
    const printed = (u: number): boolean => {
      const ray = new Ray(new Vector3(-1, waist - 0.25 * size, (-0.035 + 0.165 * u) * size), new Vector3(1, 0, 0));
      const p = (i: number): Vector3 => new Vector3().fromArray(mesh.position, 3 * (mesh.index[i] ?? 0));
      for (let i = 0; i < mesh.index.length; i += 3) {
        if (mesh.kind[(mesh.index[i] ?? 0) * 4 + 3] === 3 && ray.intersectTriangle(p(i), p(i + 1), p(i + 2), true, new Vector3())) return true;
      }
      return false;
    };
    expect.soft([-0.47, -0.32, -0.16, 0, 0.16, 0.32, 0.47].map(printed)).toEqual([true, false, true, false, true, false, true]);
  }
});
