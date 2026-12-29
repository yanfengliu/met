/** Feet can be carried backward briefly while their owner faces forward. */
import { expect, it } from 'vitest';
import { Feet } from './feet.js';
import { Floor } from './floor.js';
import { Routes } from './routes.js';

it.each([0, 1] as const)('steps back without crossing foot %i or turning it around', (side) => {
  const floor = new Floor(new Routes([], () => true), () => 0);
  const body = {
    x: 0, z: 0, yaw: 0, turn: 0, vx: 0, vz: -0.45, left: Infinity, stride: 1,
    height: 1.76, leg: 0.832, track: 0.067, toeOut: 0.08, shoe: { high: 0.112, ball: 0.135, heel: 0.055 },
    stand: new Float64Array([0.07, 0, 0, -0.07, 0, 0]),
  };
  const feet = new Feet();
  feet.place(body, floor);
  feet.walking = true;
  feet.walk = 1;
  feet.amount = 0.54;
  feet.phase = feet.duty + 0.02 - side * 0.5;
  feet.step(body, floor, 0);
  const foot = feet.foot[side];
  expect(foot.to.x * (side === 0 ? 1 : -1), 'own side of the hips').toBeGreaterThan(0.04);
  expect(foot.to.z).toBeLessThan(foot.from.z - 0.1);
  expect(Math.cos(foot.to.yaw - body.yaw), 'toe still points ahead').toBeGreaterThan(0.5);
});
