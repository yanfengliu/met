/** The trace must see the skyline even after dropping faces such as the museum's leaves. The old packing lost every distant triangle. */
import { expect, it } from 'vitest';

import { SEQUENCE } from '../../src/build/sequence.js';
import { Timeline } from '../../src/build/timeline.js';
import { cityPlan } from '../../src/planting/city-plan.js';
import { trianglesToTrace } from './scene.js';
import { KIND } from './tracer.js';

const { words, corners } = trianglesToTrace(new Timeline(SEQUENCE), KIND, new Set());

it('keeps four walls and a roof on every building used for light across Fifth Avenue', () => {
  const houses = cityPlan().houses.filter(({ x0, x1, z0, h }) => z0 >= 0 && z0 <= 170 && x1 >= -480 && x0 <= 480 && h >= 10);
  const count = words.reduce((n, word) => n + Number(word >>> 24 === KIND.far), 0);
  expect(houses.length).toBeGreaterThan(0);
  expect(count).toBe(10 * houses.length);
  expect(corners.length).toBe(9 * words.length);
  expect(words.length).toBeGreaterThan(count);
});
