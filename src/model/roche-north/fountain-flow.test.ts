/** Ballistics, breakup, the parcel budget and impacts in the pool. The
 * bore tests in pool-figures.test.ts use rays against the actual sculpture. */
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { GRAVITY, makeJets, packet, parcelAt, pointAt, radiusAt, rebound, released, velocityAt } from './fountain-flow.js';
import { COURT_POOL, COURT_WATER, DUCK_BASE, FROG_BASE } from './plan.js';

describe('Engelhard Court water in world metres', () => {
  const jets = makeJets();
  it('leaves seven separate openings, crests at the estimated height and strikes inside the stone rim', () => {
    expect(jets.map(j => j.id)).toEqual([12547, 12547, 12547, 11477, 11477, 11477, 11477]);
    const first = jets[0];
    if (!first) throw new Error('Missing front frog');
    expect(first.source.x).toBeCloseTo(64.747276, 6);
    expect(first.source.y).toBeCloseTo(FROG_BASE.floor + .55 + .1167, 9);
    expect(first.source.z).toBeCloseTo(-114.17744, 6);
    expect(first.velocity.x).toBeGreaterThan(.89);
    expect(first.velocity.z).toBeCloseTo(.19038, 5);
    expect(pointAt(first, first.velocity.y / GRAVITY).y - first.source.y).toBeCloseTo(.171, 10);
    expect(first.flight).toBeCloseTo(.512, 3);
    expect(first.landing.x).toBeCloseTo(65.206, 3);
    const high = jets[6];
    if (!high) throw new Error('Missing adult bird');
    expect(high.source.y).toBeCloseTo(DUCK_BASE.floor + .55 + 1.12995, 10);
    expect(high.source.x).toBeCloseTo(64.603, 8);
    expect(high.source.z).toBeCloseTo(-117.0262, 8);
    for (const set of [makeJets(.36), jets, makeJets(1.25)]) {
      for (const j of set) {
        const v = j.velocity;
        expect(v.y / Math.hypot(v.x, v.z)).toBeCloseTo(2, 10);
        expect(j.flight).toBeGreaterThan(j.breakup);
        expect(j.landing.y).toBeCloseTo(COURT_WATER, 10);
        expect(j.landing.x).toBeGreaterThan(COURT_POOL.minX + .42);
        expect(j.landing.x).toBeLessThan(COURT_POOL.maxX - .42);
        expect(j.landing.z).toBeGreaterThan(COURT_POOL.minZ + .42);
        expect(j.landing.z).toBeLessThan(COURT_POOL.maxZ - .42);
        for (const t of [0, j.breakup, v.y / GRAVITY, j.flight]) {
          const speed = velocityAt(j, t).length();
          const head = pointAt(j, t).y + speed * speed / (2 * GRAVITY);
          expect(head).toBeCloseTo(j.source.y + j.speed ** 2 / (2 * GRAVITY), 10);
          expect(Math.PI * radiusAt(j, t) ** 2 * speed).toBeCloseTo(j.discharge, 12);
        }
      }
    }
  });

  it('uses the discharge once across irregular packets, then rebounds from the actual impact', () => {
    const q = new Vector3();
    for (const jet of jets) {
      let volume = 0, last = -Infinity, error = 0;
      for (let i = -500; i < 500; i++) {
        const parcel = packet(jet, i);
        if (parcel.time <= last) throw new Error('Out of order water emission');
        last = parcel.time;
        volume += 4 * Math.PI * parcel.radius ** 3 / 3;
        const hit = parcelAt(jet, parcel, jet.flight);
        error = Math.max(error, Math.abs(hit.y - COURT_WATER), hit.distanceTo(rebound(jet, parcel, 0, q)));
        if (hit.distanceTo(jet.landing) > .035) throw new Error('Spray missed the impact');
      }
      expect(volume).toBeCloseTo((released(jet, 500) - released(jet, -500)) * jet.discharge, 12);
      expect(error).toBeLessThan(1e-12);
      const parcel = packet(jet, 0);
      expect(rebound(jet, parcel, .01, q).y).toBeGreaterThan(COURT_WATER);
      expect(rebound(jet, parcel, .3, q).y).toBeLessThan(COURT_WATER);
    }
  });

  it('divides a neck into a large drop and a satellite without creating mass or synchronising the streams', () => {
    const runs: number[][] = [];
    for (const seed of [700, 907, 5811, 20623]) {
      const trace: number[] = [];
      let sum = 0, firstSmaller = 0, total = 0, worst = 0;
      for (const jet of makeJets(1, seed)) {
        for (let k = -512; k < 512; k += 2) {
          const a = packet(jet, k), b = packet(jet, k + 1);
          const input = jet.discharge * (released(jet, k + 2) - released(jet, k));
          const actual = (4 * Math.PI / 3) * (a.radius ** 3 + b.radius ** 3);
          worst = Math.max(worst, Math.abs(actual / input - 1));
          const fraction = Math.min(a.radius, b.radius) ** 3 / (a.radius ** 3 + b.radius ** 3);
          if (fraction < .00799 || fraction > .40601) throw new Error('Satellite volume outside the split');
          if (a.radius < b.radius) firstSmaller++;
          sum += fraction;
          total++;
          if (k === 0) trace.push(fraction);
        }
      }
      // The squared uniform variate has mean 1/3. Allow .01 about the
      // analytic ratio and four percentage points on the order of release.
      expect(Math.abs(sum / total - (.008 + .398 / 3))).toBeLessThan(.01);
      expect(Math.abs(firstSmaller / total - .5)).toBeLessThan(.04);
      expect(worst).toBeLessThan(1e-12);
      expect(new Set(trace).size).toBe(7);
      runs.push(trace);
    }
    expect(new Set(runs.map(v => v.join(','))).size).toBe(runs.length);
  });

  it('quarter pressure halves discharge and quarters the rise at the same outlets', () => {
    const slow = makeJets(.25);
    for (const [i, jet] of jets.entries()) {
      const half = slow[i];
      if (!half) throw new Error('Lost outlet');
      expect(half.source).toEqual(jet.source);
      expect(half.discharge).toBeCloseTo(.5 * jet.discharge, 11);
      const rise = pointAt(half, half.velocity.y / GRAVITY).y - half.source.y;
      expect(rise).toBeCloseTo(.25 * jet.velocity.y ** 2 / (2 * GRAVITY), 10);
    }
    expect(makeJets(0)).toEqual([]);
    expect(() => makeJets(-.01)).toThrow(RangeError);
    expect(() => makeJets(NaN)).toThrow(RangeError);
    expect(() => makeJets(1.26)).toThrow(RangeError);
    expect(makeJets()).toEqual(jets);
    expect(makeJets(1, 701).map(j => j.breakup)).not.toEqual(jets.map(j => j.breakup));
  });
});
