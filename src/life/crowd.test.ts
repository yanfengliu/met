/** The crowd on the museum's own plan: the same every time, apart from each other, out of the lanes and out of the visitor's way, with feet that stay where they are set. */
import { describe, expect, it } from 'vitest';
import { Crowd } from './crowd.js';
import type { Habit, Party } from './crowd.js';
import { Meeting } from './meeting.js';
import { FRONT, HALL, OUTSIDE, museumPlan } from './plan.js';
import type { Frame, Person } from './sim/person.js';
import type { Visitor } from './sim/steer.js';
import { MuseumClock } from '../viewer/museum-clock.js';

const plan = museumPlan();
const frame = (k: number, slow = 1): Frame => ({
  height: 1.6 + (k % 7) * 0.04, leg: 0.8 + (k % 7) * 0.02, shoe: { high: 0.113, heel: 0.055, ball: 0.135 }, radius: 0.23, speed: (1.05 + (k % 5) * 0.07) * slow, stride: 1,
  ways: ['phone', 'photo', 'pockets', 'behind', 'folded', 'lap', 'clasped', 'elbows', ...(k % 3 === 0 ? (['strap', 'map'] as const) : [])],
});
const SIZES: readonly (readonly [Habit, readonly number[]])[] = [
  ['sit', [2, 3, 1, 2, 2, 1, 3, 2, 1, 2]], ['climb', [2, 1, 2, 1, 3]], ['plaza', [2, 1, 2, 3, 2, 1, 2]], ['pass', [1, 2, 1, 2, 1, 1]],
  ['staff', [1, 1]], ['desk', [1, 2, 1, 1]], ['talk', [3, 4, 3]], ['look', [1, 2, 2, 1, 2]], ['cross', [2, 1, 2, 1, 2]],
];
function company(slow = 1): Party[] {
  let k = 0;
  return SIZES.flatMap(([habit, sizes]) => sizes.map((n) => ({ habit, members: Array.from({ length: n }, () => frame(k++, slow)) })));
}
const run = (crowd: Crowd, seconds: number, each: (tick: number) => void = () => undefined, visitor?: (tick: number) => Visitor): void => {
  for (let i = 0; i < seconds * 60; i++) {
    crowd.step(visitor?.(i));
    each(i);
  }
};
const apart = (p: Person, q: Person): number => Math.hypot(p.x - q.x, p.z - q.z) - p.radius - q.radius;

