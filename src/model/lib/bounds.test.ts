/** A mesh's box and ball (./bounds.ts) are to the last bit what three.js gives, for shapes about the origin and away from it, and for one point. */
import { BufferAttribute, BufferGeometry, SphereGeometry, TorusKnotGeometry } from 'three';
import { describe, expect, it } from 'vitest';

import { bounded } from './bounds.js';

const point = new BufferGeometry().setAttribute('position', new BufferAttribute(Float32Array.of(0.1, -2.7, 33.3), 3));

describe('bounded', () => {
  it.each([
    ['a ball', new SphereGeometry(0.7, 13, 9)],
    ['a knot far off', new TorusKnotGeometry(1.3, 0.21, 40, 7).translate(-103.7, 11.3, 48.9)],
    ['a point', point],
  ])('gives three.js\'s own numbers for %s', (_name, shape) => {
    const [ours, theirs] = [bounded(shape.clone()), shape.clone()];
    theirs.computeBoundingBox();
    theirs.computeBoundingSphere();
    expect(ours.boundingBox?.min.toArray()).toEqual(theirs.boundingBox?.min.toArray());
    expect(ours.boundingBox?.max.toArray()).toEqual(theirs.boundingBox?.max.toArray());
    expect(ours.boundingSphere?.center.toArray()).toEqual(theirs.boundingSphere?.center.toArray());
    expect(ours.boundingSphere?.radius).toBe(theirs.boundingSphere?.radius);
  });
});
