/** The side of a shirt stays across the ribs when an arm turns in to reach a phone. */
import { expect, it } from 'vitest';
import { figureOf } from '../wear/figures.js';
import { B, RIGHT_ARM, qmul } from './skeleton.js';
import type { V3 } from './skeleton.js';
import { MEDIUM, Rig, SKIN } from './skin.js';

it.each(['man', 'woman'] as const)('keeps the front panel in order under each arm on the %s', (name) => {
  const { body, weights } = figureOf(name), rig = new Rig(body.figure), skin = new Float32Array(SKIN);
  for (const side of [0, 1]) {
    const arm = B.arm + side * RIGHT_ARM, sign = 1 - 2 * side;
    const axis = body.joints.p[arm], rest = body.figure.bind[arm];
    if (axis === undefined || rest === undefined) throw new Error('Missing upper arm');
    // Hold the torso still and turn this arm 60 degrees about the vertical.
    const local = rig.bind.slice();
    local.set(qmul([0, -sign * 0.5, 0, Math.sqrt(0.75)], rest), 4 * arm);
    rig.pose(local, 0, 1, 0, MEDIUM, skin, 0);
    // A 20 mm strip on the upper chest, one row below the armhole.
    const out = (inset: number): number => {
      const p: V3 = [axis[0] - sign * inset, body.armpit - 0.016, 0.08];
      const { bone, share } = weights.top(p);
      return sign * bone.reduce((sum, b, k) => {
        const i = b * 12;
        const x = (skin[i] ?? NaN) * p[0] + (skin[i + 1] ?? NaN) * p[1] + (skin[i + 2] ?? NaN) * p[2] + (skin[i + 3] ?? NaN);
        return sum + x * (share[k] ?? NaN);
      }, 0);
    };
    expect(out(0.015)).toBeGreaterThan(out(0.035));
  }
});