describe('the crowd', () => {
  it('does the same for the same seed and something else for another', () => {
    const a = new Crowd(plan, company(), 7), b = new Crowd(plan, company(), 8);
    run(a, 20);
    run(b, 20);
    const first = a.digest();
    expect(b.digest()).not.toBe(first);
    b.reset(7);
    run(b, 20);
    expect(b.digest()).toBe(first);
    expect(b.ticks).toBe(1200);
  });

  it('starts in the middle of a day, and again just so', () => {
    const crowd = new Crowd(plan, company(), 5), digests = (): string[] => [0, 1, 59, 240].map((steps) => {
      run(crowd, steps / 60);
      return crowd.digest();
    });
    expect(crowd.ticks).toBe(0);
    const { people } = crowd, going = people.filter((p) => p.going && p.sit === 0), before = people.map((p) => p.going);
    expect(going.length).toBeGreaterThan(12);
    expect(going.reduce((sum, p) => sum + p.pace, 0) / going.length).toBeGreaterThan(0.75);
    // Whoever sits does it wholly, and arms are where they are wanted.
    expect(people.filter((p) => p.sit > 0 && p.sit < 1).length).toBeLessThan(4);
    const first = digests();
    // Five seconds later only a few have set out or come to a stand: nothing began with the start.
    expect(people.filter((p, i) => p.going !== before[i]).length).toBeLessThan(14);
    crowd.reset(5);
    expect(digests()).toEqual(first);
  });

  it('does the same whether the page draws 30, 60 or 144 times a second', () => {
    const ends = [30, 60, 144].map((rate) => {
      const crowd = new Crowd(plan, company(), 3), clock = new MuseumClock();
      while (crowd.ticks < 600) for (let n = clock.frame(1 / rate).steps; n > 0 && crowd.ticks < 600; n--) crowd.step();
      return crowd.digest();
    });
    expect(new Set(ends).size).toBe(1);
  });

  it('meets one who walks through it the same at 30 and at 60 frames a second, whatever the last digits of their place', () => {
    // Up to the desk, round it and on, at 1.4 m a second, as the walk brings the eye there.
    const eye = (seconds: number): { x: number; y: number; z: number } => ({ x: 0.4 + 2.6 * Math.min(1, seconds / 4), y: 5.71, z: -4 - 1.4 * seconds });
    const ends = [60, 30, 60].map((rate, n) => {
      const crowd = new Crowd(plan, company(), 3), clock = new MuseumClock(), meeting = new Meeting(plan);
      for (let i = 1; i <= 8 * rate; i++) {
        for (let k = clock.frame(1 / rate).steps; k > 0; k--) crowd.step(meeting.who);
        const { x, y, z } = eye(i / rate);
        meeting.look(crowd.ticks, { x: x + n * 3e-13, y, z: z - n * 2e-13 });
      }
      expect(meeting.who?.floor).toBe(HALL);
      expect(meeting.who?.vz).toBeCloseTo(-1.4, 3);
      return crowd.digest();
    });
    expect(new Set(ends).size).toBe(1);
    // And they do take notice: without anybody there the same steps bring them elsewhere.
    const alone = new Crowd(plan, company(), 3);
    run(alone, 8);
    expect(alone.digest()).not.toBe(ends[0]);
  });

  it('keeps apart, keeps moving and keeps the lanes open, over twenty seeds', () => {
    const crowd = new Crowd(plan, company(), 0);
    let deepest = 0, lanes = 0, samples = 0, walking = 0, speed = 0, held = 0;
    const strides: number[] = [];
    for (let seed = 1; seed <= 20; seed++) {
      crowd.reset(seed);
      run(crowd, 25, (tick) => {
        if (tick % 30 !== 0) return;
        samples++;
        crowd.people.forEach((p, i) => {
          for (const q of crowd.people.slice(i + 1)) if (q.floor === p.floor && !p.fixed && !q.fixed) deepest = Math.max(deepest, -apart(p, q));
          const lane = plan.lanes.some((l) => l.floor === p.floor && p.x > l.x0 && p.x < l.x1 && p.z > l.z0 && p.z < l.z1);
          if (lane) {
            lanes++;
            expect(p.going, `someone stands in a lane, seed ${String(seed)}`).toBe(true);
          }
          if (p.going && p.sit === 0 && tick > 300) {
            walking++;
            const v = Math.hypot(p.vx, p.vz);
            speed += v;
            if (v < 0.1) held++;
          }
        });
      });
      strides.push(crowd.people.filter((p) => p.going).length);
    }
    expect(deepest).toBeLessThan(0.03);
    // On average hardly more than one person is in the two lanes together.
    expect(lanes / samples).toBeLessThan(1.6);
    expect(speed / walking).toBeGreaterThan(0.75);
    expect(speed / walking).toBeLessThan(1.25);
    expect(held / walking).toBeLessThan(0.12);
    const going = strides.reduce((a, b) => a + b, 0) / strides.length;
    expect(going).toBeGreaterThan(12);
    expect(going).toBeLessThan(45);
  });

  it('gives way to the visitor, who walks up the steps and through the hall', () => {
    for (const seed of [1, 2, 3, 4]) {
      const crowd = new Crowd(plan, company(), seed);
      let nearest = Infinity;
      const outside = (tick: number): Visitor => ({ x: 0.2, z: Math.max(4.5, 28 - tick / 30), vx: 0, vz: tick < 705 ? -2 : 0, floor: OUTSIDE });
      run(crowd, 14, (tick) => {
        const v = outside(tick);
        for (const p of crowd.people) if (p.floor === OUTSIDE) nearest = Math.min(nearest, Math.hypot(p.x - v.x, p.z - v.z));
      }, outside);
      const inside = (tick: number): Visitor => ({ x: -26 + tick / 30, z: -12.6, vx: 2, vz: 0, floor: HALL });
      run(crowd, 25, (tick) => {
        const v = inside(tick);
        for (const p of crowd.people) if (p.floor === HALL) nearest = Math.min(nearest, Math.hypot(p.x - v.x, p.z - v.z));
      }, inside);
      expect(nearest, `seed ${String(seed)}`).toBeGreaterThan(0.6);
    }
  });

  it('sets each foot down whole on one tread and leaves it there', () => {
    const crowd = new Crowd(plan, company(), 11), steps = FRONT.treads;
    const was = crowd.people.map(() => [{ x: 0, y: 0, z: 0, down: false }, { x: 0, y: 0, z: 0, down: false }]);
    let slide = 0, treads = 0, over = 0;
    run(crowd, 60, () => {
      for (const p of crowd.people)
        p.feet.foot.forEach((f, k) => {
          const w = was[p.id]?.[k], down = f.cycle < p.feet.duty, at = f.from;
          if (w === undefined) return;
          if (down && w.down) slide = Math.max(slide, Math.hypot(at.x - w.x, at.z - w.z, at.y - w.y));
          else if (down) {
            if (p.floor === OUTSIDE) {
              const u = FRONT.down(at.x, at.z), t = steps.find((s) => u >= s.from && u < s.to);
              if (t !== undefined) {
                treads++;
                expect(Math.abs(at.y - t.y)).toBeLessThan(1e-6);
                // The ankle stands at least this far from both edges, so no more than the toes reach over.
                over = Math.max(over, 0.06 - (u - t.from), 0.06 - (t.to - u));
              }
            }
          }
          Object.assign(w, { x: at.x, y: at.y, z: at.z, down });
        });
    });
    expect(slide).toBeLessThan(0.001);
    expect(treads).toBeGreaterThan(40);
    expect(over).toBeLessThan(0.001);
  });

  it('comes later, not by another way, when everyone walks slower', () => {
    const arrive = (slow: number): { ticks: number; route: string } => {
      const crowd = new Crowd(plan, [{ habit: 'pass', members: [frame(0, slow)] }], 5), [p] = crowd.people;
      if (p === undefined) throw new Error('No one');
      const route = p.route.map((c) => `${c.x.toFixed(2)},${c.z.toFixed(2)}`).join(' ');
      while (p.going && crowd.ticks < 60 * 400) crowd.step();
      return { ticks: crowd.ticks, route };
    };
    const quick = arrive(1), slow = arrive(0.8);
    expect(slow.route).toBe(quick.route);
    expect(slow.ticks / quick.ticks).toBeGreaterThan(1.2);
    expect(slow.ticks / quick.ticks).toBeLessThan(1.3);
  });
});
