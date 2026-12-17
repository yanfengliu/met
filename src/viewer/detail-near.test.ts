/**
 * The detail layer's near set (src/viewer/detail-near.ts; docs/design/spec.md, Page: Detail layer), a pure function:
 * - reach, measured to the cheap piece's box and 0 inside it; hold, a drawn object staying near out to `hold` times its reach and no undrawn one;
 * - keep, a drawn object outranking an undrawn one a little nearer; ties by index;
 * - the budget, the longest run in rank order whose triangles and draw calls fit, so an object that fits after one that does not is left out;
 * - the cut, an object whose box reaches over it never near, one whose top meets it near, and no cut ruling nothing out;
 * - ahead, the objects within `lead` times their reach that are not drawn, in rank order;
 * - over seeded random objects, eyes, drawn sets and cuts, every answer obeys all of these at once.
 * Red proofs: docs/learning/gate-proofs.md, under this file's name.
 */
import { describe, expect, it } from 'vitest';

import { random } from '../build/testing.js';
import { distanceTo, NEAR, nearSet } from './detail-near.js';
import type { NearObject, NearRule } from './detail-near.js';

/** An object of `triangles` with a box 1 m across, 1 m tall, standing on the floor at x, z, of reach `reach`. */
const object = (x: number, z: number, reach = 5, triangles = 1000, top = 1): NearObject => ({ box: { min: { x: x - 0.5, y: 0, z: z - 0.5 }, max: { x: x + 0.5, y: top, z: z + 0.5 } }, reach, triangles });
const eye = (x: number, z = 0, y = 1.6): { x: number; y: number; z: number } => ({ x, y, z });
const none = new Set<number>();
const RULE: NearRule = { hold: 1.2, keep: 0.8, lead: 1.5, triangles: 10_000, calls: 8 };

