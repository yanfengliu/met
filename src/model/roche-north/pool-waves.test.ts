import { describe, expect, it } from 'vitest';

import { makeJets, POOL_START } from './fountain-flow.js';
import { BASIN, PoolWaves, RIPPLE_HZ } from './pool-waves.js';

const stats = (pool: PoolWaves) => {
  let sum = 0, energy = 0, peak = 0;
  for (const h of pool.heights) {
    sum += h;
    energy += h * h;
    peak = Math.max(peak, Math.abs(h));
  }
  return { mean: sum / pool.heights.length, energy, peak };
};

describe('the surface in the sculpture pool', () => {
  it('rests without discharge and holds the mean level across a change of pressure', () => {
    const dry = new PoolWaves(makeJets(0));
    expect(stats(dry)).toEqual({ mean: 0, energy: 0, peak: 0 });
    for (const gain of [.25, 1, 1.25]) {
      const pool = new PoolWaves(makeJets(gain));
      const { peak, mean, energy } = stats(pool);
      expect(Math.abs(mean)).toBeLessThan(1e-7);
      expect(peak).toBeGreaterThan(.001);
      expect(peak).toBeLessThan(.04);
      expect(energy).toBeGreaterThan(.0001);
      // An impact produces a front away from the source, including in
      // the four directions along the major axes of the pool.
      const { cells, x0, z0, width, length, rows } = BASIN;
      for (const jet of pool.jets) {
        const i = Math.floor((jet.landing.x - x0) * cells / width);
        const j = Math.floor((jet.landing.z - z0) * rows / length);
        const s = [-1, 1, -cells, cells].flatMap(d =>
          Array.from({ length: 8 }, (_, k) => Math.abs(pool.heights[i + cells * j + d * (k + 4)] ?? 0)));
        expect(Math.max(...s)).toBeGreaterThan(.00004);
      }
    }
  });

  it('runs the same 120 Hz updates at 30, 60 and 144 Hz and recovers from a rejected step', () => {
    const pool = new PoolWaves(makeJets());
    const initial = pool.pack().slice();
    const run = (rate: number) => {
      pool.reset();
      expect(pool.time).toBe(POOL_START);
      expect(pool.pack().every((v, k) => v === initial[k])).toBe(true);
      for (let i = 0; i < rate / 2; i++) pool.step(1 / rate);
      expect(pool.time).toBe(POOL_START + .5);
      return pool.heights.slice();
    };
    const slow = run(30);
    for (const rate of [60, 144]) {
      const h = run(rate);
      expect(h.every((v, k) => v === slow[k])).toBe(true);
    }
    expect(pool.pack().some((v, k) => v !== initial[k])).toBe(true);
    expect(() => pool.step(Infinity)).toThrow(RangeError);
    expect(pool.step(0)).toBe(false);
    expect(pool.heights.every((v, k) => v === slow[k])).toBe(true);
    expect(pool.step(1 / RIPPLE_HZ)).toBe(true);
    expect(pool.time).toBeCloseTo(POOL_START + .5 + 1 / RIPPLE_HZ, 10);
  });
});
