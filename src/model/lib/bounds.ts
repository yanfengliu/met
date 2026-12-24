/**
 * A mesh's box and ball, the very numbers that three.js's computeBoundingBox and computeBoundingSphere give, in two runs over its plain numbers where those take
 * three over its points one by one: with a thousand shapes to build, that is a good part of the page's start.
 */
import { Box3, Sphere, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

/** Sets the box and the ball of a mesh whose positions are three plain numbers each, and returns it. */
export function bounded(geometry: BufferGeometry): BufferGeometry {
  const p = geometry.getAttribute('position').array;
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let k = 0; k < p.length; k += 3) {
    const x = p[k] ?? 0, y = p[k + 1] ?? 0, z = p[k + 2] ?? 0;
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    z0 = Math.min(z0, z);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
    z1 = Math.max(z1, z);
  }
  const box = new Box3(new Vector3(x0, y0, z0), new Vector3(x1, y1, z1));
  const middle = box.getCenter(new Vector3());
  const { x: mx, y: my, z: mz } = middle;
  let far = 0;
  for (let k = 0; k < p.length; k += 3) {
    const dx = mx - (p[k] ?? 0), dy = my - (p[k + 1] ?? 0), dz = mz - (p[k + 2] ?? 0);
    far = Math.max(far, dx * dx + dy * dy + dz * dz);
  }
  geometry.boundingBox = box;
  geometry.boundingSphere = new Sphere(middle, Math.sqrt(far));
  return geometry;
}
