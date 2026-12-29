/** An ankle used to close to 16 degrees as a walker turned down the front steps. */
import { expect, it } from 'vitest';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import { shoeOf } from '../cast/guise.js';
import { Crowd } from '../crowd.js';
import { blank, doing } from '../draw/doing.js';
import { museumPlan } from '../plan.js';
import { figureOf } from '../wear/figures.js';
import { Poser } from './pose.js';
import { B, RIGHT_LEG } from './skeleton.js';
import { Rig, SKIN } from './skin.js';

it.each([
  { walker: 64, name: 'a turning descent' },
  { walker: 66, name: 'a slow climb' },
])('keeps the trailing ankle open through $name', ({ walker }) => {
  const { members, parties } = company(), crowd = new Crowd(museumPlan(), parties, 1);
  const person = crowd.people[walker], g = members[walker]?.guise;
  if (person === undefined || g === undefined) throw new Error('Missing walker');
  const shoe = shoeOf(g), rig = new Rig(figureOf(FACES[g.face].figure).body.figure);
  const poser = new Poser(), skin = new Float32Array(SKIN), d = blank();
  let stance = Infinity, swing = Infinity, turning = 0, paused = Infinity, stops = 0;
  // Follow the flight from the first step. The turn moves in time when
  // this visitor leaves room for someone coming the other way.
  for (let tick = 1; tick <= 2250; tick++) {
    crowd.step();
    const walking = person.feet.walking;
    // A pause on the flight can last longer than the walking blend.
    if (!walking && !(crowd.walkers.floorOf(person).onStairs(person.x, person.z) && person.sit === 0 && person.low === 0)) continue;
    doing(person, 1, d);
    poser.pose(rig, g.build, shoe, g.manner, d);
    rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, g.build, skin, 0, shoe);
    for (const k of [0, 1] as const) {
      const foot = person.feet.foot[k], j = B.foot + k * RIGHT_LEG, qi = j * 4;
      const x = rig.q[qi] ?? NaN, y = rig.q[qi + 1] ?? NaN, z = rig.q[qi + 2] ?? NaN, w = rig.q[qi + 3] ?? NaN;
      // +Z of the posed boot against the line from the ankle to the knee.
      const shin = (i: number): number => (rig.p[(j - 1) * 3 + i] ?? NaN) - (rig.p[j * 3 + i] ?? NaN);
      const along = 2 * (x * z + y * w) * shin(0) + 2 * (y * z - x * w) * shin(1) + (1 - 2 * (x * x + y * y)) * shin(2);
      const open = Math.acos(along / Math.hypot(shin(0), shin(1), shin(2))) * 180 / Math.PI;
      if (!walking) {
        paused = Math.min(paused, open);
        stops++;
      } else if (foot.cycle < person.feet.duty) stance = Math.min(stance, open);
      else {
        swing = Math.min(swing, open);
        const rise = foot.to.y - foot.from.y;
        if (walker === 64 ? rise < -0.1 : rise > 0.1) {
          const yaw = foot.to.yaw - foot.from.yaw;
          turning = Math.max(turning, Math.acos(Math.cos(yaw)));
        }
      }
    }
  }
  expect(turning, 'change of heading between steps').toBeGreaterThan(walker === 64 ? 0.5 : 0);
  expect(Number.isFinite(stance) && Number.isFinite(swing)).toBe(true);
  // Standing upright makes 90 degrees. Allow for a steep lean and a turn.
  if (walker === 66) expect(stops, 'ankle samples during a pause').toBeGreaterThan(0);
  if (stops > 0) expect(paused, 'ankle while paused').toBeGreaterThan(45);
  expect(stance, 'grounded ankle').toBeGreaterThan(45);
  expect(swing, 'swinging ankle').toBeGreaterThan(45);
});
