/**
 * The far forms with the vertices left out that no one misses (./thin.ts), on the smallest marble and the smallest bronze. What is left are given vertices, with
 * their own colour and finish and in the given order, and as closed as they were; the marble's face keeps more of them than the rest; polished metal keeps more than
 * marble would. How far a shape may move is held by ../../lib/thin.test.ts, that a form keeps its box and closes by ./form.test.ts.
 */
import { describe, expect, it } from 'vitest';

import { diskos } from './diskos.js';
import { CARVINGS } from './form.js';
import { goddess } from './goddess.js';
import type { Sculpture } from './installation.js';
import { limitsOf, thinned } from './thin.js';

const [MARBLE, BRONZE] = [248268, 247967] as const;
const reach = (id: number): number => CARVINGS[id]?.reach ?? 0;

/** Each vertex as one word: its place, normal, colour and finish. */
const words = ({ mesh, colour, finish }: Sculpture): string[] => Array.from({ length: mesh.position.length / 3 }, (_, v) => {
  const three = [mesh.position, mesh.normal, colour].map((list) => [...list.slice(3 * v, 3 * v + 3)].join());
  return [...three, finish[2 * v], finish[2 * v + 1]].join('|');
});

/** The sides of triangles, by the places they join, that no other triangle runs along the other way. */
function open({ mesh: { position, index } }: Sculpture): number {
  const place = (v: number): string => position.slice(3 * v, 3 * v + 3).join();
  const sides = new Map<string, number>();
  for (let c = 0; c < index.length; c++) {
    const [a, b] = [place(index[c] ?? 0), place(index[c % 3 === 2 ? c - 2 : c + 1] ?? 0)];
    const [side, way] = a < b ? [`${a}|${b}`, 1] : [`${b}|${a}`, -1];
    sides.set(side, (sides.get(side) ?? 0) + way);
  }
  return [...sides.values()].filter((n) => n !== 0).length;
}

describe('thinned', () => {
  it.each([['a marble', MARBLE, goddess], ['a bronze', BRONZE, diskos]] as const)('keeps given vertices of %s, in their order, and opens nothing', (_name, id, build) => {
    const whole = build(false), left = thinned(whole, limitsOf(id, reach(id)), id);
    expect(left.mesh.index.length).toBeLessThan(0.8 * whole.mesh.index.length);
    expect(Math.max(...left.mesh.index)).toBe(left.mesh.position.length / 3 - 1);
    const given = words(whole);
    let from = -1;
    for (const word of words(left)) {
      from = given.indexOf(word, from + 1);
      expect(from).toBeGreaterThanOrEqual(0);
    }
    expect(open(left)).toBe(open(whole));
  });

  it('keeps more of the face than of the rest', () => {
    const whole = goddess(false);
    const share = (id: number): number => {
      const { mesh: { position } } = thinned(whole, limitsOf(MARBLE, reach(MARBLE)), id);
      let near = 0;
      for (let v = 0; v < position.length; v += 3) if (Math.hypot(position[v] ?? 0, (position[v + 1] ?? 0) - 0.41, (position[v + 2] ?? 0) - 0.135) < 0.135) near += 1;
      return near;
    };
    // The same head without its number has no face to spare.
    expect(share(MARBLE)).toBeGreaterThan(1.2 * share(0));
  });

  it('keeps more of polished metal', () => {
    const whole = diskos(false), { move, tint, size, under } = limitsOf(BRONZE, reach(BRONZE));
    const asMarble = thinned(whole, { ...limitsOf(MARBLE, reach(BRONZE)), move, tint, size, under }, BRONZE);
    expect(thinned(whole, limitsOf(BRONZE, reach(BRONZE)), BRONZE).mesh.index.length).toBeGreaterThan(1.1 * asMarble.mesh.index.length);
  });
});
