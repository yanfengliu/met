import { expect, it } from 'vitest';
import { ankleOf } from '../rig/gait.js';
import { Ground, Leg } from './ground.js';
import type { Spread } from './ground.js';

it('leaves no record of the second tread after both feet arrive on one', () => {
  const ground = new Ground(1), on: Spread = { flat: [-1, 1, -1, 1], tilt: [0, 0], over: 0 };
  const leg = new Leg();
  leg.place({ x: 1, y: 0.21, z: 2, yaw: -0.7, pitch: 0, toes: 0 }, { high: 0.11, heel: 0.055, ball: 0.135 });
  leg.kneeX = 1;
  leg.kneeY = 0.52;
  leg.kneeZ = 2.1;
  function pose(step: boolean): number[] {
    ground.clear();
    ground.of(0);
    ground.feet(1, 0, 2, [leg, leg], 0.08, 1, 1, on);
    if (step) ground.feet(1, 0.13, 2.2, [leg, leg], 0.08, 1, 1, on);
    ground.stands(1, 0, 2, 0.18, 1, 1, on);
    ground.update();
    const g = ground.mesh.geometry;
    return ['aFootL', 'aLegL', 'aFootR', 'aLegR', 'aSoleL', 'aSoleR', 'aToes'].flatMap((name) => Array.from(g.getAttribute(name).array.slice(0, g.instanceCount * 4)));
  }
  const start = pose(false);
  expect(pose(true)).not.toEqual(start);
  expect(pose(false)).toEqual(start);
});

it('keeps the dark of a planted shoe on its pivot through heel strike and toe off', () => {
  const ground = new Ground(1), leg = new Leg();
  const on: Spread = { flat: [-1, 1, -1, 1], tilt: [0, 0], over: 0 };
  const duty = 0.62, from = { x: 0.03, y: 0.48, z: -0.05, yaw: -0.83 };
  for (const size of [0.76, 1, 1.1]) {
    const shoe = { high: 0.112 * size, heel: 0.055 * size, ball: 0.135 * size };
    let range = 0;
    for (const fraction of [0, 0.12, 0.3, 0.6, 0.75, 0.93, 0.999]) {
      const ankle = ankleOf({ from, to: from, cycle: duty * fraction, fall: 0 }, duty, 1, 0.9 * size, shoe, { ...from, pitch: 0, toes: 0 });
      leg.place(ankle, shoe);
      leg.kneeY = ankle.y + 0.4;
      expect(leg.baseX).toBeCloseTo(from.x, 6);
      expect(leg.baseZ).toBeCloseTo(from.z, 6);
      ground.clear();
      ground.of(0);
      ground.feet(0, from.y, 0, [leg, leg], 0.04, size, 1, on);
      ground.update();
      const attr = (name: string): number[] => Array.from(ground.mesh.geometry.getAttribute(name).array.slice(0, 4));
      const heel = fraction < 0.2, reaches = heel ? -shoe.heel : shoe.ball;
      for (const side of ['L', 'R']) {
        const foot = attr('aFoot' + side), sole = attr('aSole' + side), offset = sole[heel ? 0 : 2] ?? NaN;
        const x = (foot[0] ?? NaN) + offset * (foot[2] ?? NaN), z = (foot[1] ?? NaN) + offset * (foot[3] ?? NaN);
        expect(x).toBeCloseTo(from.x + reaches * Math.sin(from.yaw), 5);
        expect(z).toBeCloseTo(from.z + reaches * Math.cos(from.yaw), 5);
        expect(sole[heel ? 1 : 3]).toBeCloseTo(0, 5);
        expect(foot[0]).toBeCloseTo(ankle.x, 5);
        expect(foot[1]).toBeCloseTo(ankle.z, 5);
      }
      const toes = attr('aToes');
      if (fraction === 0) expect(toes[1]).toBeGreaterThan(0.06 * size);
      if (fraction > 0.75) expect(Math.abs(toes[3] ?? NaN)).toBeLessThan(0.005);
      range = Math.max(range, Math.hypot(ankle.x - from.x, ankle.z - from.z));
    }
    expect(range).toBeGreaterThan(0.15 * size);
  }
});
