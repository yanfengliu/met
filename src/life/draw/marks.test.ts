import { expect, it } from 'vitest';
import { Ground } from './ground.js';
import type { Spread } from './ground.js';

it('leaves no record of the second tread after both feet arrive on one', () => {
  const ground = new Ground(1), on: Spread = { flat: [-1, 1, -1, 1], tilt: [0, 0], over: 0 };
  const leg = { x: 1, z: 2, yaw: -0.7, sole: 0.1, kneeX: 1, kneeY: 0.52, kneeZ: 2.1 };
  function pose(step: boolean): number[] {
    ground.clear();
    ground.of(0);
    ground.feet(1, 0, 2, [leg, leg], 0.08, 1, 1, on);
    if (step) ground.feet(1, 0.13, 2.2, [leg, leg], 0.08, 1, 1, on);
    ground.stands(1, 0, 2, 0.18, 1, 1, on);
    ground.update();
    const g = ground.mesh.geometry;
    return ['aFootL', 'aLegL', 'aFootR', 'aLegR'].flatMap((name) => Array.from(g.getAttribute(name).array.slice(0, g.instanceCount * 4)));
  }
  const start = pose(false);
  expect(pose(true)).not.toEqual(start);
  expect(pose(false)).toEqual(start);
});
