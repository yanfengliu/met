/**
 * Building detailed forms off the page's thread (src/viewer/detail-builds.ts, src/viewer/detail-worker.ts; docs/design/spec.md, Page: Detail layer):
 * - the pool starts no worker until a form is asked for, then at most POOL_SIZE, each with one job at a time, taken from the head of the latest queue,
 *   so a queue given again puts its most wanted form next; a form being built is not sent again;
 * - a form comes back, through the worker's own path, as the same bytes the page's thread builds, and a builder's failure as its message;
 * - a form is busy from the worker taking it until `take` hands its answer over, built or failed, so the layer's facts never count a form that has
 *   come and is not yet taken as neither building nor kept: detail.spec read 22973's mid form so, in that gap, in the verify of 2026-12-19;
 * - a worker that fails to start breaks the pool: the forms it was building, those queued and those asked later fail with its message, and its
 *   workers end;
 * - the patterned kinds' tile, asked once, goes to the first free worker ahead of every form, a worker of its own when the pool has room, and comes
 *   back by `takeTile` once, its bytes handed over; `busy` counts no tile; a broken pool fails it, drawing or asked later;
 * - the worker's own module answers a job by the page's registry, and the tile's job by its tile, handing the buffers over, and imports no three.js,
 *   nothing that does and no other package, read from its source and every module it imports.
 * Red proofs: docs/learning/gate-proofs.md, under this file's name.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildForm, digest, formKey } from '../build/forms.js';
import type { FormJob, FormRegistry, FormReply, TileJob, TileReply } from '../build/forms.js';
import { TEST_FORMS, vesselRecord } from '../build/forms-testing.js';
import type { FormRecord } from '../build/types.js';
import { POOL_SIZE } from './detail-builds.js';
import type { FormAnswer, FormAsk } from './detail-builds.js';
import { localPool, TEST_TILE } from './detail-testing.js';

vi.mock('../build/form-kinds.js', async () => ({ FORMS: (await import('../build/forms-testing.js')).TEST_FORMS, PATTERN_TILE: () => Uint8Array.from([7, 8, 9]) }));

const ask = (record: FormRecord): FormAsk => ({ key: formKey(record), record });
const keysOf = (answers: readonly FormAnswer[]): string[] => answers.map((a) => a.key);
/** Each job's record's seed, or 'tile' for the tile's. */
const seeds = (jobs: readonly (FormJob | TileJob)[]): unknown[] => jobs.map((job) => ('tile' in job ? 'tile' : job.record['seed']));

