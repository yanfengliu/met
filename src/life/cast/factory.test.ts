/** The making of the visitors' parts: the work is shared out whole, comes back in order, and is the same every time. */
import { describe, expect, it, vi } from 'vitest';
import { SHEET_H, SHEET_W } from '../draw/atlas.js';
import type { Mesh } from '../draw/mesh.js';
import { company } from './company.js';
import { jobsFor, make, shares, stockOf } from './factory.js';
import type { Goods, Job } from './factory.js';
import { HATS } from '../wear/hats.js';
import { sheetOf } from './names.js';
import { makeParts } from './parts.js';

const names = [...new Set(company().members.flatMap((m) => m.guise.parts))];

describe('visitor workers', () => {
  it('finishes an empty order without starting a worker', async () => {
    await expect(make([], 2)).resolves.toEqual({ names: [], meshes: [], pictures: [] });
  });

  it.each([
    { outcome: 'create', reason: 'create failed' },
    { outcome: 'send', reason: 'send failed' },
    { outcome: 'error', reason: 'building failed' },
    { outcome: 'decode', reason: 'decode' },
    { outcome: 'missing', reason: 'was not made' },
    { outcome: 'success', reason: null },
  ])('releases every started worker exactly once on $outcome', async ({ outcome, reason }) => {
    const workers: Hand[] = [], parts = ['held.map.man', 'held.phone.man'];
    class Hand {
      readonly terminate = vi.fn();
      onerror?: (event: { message: string }) => void;
      onmessageerror?: () => void;
      onmessage?: (event: { data: Goods }) => void;
      constructor() {
        if (workers.length === 1 && outcome === 'create') throw new Error('create failed');
        workers.push(this);
      }
      postMessage(job: Job): void {
        if (workers.length === 2 && outcome === 'send') throw new Error('send failed');
        queueMicrotask(() => {
          if (this === workers[1] && outcome === 'error') this.onerror?.({ message: 'building failed' });
          else if (this === workers[1] && outcome === 'decode') this.onmessageerror?.();
          else this.onmessage?.({ data: outcome === 'missing' ? [] : job.names.map((name) => ({ name, meshes: [] })) });
        });
      }
    }
    vi.stubGlobal('Worker', Hand);
    try {
      const made = make(parts, 2);
      if (reason === null) await expect(made).resolves.toEqual({ names: parts, meshes: [], pictures: [] });
      else await expect(made).rejects.toThrow(reason);
      expect(workers).toHaveLength(outcome === 'create' ? 1 : 2);
      for (const worker of workers) expect(worker.terminate).toHaveBeenCalledOnce();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('the work of making the parts', () => {
  it('is shared out whole, about evenly, over any number of hands', () => {
    const { jobs } = jobsFor(names);
    for (const hands of [1, 2, 6, 200]) {
      const lots = shares(jobs, hands);
      expect(lots.length).toBe(Math.min(hands, jobs.length));
      expect(lots.every((l) => l.length > 0)).toBe(true);
      expect(lots.flat().sort((a, b) => jobs.indexOf(a) - jobs.indexOf(b))).toEqual(jobs);
    }
  });

  it('comes back in the order of the names, whoever is done first, and misses nothing in silence', () => {
    const { jobs, sheets } = jobsFor(names), byte = (n: number): Uint8Array<ArrayBuffer> => new Uint8Array(1).fill(n);
    const goods = jobs.map(({ names: list, layers }): Goods => list.map((name) => {
      const sheet = sheetOf(name), mesh = { made: name } as never;
      return { name, meshes: [mesh, mesh, mesh], ...(sheet === undefined ? {} : { sheet: { facing: byte(layers[sheet] ?? 255), tint: byte(layers[sheet] ?? 255) } }) };
    })).reverse(), stock = stockOf(names, sheets, goods);
    expect(stock.meshes.filter((_, i) => i % 3 === 0)).toEqual(names.map((made) => ({ made })));
    expect(stock.pictures.map((p) => p.facing[0])).toEqual(sheets.map((_, i) => i));
    expect(() => stockOf(names, sheets, goods.slice(1))).toThrow(/was not made/);
  });

  it('gives the same bytes every time', () => {
    for (const list of [['shoes.sneaker.man', 'shoes.sneaker.woman'], ['head.fine'], ['hair.bob']]) {
      const [a, b] = [0, 1].map(() => makeParts(list, () => 3));
      expect(a?.size).toBe(list.length);
      expect(b?.size).toBe(list.length);
      // Whole buffers at once: an expectation that walks half a million numbers one by one takes longer than making them.
      const bytes = (from: typeof a, name: string): Buffer[] => {
        const part = from?.get(name), lists: ArrayBufferView[] = [...(part?.meshes ?? []).flatMap((m) => [m.position, m.normal, m.bone, m.weight, m.chart, m.kind, m.index]), ...(part?.sheet === undefined ? [] : [part.sheet.facing, part.sheet.tint])];
        return lists.map((l) => Buffer.from(l.buffer, l.byteOffset, l.byteLength));
      };
      for (const name of list) {
        const [first, again] = [bytes(a, name), bytes(b, name)];
        expect(first.length, name).toBeGreaterThan(20);
        expect(again.length, name).toBe(first.length);
        expect(first.map((l, i) => l.equals(again[i] ?? Buffer.alloc(0))), name).toEqual(first.map(() => true));
      }
      const sheet = a?.get(list[0] ?? '')?.sheet;
      expect(sheet?.facing.length).toBe(SHEET_W * SHEET_H * 4);
    }
  });

  it('keeps distant heads and glasses within a pixel of the middle mesh on fewer triangles', () => {
    // Broadest head, shortest face and all three kinds of glasses.
    for (const name of ['head.broad', 'head.child', 'glasses.clear.even', 'glasses.dark.bearded', 'glasses.round.fine']) {
      const meshes = makeParts([name], () => 0).get(name)?.meshes;
      const next = meshes?.[1], far = meshes?.[2], head = name.startsWith('head.');
      if (!next || !far) throw Error('Missing mesh for ' + name);
      expect(far.index.length / 3, name).toBeLessThanOrEqual(head ? 320 : name.startsWith('glasses.dark.') ? 224 : 160);

      // Leave the neck below the jaw out of the outline. Sample 32 directions at each
      // of three elevations and once from overhead.
      const top = Math.max(...Array.from(next.index, (i) => next.position[i * 3 + 1] ?? NaN));
      const visible = (m: Mesh): number[] => [...new Set(m.index)].filter((i) => !head || (m.position[i * 3 + 1] ?? NaN) >= top - 0.21);
      const outline = (m: Mesh): number[] => {
        const points = visible(m), p = m.position;
        return Array.from({ length: 97 }, (_, j) => {
          const a = j * Math.PI / 16, b = Math.floor(j / 32) * Math.PI / 6;
          const x = Math.cos(a) * Math.cos(b), y = Math.sin(b), z = Math.sin(a) * Math.cos(b);
          let edge = -Infinity;
          for (const i of points) edge = Math.max(edge, x * (p[i * 3] ?? NaN) + y * (p[i * 3 + 1] ?? NaN) + z * (p[i * 3 + 2] ?? NaN));
          return edge;
        });
      };
      // At most 98 * sqrt(1.08) pixels per metre at the usual change to the middle mesh (draw/level.ts).
      const before = outline(next), after = outline(far);
      const change = Math.max(...after.map((v, i) => Math.abs(v - (before[i] ?? NaN))));
      expect(102 * change, name).toBeLessThan(1);
      if (!head) continue;

      // Each retained face point must still sample the same place on the sheet, even at the nose seam.
      const samples = (m: Mesh): string[] => visible(m).filter((i) => m.kind[i * 4 + 3] === 1).map((i) =>
        [...m.position.subarray(i * 3, i * 3 + 3), ...m.chart.subarray(i * 2, i * 2 + 2)].join(','));
      const middle = new Set(samples(next));
      expect(samples(far).filter((p) => !middle.has(p)), name).toEqual([]);
    }
  });

  it('leaves no place on a mesh without a way to face', () => {
    // A cap's visor once ended in two points that had none, and they came out black.
    for (const name of [...HATS.map((h) => `hat.${h}.soft`), 'glasses.round.fine', 'shoes.boot.man', 'arms.woman.round.0.46', 'held.map.man'])
      for (const mesh of makeParts([name], () => 0).get(name)?.meshes ?? []) {
        const short = [...new Set(mesh.index)].filter((v) => Math.hypot(...[0, 1, 2].map((k) => (mesh.normal[v * 4 + k] ?? 0) / 32767)) < 0.9);
        expect(short, name).toEqual([]);
      }
  });
});
