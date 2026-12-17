/**
 * Building detailed forms off the page's thread (docs/design/spec.md, Page: Detail layer): a pool of POOL_SIZE workers (./detail-worker.ts), the
 * first started on the first form asked for, so a page whose model declares no form starts none and asks its host for nothing more.
 * - The layer gives the pool its queue each frame, most wanted first (`ask`); a free worker takes the queue's head, one job at a time, so a form wanted
 *   now never waits behind one built ahead.
 * - A form arrives by `take`, its buffers handed over without a copy; a builder's failure arrives as its message. A worker that fails to start or dies
 *   breaks the pool: every form asked of it then fails with that message, so the page never waits on a form that will not come.
 * - Tests give the pool workers of their own (`WorkerLike`): src/viewer/detail-testing.ts's carry each job and each reply across as the browser does,
 *   by structured clone, the reply's buffers transferred.
 */
import type { FormData, FormJob, FormReply } from '../build/forms.js';
import type { FormRecord } from '../build/types.js';

/** What the pool uses of a worker. */
export interface WorkerLike {
  onmessage: ((event: { readonly data: FormReply }) => void) | null;
  onerror: ((event: { readonly message?: string }) => void) | null;
  postMessage(job: FormJob): void;
  terminate(): void;
}

/** A form to build: its record and the key it is known by (src/build/forms.ts `formKey`). */
export interface FormAsk {
  readonly key: string;
  readonly record: FormRecord;
}

/** A form built, with the milliseconds its build took in the worker, or why it was not. */
export type FormAnswer = { readonly key: string; readonly form: FormData; readonly ms: number } | { readonly key: string; readonly error: string };

/** What the layer uses of the pool. */
export interface FormBuilds {
  /** What to build next, most wanted first: forms neither built nor failed. A form being built is not asked again. */
  ask(queue: readonly FormAsk[]): void;
  /** The answers that came since the last call. */
  take(): FormAnswer[];
  /** How many forms are being built. */
  readonly busy: number;
  dispose(): void;
}

/** The page's worker: Vite finds this very expression and builds ./detail-worker.ts as a chunk of its own. */
export function pageWorker(): WorkerLike {
  return new Worker(new URL('./detail-worker.ts', import.meta.url), { type: 'module', name: 'met-detail-forms' }) as unknown as WorkerLike;
}

/** Workers in the pool: two kept every walk through the galleries free of a frame over 16.7 ms on the layer's account (docs/work/35_artifacts-and-exhibits). */
export const POOL_SIZE = 2;

interface Slot {
  readonly worker: WorkerLike;
  job: { readonly id: number; readonly key: string } | null;
}

export class WorkerPool implements FormBuilds {
  /** Workers started so far. */
  started = 0;
  private readonly slots: Slot[] = [];
  private queue: FormAsk[] = [];
  private answers: FormAnswer[] = [];
  private next = 1;
  private broken: string | null = null;

  constructor(
    private readonly start: () => WorkerLike = pageWorker,
    private readonly size = POOL_SIZE,
  ) {}

  get busy(): number {
    return this.slots.filter((s) => s.job !== null).length;
  }

  ask(queue: readonly FormAsk[]): void {
    const building = new Set(this.slots.flatMap((s) => (s.job === null ? [] : [s.job.key])));
    this.queue = queue.filter((ask) => !building.has(ask.key));
    this.dispatch();
  }

  take(): FormAnswer[] {
    const answers = this.answers;
    this.answers = [];
    return answers;
  }

  dispose(): void {
    for (const slot of this.slots) slot.worker.terminate();
    this.slots.length = 0;
    this.queue = [];
  }

  private dispatch(): void {
    if (this.broken !== null) {
      for (const ask of this.queue) this.answers.push({ key: ask.key, error: this.broken });
      this.queue = [];
      return;
    }
    for (let ask = this.queue[0]; ask !== undefined; ask = this.queue[0]) {
      const slot = this.slots.find((s) => s.job === null) ?? (this.slots.length < this.size ? this.open() : undefined);
      if (slot === undefined) return;
      this.queue.shift();
      slot.job = { id: this.next, key: ask.key };
      this.next += 1;
      slot.worker.postMessage({ job: slot.job.id, record: ask.record });
    }
  }

  private open(): Slot {
    const slot: Slot = { worker: this.start(), job: null };
    this.started += 1;
    slot.worker.onmessage = (event) => {
      this.answer(slot, event.data);
    };
    slot.worker.onerror = (event) => {
      this.break(event.message ?? 'it did not start');
    };
    this.slots.push(slot);
    return slot;
  }

  private answer(slot: Slot, reply: FormReply): void {
    if (slot.job?.id !== reply.job) return;
    const key = slot.job.key;
    slot.job = null;
    this.answers.push('form' in reply ? { key, form: reply.form, ms: reply.ms } : { key, error: reply.error });
    this.dispatch();
  }

  private break(message: string): void {
    if (this.broken !== null) return;
    this.broken = `The detail layer's form worker failed: ${message}`;
    for (const slot of this.slots) {
      if (slot.job !== null) this.answers.push({ key: slot.job.key, error: this.broken });
      slot.worker.terminate();
    }
    this.slots.length = 0;
    this.dispatch();
  }
}
