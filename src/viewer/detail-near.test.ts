/**
 * The detail layer's near set (src/viewer/detail-near.ts; docs/design/spec.md, Page: Detail layer), a pure function:
 * - reach, measured to the cheap piece's box and 0 inside it; hold, a drawn object staying near out to `hold` times its reach and no undrawn one;
 * - keep, a drawn object outranking an undrawn one a little nearer; ties by index;
 * - the budget, the longest run in rank order whose first forms' triangles and draw calls fit, so an object that fits after one that does not is
 *   left out;
 * - the mid form: an object with one near within the mid form's reach and ranked by it, drawn in its detailed form within that form's own reach,
 *   held while drawn so; a near step that does not fit stops every later near step while the mid forms go on, and a near step costs no call;
 *   one that ends exactly on the budget is taken, and one a triangle over it stops them;
 * - the guarantees in rank order, not by distance: past the stop an object with no mid form still drawn in detail, and a farther object drawn in
 *   detail before a nearer one in its mid form, ranked first by a longer mid reach or by keep while drawn;
 * - the cut, an object whose box reaches over it never near, one whose top meets it near, one whose cheap form the cut leaves open near while its
 *   box's bottom is under the cut, and no cut ruling nothing out;
 * - ahead, the forms within their lead, `lead` times their reach or their reach and `leadSeconds` at `speed`, the farther, that are neither
 *   wanted nor drawn, in rank order, a mid form before its detailed one;
 * - the page's rule asks for each of the placed armours' forms, walked up to at the walker's walk, early enough that one built and taken up within
 *   `leadSeconds` is drawn from its reach on, never its mid form past its reach for want of it; the rule without `leadSeconds` did not;
 * - over seeded random objects, with mid forms or none, eyes, drawn forms and cuts, every answer obeys all of these at once.
 * Red proofs: docs/learning/gate-proofs.md, under this file's name.
 */
import { describe, expect, it } from 'vitest';

import { random } from '../build/testing.js';
import { ARMOUR_MID_REACH, ARMOUR_REACH, armourDetail, PLACED_ARMOURS } from '../model/collection/armour/far.js';
import { MOTION } from '../walk/walker.js';
import { distanceTo, leadOf, NEAR, nearObject, nearSet } from './detail-near.js';
import type { NearForm, NearObject, NearRule, NearSet, NearTier } from './detail-near.js';

/** An object of `triangles` with a box 1 m across, 1 m tall, standing on the floor at x, z, of reach `reach`. */
const object = (x: number, z: number, reach = 5, triangles = 1000, top = 1): NearObject => ({ box: { min: { x: x - 0.5, y: 0, z: z - 0.5 }, max: { x: x + 0.5, y: top, z: z + 0.5 } }, reach, triangles });
/** `o` with a mid form of reach `reach` and `triangles`. */
const withMid = (o: NearObject, reach: number, triangles: number): NearObject => ({ ...o, mid: { reach, triangles } });
/** `o` with a cheap form the cut leaves open, its box's bottom at `bottom`. */
const open = (o: NearObject, bottom = 0): NearObject => ({ ...o, box: { min: { ...o.box.min, y: bottom }, max: o.box.max }, open: true });
const eye = (x: number, z = 0, y = 1.6): { x: number; y: number; z: number } => ({ x, y, z });
const none: ReadonlyMap<number, NearTier> = new Map();
/** Objects drawn now, each in its detailed form, or in the form given with it. */
const drawnAs = (...entries: readonly (number | readonly [number, NearTier])[]): ReadonlyMap<number, NearTier> => new Map(entries.map((e) => (typeof e === 'number' ? [e, 'near'] : [e[0], e[1]])));
/** The wanted objects with their forms, and the forms ahead, as [index, tier]. */
const pairs = (answer: NearSet): [number, NearTier][] => answer.wanted.map((i, k) => [i, answer.tiers[k] ?? 'near']);
const ahead = (answer: NearSet): [number, NearTier][] => answer.ahead.map((step) => [step.index, step.tier]);
const RULE: NearRule = { hold: 1.2, keep: 0.8, lead: 1.5, leadSeconds: 0, speed: 2, triangles: 10_000, calls: 8 };

