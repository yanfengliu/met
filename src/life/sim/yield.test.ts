/** A walker has stopped just before crossing our path. A planted foot must not have to follow a shove to keep clear. */
import { expect, it } from 'vitest';
import { Floor } from './floor.js';
import { Person } from './person.js';
import type { Frame } from './person.js';
import { Routes } from './routes.js';
import { VISITOR_RADIUS } from './steer.js';
import { Walkers } from './walkers.js';

const frame: Frame = { height: 1.75, leg: 0.86, shoe: { high: 0.113, heel: 0.055, ball: 0.135 }, radius: 0.23, speed: 1.25, stride: 1, ways: [] };

it.each([-1, 1])('steps back before crossing a visitor’s path and resumes on the far side, direction %i', (sign) => {
  const p = new Person(0, 0, frame, () => 0.5);
  const floor = new Floor(new Routes([], () => true), () => 0);
  const walkers = new Walkers([p], [floor], () => 0);
  const yaw = sign === 1 ? 0 : Math.PI;
  walkers.put(p, 0, -0.3 * sign, yaw);
  walkers.send(p, 0, 3.7 * sign, yaw);
  // The visitor approaches at 2 m/s. At 1.25 seconds the visitor is still a metre away.
  for (let tick = 0; tick <= 75; tick++) walkers.step({ x: -3.5 + tick / 30, z: 0, vx: 2, vz: 0, floor: 0 });
  expect(-sign * p.z).toBeGreaterThan(p.radius + VISITOR_RADIUS);
  for (let tick = 76; tick < 210; tick++) walkers.step({ x: -3.5 + tick / 30, z: 0, vx: 2, vz: 0, floor: 0 });
  for (let tick = 210; tick < 480; tick++) walkers.step();
  expect(p.going).toBe(false);
  expect(Math.abs(p.z - 3.7 * sign)).toBeLessThan(0.1);
});
