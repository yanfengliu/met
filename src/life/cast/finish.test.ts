import { expect, it } from 'vitest';
import { SLOT } from '../draw/slots.js';
import { company } from './company.js';
import { LOOK, writeLook } from './guise.js';

it('varies the fine skin relief with the face, independently of colour and clothing', () => {
  const g = company().members[0]?.guise;
  if (!g) throw new Error('Empty cast');
  const values = (face: 'elder' | 'even' | 'child', skin = g.skin): number[] => {
    const row = new Float32Array(4 * LOOK);
    writeLook({ ...g, face, skin }, row, 0);
    return Array.from(row.slice(8 * SLOT.skin, 8 * SLOT.skin + 8));
  };
  for (const shade of ['pale', 'dark'] as const) {
    const elder = values('elder', shade), child = values('child', shade), plain = values('even', shade);
    expect(elder[3]).toBeGreaterThan(plain[3] ?? NaN);
    expect(child[3]).toBeLessThan(plain[3] ?? NaN);
    expect(elder[3]).toBe(values('elder')[3]);
    expect(child[3]).toBe(values('child')[3]);
    for (const row of [child, elder]) {
      expect(row.slice(0, 3)).toEqual(plain.slice(0, 3));
      expect(row.slice(4)).toEqual(plain.slice(4));
    }
  }
});
