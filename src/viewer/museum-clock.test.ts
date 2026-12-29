import { describe, expect, it } from 'vitest';

import { MuseumClock, TICK } from './museum-clock.js';

/** Runs a clock for `seconds` in frames of `rate` a second; returns it with every frame. */
function run(rate: number, seconds: number, clock = new MuseumClock()) {
  const frames = Array.from({ length: Math.round(rate * seconds) }, () => clock.frame(1 / rate));
  return { clock, frames };
}

describe("the museum's clock", () => {
  it('passes sixty steps a second at any rate of drawing', () => {
    for (const rate of [24, 30, 60, 75, 120, 144, 240]) {
      const { clock, frames } = run(rate, 10);
      expect(clock.step, `${String(rate)} frames a second`).toBe(600);
      expect(frames.reduce((sum, f) => sum + f.since, 0)).toBeCloseTo(10, 6);
      expect(frames.at(-1)?.seconds).toBeCloseTo(10, 6);
      expect(frames.every((f) => f.share >= 0 && f.share <= 1 && f.since >= 0)).toBe(true);
    }
    expect(run(60, 5).frames.every((f) => f.steps === 1)).toBe(true);
  });

  it('poses the same fraction of a step on hold at different display rates', () => {
    for (const rate of [30, 60, 75, 144]) {
      const { clock } = run(rate, 2);
      const half = clock.frame(TICK / 2);
      clock.toggle();
      expect(clock.step).toBe(120);
      expect(half.share).toBe(0.5);
      expect(clock.frame(0.2).share).toBe(0.5);
      clock.toggle();
      // A change smaller than the precision of the picture must still add up.
      for (let i = 0; i < 10; i++) clock.frame(TICK * 2e-11);
      expect(clock.frame(0).share).toBeGreaterThan(0.5);
      expect(clock.frame(TICK / 2).steps).toBe(1);
    }
  });

  it('lets the time go when a frame comes late', () => {
    const clock = new MuseumClock();
    clock.frame(0.004);
    expect(clock.frame(30)).toMatchObject({ steps: 6, share: 0 });
    expect(clock.frame(TICK).steps).toBe(1);
  });

  it('stands still when held, moves by one step, and goes on', () => {
    const { clock } = run(144, 1.3);
    const before = clock.frame(0);
    clock.toggle();
    for (let i = 0; i < 100; i += 1) expect(clock.frame(1 / 144)).toEqual({ ...before, steps: 0, since: 0 });
    clock.single();
    const after = clock.frame(1 / 144);
    expect(after).toMatchObject({ steps: 1, share: before.share });
    expect(after.since).toBeCloseTo(TICK, 9);
    expect(clock.frame(1 / 144).steps).toBe(0);
    clock.toggle();
    const { step } = clock;
    run(144, 1, clock);
    expect(clock.step).toBe(step + 60);
  });

  it('starts again once, and then passes as it did the first time', () => {
    const first = run(75, 2);
    first.clock.restart();
    const again = first.clock.frame(1 / 75);
    expect(again).toEqual({ ...first.frames[0], again: true });
    expect(run(75, 2 - 1 / 75, first.clock).frames).toEqual(first.frames.slice(1));
  });
});
