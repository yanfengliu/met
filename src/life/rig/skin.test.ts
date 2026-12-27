/** From joints to the matrices that bend a body: what the same turn, written another way, must not change. */
import { describe, expect, it } from 'vitest';
import { figureOf } from '../wear/figures.js';
import { B, JOINTS, RIGHT_ARM } from './skeleton.js';
import { MEDIUM, Rig, SKIN } from './skin.js';

/** Every joint of the build pose turned a little about an axis of its own, and both hands rolled. */
function bent(rig: Rig): Float32Array {
  const local = rig.bind.slice();
  for (let j = 0; j < JOINTS; j++) {
    const a = j === B.hand || j === B.hand + RIGHT_ARM ? 0.6 : 0.2, axis = j === B.hand || j === B.hand + RIGHT_ARM ? 0 : j % 3, s = Math.sin(a / 2), c = Math.cos(a / 2);
    const t = [0, 0, 0, c];
    t[axis] = s;
    const [x = 0, y = 0, z = 0, w = 0] = local.subarray(j * 4, j * 4 + 4), [p = 0, q = 0, r = 0, o = 0] = t;
    local.set([w * p + x * o + y * r - z * q, w * q - x * r + y * o + z * p, w * r + x * q - y * p + z * o, w * o - x * p - y * q - z * r], j * 4);
  }
  return local;
}

describe('the skin', () => {
  it('bends the same whichever of its two signs a turn is written with', () => {
    const rig = new Rig(figureOf('woman').body.figure), local = bent(rig), plain = new Float32Array(SKIN), other = new Float32Array(SKIN);
    rig.pose(local, 0, 1, 0, MEDIUM, plain, 0);
    for (let j = 0; j < JOINTS; j++) {
      const flipped = local.slice();
      for (let c = 0; c < 4; c++) flipped[j * 4 + c] = -(local[j * 4 + c] ?? 0);
      rig.pose(flipped, 0, 1, 0, MEDIUM, other, 0);
      const far = plain.reduce((most, v, i) => Math.max(most, Math.abs(v - (other[i] ?? 0))), 0);
      expect(far, `joint ${String(j)}`).toBeLessThan(1e-5);
    }
  });

  it('gives half of the roll of a hand to the forearm, so that no sleeve is wrung', () => {
    const rig = new Rig(figureOf('man').body.figure), local = bent(rig), out = new Float32Array(SKIN);
    rig.pose(local, 0, 1, 0, MEDIUM, out, 0);
    for (const side of [0, 1]) {
      const turn = (a: number, b: number): number => 2 * Math.acos(Math.min(1, Math.abs([0, 1, 2, 3].reduce((sum, c) => sum + (rig.q[a * 4 + c] ?? 0) * (rig.q[b * 4 + c] ?? 0), 0))));
      const fore = B.forearm + side * RIGHT_ARM, hand = B.hand + side * RIGHT_ARM, twist = B.twist + side;
      expect(turn(fore, twist)).toBeCloseTo(turn(fore, hand) / 2, 1);
    }
  });

  it('swings the whole front of a skirt for a leg that crosses over, and its own half for one that does not', () => {
    const rig = new Rig(figureOf('woman').body.figure), out = new Float32Array(SKIN);
    /** How far each half of the front swings, radians, for a left thigh 0.4 ahead that leans `over` to the right. */
    const swing = (over: number): readonly number[] => {
      const local = rig.bind.slice(), [x = 0, y = 0, z = 0, w = 1] = local.subarray(B.thigh * 4, B.thigh * 4 + 4), [a, b, c, d] = [-Math.sin(0.2) * Math.cos(over / 2), Math.sin(0.2) * Math.sin(-over / 2), Math.cos(0.2) * Math.sin(-over / 2), Math.cos(0.2) * Math.cos(over / 2)];
      local.set([d * x + a * w + b * z - c * y, d * y - a * z + b * w + c * x, d * z + a * y - b * x + c * w, d * w - a * x - b * y - c * z], B.thigh * 4);
      rig.pose(local, 0, 1, 0, MEDIUM, out, 0);
      return [0, 1].map((side) => 2 * Math.asin(-(rig.q[(B.skirtFront + side) * 4] ?? 0)));
    };
    const [left = 0, right = 0] = swing(0), [own = 0, other = 0] = swing(0.3);
    expect(left).toBeGreaterThan(0.4);
    expect(right).toBeLessThan(0.1);
    expect(own).toBeGreaterThan(0.4);
    // It hung there and the knee came out through it.
    expect(other).toBeGreaterThan(0.4);
  });
});
