/**
 * Vrap treasure in Gallery 303, drawings after The Met’s public domain photographs (docs/research/galleries.md).
 * The grip of a bowl must project past the rim and leave the middle empty. A disc in that space used to stand on edge.
 * Only one of the three cups is displayed with a cover.
 */
import { Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { GALLERY_OBJECTS } from '../galleries/objects.js';
import { Pen } from './pen.js';
import { unpacked } from './stuff.js';
import { drawWork } from './works.js';

function vessel(id: number) {
  const record = GALLERY_OBJECTS.find((e) => e.id === id);
  const piece = record && drawWork(record);
  if (!record || !piece) throw new Error('Missing work ' + String(id));
  const pen = new Pen();
  piece.draw(pen, piece.size, record.colour);
  const shape = unpacked(pen.packed());
  const points = shape.getAttribute('position');
  const span = shape.boundingBox?.getSize(new Vector3());
  if (!span || !shape.index) throw new Error('Missing vessel shell');
  expect(shape.boundingBox?.min.y).toBeCloseTo(0, 5);
  return { size: piece.size, span, points, index: shape.index.array };
}

describe('the Vrap treasure', () => {
  for (const id of [464114, 464116, 464117]) it('keeps the handle on the lip and the bowl clear, ' + String(id), () => {
    const { size, span, points } = vessel(id);
    // The lowest fifth includes the turned foot and the floor of the bowl.
    for (let i = 0; i < points.count; i += 1) {
      if (points.getY(i) > size.h * 0.2) expect(Math.hypot(points.getX(i), points.getZ(i))).toBeGreaterThan(0.03);
    }
    expect(span.x).toBeCloseTo(size.w, 4);
    expect(span.z).toBeCloseTo(size.d, 4);
    expect(span.y).toBeCloseTo(size.h, 4);
  });

  it('sets the cover on 464120 alone', () => {
    const high = [464119, 464120, 464121].map((id) => {
      const { size, points, index } = vessel(id);
      const ray = new Ray(new Vector3(0.004, 0.25, 0.002), new Vector3(0, -1, 0));
      let top = 0;
      const point = (i: number): Vector3 => new Vector3().fromBufferAttribute(points, index[i] ?? -1);
      for (let i = 0; i < index.length; i += 3) {
        const hit = ray.intersectTriangle(point(i), point(i + 1), point(i + 2), false, new Vector3());
        if (hit) top = Math.max(top, hit.y);
      }
      expect(top).toBeGreaterThan(size.h * 0.35);
      return top > size.h * 0.9;
    });
    expect(high).toEqual([false, true, false]);
  });
});
