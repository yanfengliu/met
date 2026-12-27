/**
 * Look down each light beam with the page's face culling. The reversed track cans used to show their insides,
 * with the bright disc visible only from behind. The six wall lights in 303 have a separate horizontal lens.
 */
import { Ray, Vector3 } from 'three';
import { expect, it } from 'vitest';

import { MEDIEVAL_LAMPS, tracks } from './lamps.js';
import { Pen } from './pen.js';
import { unpacked } from './stuff.js';

it('can see the lens and both flanks of each track spot from outside the can', () => {
  const pen = new Pen();
  tracks(pen);
  const shape = unpacked(pen.packed());
  const pos = shape.getAttribute('position');
  const ix = shape.index?.array;
  if (!ix) throw new Error('No track mesh');
  const points = Array.from(ix, (i) => new Vector3().fromBufferAttribute(pos, i));
  const range = (p: Vector3, out: Vector3): number => {
    const ray = new Ray(p.clone().addScaledVector(out, 0.2), out.clone().negate());
    const hit = new Vector3();
    let d = Infinity;
    for (let i = 0; i < points.length; i += 3) {
      const a = points[i], b = points[i + 1], c = points[i + 2];
      if (a && b && c && ray.intersectTriangle(a, b, c, true, hit)) d = Math.min(d, hit.distanceTo(ray.origin));
    }
    return 0.2 - d;
  };
  let count = 0;
  for (const { x, y, z, aim } of MEDIEVAL_LAMPS) {
    if (!aim || aim[1] >= y) continue;
    const lens = new Vector3(x, y, z);
    const axis = new Vector3(...aim).sub(lens).normalize();
    const side = new Vector3(axis.z, 0, -axis.x).normalize();
    expect(Math.abs(range(lens, axis))).toBeLessThan(0.002);
    const middle = lens.clone().addScaledVector(axis, -0.08);
    for (const sign of [-1, 1]) expect(range(middle, side.clone().multiplyScalar(sign))).toBeGreaterThan(0.036);
    count += 1;
  }
  expect(count).toBe(61);
});
