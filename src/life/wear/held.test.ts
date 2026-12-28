/** Look straight into the rear cameras. A blank case or a finger over a lens should fail even if the phone fits the hand. */
import { Ray, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { GRIPS, hand, handFrame } from '../body/hand.js';
import { MeshBuilder, type Mesh } from '../draw/mesh.js';
import { figureOf } from './figures.js';
import { heldPart, readingPoint } from './held.js';

function first(mesh: Mesh, ray: Ray): number {
  if (!mesh.index.length) throw new Error('Missing phone or fingers');
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), hit = new Vector3();
  const at = (v: Vector3, i: number): Vector3 => v.fromArray(mesh.position, 3 * (mesh.index[i] ?? 0));
  let distance = Infinity;
  for (let i = 0; i < mesh.index.length; i += 3) {
    if (ray.intersectTriangle(at(a, i), at(b, i + 1), at(c, i + 2), false, hit) !== null) distance = Math.min(distance, ray.origin.distanceTo(hit));
  }
  return distance;
}

it.each(['man', 'woman'] as const)('leaves both rear lenses exposed above the fingers of a %s', (name) => {
  const { body, weights } = figureOf(name), phone = heldPart('phone', body);
  const { along, thumb, back } = handFrame(body, 1), normal = new Vector3(...back);
  const wide = new Vector3(...along).multiplyScalar(0.8).addScaledVector(new Vector3(...thumb), -0.6);
  const tall = new Vector3(...thumb).multiplyScalar(0.8).addScaledVector(new Vector3(...along), 0.6);
  const centre = new Vector3(...readingPoint('phone', body));
  for (const [level, every] of [1, 2].entries()) {
    const device = phone[level], out = new MeshBuilder();
    if (!device) throw new Error('Missing phone');
    hand(out, body, weights, 1, GRIPS.phone, 0, every);
    const fingers = out.done();
    for (const y of [0.037, 0.056]) {
      const height = (mm: number): number => {
        const eye = centre.clone().addScaledVector(wide, (mm - 16.5) / 1000).addScaledVector(tall, y).addScaledVector(normal, 0.05);
        const ray = new Ray(eye, normal.clone().negate()), distance = first(device, ray);
        expect(first(fingers, ray)).toBeGreaterThan(distance);
        return 1000 * (0.05 - distance);
      };
      const glass = height(0), rim = Math.max(height(6), height(6.5));
      expect(glass).toBeGreaterThan(height(10) + 0.8);
      expect(rim).toBeGreaterThan(glass + 0.1);
      expect(rim).toBeLessThan(6.5);
    }
  }
});
