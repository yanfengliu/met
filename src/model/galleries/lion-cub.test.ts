import { Vector3 } from 'three';
import { expect, it } from 'vitest';

import { attributeProblems, boxOf, boxProblems } from '../lib/check.js';
import { displayOf } from './display.js';
import { LION_CUB } from './lion-cub.js';
import { GALLERY_OBJECTS } from './objects.js';

it('keeps the head, paws and back of 66.99.2 in one closed outward-facing quartzite surface', () => {
  const cub = GALLERY_OBJECTS.find((e) => e.id === LION_CUB);
  if (!cub) throw new Error('Missing Lion Cub');
  const form = displayOf(cub).form;
  if (!form?.index) throw new Error('Missing indexed lion');
  expect(cub.size).toEqual({ w: .125, h: .12, d: .234 });
  expect(attributeProblems(form)).toEqual([]);
  expect(boxProblems(boxOf(form), { min: [-.5, 0, -.5], max: [.5, 1, .5] })).toEqual([]);

  const pos = form.getAttribute('position'), normals = form.getAttribute('normal');
  const p = (i: number): Vector3 => new Vector3().fromBufferAttribute(pos, i);
  const n = (i: number): Vector3 => new Vector3().fromBufferAttribute(normals, i);
  const edges = new Set<number>();
  const adjacent = Array.from({ length: pos.count }, () => new Set<number>());
  let worst = Infinity;
  for (let i = 0; i < form.index.count; i += 3) {
    const a = form.index.getX(i), b = form.index.getX(i + 1), c = form.index.getX(i + 2);
    const normal = p(b).sub(p(a)).cross(p(c).sub(p(a)));
    worst = Math.min(worst, normal.dot(n(a).add(n(b)).add(n(c))));
    for (const [u, v] of [[a, b], [b, c], [c, a]] as const) {
      edges.add(u * pos.count + v);
      adjacent[u]?.add(v);
    }
  }
  expect(worst).toBeGreaterThan(0);
  expect(edges.size).toBe(form.index.count);
  for (const e of edges) {
    if (!edges.has((e % pos.count) * pos.count + Math.floor(e / pos.count))) throw new Error('Open edge');
  }
  const connected = new Set([0]);
  for (const i of connected) for (const j of adjacent[i] ?? []) connected.add(j);
  expect(connected.size).toBe(pos.count);
  const points = Array.from(connected, (i) => p(i));
  expect(points.some((v) => v.z > .45 && v.y < .12)).toBe(true);
  expect(points.some((v) => v.z > .4 && v.y > .5)).toBe(true);
  expect(points.filter((v) => v.z < -.15).every((v) => v.y < .8)).toBe(true);
});
