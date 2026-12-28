/** At seed 1 the visitor carrying the phone first taps at about 1.8 s, using the free hand. */
import { expect, it } from 'vitest';
import { company } from '../cast/company.js';
import { Crowd } from '../crowd.js';
import { museumPlan } from '../plan.js';
import { showReaches } from './tickets.js';

it('lights only the button in reach, holds on the same step and resets with the visitor', () => {
  const crowd = new Crowd(museumPlan(), company().parties, 1);
  const screens = new Float32Array(10);
  const read = (): number[] => {
    showReaches(crowd.people, 1, screens);
    return [...screens];
  };
  const before = read();
  expect(before[5]).toBe(0);
  for (let tick = 1; tick <= 113; tick++) crowd.step();
  const lit = read();
  expect(lit).toEqual([1, 0, 0, 0, 1, 1, 0, 0, 1, 0]);
  expect(read()).toEqual(lit);
  showReaches([], 1, screens);
  expect(screens.every((v) => v === 0)).toBe(true);
  crowd.reset(1);
  expect(read()).toEqual(before);
});
