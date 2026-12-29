/** The crowd on the museum's own plan: the same every time, apart from each other, out of the lanes and out of the visitor's way, with feet that stay where they are set. */
import { describe, expect, it } from 'vitest';
import { Crowd } from './crowd.js';
import type { Habit, Party } from './crowd.js';
import { Meeting } from './meeting.js';
import { FRONT, HALL, OUTSIDE, museumPlan } from './plan.js';
import { GATES, WAY } from './way.js';
import { Dice } from './sim/dice.js';
import { talk } from './sim/group.js';
import type { Group } from './sim/group.js';
import { carry } from './sim/manners.js';
import { Person } from './sim/person.js';
import type { Frame } from './sim/person.js';
import type { Visitor } from './sim/steer.js';
import { Walkers } from './sim/walkers.js';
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
  it('keeps a folded speaker talking without throwing the arms open', () => {
    const p = new Person(0, HALL, frame(0), () => 0.5), friend = new Person(1, HALL, frame(1), () => 0.5);
    const people = [p, friend], dice = new Dice(1);
    p.act = friend.act = 'talk';
    friend.z = p.z + 1;
    p.who = friend.id;
    p.arms = 'folded';
    for (let i = 0; i < 60; i++) carry(p, people, undefined, dice);
    expect([p.stanceA, p.holdA, p.talk]).toEqual(['folded', 1, 0]);
    p.talking = true;
    for (let i = 0; i < 60; i++) carry(p, people, undefined, dice);
    expect([p.stanceA, p.holdA, p.talk]).toEqual(['folded', 1, 0.85]);
    p.talking = false;
    for (let i = 0; i < 60; i++) carry(p, people, undefined, dice);
    expect([p.stanceA, p.holdA, p.talk]).toEqual(['folded', 1, 0]);
  });

  it('keeps the conversation going while a companion looks up, without redrawing the next turn', () => {
    const person = (id: number): Person => new Person(id, HALL, frame(id), () => 0.5);
    const a = person(129), b = person(130), c = person(131);
    const group: Group = {
      id: 70, habit: 'talk', members: [a, b, c], state: 'there', until: 30, way: 0, word: 0, wordFor: 2.1, seats: undefined,
      spot: { floor: HALL, x: 0, z: 0, use: 'talk', see: [], room: 3 },
    };
    a.act = 'look';
    a.see = [0, 21, -17.6];
    b.act = c.act = 'talk';
    c.arms = 'folded';
    for (const word of [0, 1, 2]) {
      group.word = word;
      talk(group);
      expect([a.talking, b.talking, c.talking]).toEqual([false, true, false]);
      expect([a.who, b.who, c.who]).toEqual([-1, c.id, b.id]);
      expect([group.word, group.wordFor]).toEqual([word, 2.1]);
    }
    a.act = 'talk';
    group.word = 0;
    talk(group);
    expect([a.talking, b.who, c.who]).toEqual([true, a.id, a.id]);
    // The pair kneeling and looking back at each other have their own targets.
    a.act = 'kneel';
    a.who = b.id;
    b.act = 'look';
    b.who = a.id;
    talk(group);
    expect([a.who, b.who, a.talking]).toEqual([b.id, a.id, false]);
    a.act = 'look';
    b.act = 'talk';
    talk({ ...group, state: 'sitting' });
    expect([b.who, c.who]).toEqual([a.id, a.id]);
  });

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

  it('is the same after a reset as if nobody had lived before', () => {
    // Those who were placed first once made room for where the others had stood in the day before.
    const used = new Crowd(plan, company(), 5);
    for (let seed = 6; seed < 18; seed++) {
      run(used, 6);
      used.reset(seed);
      expect(used.digest(), `seed ${String(seed)}`).toBe(new Crowd(plan, company(), seed).digest());
    }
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

  // Twenty seeds in groups of five so that one slow case is easy to locate.
  it.each([1, 6, 11, 16])('keeps apart, keeps moving and keeps the lanes open, five seeds from %i', (first) => {
    const crowd = new Crowd(plan, company(), 0);
    let deepest = 0, lanes = 0, samples = 0, walking = 0, speed = 0, held = 0;
    const strides: number[] = [];
    for (let seed = first; seed < first + 5; seed++) {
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

  it('gets past two who stand in a gap, and two pairs who meet in one get past each other', () => {
    // [from, to] of each who walks, or the place of one who stands, by party: between the hall's planters, and between a planter and the cloakroom's counter, 1.6 m wide.
    const cases: readonly (readonly (readonly [number, number, number, number, number])[])[] = [
      [[0, -2.4, -8.2, -4.1, -13.6], [1, -2.44, -10.2, -2.44, -10.2], [1, -3.13, -10.3, -3.13, -10.3]],
      [[0, 4.65, -7.4, 4.7, -13], [0, 5.25, -7.4, 5.3, -13.2], [1, 4.65, -12.4, 4.6, -6.4], [1, 5.25, -12.2, 5.2, -6.4]],
    ];
    for (const list of cases) {
      const people = list.map((_, id) => new Person(id, HALL, frame(id), () => 0.5)), walkers = new Walkers(people, plan.floors, (i) => list[i]?.[0] ?? -1), held = list.map(() => 0);
      people.forEach((p, i) => {
        const [, x, z, toX, toZ] = list[i] ?? [0, 0, 0, 0, 0];
        walkers.put(p, x, z, Math.atan2(toX - x, toZ - z));
        if (x !== toX) walkers.send(p, toX, toZ, 0);
      });
      let longest = 0;
      for (let tick = 0; tick < 25 * 60; tick++) {
        walkers.step();
        people.forEach((p, i) => {
          held[i] = p.going && Math.hypot(p.vx, p.vz) < 0.1 ? (held[i] ?? 0) + 1 / 60 : 0;
          longest = Math.max(longest, held[i] ?? 0);
        });
      }
      people.forEach((p, i) => {
        const [, , , toX, toZ] = list[i] ?? [0, 0, 0, 0, 0];
        expect(p.going).toBe(false);
        expect(Math.hypot(p.x - toX, p.z - toZ)).toBeLessThan(0.5);
      });
      expect(longest).toBeLessThan(4);
    }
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

  it('looks around while waiting and keeps looking at people, maps, phones and chosen sights first', () => {
    const waiting = (focus: 'idle' | 'map' | 'phone' | 'nearby' | 'friend' | 'visitor' | 'empty') => {
      const p = new Person(0, HALL, frame(0), () => 0.5), friend = new Person(1, HALL, frame(1), () => 0.5);
      const people = [p, friend], dice = new Dice(1);
      friend.x = friend.z = 2;
      if (focus === 'friend') p.who = 1;
      p.x = p.y = p.z = p.yaw = 0;
      p.act = 'wait';
      p.clip = 2.1;
      p.shiftIn = 30;
      if (focus === 'map' || focus === 'phone') p.arms = focus;
      if (focus === 'nearby') p.see = [3, p.eye, 3];
      const visitor = focus === 'visitor' ? { x: 1, z: 1, vx: 0, vz: 0, floor: HALL } : undefined;
      p.glanced = visitor !== undefined;
      p.glance = p.glanced ? 1.5 : 0;
      for (let i = 0; i < 60; i++) carry(p, people, visitor, dice, focus === 'empty' ? [] : [[-4, p.eye + 4, 4]]);
      return { yaw: p.lookYaw, pitch: p.lookPitch, state: dice.state };
    };
    const idle = waiting('idle'), empty = waiting('empty');
    expect(idle.yaw).toBeLessThan(-0.5);
    expect(idle.pitch).toBeGreaterThan(0.35);
    expect(idle.state).toBe(empty.state);
    expect(empty.pitch).toBeLessThan(0.1);
    expect(waiting('map').pitch).toBeLessThan(-0.45);
    expect(waiting('phone').pitch).toBeLessThan(-0.45);
    expect(waiting('nearby').yaw).toBeGreaterThan(0.5);
    expect(waiting('friend').yaw).toBeGreaterThan(0.5);
    expect(waiting('visitor').yaw).toBeGreaterThan(0.5);
  });

  it('looks up at someone who walks up to them sooner than at someone who stands there', () => {
    const seen = (speed: number): number => {
      const crowd = new Crowd(plan, company(), 2), near = crowd.people.filter((p) => p.floor === HALL && p.act !== 'photo' && p.act !== 'serve');
      for (const p of near) {
        p.glanced = false;
        carry(p, crowd.people, { x: p.x + 3.6, z: p.z, vx: -speed, vz: 0, floor: HALL }, new Dice(1));
      }
      return near.filter((p) => p.glanced).length;
    };
    expect(seen(0)).toBe(0);
    expect(seen(-1.4), 'nor at one who walks away').toBe(0);
    expect(seen(1.4)).toBeGreaterThan(15);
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

  it('goes in and out by the two side doors, and only while the one in the way stands open', () => {
    const crowd = new Crowd(plan, [2, 1, 2, 1, 3, 1, 2, 1].map((n, i) => ({ habit: 'visit' as const, members: Array.from({ length: n }, (_, k) => frame(i * 3 + k)) })), 1);
    let into = 0, out = 0, open = 0;
    for (const seed of [1, 2, 3]) {
      // Reset shuts both leaves. The two seconds before the first picture let the first party reach a door.
      const start = crowd.begin(seed);
      start.next();
      expect([...crowd.gates.open]).toEqual([0, 0]);
      crowd.reset(seed);
      // In the first crowd a pair has just come out through the south door.
      expect([...crowd.gates.open]).toEqual(seed === 1 ? [-1, 0] : [0, 0]);
      const z0 = crowd.people.map((p) => p.z);
      run(crowd, 100, (tick) => {
        if (crowd.gates.open.some((v) => v !== 0)) open++;
        for (const p of crowd.people) {
          expect(p.floor).toBe(WAY);
          const was = z0[p.id] ?? p.z, gate = GATES.findIndex((g) => Math.abs(p.x - g.x) < 0.75);
          z0[p.id] = p.z;
          if (Math.abs(p.z - (GATES[0]?.z ?? 0)) > 0.3) continue;
          expect(gate, `seed ${String(seed)}, step ${String(tick)}: in the wall at ${p.x.toFixed(2)}`).toBeGreaterThanOrEqual(0);
          expect(crowd.gates.open[gate], `seed ${String(seed)}, step ${String(tick)}: a shut door`).not.toBe(0);
          if (was > -1.655 && p.z <= -1.655) into++;
          if (was <= -1.655 && p.z > -1.655) out++;
        }
      });
    }
    expect(into).toBeGreaterThan(5);
    expect(out).toBeGreaterThan(5);
    // And they shut again: most of the time both are.
    expect(open / (300 * 60)).toBeLessThan(0.6);
  });

  it('goes down on one knee to a child, on feet that stay where they are, with nobody in the way, and gets up again', () => {
    const child: Frame = { ...frame(1), height: 1.2, leg: 0.56, radius: 0.2, ways: [] }, grown: Frame = { ...frame(2), ways: ['kneel', 'behind'] };
    const crowd = new Crowd(plan, [{ habit: 'plaza', members: [grown, child] }, { habit: 'look', members: [child, grown, frame(3)] }, { habit: 'plaza', members: [frame(4), frame(5)] }], 4);
    let downs = 0, ups = 0;
    const was = crowd.people.map(() => 0), feet = crowd.people.map(() => [0, 0, 0, 0]);
    run(crowd, 240, () => {
      for (const p of crowd.people) {
        const low = was[p.id] ?? 0, now = p.feet.foot.flatMap((f) => [f.from.x, f.from.z]);
        was[p.id] = p.low;
        if (p.low === 0) {
          if (low > 0) ups++;
          continue;
        }
        expect(p.can('kneel') && !p.going).toBe(true);
        if (low === 0) {
          downs++;
          feet[p.id] = now;
        }
        expect(now).toEqual(feet[p.id]);
        for (const q of crowd.people) if (q !== p && q.floor === p.floor) expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThan(0.5);
      }
    });
    expect(downs).toBeGreaterThanOrEqual(2);
    expect(downs - ups).toBeLessThanOrEqual(2);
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
