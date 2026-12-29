/** The information desk. Seven visitors used to wait in single file on the axis of the seated king and all take their next step on the same tick. */
import { expect, it } from 'vitest';
import { NAVE_MID_Z } from '../../model/hunt/dims.js';
import { company } from '../cast/company.js';
import { Crowd } from '../crowd.js';
import { museumPlan } from '../plan.js';
import { Dice } from './dice.js';
import { Line } from './line.js';
import type { Person } from './person.js';

const plan = museumPlan(), desk = company().parties.filter((party) => party.habit === 'desk');
const distance = (a: Person, b: Person): number => Math.hypot(a.x - b.x, a.z - b.z);

it('leaves space between the desk and the king by turning the tail towards the ticket machines', () => {
  const { people } = new Crowd(plan, desk, 1);
  expect(people.filter((p) => Math.abs(p.z - NAVE_MID_Z) < 0.6).length).toBeLessThanOrEqual(people.length / 2);
  expect(Math.min(...people.map((p) => p.z))).toBeLessThan(NAVE_MID_Z - 2);
  for (const p of people) for (const q of people) if (q.id > p.id) expect(distance(p, q)).toBeGreaterThan(0.6);
});

it('lets each party advance together in turn, stop at the counter for service and leave together', () => {
  const crowd = new Crowd(plan, desk);
  const watch = (): { starts: number[]; served: number; digest: string } => {
    crowd.reset(1);
    // One person at the counter, a pair next, then two singles and another pair.
    const { people } = crowd, [first, next, companion] = people, counter = plan.line[0];
    if (!first || !next || !companion || !counter) throw new Error('Missing desk party');
    const starts = people.map(() => 0);
    let served = 0, gap = Infinity;
    while (crowd.ticks < 90 * 60) {
      crowd.step();
      for (const p of people) {
        if (p.going && starts[p.id] === 0) starts[p.id] = crowd.ticks;
        for (const q of people) if (q.id > p.id) gap = Math.min(gap, distance(p, q) - p.radius - q.radius);
      }
      if (served > 0 && next.going) break;
      if (!next.going && !companion.going && Math.hypot(next.x - counter.x, next.z - counter.z) < 0.5 && distance(next, companion) < 1.1) served++;
    }
    expect(gap).toBeGreaterThan(-0.03);
    expect(starts.every((tick) => tick > 0)).toBe(true);
    expect(starts[1]).toBe(starts[2]);
    expect(starts[5]).toBe(starts[6]);
    for (const i of [1, 3, 4, 5]) expect((starts[i] ?? 0) - (starts[i - 1] ?? 0)).toBeGreaterThan(10);
    expect(served).toBeGreaterThan(4 * 60);
    expect(distance(first, next)).toBeGreaterThan(1);
    expect(next.going && companion.going).toBe(true);
    return { starts, served, digest: crowd.digest() };
  };
  const first = watch();
  expect(watch()).toEqual(first);
});

it('gives a late arrival the full appointment even after a long gap', () => {
  const service = (late: boolean): number => {
    const { walkers, people } = new Crowd(plan, desk.slice(0, 1), 1), guest = people[0], dice = new Dice(1);
    if (!guest) throw new Error('Missing visitor');
    const line = new Line(plan, people, () => 0, (p, x, z, face) => { walkers.send(p, x, z, face); });
    line.clear(dice);
    if (late) {
      // Longer than any first appointment, followed by the walk to the counter.
      for (let i = 0; i < 25 * 60; i++) line.step(dice, []);
      walkers.put(guest, 9, NAVE_MID_Z, -Math.PI / 2);
    }
    line.join(guest);
    if (late) line.walkTo(guest);
    let standing = 0;
    for (let tick = 0; tick < 40 * 60; tick++) {
      if (!guest.going) standing++;
      if (line.step(dice, []) === guest) return standing;
      walkers.step();
    }
    throw new Error('Nobody served');
  };
  const immediate = service(false);
  expect(immediate).toBeGreaterThan(5 * 60);
  expect(service(true)).toBe(immediate);
});
