/**
 * Building detailed forms off the page's thread (docs/design/spec.md, Page: Detail layer): a pool of POOL_SIZE workers (./detail-worker.ts), the
 * first started on the first job asked for, the patterned kinds' tile as the layer is made or else the first form, so a page whose model declares no
 * form starts none and asks its host for nothing more.
 * - The layer gives the pool its queue each frame, most wanted first (`ask`); a free worker takes the queue's head, one job at a time, so a form wanted
 *   now never waits behind one built ahead.
 * - A form arrives by `take`, its buffers handed over without a copy; a builder's failure arrives as its message. A worker that fails to start or dies
 *   breaks the pool: every form asked of it then fails with that message, so the page never waits on a form that will not come.
 * - `busy` counts a form from the worker taking it until `take` hands its answer over: a worker's answer comes between the page's frames, and the
 *   layer takes it at its next frame, so a form counted only while a worker builds it would be counted neither building nor kept in that gap.
 * - The patterned kinds' tile (src/build/form-kinds.ts `PATTERN_TILE`) is a job of its own, asked once (`askTile`) and sent ahead of every form: the
 *   layer asks as the page starts, so a worker draws it while the page loads, long before a patterned form is near. It arrives by `takeTile`, its
 *   bytes handed over so, or its failure, a broken pool's too. It is no form: `busy` does not count it.
 * - Tests give the pool workers of their own (`WorkerLike`): src/viewer/detail-testing.ts's carry each job and each reply across as the browser does,
 *   by structured clone, the reply's buffers transferred.
 */
import type { FormData, FormJob, FormReply, TileJob, TileReply } from '../build/forms.js';
import type { FormRecord } from '../build/types.js';

/** What the pool uses of a worker. */
export interface WorkerLike {
  onmessage: ((event: { readonly data: FormReply | TileReply }) => void) | null;
  onerror: ((event: { readonly message?: string }) => void) | null;
  postMessage(job: FormJob | TileJob): void;
  terminate(): void;
}

/** A form to build: its record and the key it is known by (src/build/forms.ts `formKey`). */
export interface FormAsk {
  readonly key: string;
  readonly record: FormRecord;
}

/** A form built, with the milliseconds its build took in the worker, or why it was not. */
export type FormAnswer = { readonly key: string; readonly form: FormData; readonly ms: number } | { readonly key: string; readonly error: string };

/** The tile drawn, with the milliseconds that took in the worker, or why it was not. */
export type TileAnswer = { readonly tile: Uint8Array; readonly ms: number } | { readonly error: string };

/** What the layer uses of the pool. */
export interface FormBuilds {
  /** What to build next, most wanted first: forms neither built nor failed. A form being built is not asked again. */
  ask(queue: readonly FormAsk[]): void;
  /** The answers that came since the last call. */
  take(): FormAnswer[];
  /** Asks for the patterned kinds' tile, once: it is sent ahead of every form. */
  askTile(): void;
  /** The tile's answer, by the first call after it came; null before that and after. */
  takeTile(): TileAnswer | null;
  /** How many forms are being built: given to a worker and not yet handed over by `take`, their answers come or not. */
  readonly busy: number;
  /** Form keys included in busy, from dispatch until take. */
  readonly active: readonly string[];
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

/** A slot's key while it draws the tile: no form's, which is a record's JSON (src/build/forms.ts `formKey`). */
const TILE = 'the pattern tile';

export class WorkerPool implements FormBuilds {
  /** Workers started so far. */
  started = 0;
  private readonly slots: Slot[] = [];
  private queue: FormAsk[] = [];
  private answers: FormAnswer[] = [];
  private next = 1;
  private broken: string | null = null;
  /** The tile: not asked for, asked for, being drawn, or answered (its answer kept until taken). */
  private tile: 'none' | 'asked' | 'drawing' | 'answered' = 'none';
  private tileAnswer: TileAnswer | null = null;

  constructor(
    private readonly start: () => WorkerLike = pageWorker,
    private readonly size = POOL_SIZE,
  ) {}

  get busy(): number {
    return this.slots.filter((s) => s.job !== null && s.job.key !== TILE).length + this.answers.length;
  }

  get active(): readonly string[] {
    return [...this.slots.flatMap(({ job }) => job === null || job.key === TILE ? [] : [job.key]), ...this.answers.map(({ key }) => key)];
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

  askTile(): void {
    if (this.tile !== 'none') return;
    this.tile = 'asked';
    this.dispatch();
  }

  takeTile(): TileAnswer | null {
    const answer = this.tileAnswer;
    this.tileAnswer = null;
    return answer;
  }

  dispose(): void {
    for (const slot of this.slots) slot.worker.terminate();
    this.slots.length = 0;
    this.queue = [];
  }

  private dispatch(): void {
    if (this.broken !== null) {
      if (this.tile === 'asked') this.answerTile({ error: this.broken });
      for (const ask of this.queue) this.answers.push({ key: ask.key, error: this.broken });
      this.queue = [];
      return;
    }
    if (this.tile === 'asked') {
      const slot = this.free();
      if (slot === undefined) return;
      this.tile = 'drawing';
      slot.job = { id: this.next, key: TILE };
      this.next += 1;
      slot.worker.postMessage({ job: slot.job.id, tile: true });
    }
    for (let ask = this.queue[0]; ask !== undefined; ask = this.queue[0]) {
      const slot = this.free();
      if (slot === undefined) return;
      this.queue.shift();
      slot.job = { id: this.next, key: ask.key };
      this.next += 1;
      slot.worker.postMessage({ job: slot.job.id, record: ask.record });
    }
  }

  /** A worker with no job, a new one while the pool has room, or none. */
  private free(): Slot | undefined {
    return this.slots.find((s) => s.job === null) ?? (this.slots.length < this.size ? this.open() : undefined);
  }

  private answerTile(answer: TileAnswer): void {
    this.tile = 'answered';
    this.tileAnswer = answer;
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

  private answer(slot: Slot, reply: FormReply | TileReply): void {
    if (slot.job?.id !== reply.job) return;
    const key = slot.job.key;
    slot.job = null;
    const error = 'error' in reply ? reply.error : `the worker answered ${key === TILE ? 'the tile with a form' : 'a form with a tile'}`;
    if (key === TILE) this.answerTile('tile' in reply ? { tile: reply.tile, ms: reply.ms } : { error });
    else this.answers.push('form' in reply ? { key, form: reply.form, ms: reply.ms } : { key, error });
    this.dispatch();
  }

  private break(message: string): void {
    if (this.broken !== null) return;
    this.broken = `The detail layer's form worker failed: ${message}`;
    for (const slot of this.slots) {
      if (slot.job?.key === TILE) this.answerTile({ error: this.broken });
      else if (slot.job !== null) this.answers.push({ key: slot.job.key, error: this.broken });
      slot.worker.terminate();
    }
    this.slots.length = 0;
    this.dispatch();
  }
}
