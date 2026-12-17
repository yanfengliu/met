/**
 * Test helpers for the detail layer (imported only by `*.test.ts`; docs/design/spec.md, Page: Detail layer).
 * - `LocalWorker` stands in for the form worker (src/viewer/detail-worker.ts) in the test's own thread: it does the worker's work (src/build/forms.ts
 *   `formJob`) by the registry it is given, carrying each job in and each reply out as the browser carries a message, by structured clone with the
 *   reply's buffers transferred, and answers only when told to (`flush`), so a test says when forms arrive.
 * - `localPool` is the page's pool (src/viewer/detail-builds.ts) over such workers.
 */
import { formJob, transferables } from '../build/forms.js';
import type { FormJob, FormRegistry, FormReply } from '../build/forms.js';
import { WorkerPool } from './detail-builds.js';
import type { WorkerLike } from './detail-builds.js';

export class LocalWorker implements WorkerLike {
  onmessage: ((event: { readonly data: FormReply }) => void) | null = null;
  onerror: ((event: { readonly message?: string }) => void) | null = null;
  /** Jobs received and not yet answered. */
  readonly inbox: FormJob[] = [];
  terminated = false;

  constructor(private readonly registry: FormRegistry) {}

  postMessage(job: FormJob): void {
    if (!this.terminated) this.inbox.push(structuredClone(job));
  }

  terminate(): void {
    this.terminated = true;
    this.inbox.length = 0;
  }

  /** Answers every job received, in order, as the worker would; returns how many. */
  flush(): number {
    const jobs = this.inbox.splice(0);
    for (const job of jobs) {
      const reply = formJob(job, this.registry);
      this.onmessage?.({ data: structuredClone(reply, { transfer: transferables(reply) }) });
    }
    return jobs.length;
  }

  /** Fails as a worker that did not start. */
  fail(message?: string): void {
    this.onerror?.(message === undefined ? {} : { message });
  }
}

/** The page's pool over local workers, and the workers it has started. */
export function localPool(registry: FormRegistry, size?: number): { readonly pool: WorkerPool; readonly workers: LocalWorker[]; readonly flush: () => number } {
  const workers: LocalWorker[] = [];
  const start = (): LocalWorker => {
    const worker = new LocalWorker(registry);
    workers.push(worker);
    return worker;
  };
  const pool = size === undefined ? new WorkerPool(start) : new WorkerPool(start, size);
  // Answers come one worker at a time; an answer may hand its worker the next job, which the next round answers.
  const flush = (): number => {
    let answered = 0;
    for (let round = workers.reduce((n, w) => n + w.flush(), 0); round > 0; round = workers.reduce((n, w) => n + w.flush(), 0)) answered += round;
    return answered;
  };
  return { pool, workers, flush };
}
