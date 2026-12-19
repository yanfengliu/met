/**
 * Test helpers for the detail layer (imported only by `*.test.ts`; docs/design/spec.md, Page: Detail layer).
 * - `LocalWorker` stands in for the form worker (src/viewer/detail-worker.ts) in the test's own thread: it does the worker's work (src/build/forms.ts
 *   `formJob`, `tileJob`) by the registry and the tile it is given, carrying each job in and each reply out as the browser carries a message, by
 *   structured clone with the reply's buffers transferred, and answers only when told to (`flush`), so a test says when forms and the tile arrive.
 *   Its tile is `TEST_TILE` unless the test gives another: bytes of the real tile's size, not its drawing, which takes a third of a second.
 * - `localPool` is the page's pool (src/viewer/detail-builds.ts) over such workers.
 * - `galleryTimeline` is the fixture of the layer's tests: no object of the model has a detailed form yet, so it has real ones, turned vessels
 *   (src/build/forms-testing.ts) on plinths, built by the real timeline: VASES, two of them of one record, one upstairs and one far off.
 */
import { BoxGeometry, Matrix4, MeshStandardMaterial, Vector3 } from 'three';

import { CHAPTERS } from '../build/chapters.js';
import { formJob, formKey, tileJob, transferables } from '../build/forms.js';
import type { FormJob, FormRegistry, FormReply, TileJob, TileReply } from '../build/forms.js';
import { vesselRecord, vesselTriangles } from '../build/forms-testing.js';
import { Timeline } from '../build/timeline.js';
import type { Kit, StepDef } from '../build/types.js';
import { sheet } from '../model/lib/sheet.js';
import { WorkerPool } from './detail-builds.js';
import type { WorkerLike } from './detail-builds.js';
import { TILE_BYTES } from './detail-pattern.js';

/** The tile a test's worker draws: bytes of the real tile's size (./detail-pattern.ts `TILE_BYTES`), each its index's last byte. */
export const TEST_TILE = (): Uint8Array => Uint8Array.from({ length: TILE_BYTES }, (_, i) => i & 255);

/** What a test's worker records of the tile's job, among its records' keys. */
export const TILE_JOB = 'tile';

export class LocalWorker implements WorkerLike {
  onmessage: ((event: { readonly data: FormReply | TileReply }) => void) | null = null;
  onerror: ((event: { readonly message?: string }) => void) | null = null;
  /** Jobs received and not yet answered. */
  readonly inbox: (FormJob | TileJob)[] = [];
  /** The key of every job's record received (TILE_JOB for the tile's), and how many jobs it answered. */
  readonly received: string[] = [];
  handled = 0;
  terminated = false;

  constructor(
    private readonly registry: FormRegistry,
    private readonly tile: () => Uint8Array = TEST_TILE,
  ) {}

  postMessage(job: FormJob | TileJob): void {
    if (this.terminated) return;
    this.inbox.push(structuredClone(job));
    this.received.push('tile' in job ? TILE_JOB : formKey(job.record));
  }

  terminate(): void {
    this.terminated = true;
    this.inbox.length = 0;
  }

  /** Answers every job received, in order, as the worker would; returns how many. */
  flush(): number {
    const jobs = this.inbox.splice(0);
    this.handled += jobs.length;
    for (const job of jobs) {
      const reply = 'tile' in job ? tileJob(job, this.tile) : formJob(job, this.registry);
      this.onmessage?.({ data: structuredClone(reply, { transfer: transferables(reply) }) });
    }
    return jobs.length;
  }

  /** Fails as a worker that did not start. */
  fail(message?: string): void {
    this.onerror?.(message === undefined ? {} : { message });
  }
}

