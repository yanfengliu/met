/** Walking around one obstruction should not need a sight line from every reached corner to every remote column. */
import { expect, it, vi } from 'vitest';

import { Routes } from './routes.js';

it('walks the same shortest detour in either direction with or without a distant colonnade', () => {
  const box = { x0: -1, x1: 1, z0: -1, z1: 1 };
  const columns = Array.from({ length: 30 }, (_, i) => ({ x: 15 + i % 6 * 3, z: 6 + Math.floor(i / 6) * 3, r: .5 }));
  const walk = (distant: boolean): number => {
    const paths = new Routes(distant ? [box, ...columns] : [box], () => true);
    const clear = vi.spyOn(paths, 'clear');
    const left = { x: -1.46, z: -1.46 }, right = { x: 1.46, z: -1.46 };
    for (let repeat = 0; repeat < 2; repeat++) {
      expect(paths.find(-4, 0, 4, 0)).toEqual([left, right, { x: 4, z: 0 }]);
      expect(paths.find(4, 0, -4, 0)).toEqual([right, left, { x: -4, z: 0 }]);
    }
    const calls = clear.mock.calls.length;
    expect(paths.find(-4, 2, 4, 2)).toEqual([{ x: 4, z: 2 }]);
    expect(paths.find(1.1, 0, -4, 0)).toEqual([right, left, { x: -4, z: 0 }]);
    return calls;
  };
  expect(walk(true)).toBe(walk(false));
});
