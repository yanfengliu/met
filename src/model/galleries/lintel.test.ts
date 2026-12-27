/** Gallery 302. Read the actual front surface in millimetres to distinguish cut motifs from a flat picture. */
import { Mesh, Raycaster, Vector3 } from 'three';
import { expect, it } from 'vitest';

import { boxOf, invertedFraction, openAlong, triangles } from '../lib/check.js';
import { SLOTS } from './atlas.js';
import { displayOf, piecesOf } from './display.js';
import { GALLERY_OBJECTS } from './objects.js';
import { PLACED } from './placed.js';

it('cuts a six-petalled rosette on either side of the four-armed cross in 10.176.37', () => {
  const record = GALLERY_OBJECTS.find((e) => e.id === 456099), at = PLACED.find((p) => p.id === 456099);
  if (!record || !at) throw new Error('Missing lintel in the crypt.');
  const display = displayOf(record), [body] = piecesOf(display, at);
  if (!body) throw new Error('Missing stone.');
  const stone = new Mesh(body.geometry, display.finish);
  // Count rises out of the recess around each medallion, well inside its circular rim.
  const lobes = (centre: number): number => {
    const raised = Array.from({ length: 24 }, (_, i) => {
      const a = Math.PI * i / 12;
      const start = new Vector3((centre + 37 * Math.cos(a)) / 970, .5 + 37 * Math.sin(a) / 225, 1);
      const hit = new Raycaster(start, new Vector3(0, 0, -1)).intersectObject(stone)[0];
      if (!hit) throw new Error('Hole through a medallion.');
      return hit.point.z > .32;
    });
    return raised.filter((up, i) => up && !raised[(i + raised.length - 1) % raised.length]).length;
  };
  expect([-310, 0, 304].map(lobes)).toEqual([6, 4, 6]);
  expect(display.entry.display).toBe('wall');
  expect(display.entry.size).toEqual({ w: .97, h: .225, d: .1 });
  expect(SLOTS.has(record.id)).toBe(false);
  expect(boxOf(body.geometry)).toEqual({ min: [-.5, 0, -.5], max: [.5, 1, .5] });
  expect(openAlong(body.geometry, new Vector3(0, 1, 0))).toBeNull();
  expect(invertedFraction(body.geometry)).toBe(0);
  expect(triangles(body.geometry)).toBeLessThanOrEqual(3000);
});
