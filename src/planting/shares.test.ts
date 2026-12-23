import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { grow, SHARES } from './grow.js';
import { growApart, SHARE_NAMES } from './shares.js';
import type { Share } from './shares.js';

/** The value with a hash in place of each array of numbers, which are too long to compare one by one. */
const brief = (value: unknown): unknown => JSON.parse(JSON.stringify(value, (_key, v: unknown) =>
  (ArrayBuffer.isView(v) ? `${v.constructor.name} ${createHash('sha1').update(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)).digest('hex')}` : v)));

/** A worker that grows what its name lists, or fails at the share `broken`. */
function bench(broken?: Share): { readonly start: (name: string) => Worker; readonly names: string[]; readonly ended: string[] } {
  const names: string[] = [], ended: string[] = [];
  const start = (name: string): Worker => {
    names.push(name);
    const worker = { onmessage: null as ((event: { data: unknown }) => void) | null, onerror: null as ((event: { message: string }) => void) | null, terminate: () => { ended.push(name); } };
    queueMicrotask(() => {
      for (const share of SHARE_NAMES) {
        if (!name.split(' ').includes(share)) continue;
        if (share === broken) worker.onerror?.({ message: `no ${share}` });
        else worker.onmessage?.({ data: { share, grew: SHARES[share]() } });
      }
    });
    return worker as unknown as Worker;
  };
  return { start, names, ended };
}

describe('growing the planting layer in shares', () => {
  it('gives what the page would grow itself, by three workers or by one, and lets them go', async () => {
    const whole = brief(grow());
    for (const count of [3, 1]) {
      const { start, names, ended } = bench();
      expect(brief(await growApart(count, start))).toEqual(whole);
      expect(names).toHaveLength(count);
      expect(ended).toEqual(names);
    }
  }, 60_000);

  it('says so when a worker fails, and lets all of them go', async () => {
    const { start, names, ended } = bench('park');
    await expect(growApart(3, start)).rejects.toThrow('no park');
    expect(ended).toEqual(names);
  }, 60_000);
});
