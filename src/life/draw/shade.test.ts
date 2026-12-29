import { expect, it } from 'vitest';
import { F, FIELDS } from '../sim/person.js';
import { writeNeighbours } from './shade.js';

function history(x: number, z: number, sit = 0) {
  const v = new Float64Array(FIELDS);
  v[F.x] = x;
  v[F.z] = z;
  v[F.sit] = sit;
  return v;
}

function body(x: number, z: number, sit = 0) {
  return { was: history(x, z, sit), now: history(x, z, sit), radius: 0.23, height: 1.74 };
}

it('dims only the side a neighbour shades, through a turn and a change of height', () => {
  const p = body(1, -15), q = body(2, -15), out = new Float32Array(4);
  q.now = history(1, -14);
  writeNeighbours([p, q], p, 0, out, 0);
  const [sum = 0, x, z, hall] = out;
  expect(sum).toBeGreaterThan(0.17);
  expect([x, z, hall]).toEqual([sum, 0, 1]);
  writeNeighbours([p, q], p, 0.5, out, 0);
  expect(out[1]).toBeGreaterThan(0);
  expect(out[1]).toBe(out[2]);
  writeNeighbours([p, q], p, 1, out, 0);
  expect(Array.from(out)).toEqual([sum, 0, sum, 1]);
  writeNeighbours([p, body(2, -15, 1)], p, 1, out, 0);
  expect(out[0]).toBeLessThan(0.6 * sum);
  writeNeighbours([p, body(2, -15), body(0, -15)], p, 1, out, 0);
  expect(Array.from(out)).toEqual([2 * sum, 0, 0, 1]);
});

it('leaves the plaza unchanged and crosses the doors smoothly', () => {
  const p = body(1, -2.2), out = new Float32Array(4);
  p.now = history(1, -0.2);
  for (const share of [0, 0.5, 1]) {
    writeNeighbours([p, body(4, -1)], p, share, out, 0);
    expect(out[3]).toBeCloseTo(1 - share, 5);
    expect(Array.from(out.slice(0, 3))).toEqual([0, 0, 0]);
  }
  const onSteps = body(1, 7);
  writeNeighbours([onSteps, body(1, 7.6)], onSteps, 0, out, 0);
  expect(Array.from(out)).toEqual([0, 0, 0, 0]);
});
