import { describe, expect, it } from 'vitest';
import { HIDDEN, Levels, reflectedLevel } from './level.js';

const COST = [38000, 10000, 2500] as const, cost = (_: number, level: number): number => COST[level] ?? 0;
/** Pixels to the metre at a distance, for a picture 900 pixels high that takes in 45 degrees. */
const at = (metres: number): number => 1086 / metres;

describe('how finely people are drawn', () => {
  it('chooses detail by the pixels in the floor reflection without changing who is shown', () => {
    const small = 360 / 900 / 1.12;
    expect(reflectedLevel(0, small * at(2))).toBe(1);
    expect(reflectedLevel(1, small * at(5))).toBe(2);
    expect(reflectedLevel(2, small * at(2))).toBe(2);
    expect(reflectedLevel(HIDDEN, small * at(2))).toBe(HIDDEN);
  });

  it('goes by the size they have in the picture', () => {
    const l = new Levels(5, cost, 350_000);
    expect(l.choose([at(2), at(5), at(9), at(20), 0])).toBe(38000 + 2 * 10000 + 2500);
    expect([...l.level]).toEqual([0, 1, 1, 2, HIDDEN]);
  });

  it('does not flicker for someone who sways about the distance where the mesh changes', () => {
    for (const edge of [3.1, 11]) {
      const l = new Levels(1, cost, 350_000);
      let changes = 0, was = -2;
      for (let i = 0; i < 400; i++) {
        l.choose([at(edge * (1 + 0.03 * Math.sin(i * 0.7)))]);
        if (l.level[0] !== was) changes++;
        was = l.level[0] ?? HIDDEN;
      }
      // The first choice, and one more at most once the sway has crossed the edge.
      expect(changes).toBeLessThanOrEqual(2);
    }
  });

  it('changes at about three and eleven metres on the way out and back', () => {
    const l = new Levels(1, cost, 350_000), seen: string[] = [];
    let was = -2;
    for (const d of [...Array.from({ length: 160 }, (_, i) => 1 + i * 0.1), ...Array.from({ length: 160 }, (_, i) => 17 - i * 0.1)]) {
      l.choose([at(d)]);
      if (l.level[0] !== was) seen.push(`${String(l.level[0])} at ${d.toFixed(1)}`);
      was = l.level[0] ?? HIDDEN;
    }
    // 350 pixels to the metre on the way in, 8 % fewer on the way out.
    expect(seen).toEqual(['0 at 1.0', '1 at 3.4', '2 at 11.6', '1 at 10.6', '0 at 3.1']);
  });

  it('keeps to its budget whoever stands where, and gives the finest meshes to the nearest', () => {
    const l = new Levels(82, cost, 350_000);
    for (let round = 0; round < 50; round++) {
      const size = Array.from({ length: 82 }, (_, i) => at(0.8 + ((i * 7919 + round * 104729) % 1000) / 60)), sum = l.choose(size);
      expect(sum).toBeLessThanOrEqual(350_000);
      expect(sum).toBe(l.level.reduce((n, v) => n + cost(0, v), 0));
      expect(l.level.filter((v) => v === 0).length).toBeLessThanOrEqual(4);
      const nearest = Math.max(...size);
      expect(l.level[size.indexOf(nearest)]).toBe(0);
    }
  });
});
