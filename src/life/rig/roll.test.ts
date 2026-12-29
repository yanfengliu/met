/** Check the bottom of each actual shoe, including vertices on both sides of the bend. */
import { expect, it } from 'vitest';
import { STEPS_TOP_Z } from '../../model/frame.js';
import { RISER, TREAD_DEPTH } from '../../model/site/flight.js';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import { shoeOf } from '../cast/guise.js';
import { blank } from '../draw/doing.js';
import { MeshBuilder } from '../draw/mesh.js';
import { FRONT, OUTSIDE, museumPlan } from '../plan.js';
import { figureOf } from '../wear/figures.js';
import { SHOES, shoes, type ShoeName } from '../wear/shoes.js';
import { ankleOf, plant } from './gait.js';
import type { Shoe } from './gait.js';
import { PLAIN_MANNER, Poser } from './pose.js';
import { B, RIGHT_LEG } from './skeleton.js';
import { MEDIUM, Rig, SKIN } from './skin.js';

type Bottoms = (pitch: number, toes: number, ankle: number, point?: (ahead: number, height: number, across: number) => void) => readonly number[];

function eachPair(check: (shoe: Shoe, leg: number, bottoms: Bottoms) => void, sizes: readonly (readonly [number, number])[] = [[1, 1.05], [0.68, 0.96]]): void {
  const { members } = company();
  for (const name of ['man', 'woman'] as const) {
    const { body, weights } = figureOf(name), { figure } = body, rig = new Rig(figure);
    // Try every cut on the same visitor. Use the walker's shoeOf so
    // dropping the high collar there also breaks the oblique toe-off.
    const guise = members.find((m) => FACES[m.guise.face].figure === name)?.guise;
    if (!guise) throw new Error('Missing visitor');
    for (const style of Object.keys(SHOES) as ShoeName[]) {
      const out = new MeshBuilder();
      shoes(out, body, weights, SHOES[style], 0, { x: 3, y: 5, w: 64, h: 64 }, 1, 0);
      const { bone, position, weight } = out.done();
      for (const [size, legs] of sizes) {
        const build = { ...MEDIUM, size, legs };
        const shoe = shoeOf({ ...guise, build, shoe: style });
        const leg = (name === 'man' ? 0.418 + 0.414 : 0.39 + 0.385) * size * legs;
        const skin = new Float32Array(SKIN + 4);
        check(shoe, leg, (pitch, toes, ankle, point) => {
          const local = rig.bind.slice();
          // Stand the shins upright. This isolates the bend from the leg solver.
          for (const side of [0, 1]) {
            const o = side * RIGHT_LEG;
            local.set([0, 0, 0, 1], (B.thigh + o) * 4);
            local.set([-Math.sin(pitch / 2), 0, 0, Math.cos(pitch / 2)], (B.foot + o) * 4);
            local.set([-Math.sin(toes / 2), 0, 0, Math.cos(toes / 2)], (B.toe + o) * 4);
          }
          rig.pose(local, 0, 1, 0, build, skin, 4, shoe);
          const tread = (rig.p[B.foot * 3 + 1] ?? NaN) - ankle;
          const bottoms = [Infinity, Infinity];
          for (let i = 0; i * 3 < position.length; i++) {
            let x = 0, y = 0, z = 0;
            for (let j = 4 * i; j < 4 * i + 2; j++) {
              const row = 4 + (bone[j] ?? NaN) * 12 + 4;
              let up = skin[row + 3] ?? NaN;
              for (let col = 0; col < 3; col++) up += (skin[row + col] ?? NaN) * (position[3 * i + col] ?? NaN);
              if (point) {
                let across = skin[row - 1] ?? NaN;
                for (let col = 0; col < 3; col++) across += (skin[row - 4 + col] ?? NaN) * (position[3 * i + col] ?? NaN);
                x += across * (weight[j] ?? NaN) / 255;
                let ahead = skin[row + 7] ?? NaN;
                for (let col = 0; col < 3; col++) ahead += (skin[row + 4 + col] ?? NaN) * (position[3 * i + col] ?? NaN);
                z += ahead * (weight[j] ?? NaN) / 255;
              }
              y += up * (weight[j] ?? NaN) / 255;
            }
            const side = bone[4 * i] === B.foot ? 0 : 1, ankleX = rig.p[(B.foot + side * RIGHT_LEG) * 3] ?? NaN;
            point?.(z - (rig.p[B.foot * 3 + 2] ?? NaN), y - tread, x - ankleX);
            bottoms[side] = Math.min(bottoms[side] ?? NaN, y - tread);
          }
          return bottoms;
        });
      }
    }
  }
}

