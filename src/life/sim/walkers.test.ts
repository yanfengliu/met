/** The walkers' mechanics, without any habits: one person, a crowd at a door, people dropped on each other, and feet that stay where they are set. */
import { describe, expect, it } from 'vitest';
import { Dice } from './dice.js';
import { Floor } from './floor.js';
import { Person, SLOW_DOWN, SPEED_UP } from './person.js';
import type { Frame } from './person.js';
import { Routes } from './routes.js';
import type { Solid } from './shapes.js';
import { STEP, Walkers } from './walkers.js';

const FRAME: Frame = { height: 1.75, leg: 0.86, shoe: { high: 0.113, heel: 0.055, ball: 0.135 }, radius: 0.23, speed: 1.25, stride: 1, ways: [] };
const open = (solids: readonly Solid[] = []): Floor => new Floor(new Routes(solids, () => true), () => 0);
const crowd = (n: number, floor: Floor, seed: number, frame: (i: number) => Partial<Frame> = () => ({})): { people: Person[]; walkers: Walkers; dice: Dice } => {
  const dice = new Dice(seed), people = Array.from({ length: n }, (_, i) => new Person(i, 0, { ...FRAME, ...frame(i) }, () => dice.next()));
  return { people, walkers: new Walkers(people, [floor], (i) => i), dice };
};
/** Deepest that two bodies stand in each other, metres. */
const overlap = (people: readonly Person[]): number => {
  let most = 0;
  people.forEach((p, i) => {
    for (const q of people.slice(i + 1)) most = Math.max(most, p.radius + q.radius - Math.hypot(p.x - q.x, p.z - q.z));
  });
  return most;
};
const seconds = (walkers: Walkers, done: () => boolean, most: number): number => {
  const from = walkers.ticks;
  while (!done() && (walkers.ticks - from) * STEP < most) walkers.step();
  return (walkers.ticks - from) * STEP;
};

describe('one person', () => {
  it('arrives when distance over speed plus the ramps says', () => {
    for (const [far, speed] of [[12, 1.25], [30, 1.0], [8, 1.4]] as const) {
      const { people: [p], walkers } = crowd(1, open(), 1, () => ({ speed }));
      if (p === undefined) throw new Error('No one');
      walkers.put(p, 0, 0, Math.PI / 2);
      walkers.send(p, far, 0, Math.PI / 2);
      const took = seconds(walkers, () => !p.going, 60), exact = far / speed + speed / (2 * SPEED_UP) + speed / (2 * SLOW_DOWN);
      expect(Math.abs(took - exact)).toBeLessThan(0.25);
      expect(Math.hypot(p.x - far, p.z)).toBeLessThan(0.07);
    }
  });

  it('takes longer at a slower pace, by the same way', () => {
    const wall: Solid = { x0: 4, x1: 5, z0: -3, z1: 3 };
    const walk = (speed: number): { took: number; way: readonly { x: number; z: number }[] } => {
      const { people: [p], walkers } = crowd(1, open([wall]), 1, () => ({ speed }));
      if (p === undefined) throw new Error('No one');
      walkers.put(p, 0, 0.4, 0);
      walkers.send(p, 10, 0.4, 0);
      const way = [...p.route];
      return { took: seconds(walkers, () => !p.going, 60), way };
    };
    const fast = walk(1.35), slow = walk(0.9);
    expect(slow.way).toEqual(fast.way);
    expect(slow.way.length).toBe(3);
    expect(slow.took / fast.took).toBeGreaterThan(1.3);
    expect(slow.took / fast.took).toBeLessThan(1.5);
  });

  it('keeps each planted foot still, starting, turning, stopping and on the spot', () => {
    const { people: [p], walkers } = crowd(1, open([{ x0: 3, x1: 4, z0: -2, z1: 2 }]), 3);
    if (p === undefined) throw new Error('No one');
    walkers.put(p, 0, 0, 2.5);
    walkers.send(p, 7, 0.3, -1.2);
    let slide = 0;
    const from = [{ x: 0, z: 0, down: false }, { x: 0, z: 0, down: false }];
    for (let i = 0; i < 60 * 14; i++) {
      walkers.step();
      if (i === 600) p.face = 1.9;
      p.feet.foot.forEach((f, k) => {
        const was = from[k], a = p.feet.ankle[k === 0 ? 0 : 1];
        if (was === undefined) return;
        const down = f.cycle < p.feet.duty;
        // The point the foot turns about: its heel before the sole is down, then its ball.
        const arm = a.pitch > 0 ? -p.shoe.heel : p.shoe.ball, ahead = arm * Math.cos(a.pitch) + p.shoe.high * Math.sin(a.pitch), x = a.x + Math.sin(a.yaw) * (ahead - arm), z = a.z + Math.cos(a.yaw) * (ahead - arm);
        if (down && was.down) slide = Math.max(slide, Math.hypot(x - was.x, z - was.z));
        if (!down || !was.down) Object.assign(was, { x, z, down });
      });
    }
    expect(p.going).toBe(false);
    expect(slide).toBeLessThan(0.002);
  });

  it('leads each foot round the other one, whichever way they set off and turn', () => {
    // In straight lines from place to place they came within 9 mm of each other: one ankle through the other.
    const near = [0, 0.7, 1.4, 2.1, 2.8, -0.7, -1.4, -2.1].map((way) => {
      const { people: [p], walkers } = crowd(1, open(), 3);
      if (p === undefined) throw new Error('No one');
      walkers.put(p, 0, 0, 0);
      walkers.send(p, 1.6 * Math.sin(way), 1.6 * Math.cos(way), way + 1.5);
      let least = 1;
      for (let i = 0; i < 60 * 6; i++) {
        walkers.step();
        const [l, r] = p.feet.ankle;
        least = Math.min(least, Math.hypot(l.x - r.x, l.z - r.z));
      }
      return least;
    });
    expect(Math.min(...near), near.map((d) => (100 * d).toFixed(1)).join(' ')).toBeGreaterThan(0.06);
  });
});

