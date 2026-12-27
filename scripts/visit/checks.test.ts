/** The visit's own arithmetic (./checks.ts, ./route.ts): each measure against a case worked by hand, and each check able to fail. */
import { describe, expect, it } from 'vitest';

import { apart, crossed, crowdAgrees, fallsBack, leastAfter, median, percentile, reaches, shownShare, stopsApart, within } from './checks.js';
import type { Sample } from './checks.js';
import { DRAGS, KEYS, SECONDS, SEED, dragAt, visitSeeds } from './route.js';

const at = (z: number, stops = 0, crowd: string | null = null): Sample =>
  ({ eye: [0, 5.71, z], look: [0, 0, -1], angle: 0, drawn: 0, grounded: true, stops, target: stops, white: [1, 1, 1], crowd, people: 0 });
/** A walk at 2 m/s from z = 3, sampled `hz` times a second for two seconds. */
const walk = (hz: number, late = 0): Sample[] => Array.from({ length: 2 * hz }, (_, i) => at(3 - 2 * ((i + 1) / hz - late), (i + 1) / hz, String(Math.floor((60 * (i + 1)) / hz))));

describe('a walk', () => {
  it('keeps a different crowd for both documented runs and rejects seeds the page would ignore', () => {
    expect(visitSeeds(String(SEED))).toEqual({ seed: 71629, otherSeed: 9509 });
    expect(visitSeeds('9509')).toEqual({ seed: 9509, otherSeed: 71629 });
    for (const seed of [0, 137, 999999999]) expect(visitSeeds(String(seed))).toEqual({ seed, otherSeed: 9509 });
    for (const bad of ['', '-1', '1.5', '1000000000']) expect(() => visitSeeds(bad)).toThrow(/--seed/);
  });

  it('passes a plane between two samples, or never', () => {
    expect(crossed(walk(30), 30, 0.5)).toBeCloseTo(1.25, 9);
    expect(crossed(walk(30), 30, -5)).toBeNull();
  });

  it('compares two rates at the same moments', () => {
    expect(apart(walk(30), walk(60), 2)).toBeCloseTo(0, 9);
    expect(apart(walk(30), walk(60, 0.01), 2)).toBeCloseTo(0.02, 9);
    expect(stopsApart(walk(30), walk(60), 2)).toBeCloseTo(0, 9);
    expect(crowdAgrees(walk(30), walk(60), 2)).toBe(1);
    expect(crowdAgrees(walk(30), walk(60))).toBeLessThan(0.1);
  });
});

describe('an eye that settles', () => {
  it('is measured on the blocks that are neither black nor blown out', () => {
    expect(shownShare([0.01, 0.1, 0.2, 0.9], [0.02, 0.2, 0.4, 0.95])).toBeCloseTo(0.5, 9);
    expect(shownShare([0.5], [0.9])).toBeNull();
  });

  it('is timed to when the picture is bright, and told when it dips again', () => {
    const shares = [0.4, 0.8, 1, 0.7, 1].map((share, i) => ({ after: i * 0.5, share }));
    expect(reaches(shares, 0.9)).toBeCloseTo(0.75, 9);
    expect(leastAfter(shares, 0.9)).toBe(0.7);
    expect(reaches(shares.slice(0, 2), 0.9)).toBeNull();
    expect(leastAfter(shares.slice(0, 2), 0.9)).toBeNull();
    expect(reaches([{ after: 0.25, share: 0.95 }], 0.9)).toBe(0.25);
  });

  it('is caught dimming a room it has opened to', () => {
    expect(fallsBack([1, 1.5, 2, 2, 3].map((stops) => ({ stops })))).toBe(0);
    expect(fallsBack([1, 2, 1.7, 2.5, 2.4].map((stops) => ({ stops })))).toBeCloseTo(0.3, 9);
  });
});

it('fails a check outside its bounds or without a value', () => {
  expect(within('a', 2, 1, 3).pass).toBe(true);
  expect(within('a', 4, 1, 3).pass).toBe(false);
  expect(within('a', null, 1, 3).pass).toBe(false);
  expect(median([3, 1, 2, 10])).toBe(2.5);
  expect(percentile([5, 1, 4, 2, 3], 0.95)).toBe(5);
  expect(percentile(Array.from({ length: 100 }, (_, i) => i + 1), 0.95)).toBe(95);
});

it('presses and lets go of everything it uses inside the visit, one drag at a time', () => {
  const held = new Set<string>();
  for (const [t, action, key] of KEYS) {
    expect(t).toBeLessThan(SECONDS);
    if (action === 'down') held.add(key);
    if (action === 'up') expect(held.delete(key)).toBe(true);
  }
  expect(held.size).toBe(0);
  for (const hz of [30, 60]) {
    let down = 0;
    for (let i = 0; i <= SECONDS * hz; i += 1) {
      const drag = dragAt(i / hz, 1 / hz);
      if (drag?.starts) down += 1;
      if (drag) expect(down).toBe(1);
      if (drag?.ends) down -= 1;
    }
    expect(down).toBe(0);
  }
  expect(DRAGS.every((d, i) => i === 0 || (DRAGS[i - 1]?.to ?? 0) < d.from)).toBe(true);
});