describe('the near set', () => {
  it('favours the sculpture in view on a turn, while keeping its neighbours built, under the same budget', () => {
    const work = (z: number): NearObject => ({ ...object(0, z, 5, 6400, 2), sculpture: true });
    const works = [work(1.3), work(-5.3)];
    const forward = eye(0, -1, 0), back = eye(0, 1, 0);
    const a = nearSet(works, eye(0), drawnAs(0), null, RULE, forward);
    expect(pairs(a)).toEqual([[1, 'near']]);
    expect(a.triangles).toBe(6400);
    const b = nearSet(works, eye(0), drawnAs(1), null, RULE, back);
    expect(pairs(b)).toEqual([[0, 'near']]);
    expect(ahead(nearSet(works, eye(0), none, null, RULE, back))).toEqual([[1, 'near']]);
    // Turning must neither extend reach nor override a cut. A pure distance
    // audit and existing objects with mid forms still use the distance order.
    expect(pairs(nearSet([work(-6)], eye(0), none, null, RULE, forward))).toEqual([]);
    expect(pairs(nearSet(works, eye(0), none, 1.5, RULE, forward))).toEqual([]);
    expect(pairs(nearSet(works, eye(0), none, null, RULE))).toEqual([[0, 'near']]);
    expect(pairs(nearSet(works.map(o => ({ ...o, sculpture: false })), eye(0), none, null, RULE, forward))).toEqual([[0, 'near']]);
  });

  it('does not switch between adjacent sculptures for a small jitter at equal rank', () => {
    const works = [-1, 1].map(x => ({ ...object(x, -3, 5, 6400, 2), sculpture: true }));
    for (const sign of [-1, 1]) {
      const heading = eye(.015 * sign, -Math.sqrt(1 - .015 ** 2), 0);
      for (const held of [0, 1]) {
        expect(nearSet(works, eye(0), drawnAs(held), null, RULE, heading).wanted).toEqual([held]);
      }
    }
  });

  it('measures to the box, 0 inside it, and takes an object within its reach', () => {
    expect(distanceTo(object(0, 0).box, eye(0, 0, 0.5))).toBe(0);
    expect(distanceTo(object(0, 0).box, eye(3.5, 0, 0.5))).toBe(3);
    expect(distanceTo(object(0, 0).box, eye(3.5, 4.5, 1))).toBe(5);
    // The eye 1.6 m up: 0.6 m over the box's top as well.
    expect(distanceTo(object(0, 0).box, eye(0.5, 0.8))).toBeCloseTo(Math.hypot(0.3, 0.6), 12);
    const objects = [object(5.4, 0), object(5.6, 0), object(-3, 0, 2), object(0, 0)];
    expect(pairs(nearSet(objects, eye(0, 0, 0.5), none, null, RULE))).toEqual([[3, 'near'], [0, 'near']]);
    expect(nearSet(objects, eye(0, 0, 0.5), none, null, RULE).wanted).not.toContain(2);
  });

  it('holds a drawn object out to hold times its reach, and no undrawn one', () => {
    const objects = [object(6.4, 0), object(0, 6.4)];
    // 5.9 m from both: past their reach of 5, within 1.2 × 5.
    const at = eye(0, 0, 0.5);
    expect(nearSet(objects, at, none, null, RULE).wanted).toEqual([]);
    expect(nearSet(objects, at, drawnAs(1), null, RULE).wanted).toEqual([1]);
    expect(nearSet([object(7.1, 0)], at, drawnAs(0), null, RULE).wanted).toEqual([]);
  });

  it('ranks by distance over reach, a drawn object’s times keep, ties by index', () => {
    const objects = [object(3, 0), object(0, 2.6), object(0, -2.6), object(-1.5, 0, 2)];
    // Ranks: 2.5/5 = 0.5; 2.1/5 = 0.42; 0.42; 1/2 = 0.5.
    expect(nearSet(objects, eye(0, 0, 0.5), none, null, RULE).wanted).toEqual([1, 2, 0, 3]);
    // Drawn, the first's 0.5 × 0.8 = 0.4 outranks the 0.42s.
    expect(nearSet(objects, eye(0, 0, 0.5), drawnAs(0), null, RULE).wanted).toEqual([0, 1, 2, 3]);
  });

  it('draws the longest run in rank order that fits the triangles and calls, so one that does not fit ends it', () => {
    const objects = [object(1, 0, 5, 4000), object(2, 0, 5, 5000), object(3, 0, 5, 2000), object(4, 0, 5, 100)];
    const answer = nearSet(objects, eye(0, 0, 0.5), none, null, RULE);
    expect(answer.wanted).toEqual([0, 1]);
    expect([answer.triangles, answer.calls]).toEqual([9000, 2]);
    // Objects 2 and 3 would fit after 0 alone, but 1 is nearer: they wait, built ahead.
    expect(ahead(answer)).toEqual([[2, 'near'], [3, 'near']]);
    const many = Array.from({ length: 12 }, (_, i) => object(i + 1, 0, 20, 10));
    expect(nearSet(many, eye(0, 0, 0.5), none, null, RULE).wanted).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(nearSet([object(1, 0, 5, 10_001)], eye(0, 0, 0.5), none, null, RULE).wanted).toEqual([]);
  });

  it('draws an object with a mid form in it within its reach, and in its detailed form within that one’s, each held while drawn so', () => {
    const objects = [withMid(object(0, 0, 3, 1000), 12, 400)];
    const at = (d: number): ReturnType<typeof eye> => eye(0.5 + d, 0, 0.5);
    const near = nearSet(objects, at(2.9), none, null, RULE);
    expect([pairs(near), near.triangles, near.calls]).toEqual([[[0, 'near']], 1000, 1]);
    const mid = nearSet(objects, at(3.1), none, null, RULE);
    expect([pairs(mid), mid.triangles, mid.calls]).toEqual([[[0, 'mid']], 400, 1]);
    expect(pairs(nearSet(objects, at(12.1), none, null, RULE))).toEqual([]);
    // Drawn in its detailed form, held in it out to 1.2 × 3 m; drawn in either, held out to 1.2 × 12 m.
    expect(pairs(nearSet(objects, at(3.5), drawnAs(0), null, RULE))).toEqual([[0, 'near']]);
    expect(pairs(nearSet(objects, at(3.5), drawnAs([0, 'mid']), null, RULE))).toEqual([[0, 'mid']]);
    expect(pairs(nearSet(objects, at(3.7), drawnAs(0), null, RULE))).toEqual([[0, 'mid']]);
    expect(pairs(nearSet(objects, at(14), drawnAs([0, 'mid']), null, RULE))).toEqual([[0, 'mid']]);
    expect(pairs(nearSet(objects, at(14.5), drawnAs([0, 'mid']), null, RULE))).toEqual([]);
    // Ranked by its distance over its mid form's reach: 4/12 before 2/5.
    expect(pairs(nearSet([object(0, 2.5, 5), withMid(object(0, -4.5, 3), 12, 400)], eye(0, 0, 0.5), none, null, RULE))).toEqual([[1, 'mid'], [0, 'near']]);
  });

  it('stops every later near step at the first that does not fit, while the mid forms go on until one does not fit', () => {
    // From the eye: 0.5, 1.5, 2.5, 6.5, 8.5, 10.5 and 11 m; detailed forms reach 3 m, mid forms 12 m.
    const objects = [
      withMid(object(1, 0, 3, 6000), 12, 2000),
      withMid(object(2, 0, 3, 6000), 12, 1000),
      withMid(object(3, 0, 3, 1500), 12, 1000),
      withMid(object(7, 0, 3, 6000), 12, 1000),
      withMid(object(9, 0, 3, 6000), 12, 1000),
      withMid(object(11, 0, 3, 6000), 12, 1000),
      withMid(object(11.5, 0, 3, 6000), 12, 100),
    ];
    const answer = nearSet(objects, eye(0, 0, 0.5), none, null, RULE);
    // 2,000 + 4,000 for the first in detail; the second's 5,000 more would make 12,000, so it and every later one stay mid, the third too, whose
    // 500 more would fit; the mid forms go on to 10,000, and the sixth's would make 11,000, which ends the run before the seventh's 100.
    expect(pairs(answer)).toEqual([[0, 'near'], [1, 'mid'], [2, 'mid'], [3, 'mid'], [4, 'mid']]);
    expect([answer.triangles, answer.calls]).toEqual([10_000, 5]);
    expect(ahead(answer)).toEqual([[0, 'mid'], [1, 'near'], [2, 'near'], [5, 'mid'], [6, 'mid']]);
    // The calls: a near step takes none, a mid form one.
    expect(pairs(nearSet(objects, eye(0, 0, 0.5), none, null, { ...RULE, calls: 2 }))).toEqual([[0, 'near'], [1, 'mid']]);
  });

  it('takes a near step that ends exactly on the budget, and stops at one a triangle over it', () => {
    // 2,000 for the mid form and 8,000 more for the detailed one: 10,000, the budget exactly, taken.
    const exact = nearSet([withMid(object(1, 0, 3, 10_000), 12, 2000)], eye(0, 0, 0.5), none, null, RULE);
    expect([pairs(exact), exact.triangles]).toEqual([[[0, 'near']], 10_000]);
    // 8,001 more would make 10,001: the near step stops, so the second object's 100 more, which would fit, is not taken either.
    const over = nearSet([withMid(object(1, 0, 3, 10_001), 12, 2000), withMid(object(2, 0, 3, 2100), 12, 2000)], eye(0, 0, 0.5), none, null, RULE);
    expect([pairs(over), over.triangles]).toEqual([[[0, 'mid'], [1, 'mid']], 4000]);
  });

  it('keeps its guarantees in rank order, not by distance: past the stop, by a longer mid reach and by keep once the budget binds', () => {
    // An object with no mid form: the second near step, 4,000 more, would make 12,000 and stops every later one, but the third object, with no mid
    // form, takes its detailed form as its first step, which fits: the object 1.5 m off is drawn coarser than the one 2.5 m off.
    const noMid = [withMid(object(1, 0, 3, 6000), 12, 1000), withMid(object(2, 0, 3, 6000), 12, 2000), object(3, 0, 12, 1500)];
    const past = nearSet(noMid, eye(0, 0, 0.5), none, null, RULE);
    expect([pairs(past), past.triangles]).toEqual([[[0, 'near'], [1, 'mid'], [2, 'near']], 9500]);
    // Mixed reaches, both within their detailed forms' 3 m and room for one detailed form: the one 2.9 m off ranks first by its mid form's 12 m
    // (0.24), before the one 2.0 m off whose mid form reaches 6 m (0.33), so the farther is drawn in detail and the nearer in its mid form.
    const mixed = [withMid(object(2.5, 0, 3, 6000), 6, 2000), withMid(object(3.4, 0, 3, 6000), 12, 2000)];
    expect(pairs(nearSet(mixed, eye(0, 0, 0.5), none, null, RULE))).toEqual([[1, 'near'], [0, 'mid']]);
    // Keep, room for one detailed form: drawn in it 2.9 m off, an object ranks by 0.8 × 2.9 / 12, before one 2.6 m off and not drawn, and keeps
    // its detailed form while the nearer is drawn in its mid form; with neither drawn, the nearer is drawn in detail.
    const held = [withMid(object(3.4, 0, 3, 6000), 12, 2000), withMid(object(-3.1, 0, 3, 6000), 12, 2000)];
    expect(pairs(nearSet(held, eye(0, 0, 0.5), drawnAs(0), null, RULE))).toEqual([[0, 'near'], [1, 'mid']]);
    expect(pairs(nearSet(held, eye(0, 0, 0.5), none, null, RULE))).toEqual([[1, 'near'], [0, 'mid']]);
  });

  it('leaves out under the cut an object whose box reaches over it, keeps one whose top meets it, and one the cut leaves open while its bottom is under it', () => {
    const objects = [object(1, 0, 5, 1000, 1), object(2, 0, 5, 1000, 3), object(3, 0, 5, 1000, 2)];
    expect(nearSet(objects, eye(0), none, 2, RULE).wanted).toEqual([0, 2]);
    expect(nearSet(objects, eye(0), none, 0.5, RULE).wanted).toEqual([]);
    expect(nearSet(objects, eye(0), none, null, RULE).wanted).toEqual([0, 1, 2]);
    // Drawn or not, held or ahead: over the cut is never near.
    expect(nearSet(objects, eye(0), drawnAs(1), 2, RULE).ahead).toEqual([]);
    expect(nearSet([withMid(object(1, 0, 3, 1000, 3), 12, 400)], eye(0), drawnAs([0, 'mid']), 2, RULE)).toEqual({ wanted: [], tiers: [], ahead: [], triangles: 0, calls: 0 });
    // One whose cheap form the cut leaves open: near while its bottom is under the cut, the cut through it or not; not once its bottom meets the cut.
    const sheets = [open(object(1, 0, 5, 1000, 3)), open(object(2, 0, 5, 1000, 3), 2), open(withMid(object(5, 0, 3, 1000, 3), 12, 400), 1.9)];
    expect(pairs(nearSet(sheets, eye(0), none, 2, RULE))).toEqual([[0, 'near'], [2, 'mid']]);
    expect(nearSet(sheets, eye(0), drawnAs(1), 0, RULE)).toEqual({ wanted: [], tiers: [], ahead: [], triangles: 0, calls: 0 });
  });

  it('builds ahead each form within lead times its reach that is neither wanted nor drawn, in rank order, a mid form before its detailed one', () => {
    const objects = [object(7, 0), object(0, 6), object(0, -9), object(1, 0)];
    // Distances 6.5, 5.5, 8.5 and 0.5 m of a reach of 5: lead reaches 7.5.
    const answer = nearSet(objects, eye(0, 0, 0.5), none, null, RULE);
    expect(answer.wanted).toEqual([3]);
    expect(ahead(answer)).toEqual([[1, 'near'], [0, 'near']]);
    expect(ahead(nearSet(objects, eye(0, 0, 0.5), drawnAs(1), null, RULE))).toEqual([[0, 'near']]);
    // 3.5, 15.5 and 18.5 m off, of reaches 3 and 12: the first mid, its detailed form ahead; the second's mid form ahead; nothing of the third.
    const tiered = [withMid(object(0, 4, 3), 12, 400), withMid(object(0, -16, 3), 12, 400), withMid(object(0, -19, 3), 12, 400)];
    expect(ahead(nearSet(tiered, eye(0, 0, 0.5), none, null, RULE))).toEqual([[0, 'near'], [1, 'mid']]);
    // Drawn in detail and held so: its mid form ahead, to step down to.
    const held = nearSet(tiered, eye(0, 0, 0.5), drawnAs(0), null, RULE);
    expect([pairs(held), ahead(held)]).toEqual([[[0, 'near']], [[0, 'mid'], [1, 'mid']]]);
  });

  it('obeys every rule at once over seeded random objects, mid forms or none, eyes, drawn forms and cuts', () => {
    const rand = random(41);
    for (let round = 0; round < 200; round += 1) {
      const objects = Array.from({ length: 1 + Math.floor(rand() * 60) }, () => {
        const box = object(rand() * 40 - 20, rand() * 40 - 20, 1 + rand() * 8, 1 + Math.floor(rand() * 60_000), 0.2 + rand() * 3);
        const o = rand() < 0.25 ? open(box, rand() * box.box.max.y) : box;
        return rand() < 0.5 ? o : withMid(o, o.reach * (1 + rand() * 4), Math.max(1, Math.floor(o.triangles * rand())));
      });
      const drawn = new Map<number, NearTier>();
      objects.forEach((o, i) => {
        if (rand() < 0.2) drawn.set(i, o.mid !== undefined && rand() < 0.5 ? 'mid' : 'near');
      });
      const cut = rand() < 0.3 ? rand() * 3 : null;
      const at = eye(rand() * 40 - 20, rand() * 40 - 20, rand() * 3);
      const answer = nearSet(objects, at, drawn, cut, NEAR);
      const label = `round ${String(round)}`;
      const of = (i: number): NearObject => objects[i] ?? object(0, 0);
      const outer = (o: NearObject): number => (o.mid ?? o).reach;
      const kept = (i: number): boolean => cut === null || (of(i).open === true ? of(i).box.min.y < cut : of(i).box.max.y <= cut);
      const rank = (i: number): number => (distanceTo(of(i).box, at) / outer(of(i))) * (drawn.has(i) ? NEAR.keep : 1);
      const byRank = (a: number, b: number): number => rank(a) - rank(b) || a - b;
      const ranked = objects.map((_, i) => i).filter((i) => kept(i) && distanceTo(of(i).box, at) <= outer(of(i)) * (drawn.has(i) ? NEAR.hold : 1)).sort(byRank);
      // The wanted: a run of the near objects in rank order.
      expect(answer.wanted, label).toEqual(ranked.slice(0, answer.wanted.length));
      expect(answer.tiers.length, label).toBe(answer.wanted.length);
      // Each in its mid form, or its detailed one by a near step taken within that form's reach after no near step that did not fit.
      let sum = 0;
      let stopped = false;
      answer.wanted.forEach((i, k) => {
        const o = of(i);
        const tier = answer.tiers[k];
        sum += (o.mid ?? o).triangles;
        if (o.mid === undefined) {
          expect(tier, `${label}: object ${String(i)} has no mid form`).toBe('near');
          return;
        }
        const reached = distanceTo(o.box, at) <= o.reach * (drawn.get(i) === 'near' ? NEAR.hold : 1);
        if (tier === 'near') {
          expect(reached && !stopped, `${label}: object ${String(i)} in detail`).toBe(true);
          sum += o.triangles - o.mid.triangles;
        } else if (reached && !stopped) {
          expect(sum + o.triangles - o.mid.triangles > NEAR.triangles, `${label}: object ${String(i)}'s near step would fit`).toBe(true);
          stopped = true;
        }
      });
      expect([answer.triangles, answer.calls], label).toEqual([sum, answer.wanted.length]);
      expect(sum <= NEAR.triangles && answer.calls <= NEAR.calls, label).toBe(true);
      // The run ends at a first form that does not fit.
      const next = ranked[answer.wanted.length];
      if (next !== undefined) expect(sum + (of(next).mid ?? of(next)).triangles > NEAR.triangles || answer.calls + 1 > NEAR.calls, `${label}: object ${String(next)} would fit`).toBe(true);
      // Ahead: every form within lead times its reach, neither wanted nor drawn in it, in rank order, a mid form first.
      const chosen = new Map(answer.wanted.map((i, k) => [i, answer.tiers[k]]));
      const forms = (o: NearObject): [NearTier, NearForm][] => (o.mid === undefined ? [['near', o]] : [['mid', o.mid], ['near', o]]);
      const expected = objects.map((_, i) => i).filter(kept).sort(byRank).flatMap((i) =>
        forms(of(i)).filter(([tier, form]) => distanceTo(of(i).box, at) <= leadOf(form.reach) && chosen.get(i) !== tier && drawn.get(i) !== tier).map(([tier]): [number, NearTier] => [i, tier]));
      expect(ahead(answer), label).toEqual(expected);
    }
  });

  it('asks for an armour’s detailed form 6 m off and its mid form 16.8 m off, each lead set by one of its two terms', () => {
    // The values themselves (review 6, m3): the random test above reads leadOf for its expectation, so it would pass a slip in the lead.
    expect(leadOf(ARMOUR_REACH), 'the detailed form: its reach and 1.5 s at a walk of 2 m/s').toBeCloseTo(6, 9);
    expect(leadOf(ARMOUR_MID_REACH), 'the mid form: 1.4 times its reach').toBeCloseTo(16.8, 9);
  });

  it('starts a costly second form on approach without extending what is drawn', () => {
    const previous = eye(0, 10.54, .5), here = eye(0, 10.5, .5);
    const mount = nearObject(object(0, 0).box, armourDetail(35739));
    const approaching = (from: typeof here, item = mount, cut: number | null = null) =>
      nearSet([item], here, drawnAs([0, 'mid']), cut, NEAR, undefined, undefined, from);
    const resting = approaching(here);
    expect(ahead(resting)).toEqual([]);
    expect(pairs(resting)).toEqual([[0, 'mid']]);
    expect(approaching(previous)).toEqual({ ...resting, ahead: [{ index: 0, tier: 'near' }] });
    for (const from of [eye(0, 10.45, .5), eye(.04, 10.5, .5), eye(0, 90, .5)]) expect(approaching(from)).toEqual(resting);
    expect(ahead(approaching(previous, mount, .5))).toEqual([]);
    expect(ahead(approaching(previous, withMid(object(0, 0, 3), 12, 100)))).toEqual([]);
  });

  it('asks for each placed armour’s forms early enough that, built within leadSeconds, each is drawn from its reach on at a walk', () => {
    expect(NEAR.speed, 'the walker’s walk').toBe(MOTION.walk);
    /**
     * The eye walked at `rule.speed`, 60 frames a second, from 30 m straight at an object declared as the armour `id` is, its box 1 m across;
     * each form asked for, wanted or ahead, arrives `seconds` later. Returns where its detailed form was first wanted, and where, wanted, it was
     * drawn in another form for want of it: its mid form, or its cheap one.
     */
    const walk = (id: number, seconds: number, rule: NearRule): { first: number | undefined; short: string[] } => {
      const o = nearObject(object(0, 0).box, armourDetail(id));
      const asked = new Map<NearTier, number>();
      let first: number | undefined;
      const short: string[] = [];
      for (let frame = 0; frame < 60 * 15; frame += 1) {
        const at = eye(0, 0.5 + 30.01 - (rule.speed * frame) / 60, 0.5);
        const answer = nearSet([o], at, none, null, rule);
        for (const step of answer.ahead) if (!asked.has(step.tier)) asked.set(step.tier, frame);
        const tier = answer.tiers[0];
        if (tier === undefined) continue;
        if (!asked.has(tier)) asked.set(tier, frame);
        if (tier !== 'near') continue;
        const distance = distanceTo(o.box, at);
        first ??= distance;
        const here = (t: NearTier): boolean => frame >= (asked.get(t) ?? Infinity) + seconds * 60;
        if (!here('near')) short.push(`${distance.toFixed(2)} m: ${here('mid') ? 'mid' : 'cheap'}`);
      }
      return { first, short };
    };
    const ids = Object.keys(PLACED_ARMOURS).map(Number);
    expect(ids.length, 'the placed armours').toBeGreaterThan(0);
    for (const id of ids) {
      for (const seconds of [0.5, 0.95, NEAR.leadSeconds]) {
        const { first, short } = walk(id, seconds, NEAR);
        expect([first !== undefined && first <= ARMOUR_REACH && first > ARMOUR_REACH - NEAR.speed / 60, short], `${String(id)}, its forms built in ${String(seconds)} s`).toEqual([true, []]);
      }
      // Asked for at lead times its reach alone, as before, a form taking 0.95 s came past its reach.
      expect(walk(id, 0.95, { ...NEAR, leadSeconds: 0 }).short.length, `${String(id)}, asked for at ${String(NEAR.lead)} times its reach`).toBeGreaterThan(0);
    }
  });
});