describe('a crowd', () => {
  it('walks all the way round the legs of a sitter from either side', () => {
    for (const side of [1, -1]) {
      const { walkers, people } = crowd(2, open(), 20);
      const sitter = people[side === 1 ? 0 : 1], walker = people[side === 1 ? 1 : 0];
      if (!sitter || !walker) throw new Error('Expected two people.');
      walkers.put(sitter, 0, 0.6, 0);
      walkers.put(walker, -2 * side, 0.56, side * Math.PI / 2);
      walkers.sitDown(sitter, 0, 0, 0.35);
      for (let tick = 0; tick < 120; tick++) walkers.step();
      expect(sitter.sit).toBe(1);
      expect(sitter.rise.z - sitter.z).toBeGreaterThan(0.5);
      walkers.send(walker, 2 * side, 0.56, side * Math.PI / 2);
      let closest = Infinity;
      for (let tick = 0; tick < 600 && walker.going; tick++) {
        walkers.step();
        const z = Math.max(sitter.z, Math.min(sitter.rise.z, walker.z));
        closest = Math.min(closest, Math.hypot(walker.x, walker.z - z));
      }
      expect(closest).toBeGreaterThan(sitter.radius + walker.radius - 0.001);
      expect(walker.going).toBe(false);
      expect(Math.hypot(walker.x - 2 * side, walker.z - 0.56)).toBeLessThan(0.07);
    }
  });
  it('passes sixty people through one door 1.8 m wide', () => {
    const wall: Solid[] = [{ x0: -20, x1: -0.9, z0: -0.2, z1: 0.2 }, { x0: 0.9, x1: 20, z0: -0.2, z1: 0.2 }];
    const { people, walkers, dice } = crowd(60, open(wall), 5, (i) => ({ speed: 1 + (i % 5) * 0.09 }));
    people.forEach((p, i) => {
      const x = ((i % 10) - 4.5) * 0.9 + dice.range(-0.1, 0.1), z = -3 - Math.floor(i / 10) * 0.9;
      walkers.put(p, x, z, 0);
      walkers.send(p, ((i % 10) - 4.5) * 1.3, 4 + Math.floor(i / 10) * 1.2, 0);
    });
    let most = 0;
    const took = seconds(walkers, () => {
      most = Math.max(most, overlap(people));
      return people.every((p) => !p.going);
    }, 120);
    expect(people.every((p) => p.z > 2)).toBe(true);
    expect(took).toBeLessThan(75);
    expect(most).toBeLessThan(0.06);
  });

  it('comes apart when dropped in one place', () => {
    const { people, walkers } = crowd(20, open(), 7);
    people.forEach((p) => {
      walkers.put(p, 3, 3, 0);
    });
    for (let i = 0; i < 180; i++) walkers.step();
    expect(overlap(people)).toBeLessThan(0.02);
  });
});
