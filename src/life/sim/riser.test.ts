/** Follow a point of the sole through the last part of a turn and a step down.
 * Both intended footfalls clear the stone. The swing between them must too. */
import { expect, it } from 'vitest';
import { LANDING_Y, STEPS_TOP_Z } from '../../model/frame.js';
import { FRONT, OUTSIDE, museumPlan } from '../plan.js';
import { Feet } from './feet.js';

it.each(['turn', 'descent'])('keeps the swinging shoe outside the upper step through a %s', (name) => {
  const floor = museumPlan().floors[OUTSIDE], tread = FRONT.treads[0];
  if (!floor || !tread) throw new Error('Missing front steps.');
  const turn = name === 'turn', scale = turn ? 1 : 0.745;
  const shoe = { high: 0.112 * scale, heel: 0.055 * scale, ball: 0.135 * scale };
  const body = {
    x: -0.07, z: STEPS_TOP_Z + 0.17, yaw: 0, turn: 0, vx: 0, vz: 0.6, left: Infinity, stride: 1,
    height: 1.76 * scale, leg: 0.832 * scale, shoe, track: 0.067, toeOut: 0.08, stand: new Float64Array([0.07, 0, 0, -0.07, 0, 0]),
  };
  const feet = new Feet(), [foot, other] = feet.foot;
  feet.walking = true;
  feet.walk = 1;
  feet.amount = turn ? 0.48 : 0.69;
  feet.phase = foot.cycle = feet.duty + (1 - feet.duty) * 0.69;
  Object.assign(other.from, { x: -0.23, y: tread.y, z: STEPS_TOP_Z + 0.22 });
  Object.assign(foot.from, turn
    ? { x: 0.47, y: tread.y, z: STEPS_TOP_Z + 0.13, yaw: 1.62 }
    : { x: 0.06, y: LANDING_Y, z: STEPS_TOP_Z - 0.59, yaw: 1.24 });
  // Choose a plant on the first swing update. Keep this direction for
  // the last 30% of the swing, as the passer turns across the tread.
  feet.step(body, floor, 0);
  let deepest = -Infinity, jump = 0, last: readonly [number, number, number] | undefined;
  for (let i = 70; i < 100; i++) {
    feet.phase = feet.duty + (1 - feet.duty) * i / 100;
    Object.assign(foot.to, { x: 0, y: tread.y, z: STEPS_TOP_Z + (turn ? 0.085 : 0.075), yaw: turn ? -1.54 : 0.35 });
    feet.step(body, floor, 0);
    const a = feet.ankle[0], c = Math.cos(a.pitch), s = Math.sin(a.pitch);
    // Sneaker sole at the heel or tip (wear/shoes.ts). The tip bends
    // around the ball and the back turns with the heel.
    const arm = turn ? shoe.ball : -0.07 * scale, tip = turn ? 0.093 * scale : 0, high = (turn ? 0.024 : 0.004) * scale;
    const t = a.pitch + (turn ? a.toes : 0);
    const along = arm * c + shoe.high * s + tip * Math.cos(t) - high * Math.sin(t);
    const up = arm * s - shoe.high * c + tip * Math.sin(t) + high * Math.cos(t);
    const past = STEPS_TOP_Z - (a.z + along * Math.cos(a.yaw)), below = LANDING_Y - (a.y + up);
    deepest = Math.max(deepest, Math.min(past, below), Math.min(past + 0.03, below, 0.06 - below));
    if (last) jump = Math.max(jump, Math.hypot(a.x - last[0], a.y - last[1], a.z - last[2]));
    last = [a.x, a.y, a.z];
  }
  expect(deepest, 'sole inside the granite, metres').toBeLessThan(0.001);
  expect(jump, 'ankle shift in 1% of the swing, metres').toBeLessThan(0.02);
});