describe('the form pool', () => {
  it('starts no worker until a form is asked for, then at most two, each with one job, from the head of the latest queue', () => {
    expect(POOL_SIZE).toBe(2);
    const { pool, workers } = localPool(TEST_FORMS);
    pool.ask([]);
    expect([pool.started, pool.busy]).toEqual([0, 0]);
    const [a, b, c, d] = [1, 2, 3, 4].map((seed) => ask(vesselRecord(seed)));
    if (a === undefined || b === undefined || c === undefined || d === undefined) throw new Error('Four asks.');
    pool.ask([a, b, c, d]);
    expect([pool.started, pool.busy]).toEqual([2, 2]);
    expect(workers.map((w) => seeds(w.inbox))).toEqual([[1], [2]]);
    // Asked again with the most wanted first, and a form being built among them: it is not sent twice.
    pool.ask([d, a, c]);
    expect(workers.map((w) => seeds(w.inbox))).toEqual([[1], [2]]);
    workers[1]?.flush();
    expect(workers.map((w) => seeds(w.inbox))).toEqual([[1], [4]]);
    expect(keysOf(pool.take())).toEqual([b.key]);
    workers[0]?.flush();
    expect(workers.map((w) => seeds(w.inbox))).toEqual([[3], [4]]);
    expect(pool.take().map((answer) => [answer.key, 'form' in answer])).toEqual([[a.key, true]]);
    expect(pool.started).toBe(2);
    expect(pool.take()).toEqual([]);
  });

  it('hands back through the worker’s path the very bytes the page’s thread builds, and a builder’s failure as its message', () => {
    const failing: FormRegistry = { ...TEST_FORMS, broken: () => { throw new Error('the profile does not close'); } };
    const { pool, flush } = localPool(failing);
    const records = [vesselRecord(5), { kind: 'broken' }, vesselRecord(6, 1, 2, 40), { kind: 'urn' }];
    pool.ask(records.map(ask));
    expect(flush()).toBe(4);
    const answers = new Map(pool.take().map((answer) => [answer.key, answer]));
    for (const record of [vesselRecord(5), vesselRecord(6, 1, 2, 40)]) {
      const answer = answers.get(formKey(record));
      expect(answer !== undefined && 'form' in answer ? digest(answer.form) : 'none').toBe(digest(buildForm(record, TEST_FORMS)));
    }
    expect(answers.get(formKey({ kind: 'broken' }))).toEqual({ key: formKey({ kind: 'broken' }), error: 'the profile does not close' });
    expect(answers.get(formKey({ kind: 'urn' }))).toMatchObject({ error: expect.stringMatching(/No builder of detailed forms is registered for kind "urn"/) as unknown });
    expect(pool.busy).toBe(0);
  });

  it('counts a form busy until `take` hands its answer over, built or failed, so none that has come is counted neither building nor taken', () => {
    const failing: FormRegistry = { ...TEST_FORMS, broken: () => { throw new Error('the profile does not close'); } };
    const { pool, workers } = localPool(failing);
    const [a, b, c] = [ask(vesselRecord(1)), ask({ kind: 'broken' }), ask(vesselRecord(2))];
    pool.ask([a, b, c]);
    expect(pool.busy, 'two workers building, one form queued').toBe(2);
    expect(pool.active).toEqual([a.key, b.key]);
    // The first worker answers and takes the queued form: three forms busy, one of them come and not yet taken.
    workers[0]?.flush();
    expect(pool.busy, 'one form come and two building').toBe(3);
    expect([...pool.active].sort()).toEqual([a.key, b.key, c.key].sort());
    expect(keysOf(pool.take())).toEqual([a.key]);
    expect(pool.busy, 'two building').toBe(2);
    expect([...pool.active].sort()).toEqual([b.key, c.key].sort());
    workers[1]?.flush();
    workers[0]?.flush();
    expect(pool.busy, 'a failure and a form come, neither taken').toBe(2);
    expect(pool.take().map((answer) => [answer.key, 'form' in answer])).toEqual([[b.key, false], [c.key, true]]);
    expect(pool.busy).toBe(0);
  });

  it('fails every form being built, queued or asked later when a worker does not start, and ends its workers', () => {
    const { pool, workers } = localPool(TEST_FORMS);
    pool.ask([1, 2, 3].map((seed) => ask(vesselRecord(seed))));
    workers[0]?.fail();
    const failed = pool.take();
    expect(failed.map((a) => ['error' in a ? a.error : 'built', a.key])).toEqual([1, 2, 3].map((seed) => ["The detail layer's form worker failed: it did not start", formKey(vesselRecord(seed))]));
    expect(workers.map((w) => w.terminated)).toEqual([true, true]);
    pool.ask([ask(vesselRecord(9))]);
    expect(pool.take()).toEqual([{ key: formKey(vesselRecord(9)), error: "The detail layer's form worker failed: it did not start" }]);
    expect([pool.started, pool.busy]).toEqual([2, 0]);
    pool.askTile();
    expect(pool.takeTile()).toEqual({ error: "The detail layer's form worker failed: it did not start" });
  });

  it('sends the tile ahead of every form, once, on a worker of its own when it has room, and hands its bytes back once, counting it no form', () => {
    const { pool, workers } = localPool(TEST_FORMS);
    const [a, b, c] = [1, 2, 3].map((seed) => ask(vesselRecord(seed)));
    if (a === undefined || b === undefined || c === undefined) throw new Error('Three asks.');
    // Asked first, as the layer asks when the page starts: a worker starts for it alone, and a second ask sends nothing more.
    pool.askTile();
    pool.askTile();
    expect([pool.started, pool.busy, workers.map((w) => seeds(w.inbox))]).toEqual([1, 0, [['tile']]]);
    expect(pool.active).toEqual([]);
    pool.ask([a, b, c]);
    expect([pool.started, pool.busy, workers.map((w) => seeds(w.inbox))]).toEqual([2, 1, [['tile'], [1]]]);
    expect(pool.takeTile()).toBeNull();
    workers[0]?.flush();
    const answer = pool.takeTile();
    expect(answer !== null && 'tile' in answer ? Array.from(answer.tile) : answer).toEqual(Array.from(TEST_TILE()));
    expect([pool.takeTile(), workers.map((w) => seeds(w.inbox))]).toEqual([null, [[2], [1]]]);
    // Asked while every worker builds a form, it is the next job a worker takes, ahead of the forms queued.
    const late = localPool(TEST_FORMS);
    late.pool.ask([a, b, c]);
    late.pool.askTile();
    late.workers[1]?.flush();
    expect(late.workers.map((w) => seeds(w.inbox))).toEqual([[1], ['tile']]);
    // A pool that breaks while the tile is drawn fails it.
    const broken = localPool(TEST_FORMS);
    broken.pool.askTile();
    broken.workers[0]?.fail('it ran out of memory');
    expect(broken.pool.takeTile()).toEqual({ error: "The detail layer's form worker failed: it ran out of memory" });
  });
});

