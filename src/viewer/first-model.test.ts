/**
 * The page's first model (./first-model.ts): the same timeline as the plain build, with every distant carving taken from a worker, from none, and from
 * workers that never begin or that fail; and no step outside `holdsCarving` asking for one. The workers here run the page's worker's own path
 * (./detail-worker.ts) in the same thread, each reply crossing by structured clone with its buffers transferred, as the browser carries it.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SEQUENCE } from '../build/sequence.js';
import { firstDifference, snapshot } from '../build/testing.js';
import { Timeline } from '../build/timeline.js';
import { collectStep } from '../build/kit.js';
import { ON_VIEW } from '../model/collection/on-view.js';
import * as far from '../model/collection/sculpture/far.js';
import { CARVINGS, carving, carvingDetail } from '../model/collection/sculpture/form.js';
import { CARVERS, firstModel, holdsCarving, shares } from './first-model.js';
import type { CarveJob, CarveResult, Carver } from './first-model.js';

const works = ON_VIEW.filter((e) => carvingDetail(e.id, e.size) !== undefined);

/** A worker that answers when `run` is called, as one whose module has loaded; `mode` says how far it gets. */
class LocalCarver implements Carver {
  onmessage: ((event: { readonly data: CarveResult }) => void) | null = null;
  onerror: ((event: { readonly message?: string }) => void) | null = null;
  ended = false;
  constructor(private readonly mode: 'carves' | 'silent' | 'fails') {}
  postMessage(job: CarveJob): void {
    if (this.mode === 'silent') return;
    setTimeout(() => {
      this.onmessage?.({ data: 'started' });
      if (this.mode === 'fails') { this.onerror?.({ message: 'no memory' }); return; }
      const forms = job.distant.map((r) => carving(r, false));
      const transfer = forms.flatMap((f) => [f.position, f.normal, f.index, f.colour, f.finish].map((a) => a.buffer as ArrayBuffer));
      this.onmessage?.({ data: structuredClone(forms, { transfer }) });
    }, 0);
  }
  terminate(): void { this.ended = true; }
}

afterEach(() => { vi.restoreAllMocks(); });

describe('the first model', () => {
  it('deals every carved work to one worker, none left idle', () => {
    const dealt = shares(CARVERS);
    expect(dealt.flat().map((e) => e.id).sort((a, b) => a - b)).toEqual(works.map((e) => e.id).sort((a, b) => a - b));
    expect(works.length).toBe(Object.keys(CARVINGS).length);
    expect(Math.min(...dealt.map((d) => d.length))).toBeGreaterThan(0);
  });

  it('takes no carving in a step it collects ahead', () => {
    const asked = vi.spyOn(far, 'carvingGeometry');
    for (const step of SEQUENCE) if (!holdsCarving(step)) collectStep(step);
    const carved = asked.mock.calls.map(([entry]) => entry).filter((entry) => carvingDetail(entry.id, entry.size) !== undefined);
    expect(asked.mock.calls.length, 'the galleries ask about every work they hang').toBeGreaterThan(1000);
    expect(carved).toEqual([]);
  });

  it('is the plain build piece for piece, however the workers fare', { timeout: 60_000 }, async () => {
    const plain = snapshot(new Timeline(SEQUENCE));
    for (const mode of ['carves', 'silent', 'fails'] as const) {
      const started: LocalCarver[] = [];
      const model = await firstModel(SEQUENCE, 16, () => { const c = new LocalCarver(mode); started.push(c); return c; });
      expect(firstDifference(plain, snapshot(model)), mode).toBeNull();
      expect(started.length).toBe(CARVERS);
      expect(started.every((c) => c.ended), `${mode}: every worker is let go`).toBe(true);
    }
    const alone = await firstModel(SEQUENCE, CARVERS, () => { throw new Error('a small machine starts no worker'); });
    expect(firstDifference(plain, snapshot(alone))).toBeNull();
  });

  it('carves the same bytes in the page and across a thread', () => {
    const lightest = shares(1)[0]?.at(-1);
    const record = lightest && carvingDetail(lightest.id, lightest.size)?.record;
    if (!record) throw new Error('No carved work');
    const here = carving(record, false), there = structuredClone(carving(record, false));
    expect(there).toEqual(here);
  });
});