it('rolls both soles on the tread when heels rise, whatever the leg length', () => {
  let low = Infinity, high = -Infinity, count = 0;
  eachPair((shoe, _leg, bottoms) => {
    for (const pitch of [0.34, 0, -0.42, -0.76, -1.01, -1.08]) {
      const pivot = pitch > 0 ? -shoe.heel : shoe.ball;
      const pair = bottoms(pitch, Math.max(0, -pitch * 0.92), shoe.high * Math.cos(pitch) - pivot * Math.sin(pitch));
      low = Math.min(low, ...pair);
      high = Math.max(high, ...pair);
      count += pair.length;
    }
  });
  expect(count).toBe(192);
  // The rounded heel extends behind the pivot. The toe springs up at the tip.
  expect(low, 'lowest sole below tread').toBeGreaterThan(-0.007);
  expect(high, 'highest sole above tread').toBeLessThan(0.004);
});

it('clears the floor through the swing of a level stride, including the toes', () => {
  let low = Infinity, count = 0;
  eachPair((shoe, leg, bottoms) => {
    const duty = 0.62;
    for (const amount of [0.52, 0.8, 1, 1.12]) {
      const foot = { from: plant(), to: { ...plant(), z: 1.7 * leg * amount }, cycle: 0, fall: 0 };
      // From just after toe-off through the swing, stopping short of heel strike.
      for (let i = 1; i <= 16; i++) {
        foot.cycle = duty + (1 - duty) * i / 20;
        const at = ankleOf(foot, duty, amount, leg, shoe, { ...plant(), pitch: 0, toes: 0 });
        const pair = bottoms(at.pitch, at.toes, at.y);
        low = Math.min(low, ...pair);
        count += pair.length;
      }
    }
  });
  expect(count).toBe(2048);
  expect(low, 'lowest moving sole above floor').toBeGreaterThan(0);
});

it('lands on the ball of the foot without snapping the toes up on a step down', () => {
  const shoe = { high: 0.112, heel: 0.055, ball: 0.135 };
  const from = plant(), to = { ...plant(), z: 0.8, y: -0.3 };
  const before = ankleOf({ from, to, cycle: 1, fall: 0 }, 0.62, 1, 0.832, shoe, { ...plant(), pitch: 0, toes: 0 });
  const after = ankleOf({ from: to, to, cycle: 0, fall: to.y }, 0.62, 1, 0.832, shoe, { ...plant(), pitch: 0, toes: 0 });
  expect(before.pitch).toBeCloseTo(after.pitch, 9);
  expect(before.toes).toBeCloseTo(after.toes, 9);
});

it('swings clear of the granite and its projecting lips in both directions', () => {
  let worst = -Infinity, count = 0;
  eachPair((shoe, leg, bottoms) => {
    const duty = 0.62;
    for (const way of [1, -1]) {
      // A normal straight flight. One tread per step, two between plants of
      // the same foot. Use the close end of the range in sim/floor.ts.
      const foot = { from: plant(), to: { ...plant(), z: 2 * TREAD_DEPTH, y: way * 2 * RISER }, cycle: 0, fall: 0 };
      const first = way > 0 ? 0.234 : 0.245;
      for (let i = 1; i < 20; i++) {
        foot.cycle = duty + (1 - duty) * i / 20;
        const at = ankleOf(foot, duty, 0.54, leg, shoe, { ...plant(), pitch: 0, toes: 0 });
        bottoms(at.pitch, at.toes, at.y, (ahead, height) => {
          for (let step = 0; step < 2; step++) {
            // The 60 mm cap projects 30 mm over each riser (model/site/steps.ts).
            const past = way * (at.z + ahead - first - step * TREAD_DEPTH);
            const below = (way > 0 ? 1 + step : -step) * RISER - height;
            worst = Math.max(worst, Math.min(below, past), Math.min(below, 0.06 - below, past + 0.03));
          }
        });
        count++;
      }
    }
  });
  expect(count).toBe(608);
  expect(worst, 'shoe vertices inside a step, metres').toBeLessThan(0.002);
});

