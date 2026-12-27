/** The making of the visitors' parts: the work is shared out whole, comes back in order, and is the same every time. */
import { describe, expect, it } from 'vitest';
import { SHEET_H, SHEET_W } from '../draw/atlas.js';
import { company } from './company.js';
import { jobsFor, shares, stockOf } from './factory.js';
import type { Goods } from './factory.js';
import { HATS } from '../wear/hats.js';
import { sheetOf } from './names.js';
import { makeParts } from './parts.js';

const names = [...new Set(company().members.flatMap((m) => m.guise.parts))];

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

  it('leaves no place on a mesh without a way to face', () => {
    // A cap's visor once ended in two points that had none, and they came out black.
    for (const name of [...HATS.map((h) => `hat.${h}.soft`), 'glasses.round.fine', 'shoes.boot.man', 'arms.woman.round.0.46', 'held.map.man'])
      for (const mesh of makeParts([name], () => 0).get(name)?.meshes ?? []) {
        const short = [...new Set(mesh.index)].filter((v) => Math.hypot(...[0, 1, 2].map((k) => (mesh.normal[v * 4 + k] ?? 0) / 32767)) < 0.9);
        expect(short, name).toEqual([]);
      }
  });
});