describe('the form worker', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('answers a job by the page’s registry, and the tile’s job by its tile, and hands the buffers over', async () => {
    const sent: { reply: FormReply | TileReply; transfer: Transferable[] }[] = [];
    const scope: { onmessage: ((event: { data: FormJob | TileJob }) => void) | null; postMessage: (reply: FormReply | TileReply, transfer: Transferable[]) => void } = {
      onmessage: null,
      postMessage: (reply, transfer) => sent.push({ reply, transfer }),
    };
    vi.stubGlobal('self', scope);
    await import('./detail-worker.js');
    scope.onmessage?.({ data: { job: 3, record: vesselRecord(7) } });
    scope.onmessage?.({ data: { job: 4, record: { kind: 'urn' } } });
    scope.onmessage?.({ data: { job: 5, tile: true } });
    const [built, failed, tile] = sent;
    expect(built !== undefined && 'form' in built.reply ? [built.reply.job, digest(built.reply.form), built.transfer.length] : 'none').toEqual([3, digest(buildForm(vesselRecord(7), TEST_FORMS)), 5]);
    expect(failed?.transfer).toEqual([]);
    expect(failed?.reply).toMatchObject({ job: 4, error: expect.stringMatching(/kind "urn"/) as unknown });
    if (tile === undefined || !('tile' in tile.reply)) throw new Error('The worker did not answer the tile’s job with a tile.');
    expect([tile.reply.job, Array.from(tile.reply.tile), tile.transfer.length]).toEqual([5, [7, 8, 9], 1]);
    expect(tile.transfer[0]).toBe(tile.reply.tile.buffer);
  });

  it('imports no three.js, nothing that does and no other package', () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const seen = new Set<string>();
    const packages: string[] = [];
    const visit = (file: string): void => {
      if (seen.has(file)) return;
      seen.add(file);
      const source = readFileSync(file, 'utf8');
      // Every import but a type's, which the build erases.
      for (const match of source.matchAll(/^import\s+(?!type\b)(?:[^'";]*?\sfrom\s+)?'([^']+)';/gm)) {
        const specifier = match[1] ?? '';
        if (specifier.startsWith('.')) visit(resolve(dirname(file), specifier.replace(/\.js$/, '.ts')));
        else packages.push(`${specifier} (${file})`);
      }
    };
    visit(resolve(here, 'detail-worker.ts'));
    // The modules it was read through, so the reading is known to have followed the imports; a kind's builder adds its own.
    expect([...seen].map((file) => file.slice(resolve(here, '..').length + 1).replaceAll('\\', '/'))).toEqual(expect.arrayContaining(['build/form-kinds.ts', 'build/forms.ts', 'viewer/detail-worker.ts']));
    expect(packages).toEqual([]);
  });
});
