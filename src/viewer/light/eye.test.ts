import { describe, expect, it } from 'vitest';

import { Eye, settled } from './eye.js';

const STREET = 0.8;
const HALL = 0.03;

/** The exposure in stops `seconds` after walking from the street into the hall, in frames of `frame` seconds. */
function after(seconds: number, frame: number): number {
  const eye = new Eye();
  eye.look(STREET, 0);
  for (let t = 0; t < seconds - 1e-9; t += frame) eye.look(HALL, Math.min(frame, seconds - t));
  return eye.stops;
}

describe('the visitor\'s eye', () => {
  it('takes the same time at 30, 60 and 144 frames a second, and in one long frame', () => {
    const one = after(1, 1);
    for (const rate of [30, 60, 144]) expect(after(1, 1 / rate)).toBeCloseTo(one, 9);
  });
  it('is still dark a quarter second in, and has nearly settled by three', () => {
    const goal = settled(HALL);
    expect(goal - after(0.25, 1 / 60)).toBeGreaterThan(2);
    expect(goal - after(3, 1 / 60)).toBeLessThan(0.05);
  });
  it('arrives: the same place looks the same from wherever one came', () => {
    const from = (start: number): Eye => {
      const eye = new Eye();
      eye.look(start, 0);
      for (let i = 0; i < 60 * 6; i += 1) eye.look(0.2, 1 / 60);
      return eye;
    };
    for (const start of [STREET, HALL]) {
      expect(from(start).stops).toBe(settled(0.2));
      expect(from(start).still).toBe(true);
    }
  });
  it('meets light faster than it meets the dark', () => {
    const into = (from: number, to: number): number => {
      const eye = new Eye();
      eye.look(from, 0);
      const whole = Math.abs(settled(to) - eye.stops);
      eye.look(to, 0.3);
      return Math.abs(settled(to) - eye.stops) / whole;
    };
    expect(into(HALL, STREET)).toBeLessThan(0.7 * into(STREET, HALL));
  });
  it('settles at once on the first look, after a jump and after a reset', () => {
    const eye = new Eye();
    eye.look(STREET, 0);
    expect(eye.stops).toBe(settled(STREET));
    eye.look(HALL, 0, true);
    expect(eye.stops).toBe(settled(HALL));
    eye.reset();
    eye.look(STREET, 0.01);
    expect(eye.still).toBe(true);
  });
  it('held, keeps its exposure: the control that shows what adapting does', () => {
    const eye = new Eye();
    eye.look(STREET, 0);
    eye.held = true;
    for (let i = 0; i < 300; i += 1) eye.look(HALL, 1 / 60);
    expect(eye.stops).toBe(settled(STREET));
    expect(eye.target).toBe(settled(HALL));
  });
  it('stays in its range in the dark and in glare', () => {
    expect(settled(0)).toBeLessThanOrEqual(7);
    expect(settled(1e6)).toBeGreaterThanOrEqual(-3);
  });
});