it('lifts the foot with the knee without folding the ankle shut', () => {
  const figure = figureOf('man').body.figure, rig = new Rig(figure), poser = new Poser(), skin = new Float32Array(SKIN);
  const shoe = { high: 0.112, heel: 0.055, ball: 0.135 }, duty = 0.62;
  const from = { ...plant(), x: 0.088 }, to = { ...from, z: 2 * TREAD_DEPTH, y: 2 * RISER };
  // Crossing the middle tread, with the right foot supporting the weight.
  const pose = { ...blank(), y: RISER, z: 0.46, walk: 1, amount: 0.54 };
  const [foot, other] = pose.ankles;
  Object.assign(other, { x: -0.088, y: RISER + shoe.high, z: TREAD_DEPTH });
  let least = Infinity;
  for (const t of [0.4, 0.5, 0.6, 0.7]) {
    pose.phase = duty + (1 - duty) * t;
    pose.air[0] = Math.sin(Math.PI * t) ** 2;
    pose.z = 0.46 + (t - 0.5) * 0.3;
    ankleOf({ from, to, cycle: pose.phase, fall: 2 * RISER }, duty, pose.amount, 0.832, shoe, foot);
    poser.pose(rig, MEDIUM, shoe, PLAIN_MANNER, pose);
    rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, MEDIUM, skin, 0, shoe);
    const shin = (i: number): number => (rig.p[B.shin * 3 + i] ?? NaN) - (rig.p[B.foot * 3 + i] ?? NaN);
    const along = shin(1) * Math.sin(foot.pitch) + shin(2) * Math.cos(foot.pitch);
    least = Math.min(least, Math.acos(along / Math.hypot(shin(0), shin(1), shin(2))) * 180 / Math.PI);
  }
  // From the shank to the shoe, 90 degrees standing upright. Allow up
  // to 35 degrees of closing. The original high swing left just 30 degrees.
  expect(least).toBeGreaterThan(55);
});

it('leaves space for long shoes at the riser when standing and climbing', () => {
  const floor = museumPlan().floors[OUTSIDE], tread = FRONT.treads[3], lower = FRONT.treads[4];
  if (!floor || !tread || !lower) throw new Error('Missing front steps.');
  let worst = -Infinity, count = 0;
  eachPair((shoe, _leg, bottoms) => {
    // Allow a walker to shuffle against the stone or to take a normal step.
    for (const travel of [0, -0.6]) {
      const at = { x: 0, z: STEPS_TOP_Z + tread.from + 0.19, y: 0, yaw: Math.PI };
      floor.fit(at, { ...at, z: STEPS_TOP_Z + lower.from + 0.2 }, travel, shoe);
      expect(at.y).toBe(tread.y);
      const room = FRONT.down(at.x, at.z) - tread.from;
      bottoms(0, 0, shoe.high, (ahead, height) => {
        const below = RISER - height;
        worst = Math.max(worst, Math.min(below, ahead - room), Math.min(below, 0.06 - below, ahead - room + 0.03));
      });
      count++;
    }
  }, [[1.08, 1], [1, 1], [0.68, 0.96]]);
  expect(count).toBe(48);
  expect(worst, 'shoe inside the next riser, metres').toBeLessThan(0.001);
});

it('leaves room for the side of a boot on an oblique toe-off', () => {
  const floor = museumPlan().floors[OUTSIDE], tread = FRONT.treads[3], lower = FRONT.treads[4];
  if (!floor || !tread || !lower) throw new Error('Missing front steps.');
  let worst = -Infinity, pairs = 0;
  eachPair((shoe, _leg, bottoms) => {
    // A trailing foot at the start of the swing. Neither its length nor
    // its width alone gives the nearest point to the lip of the next step.
    for (const yaw of [1.45, 1.65, 2.05, 2.165, 2.28, 2.81]) {
      const at = { x: 0, z: STEPS_TOP_Z + tread.from + 0.06, y: 0, yaw };
      floor.fit(at, { ...at, z: STEPS_TOP_Z + lower.from + 0.2 }, -0.4, shoe, true);
      expect(at.y).toBe(tread.y);
      const room = FRONT.down(at.x, at.z) - tread.from;
      const pitch = -1.146, c = Math.cos(pitch), s = Math.sin(pitch);
      const forward = shoe.ball * (1 - c) - shoe.high * s;
      bottoms(pitch, -pitch * 0.92, shoe.high * c - shoe.ball * s, (ahead, height, across) => {
        const past = Math.abs(across) * Math.sin(yaw) - (ahead + forward) * Math.cos(yaw) - room;
        const below = RISER - height;
        worst = Math.max(worst, Math.min(past, below), Math.min(past + 0.03, below, 0.06 - below));
      });
      pairs++;
    }
  }, [[1.08, 1], [1, 1], [0.976, 1], [0.68, 0.96]]);
  expect(pairs).toBe(192);
  expect(worst, 'boot inside the upper tread, metres').toBeLessThan(0.005);
});
