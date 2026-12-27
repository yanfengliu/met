/** The trace must see the skyline even after dropping faces such as the museum's leaves. The old packing lost every distant triangle. */
import { expect, it } from 'vitest';

import { SEQUENCE } from '../../src/build/sequence.js';
import { Timeline } from '../../src/build/timeline.js';
import { BUILT } from '../../src/model/galleries/room-table.js';
import { cityPlan } from '../../src/planting/city-plan.js';
import { FOOT } from '../../src/viewer/light/field.js';
import { FIELD_BAKE, FIELD_GRIDS } from '../../src/viewer/light/field-shape.js';
import { trianglesToTrace } from './scene.js';
import { KIND } from './tracer.js';

const museum = new Timeline(SEQUENCE);
const { words, corners } = trianglesToTrace(museum, KIND, new Set(['hunt-entrance-south', 'hunt-entrance-middle', 'hunt-entrance-north']));
const city = words.reduce((n, word) => n + Number(word >>> 24 === KIND.far), 0);

it('keeps four walls and a roof on every building used for light across Fifth Avenue', () => {
  const houses = cityPlan().houses.filter(({ x0, x1, z0, h }) => z0 >= 0 && z0 <= 170 && x1 >= -480 && x0 <= 480 && h >= 10);
  expect(houses.length).toBeGreaterThan(0);
  expect(city).toBe(10 * houses.length);
  expect(corners.length).toBe(9 * words.length);
  expect(words.length).toBeGreaterThan(city);
});

it('traces about the same scene as the checked-in field, including the skyline', () => {
  // The trace skips such pieces as spray, flowers and proxies for the walk. Bound both that difference and any ageing of the field.
  const all = museum.stats().triangles + city;
  expect(Math.abs(FIELD_BAKE.triangles - all) / all).toBeLessThanOrEqual(.03);
  expect(Math.abs(FIELD_BAKE.triangles - words.length) / words.length).toBeLessThanOrEqual(.03);
});

it('reaches a full step past every planned gallery wall and ceiling, with the lower blend inside the floor', () => {
  const missed: string[] = [];
  for (const { name, parts, floor, height } of BUILT.values()) {
    const inside = FIELD_GRIDS.some(({ origin: [x, y, z], spacing: [dx, dy, dz], size: [nx, ny, nz], below }) =>
      Math.max(dx, dy, dz) <= 2.2 && y - below + FOOT <= floor && y + dy * (ny - 2) >= floor + height &&
      parts.every(([x0, z0, x1, z1]) => x + dx <= x0 && z + dz <= z0 && x + dx * (nx - 2) >= x1 && z + dz * (nz - 2) >= z1));
    if (!inside) missed.push(name);
  }
  expect(BUILT.size).toBeGreaterThan(300);
  expect(missed).toEqual([]);
});
