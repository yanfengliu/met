/** Waiting at the desk. Three neighbours stood with both arms at their sides, including one wearing a backpack. */
import { expect, it } from 'vitest';
import { company } from '../cast/company.js';
import { Crowd } from '../crowd.js';
import { museumPlan } from '../plan.js';
import { Dice } from './dice.js';
import { begin, inPlace } from './manners.js';

it('lets visitors hold a backpack strap or rest hands behind them while keeping coats and totes in hand', () => {
  const desk = company().parties.filter((party) => party.habit === 'desk');
  const { people } = new Crowd(museumPlan(), desk, 1), dice = new Dice(21);
  const poses = new Set<string>();
  for (let turn = 0; turn < 64; turn++) for (const p of people) {
    begin(p, 'wait', dice);
    inPlace(p);
    const pose = p.stanceA;
    if (pose !== undefined) expect(p.can(pose)).toBe(true);
    if (p.holds !== undefined) expect(pose).toBe(p.holds);
    else if (pose !== undefined) poses.add(pose);
  }
  expect(poses.has('strap')).toBe(true);
  expect(poses.has('behind')).toBe(true);
});
