/** The starting distribution must keep companions together even where their separate routes join. */
import { expect, it } from 'vitest';
import { company } from './cast/company.js';
import { Crowd } from './crowd.js';
import { museumPlan } from './plan.js';

it('keeps walking parties together without emptying the steps and the entrance between them', () => {
  const { parties } = company(), plan = museumPlan(), crowd = new Crowd(plan, parties);
  const limit = Math.max(...plan.ends.map((end) => Math.abs(end.x)));
  let walking = 0, between = 0, widest = 0;
  for (const seed of [1, 2, 7, 12, 21, 26, 30, 31, 39, 46]) {
    crowd.reset(seed);
    // A full landing can leave a later party unplaced. Everyone must start within the museum and plaza.
    expect(crowd.people.every((p) => Math.abs(p.x) < limit + 3 && Math.abs(p.z) < 60)).toBe(true);
    let first = 0;
    for (const party of parties) {
      const members = crowd.people.slice(first, first + party.members.length);
      first += members.length;
      if (members.length < 2 || !members.some((p) => p.going)) continue;
      if (!['climb', 'plaza', 'visit', 'cross'].includes(party.habit)) continue;
      for (const p of members) {
        for (const q of members) widest = Math.max(widest, Math.hypot(p.x - q.x, p.z - q.z));
        if (party.habit !== 'visit') continue;
        walking++;
        if (p.z >= -5 && p.z <= 20) between++;
      }
    }
  }
  // A party of four abreast takes a little over two metres. Allow for turning and avoidance before the first frame.
  expect(widest).toBeLessThan(4);
  expect(walking).toBeGreaterThan(20);
  expect(between / walking).toBeGreaterThan(0.2);
});
