/** Two companions at the same speed. At the old following distance one stepped on the other's heels. */
import { expect, it } from 'vitest';
import { Floor } from './floor.js';
import { Person } from './person.js';
import type { Frame } from './person.js';
import { Routes } from './routes.js';
import { Walkers } from './walkers.js';

const frame: Frame = { height: 1.75, leg: 0.86, shoe: { high: 0.113, heel: 0.055, ball: 0.135 }, radius: 0.23, speed: 1.25, stride: 1, ways: [] };

function follow(across: number) {
  const front = new Person(0, 0, frame, () => 0.5), back = new Person(1, 0, frame, () => 0.5);
  const floor = new Floor(new Routes([], () => true), () => 0), walkers = new Walkers([front, back], [floor], () => 0);
  walkers.put(front, 0, 0.6, 0);
  walkers.put(back, across, 0, 0);
  walkers.send(front, 0, 12, 0);
  walkers.send(back, across, 12, 0);
  let clearance = Infinity;
  for (let tick = 0; tick < 300; tick++) {
    walkers.step();
    // After both have reached walking speed, compare the ball of the following foot with the heel ahead.
    if (tick < 150) continue;
    for (const a of front.feet.ankle) for (const b of back.feet.ankle) {
      clearance = Math.min(clearance, a.z - front.shoe.heel - b.z - back.shoe.ball);
    }
  }
  return { clearance, progress: back.z, gap: front.z - back.z };
}

it('leaves room for the next footfall in file and keeps moving', () => {
  const { clearance, progress } = follow(0);
  expect(clearance).toBeGreaterThan(0.05);
  expect(progress).toBeGreaterThan(4);
});

it('keeps pace when the two paths are shoulder width apart', () => {
  expect(follow(0.6).gap).toBeCloseTo(0.6, 3);
});