describe('the near set', () => {
  it('measures to the box, 0 inside it, and takes an object within its reach', () => {
    expect(distanceTo(object(0, 0).box, eye(0, 0, 0.5))).toBe(0);
    expect(distanceTo(object(0, 0).box, eye(3.5, 0, 0.5))).toBe(3);
    expect(distanceTo(object(0, 0).box, eye(3.5, 4.5, 1))).toBe(5);
    // The eye 1.6 m up: 0.6 m over the box's top as well.
    expect(distanceTo(object(0, 0).box, eye(0.5, 0.8))).toBeCloseTo(Math.hypot(0.3, 0.6), 12);
    const objects = [object(5.4, 0), object(5.6, 0), object(-3, 0, 2), object(0, 0)];
    expect(nearSet(objects, eye(0, 0, 0.5), none, null, RULE).wanted).toEqual([3, 0]);
    expect(nearSet(objects, eye(0, 0, 0.5), none, null, RULE).wanted).not.toContain(2);
  });

  it('holds a drawn object out to hold times its reach, and no undrawn one', () => {
    const objects = [object(6.4, 0), object(0, 6.4)];
    // 5.9 m from both: past their reach of 5, within 1.2 × 5.
    const at = eye(0, 0, 0.5);
    expect(nearSet(objects, at, none, null, RULE).wanted).toEqual([]);
    expect(nearSet(objects, at, new Set([1]), null, RULE).wanted).toEqual([1]);
    expect(nearSet([object(7.1, 0)], at, new Set([0]), null, RULE).wanted).toEqual([]);
  });

  it('ranks by distance over reach, a drawn object’s times keep, ties by index', () => {
    const objects = [object(3, 0), object(0, 2.6), object(0, -2.6), object(-1.5, 0, 2)];
    // Ranks: 2.5/5 = 0.5; 2.1/5 = 0.42; 0.42; 1/2 = 0.5.
    expect(nearSet(objects, eye(0, 0, 0.5), none, null, RULE).wanted).toEqual([1, 2, 0, 3]);
    // Drawn, the first's 0.5 × 0.8 = 0.4 outranks the 0.42s.
    expect(nearSet(objects, eye(0, 0, 0.5), new Set([0]), null, RULE).wanted).toEqual([0, 1, 2, 3]);
  });

  it('draws the longest run in rank order that fits the triangles and calls, so one that does not fit ends it', () => {
    const objects = [object(1, 0, 5, 4000), object(2, 0, 5, 5000), object(3, 0, 5, 2000), object(4, 0, 5, 100)];
    const answer = nearSet(objects, eye(0, 0, 0.5), none, null, RULE);
    expect(answer.wanted).toEqual([0, 1]);
    expect([answer.triangles, answer.calls]).toEqual([9000, 2]);
    // Objects 2 and 3 would fit after 0 alone, but 1 is nearer: they wait, built ahead.
    expect(answer.ahead).toEqual([2, 3]);
    const many = Array.from({ length: 12 }, (_, i) => object(i + 1, 0, 20, 10));
    expect(nearSet(many, eye(0, 0, 0.5), none, null, RULE).wanted).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(nearSet([object(1, 0, 5, 10_001)], eye(0, 0, 0.5), none, null, RULE).wanted).toEqual([]);
  });

  it('leaves out under the cut an object whose box reaches over it, and keeps one whose top meets it', () => {
    const objects = [object(1, 0, 5, 1000, 1), object(2, 0, 5, 1000, 3), object(3, 0, 5, 1000, 2)];
    expect(nearSet(objects, eye(0), none, 2, RULE).wanted).toEqual([0, 2]);
    expect(nearSet(objects, eye(0), none, 0.5, RULE).wanted).toEqual([]);
    expect(nearSet(objects, eye(0), none, null, RULE).wanted).toEqual([0, 1, 2]);
    // Drawn or not, held or ahead: over the cut is never near.
    expect(nearSet(objects, eye(0), new Set([1]), 2, RULE).ahead).toEqual([]);
  });

  it('builds ahead the objects within lead times their reach that are not drawn, in rank order', () => {
    const objects = [object(7, 0), object(0, 6), object(0, -9), object(1, 0)];
    // Distances 6.5, 5.5, 8.5 and 0.5 m of a reach of 5: lead reaches 7.5.
    const answer = nearSet(objects, eye(0, 0, 0.5), none, null, RULE);
    expect(answer.wanted).toEqual([3]);
    expect(answer.ahead).toEqual([1, 0]);
    expect(nearSet(objects, eye(0, 0, 0.5), new Set([1]), null, RULE).ahead).toEqual([0]);
  });

  it('obeys every rule at once over seeded random objects, eyes, drawn sets and cuts', () => {
    const rand = random(41);
    for (let round = 0; round < 200; round += 1) {
      const objects = Array.from({ length: 1 + Math.floor(rand() * 60) }, () => object(rand() * 40 - 20, rand() * 40 - 20, 1 + rand() * 8, 1 + Math.floor(rand() * 60_000), 0.2 + rand() * 3));
      const drawn = new Set(objects.map((_, i) => i).filter(() => rand() < 0.2));
      const cut = rand() < 0.3 ? rand() * 3 : null;
      const at = eye(rand() * 40 - 20, rand() * 40 - 20, rand() * 3);
      const answer = nearSet(objects, at, drawn, cut, NEAR);
      const near = (i: number): boolean => {
        const o = objects[i];
        if (o === undefined || (cut !== null && o.box.max.y > cut)) return false;
        return distanceTo(o.box, at) <= o.reach * (drawn.has(i) ? NEAR.hold : 1);
      };
      const rank = (i: number): number => (distanceTo(objects[i]?.box ?? object(0, 0).box, at) / (objects[i]?.reach ?? 1)) * (drawn.has(i) ? NEAR.keep : 1);
      const ranked = objects.map((_, i) => i).filter(near).sort((a, b) => rank(a) - rank(b) || a - b);
      const label = `round ${String(round)}`;
      expect(answer.wanted, label).toEqual(ranked.slice(0, answer.wanted.length));
      const sum = answer.wanted.reduce((total, i) => total + (objects[i]?.triangles ?? 0), 0);
      expect([answer.triangles, answer.calls], label).toEqual([sum, answer.wanted.length]);
      expect(sum <= NEAR.triangles && answer.calls <= NEAR.calls, label).toBe(true);
      const next = ranked[answer.wanted.length];
      if (next !== undefined) expect(sum + (objects[next]?.triangles ?? 0) > NEAR.triangles || answer.calls + 1 > NEAR.calls, `${label}: object ${String(next)} would fit`).toBe(true);
      for (const i of answer.ahead) {
        const o = objects[i];
        expect(o !== undefined && !drawn.has(i) && !answer.wanted.includes(i) && distanceTo(o.box, at) <= o.reach * NEAR.lead && (cut === null || o.box.max.y <= cut), `${label}: ahead ${String(i)}`).toBe(true);
      }
    }
  });
});
