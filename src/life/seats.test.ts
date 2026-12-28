/** Project the sole of a large adult shoe onto the tread, for either length of leg. */
import { expect, it } from 'vitest';
import { FRONT } from './plan.js';
import { stepSeats } from './seats.js';
import type { Seat } from './sim/plan.js';

it('leaves room for both shoes on shared treads, within a party and between parties', () => {
  const groups = stepSeats(FRONT.treads);
  expect(new Set(groups.map((g) => g.length))).toEqual(new Set([1, 2, 3, 4]));
  const shoes = (s: Seat) => [s, s.short].flatMap((p) => {
    if (p?.feet?.length !== 6) throw new Error('Missing foot placement');
    const { feet, yaw, x, z } = p;
    return [0, 3].map((i) => {
      const [left = 0, ahead = 0, turn = 0] = feet.slice(i, i + 3);
      const ankle = x + Math.cos(yaw) * left + Math.sin(yaw) * ahead, down = z - Math.sin(yaw) * left + Math.cos(yaw) * ahead;
      const at = FRONT.down(ankle, down), tread = FRONT.treads.find((t) => t.from <= at && at < t.to);
      if (tread === undefined) throw new Error('Missing tread under a shoe');
      // Cover even the largest shoes in wear/shoes.ts after the build scale, including heel and toe.
      const along = Math.sin(yaw + turn), width = 0.07 * Math.abs(Math.cos(yaw + turn));
      return { tread, lo: ankle + Math.min(-0.08 * along, 0.27 * along) - width, hi: ankle + Math.max(-0.08 * along, 0.27 * along) + width };
    });
  });
  const sets = groups.map((group) => group.map((s) => ({ x: s.restX, z: s.restZ, feet: shoes(s) })));
  let within = Infinity, between = Infinity;
  for (const a of sets) for (const b of sets) {
    // As in Crowd.freeSeats, two parties can only take disjoint sets.
    if (a !== b && a.some((p) => b.some((q) => Math.abs(p.x - q.x) < 0.66 && Math.abs(p.z - q.z) < 1))) continue;
    for (const p of a) for (const q of b) if (p.x < q.x)
      for (const first of p.feet) for (const second of q.feet) if (first.tread === second.tread) {
        if (a === b) within = Math.min(within, second.lo - first.hi);
        else between = Math.min(between, second.lo - first.hi);
      }
  }
  for (const gap of [within, between]) {
    expect(Number.isFinite(gap)).toBe(true);
    expect(gap).toBeGreaterThan(0);
  }
});
