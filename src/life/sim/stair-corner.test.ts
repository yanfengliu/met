/** At either end of a riser, moving a foot in from one edge can leave it over the other. */
import { expect, it } from 'vitest';
import { STEPS_TOP_Z } from '../../model/frame.js';
import { LANDING_HALF_WIDTH } from '../../model/site/steps.js';
import { FRONT, OUTSIDE, museumPlan } from '../plan.js';

it('fits the shoe behind both outside edges of the chosen tread as the steps turn', () => {
  const floor = museumPlan().floors[OUTSIDE], tread = FRONT.treads[16];
  if (!floor || !tread) throw new Error('Missing front steps.');
  const edge = tread.to, middle = (tread.from + tread.to) / 2;
  for (const sign of [-1, 1]) {
    const other = { x: sign * (LANDING_HALF_WIDTH + middle), z: STEPS_TOP_Z + middle, y: tread.y, yaw: 0 };
    // The two sides, the very corner and a toe pointing out across the other edge.
    for (const [x, z] of [[0.02, 0.01], [0.01, 0.02], [0.02, 0.02], [0.02, -0.09], [-0.09, 0.02]] as const) {
      for (const yaw of [-sign * 2.17, sign * 2.17, -sign * 0.8]) {
        const at = { x: sign * (LANDING_HALF_WIDTH + edge + x), z: STEPS_TOP_Z + edge + z, y: 0, yaw };
        floor.fit(at, other, -0.6);
        expect(floor.treadAt(at.x, at.z)).toBe(16);
        expect(at.y).toBe(tread.y);
        expect(at.yaw).toBe(yaw);
        for (const reach of [0, 0.13]) {
          const u = FRONT.down(at.x + reach * Math.sin(yaw), at.z + reach * Math.cos(yaw));
          expect(edge - u).toBeGreaterThanOrEqual(0.065 - 1e-9);
        }
      }
    }
  }
});
