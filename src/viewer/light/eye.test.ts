import { describe, expect, it } from 'vitest';

import { Eye, TO_WHITE, balance, settled, tintOf } from './eye.js';
import type { Tint } from './eye.js';
import { FIELD_OPEN } from './field-shape.js';

const STREET = 0.8;
const HALL = 0.03;
/** A reading of the field where the light is `rgb` from all round, and the brightness of a colour. */
const reading = (rgb: readonly number[]): number[] => rgb.flatMap((v) => [v, 0, 0, 0]);
const bright = (rgb: readonly number[]): number => 0.2126 * (rgb[0] ?? 0) + 0.7152 * (rgb[1] ?? 0) + 0.0722 * (rgb[2] ?? 0);
const OPEN = bright([FIELD_OPEN[0] ?? 0, FIELD_OPEN[4] ?? 0, FIELD_OPEN[8] ?? 0]);
/** Halogen lamps, dim beside the day. */
const LAMPS = [0.1, 0.079, 0.055];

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
  it('draws open air in its own colours', () => {
    for (const gain of balance(tintOf(FIELD_OPEN, OPEN))) expect(Math.abs(gain - 1)).toBeLessThan(0.02);
  });
  it('draws a white wall in lamp light nearly white, as bright as before', () => {
    const gains = balance(tintOf(reading(LAMPS), OPEN));
    const wall = LAMPS.map((v, c) => v * (gains[c] ?? 0));
    const [r = 0, , b = 1] = wall;
    expect((LAMPS[0] ?? 0) / (LAMPS[2] ?? 1)).toBeGreaterThan(1.8);
    expect(r / b).toBeLessThan(1.25);
    expect(r / b).toBeGreaterThan(1.05);
    expect(bright(wall) / bright(LAMPS)).toBeCloseTo(1, 2);
  });
  it('gets used to a colour at one pace whatever the frames, arrives, and held keeps the white it had', () => {
    const lamps: Tint = [0.4, -0.05, -0.6];
    const after = (seconds: number, frame: number, held = false): Eye => {
      const eye = new Eye();
      eye.look(STREET, 0);
      eye.held = held;
      for (let t = 0; t < seconds - 1e-9; t += frame) eye.look(STREET, frame, false, lamps);
      return eye;
    };
    for (const [c, gain] of after(TO_WHITE, TO_WHITE / 30).white.entries()) expect(gain).toBeCloseTo(after(TO_WHITE, TO_WHITE / 144).white[c] ?? 0, 9);
    const third = balance(lamps.map((v) => v * (1 - Math.exp(-1))) as Tint);
    for (const [c, gain] of after(TO_WHITE, TO_WHITE).white.entries()) expect(gain).toBeCloseTo(third[c] ?? 0, 9);
    expect(after(20, 1 / 60).white).toEqual(balance(lamps));
    expect(after(20, 1 / 60).still).toBe(true);
    expect(after(20, 1 / 60, true).white).toEqual([1, 1, 1]);
  });
  it('stays in its range in the dark and in glare', () => {
    expect(settled(0)).toBeLessThanOrEqual(7);
    expect(settled(1e6)).toBeGreaterThanOrEqual(-3);
  });
});
