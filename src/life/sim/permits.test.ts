/** Seed 31 had two people crossing the steps while a passer-by waited. Later arrivals with lower IDs took every opening for over 40 seconds. */
import { expect, it } from 'vitest';
import { Floor } from './floor.js';
import { Permits } from './permits.js';
import { Person } from './person.js';
import type { Frame } from './person.js';
import { Routes } from './routes.js';
import { Walkers } from './walkers.js';

const lane = { floor: 0, x0: -1.55, x1: 1.55, z0: 3.5, z1: 28.92 };
const frame: Frame = { height: 1.75, leg: 0.86, shoe: { high: 0.113, heel: 0.055, ball: 0.135 }, radius: 0.23, speed: 1.25, stride: 1, ways: [] };

function walker(id: number, x: number, z: number): Person {
  const p = new Person(id, 0, frame, () => 0.5);
  p.x = x;
  p.z = z;
  p.route = [{ x: -10, z }];
  p.left = x + 10;
  p.way = -Math.PI / 2;
  p.pace = 1;
  return p;
}

it('gives the next opening to the first arrival even after braking briefly shortens the view', () => {
  const a = walker(46, 0, 14), b = walker(47, -1, 13), later = walker(52, 4, 17), first = walker(96, 2.35, 21);
  const permits = new Permits([lane], [a, b, later, first]);
  permits.step(0);
  expect(first.waiting).toBe(true);
  first.pace = 0;
  later.x = 2.1;
  permits.step(1);
  expect(first.waiting).toBe(false);
  expect(later.waiting).toBe(true);
  first.pace = 0.7;
  b.x = -1.8;
  permits.step(20);
  expect([a.pass, b.pass, later.pass, first.pass]).toEqual([0, -1, -1, 0]);
  expect(first.waiting).toBe(false);
  expect(later.waiting).toBe(true);
  a.x = -1.8;
  permits.step(21);
  expect([a.pass, b.pass, later.pass, first.pass]).toEqual([-1, -1, 0, 0]);
});

it('leaves the visitor a clear crossing without blocking someone farther away or stopping a crossing under way', () => {
  const close = walker(1, 2, 21), far = walker(2, 4, 6), inside = walker(3, 0, 10);
  const permits = new Permits([lane], [close, far, inside]);
  const visitor = { floor: 0, x: 0, z: 23, vx: 0, vz: -2 };
  permits.step(0, visitor);
  expect(close.waiting).toBe(true);
  far.x = 2;
  permits.step(1, visitor);
  expect([close.pass, far.pass, inside.pass]).toEqual([-1, 0, 0]);
  permits.step(2);
  expect([close.pass, far.pass, inside.pass]).toEqual([-1, 0, 0]);
  inside.x = -2;
  permits.step(3);
  expect(close.pass).toBe(0);
});

it('clears the old order on reset and breaks a tie by ID even when the occupant is counted last', () => {
  const first = walker(8, 2, 20), later = walker(1, 4, 6), inside = walker(9, 0, 13);
  const permits = new Permits([lane], [first, later, inside]);
  permits.step(-2);
  expect(first.pass).toBe(0);
  permits.clear();
  later.x = 2;
  permits.step(-2);
  expect([first.pass, later.pass, inside.pass]).toEqual([-1, 0, 0]);
});

const hall = { floor: 1, x0: -1.55, x1: 1.55, z0: -14.605, z1: -2.9 };

function crossing(people: Person[]) {
  const permits = new Permits([lane, hall], people), floor = new Floor(new Routes([], () => true), () => 0);
  return { permits, walkers: new Walkers(people, [floor, floor], (i) => i, permits) };
}

// In seed 31 visitor 69 was still braking when the short end of the hall lane was crossed at tick 360.
it.each([0, 1])('holds the third walker at the edge of lane %i until an opening', (index) => {
  const a = new Person(0, index, frame, () => 0.5), b = new Person(1, index, frame, () => 0.5), p = new Person(2, index, frame, () => 0.5);
  const people = [a, b, p], { permits, walkers } = crossing(people);
  for (const q of [a, b]) {
    const z = (index === 0 ? 7 : -13) + 3 * q.id;
    walkers.put(q, 0, z, Math.PI / 2);
    walkers.send(q, 4, z, Math.PI / 2);
  }
  const x = index === 0 ? lane.x1 + 0.001 : -1, z = index === 0 ? 22 : hall.z1 + 0.001;
  const dx = index === 0 ? -4 : 3, dz = index === 0 ? 2 : -4, way = Math.atan2(dx, dz);
  walkers.put(p, x, z, way);
  walkers.send(p, x + dx, z + dz, way);
  p.pace = 1;
  let entered = false, longest = 0, slide = 0;
  for (let tick = 0; tick < 300; tick++) {
    permits.step(tick);
    expect(people.filter((q) => q.pass === index).length).toBeLessThanOrEqual(2);
    walkers.step();
    longest = Math.max(longest, Math.hypot(p.x - p.lastX, p.z - p.lastZ));
    if (p.waiting) slide = Math.max(slide, index === 0 ? p.z - z : p.x - x);
    const l = index === 0 ? lane : hall;
    if (p.x > l.x0 && p.x < l.x1 && p.z > l.z0 && p.z < l.z1) {
      expect(p.pass).toBe(index);
      entered = true;
    }
  }
  expect(slide).toBeGreaterThan(0.01);
  expect(longest).toBeLessThan(0.03);
  expect(entered).toBe(true);
});

it('keeps a sideways shove out of the lane even when neither walker intended to cross', () => {
  const p = new Person(0, 0, frame, () => 0.5), q = new Person(1, 0, frame, () => 0.5);
  const { permits, walkers } = crossing([p, q]);
  for (const person of [p, q]) {
    walkers.put(person, lane.x1 + 0.001 + 0.45 * person.id, 22, 0);
    walkers.send(person, person.x, 26, 0);
    person.pace = 1;
  }
  permits.step(0);
  expect(p.waiting).toBe(false);
  walkers.step();
  expect(p.x).toBeGreaterThanOrEqual(lane.x1);
  expect(p.z).toBeGreaterThan(22);
  expect(q.x - p.x).toBeGreaterThan(0.455);
});
