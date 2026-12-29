/** Hands on the steps, with either foot up one tread or both down. */
import { describe, expect, it } from 'vitest';
import { blank } from '../draw/doing.js';
import { PLAIN_MANNER, Poser } from './pose.js';
import { B, MAN, RIGHT_ARM, RIGHT_LEG, WOMAN, qrot } from './skeleton.js';
import type { Figure, V3 } from './skeleton.js';
import { MEDIUM, Rig, SKIN } from './skin.js';

/** Locations in the hand from ../body/hand.ts, in metres along the fingers, out the back and toward the thumb. */
function point(rig: Rig, side: 0 | 1, along: number, back: number, across: number): V3 {
  const j = B.hand + side * RIGHT_ARM, k = rig.figure === MAN ? 1 : 0.9;
  const [x = 0, y = 0, z = 0, w = 0] = rig.q.subarray(j * 4, j * 4 + 4);
  const p = qrot([x, y, z, w], [(side === 0 ? along : -along) * k, back * k, across * k]);
  return [p[0] + (rig.p[3 * j] ?? 0), p[1] + (rig.p[3 * j + 1] ?? 0), p[2] + (rig.p[3 * j + 2] ?? 0)];
}

function seated(figure: Figure, stance: 'lap' | 'clasped' | 'elbows', raised?: 0 | 1, previous?: 'elbows' | 'leanBack'): Rig {
  const rig = new Rig(figure), poser = new Poser(), pose = blank();
  pose.sit = pose.holdA = 1;
  pose.stanceA = previous ?? stance;
  if (previous !== undefined) {
    pose.stanceB = stance;
    pose.holdB = 1;
  }
  for (const side of [0, 1] as const) {
    const foot = pose.ankles[side];
    foot.x = side === 0 ? 0.14 : -0.14;
    foot.y = raised === side ? -0.06 : -0.22;
    foot.z = raised === side ? 0.31 : 0.59;
  }
  poser.pose(rig, MEDIUM, { high: 0.11, heel: 0.055, ball: 0.135 }, PLAIN_MANNER, pose);
  rig.pose(poser.local, 0, poser.root[1] ?? 0, 0, MEDIUM, new Float32Array(SKIN), 0);
  return rig;
}

describe.each([MAN, WOMAN])('seated hands, $name', (figure) => {
  it('lets go of the old lean when both hands have reached the new pose', () => {
    // Both holds can be full at once (sim/manners.ts). At that instant only
    // the new pose should matter, down to a tenth of a millimetre.
    for (const [old, next] of [['elbows', 'clasped'], ['elbows', 'lap'], ['leanBack', 'elbows']] as const) {
      for (const raised of [undefined, 0, 1] as const) {
        const target = seated(figure, next, raised), overlap = seated(figure, next, raised, old);
        for (const side of [0, RIGHT_ARM]) for (const joint of [B.arm, B.forearm, B.hand]) {
          const i = (joint + side) * 3;
          const gap = Math.hypot(...[i, i + 1, i + 2].map((j) => (overlap.p[j] ?? NaN) - (target.p[j] ?? NaN)));
          expect(gap, `${old} to ${next}, joint ${String(joint + side)}`).toBeLessThan(0.0001);
        }
      }
    }
  });

  it('rests the left thumb on the back of the right hand even with one knee up', () => {
    for (const raised of [undefined, 0, 1] as const) {
      const rig = seated(figure, 'clasped', raised);
      const thumb = point(rig, 0, 0.105, -0.048, 0.035), palm = point(rig, 1, 0.058, 0.003, -0.009);
      // Centre to centre: an 8 mm thumb pad and about 12 mm of palm either side of its middle.
      const span = Math.hypot(thumb[0] - palm[0], thumb[1] - palm[1], thumb[2] - palm[2]);
      expect(span).toBeGreaterThan(0.012);
      expect(span).toBeLessThan(0.032);
      expect(thumb[1]).toBeGreaterThan(palm[1]);
    }
  });

  it('lets the middle fingers hang near one another without passing through the opposite palm', () => {
    const rig = seated(figure, 'elbows');
    // Distal points on the two bent middle fingers, in each hand's frame.
    const left = point(rig, 0, 0.1386, -0.0652, 0.0046), right = point(rig, 1, 0.1382, -0.064, 0.0046);
    expect(left[0] - right[0]).toBeGreaterThan(-0.01);
    expect(left[0] - right[0]).toBeLessThan(0.05);
    expect(Math.hypot(left[0] - right[0], left[1] - right[1], left[2] - right[2])).toBeGreaterThan(0.012);
  });

  it('keeps each forearm over its knee when both feet are down', () => {
    const rig = seated(figure, 'elbows'), across = (bone: number): number => rig.p[bone * 3] ?? NaN;
    for (const side of [0, 1]) {
      const shoulder = across(B.arm + side * RIGHT_ARM), elbow = across(B.forearm + side * RIGHT_ARM);
      const wrist = across(B.hand + side * RIGHT_ARM), knee = across(B.shin + side * RIGHT_LEG);
      // At most a sleeve radius out from the shoulder and a palm's width from the knee at mid-forearm.
      expect(Math.abs(elbow - shoulder)).toBeLessThan(0.06);
      expect(Math.abs((elbow + wrist) / 2 - knee)).toBeLessThan(0.085);
    }
  });
});
