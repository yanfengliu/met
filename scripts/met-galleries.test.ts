/**
 * The galleries' objects, the rules (scripts/met-galleries-rules.ts) on fixtures: the CSV reader on quotes, doubled quotes, line breaks inside quotes
 * and chunks split anywhere; the columns; a row as a candidate; the ranking; the shards under their size; and the generated text.
 * Bound: the real CSV and the API are not read here; a run by hand reads them (docs/research/galleries.md, Objects).
 */
import { describe, expect, it } from 'vitest';

import type { PlaceholderEntry } from '../src/model/collection/types.js';
import { candidateOf, columnsOf, CsvRows, largestOf, rank, rankedByGallery, renderIndex, renderShard, SHARD_CHARS, shardsOf, CANDIDATES } from './met-galleries-rules.js';
import type { Candidate } from './met-galleries-rules.js';

const CSV = '\uFEFFObject ID,Gallery Number,Is Highlight,Is Timeline Work,Is Public Domain,Dimensions\r\n1,304,False,False,True,"H. 10 cm (3 in.)"\r\n2,304,True,False,False,"Overall: 120 x 45 cm\nframed: 130 cm"\r\n3,,False,False,False,"a ""quoted"" note, with a comma"\r\n4,521,False,True,True,\r\n';

describe('the CSV reader', () => {
  it('reads quoted fields, doubled quotes and line breaks inside quotes, however the text is cut into chunks', () => {
    const whole = new CsvRows();
    const rows = [...whole.push(CSV), ...whole.end()];
    expect(rows).toHaveLength(5);
    expect(rows[2]?.[5]).toBe('Overall: 120 x 45 cm\nframed: 130 cm');
    expect(rows[3]?.[5]).toBe('a "quoted" note, with a comma');
    expect(rows[4]).toEqual(['4', '521', 'False', 'True', 'True', '']);
    for (const size of [1, 2, 3, 7, 13]) {
      const parser = new CsvRows();
      const got: string[][] = [];
      for (let i = 0; i < CSV.length; i += size) got.push(...parser.push(CSV.slice(i, i + size)));
      got.push(...parser.end());
      expect(got, `chunks of ${String(size)}`).toEqual(rows);
    }
  });

  it('keeps a last row without a line break', () => {
    const parser = new CsvRows();
    expect([...parser.push('a,b\nc,"d"'), ...parser.end()]).toEqual([['a', 'b'], ['c', 'd']]);
  });
});

describe('the candidates', () => {
  const parser = new CsvRows();
  const rows = [...parser.push(CSV), ...parser.end()];
  const col = columnsOf(rows[0] ?? []);

  it('finds the columns by name, past a byte-order mark, and names those it lacks', () => {
    expect(typeof col).toBe('object');
    expect(columnsOf(['Object ID', 'Title'])).toMatch(/lacks the columns Gallery Number, Is Highlight/);
  });

  it('takes a row whose gallery is asked for, its flags and its largest dimension', () => {
    if (typeof col === 'string') throw new Error(col);
    const galleries = new Set(['304']);
    expect(rows.slice(1).map((r) => candidateOf(r, col, galleries))).toEqual([
      { id: 1, gallery: '304', highlight: false, timeline: false, publicDomain: true, largest: 0.1 },
      { id: 2, gallery: '304', highlight: true, timeline: false, publicDomain: false, largest: 1.3 },
      null,
      null,
    ]);
    expect(largestOf('no size given')).toBe(0);
  });

  it('ranks highlights, then timeline works, then public domain, then the largest, then the lowest ID', () => {
    const c = (id: number, over: Partial<Candidate>): Candidate => ({ id, gallery: '1', highlight: false, timeline: false, publicDomain: false, largest: 0, ...over });
    const list = [c(9, {}), c(8, { largest: 2 }), c(7, { publicDomain: true }), c(6, { timeline: true }), c(5, { highlight: true }), c(4, { largest: 2 })];
    expect([...list].sort(rank).map((x) => x.id)).toEqual([5, 6, 7, 4, 8, 9]);
    const many = Array.from({ length: CANDIDATES + 5 }, (_, i) => c(i + 1, {}));
    expect(rankedByGallery(many).get('1')).toHaveLength(CANDIDATES);
  });
});

describe('the generated files', () => {
  const entry = (id: number, pad: number): PlaceholderEntry => ({ id, title: 'x'.repeat(pad) }) as unknown as PlaceholderEntry;
  const source = { csv: 'csv', csvFetched: '2026-12-10', csvSha256: 'ab'.repeat(32), api: 'api/', generated: '2026-12-10', sampler: 's' };

  it('splits the entries into shards each under the size, keeping their order', () => {
    const entries = Array.from({ length: 40 }, (_, i) => entry(i, 50_000));
    const shards = shardsOf(entries);
    expect(shards.length).toBeGreaterThan(1);
    expect(shards.flat().map((e) => e.id)).toEqual(entries.map((e) => e.id));
    for (const [k, s] of shards.entries()) {
      const text = renderShard(k, s, source);
      expect(text.length).toBeLessThan(SHARD_CHARS + 10_000);
      expect(text.split('\n').length).toBeLessThan(500);
    }
  });

  it('writes an index that spreads every shard in order', () => {
    expect(renderIndex(3, source)).toContain('export const GALLERY_OBJECTS: readonly PlaceholderEntry[] = [...GALLERY_OBJECTS_0, ...GALLERY_OBJECTS_1, ...GALLERY_OBJECTS_2];');
  });

  it('keeps a shard of small entries under 500 lines, one entry a line at worst', () => {
    const entries = Array.from({ length: 2000 }, (_, i) => entry(i, 1990));
    for (const [k, s] of shardsOf(entries).entries()) expect(renderShard(k, s, source).split('\n').length, `shard ${String(k)}`).toBeLessThan(500);
  });
});