/** The page's pool over local workers, which draw `tile` as the tile, and the workers it has started. */
export function localPool(registry: FormRegistry, size?: number, tile?: () => Uint8Array): { readonly pool: WorkerPool; readonly workers: LocalWorker[]; readonly flush: () => number } {
  const workers: LocalWorker[] = [];
  const start = (): LocalWorker => {
    const worker = new LocalWorker(registry, tile);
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

/** A vessel of the fixture: where its base stands, its record's seed and its reach. */
export interface Vase {
  readonly at: readonly [number, number, number];
  readonly seed: number;
  readonly reach: number;
  /** Its form's kind, when not the timeline's own. */
  readonly kind?: string;
  /** Its mid form's reach, when it has one, the same vessel of `MID_SEGMENTS` segments; and that form's kind, when not its detailed form's. */
  readonly mid?: number;
  readonly midKind?: string;
  /** Whether its cheap form is a sheet (src/model/lib/sheet.ts), which the cut leaves open, as an armour's far form is. */
  readonly sheet?: boolean;
}

/** The segments of a vessel's mid form (src/build/forms-testing.ts `vessel`), fewer than its detailed form's 24. */
export const MID_SEGMENTS = 8;

/** The fixture's vessels, in the order the steps declare them: three in a row (the first and third of one record), one far off and one upstairs. */
export const VASES: readonly Vase[] = [
  { at: [0, 0, 0], seed: 1, reach: 6 },
  { at: [4, 0, 0], seed: 2, reach: 6 },
  { at: [8, 0, 0], seed: 1, reach: 6 },
  { at: [30, 0, 0], seed: 3, reach: 6 },
  { at: [0, 5, 0], seed: 4, reach: 6 },
];

/** A vessel's cheap form: a box 0.4 m across and 0.6 m tall whose origin is the middle of its base, as its form's is. */
export const CHEAP_SIZE = new Vector3(0.4, 0.6, 0.4);

/** The fixture's steps: a room of plinths and `vases` on the ground floor, and the floor above (from 2.5 m up) with its own, of kind `kind`. */
export function galleryTimeline(vases: readonly Vase[] = VASES, kind = 'vessel'): Timeline {
  const block = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  block.name = 'block';
  // A geometry of its own: a clone would share the block's userData, three.js copying it by reference, and so make the block a sheet too.
  const open = sheet(new BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  open.name = 'sheet-block';
  const glaze = new MeshStandardMaterial({ name: 'glaze' });
  const stone = new MeshStandardMaterial({ name: 'stone' });
  const add = (floor: readonly Vase[]) => (kit: Kit): void => {
    kit.add(block, stone, new Matrix4().makeTranslation(15, (floor[0]?.at[1] ?? 0) - 0.1, 0).scale(new Vector3(60, 0.1, 20)));
    for (const vase of floor) {
      const at = new Vector3(...vase.at);
      kit.add(block, stone, new Matrix4().makeTranslation(at.x, at.y - 1, at.z));
      const record = { ...vesselRecord(vase.seed), kind: vase.kind ?? kind };
      const midRecord = { ...vesselRecord(vase.seed, 0.4, 0.6, MID_SEGMENTS), kind: vase.midKind ?? vase.kind ?? kind };
      const mid = vase.mid === undefined ? {} : { mid: { record: midRecord, triangles: vesselTriangles(MID_SEGMENTS), reach: vase.mid } };
      kit.addDetailed(vase.sheet === true ? open : block, glaze, new Matrix4().makeTranslation(at.x, at.y, at.z).scale(CHEAP_SIZE), null, { record, triangles: vesselTriangles(), reach: vase.reach, ...mid });
    }
  };
  const step = (id: string, build: (kit: Kit) => void): StepDef => ({ id, chapter: CHAPTERS[0].id, title: id, build });
  const upstairs = vases.filter((vase) => vase.at[1] >= 2.5);
  const steps = [step('room', add(vases.filter((vase) => vase.at[1] < 2.5)))];
  if (upstairs.length > 0) steps.push(step('upstairs', add(upstairs)));
  return new Timeline(steps);
}
