/** A taut strap used to slip behind the arm, leaving a hand holding nothing. Check both sides of the chest against the actual jacket. */
import { Ray, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { makeParts } from '../cast/parts.js';
import type { Mesh } from '../draw/mesh.js';
import { figureOf } from './figures.js';

/** How far forward the first surface is, looking straight at the chest. */
function front(mesh: Mesh, x: number, y: number): number {
  const ray = new Ray(new Vector3(x, y, 1), new Vector3(0, 0, -1));
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), hit = new Vector3();
  const at = (v: Vector3, i: number): Vector3 => v.fromArray(mesh.position, 3 * (mesh.index[i] ?? 0));
  let z = -Infinity;
  for (let i = 0; i < mesh.index.length; i += 3) {
    if (ray.intersectTriangle(at(a, i), at(b, i + 1), at(c, i + 2), false, hit) !== null) z = Math.max(z, hit.z);
  }
  return z;
}

it.each(['man', 'woman'] as const)('lays both shoulder straps across the jacket of a %s', (figure) => {
  const cut = figure === 'man' ? 'jacketM' : 'jacketW', k = figure === 'man' ? 1 : 0.93, { armpit } = figureOf(figure).body;
  const names = [`top.${cut}`, `bag.backpack.${cut}`] as const, parts = makeParts(names, () => 0);
  for (const level of [0, 1]) {
    const jacket = parts.get(names[0])?.meshes[level], bag = parts.get(names[1])?.meshes[level];
    if (jacket === undefined || bag === undefined) throw new Error('missing jacket or backpack');
    for (const sign of [-1, 1]) for (const [out, up] of [[0.118, 0.06], [0.135, 0], [0.143, -0.052]] as const) {
      const x = sign * k * out, y = armpit + k * up, gap = front(bag, x, y) - front(jacket, x, y);
      expect(gap).toBeGreaterThan(0.002);
      expect(gap).toBeLessThan(0.03);
    }
  }
});
