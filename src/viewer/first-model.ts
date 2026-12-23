/**
 * The page's finished model, its distant sculptures carved by workers while the page collects everything else (docs/design/spec.md, Budgets: the build).
 * Under Node the distant forms of the twenty carved works take about 790 of the 1,280 ms the steps take to collect, and each is a pure function of its
 * record (src/model/collection/sculpture/form.ts), so a worker's bytes are the page's own. Three workers share them, the heaviest dealt first.
 * - The page collects each step that holds no carving at once, takes the workers' forms, then batches every step in the sequence's order: the timeline
 *   is the one `new Timeline(steps)` builds, piece for piece (./first-model.test.ts).
 * - A worker says when it has begun, since loading its module can take longer than carving here. One that has not begun by the time the page has
 *   collected its steps, or that fails, is dropped, and the page carves that share itself: a worker can only save time, never cost the model.
 */
import type { FormShape } from '../build/forms.js';
import { collectStep } from '../build/kit.js';
import type { CollectedStep } from '../build/kit.js';
import { Timeline } from '../build/timeline.js';
import type { FormRecord, StepDef } from '../build/types.js';
import { ON_VIEW } from '../model/collection/on-view.js';
import { carvingGeometry } from '../model/collection/sculpture/far.js';
import { carvingDetail } from '../model/collection/sculpture/form.js';
import type { CatalogueEntry } from '../model/collection/types.js';

/** One worker's share: the records of the works it carves, in order. */
export interface CarveJob {
  readonly distant: readonly FormRecord[];
}

/** What a worker answers: that it has begun, then every form of its share in the job's order. */
export type CarveResult = 'started' | readonly FormShape[];

/** What this module uses of a worker. */
export interface Carver {
  onmessage: ((event: { readonly data: CarveResult }) => void) | null;
  onerror: ((event: { readonly message?: string }) => void) | null;
  postMessage(job: CarveJob): void;
  terminate(): void;
}

/** Workers that carve while the page collects. A machine needs a core for each beside the page's own. */
export const CARVERS = 3;

/** The page's worker: Vite finds this very expression (./detail-builds.ts `pageWorker`) and builds the same chunk for both. */
function pageCarver(): Carver {
  return new Worker(new URL('./detail-worker.ts', import.meta.url), { type: 'module', name: 'met-first-model' }) as unknown as Carver;
}

/** Whether a step's build asks for a carving: the hand-picked collection's steps, and the American Wing court's Diana. */
export const holdsCarving = (step: StepDef): boolean => step.id.startsWith('collection-') || step.id === 'engelhard-sculpture';

/** The carved works dealt into `count` shares, the heaviest first to whoever has least, by the triangles their detailed forms declare. */
export function shares(count: number): CatalogueEntry[][] {
  const works = ON_VIEW.flatMap((entry) => {
    const detail = carvingDetail(entry.id, entry.size);
    return detail === undefined ? [] : [{ entry, weight: detail.triangles }];
  }).sort((a, b) => b.weight - a.weight);
  const dealt = Array.from({ length: count }, () => ({ weight: 0, entries: [] as CatalogueEntry[] }));
  for (const { entry, weight } of works) {
    const least = dealt.reduce((a, b) => (b.weight < a.weight ? b : a));
    least.entries.push(entry);
    least.weight += weight;
  }
  return dealt.map((d) => d.entries);
}

interface Share {
  readonly begun: () => boolean;
  /** Resolves when the share's forms are the page's, or its worker has failed. */
  readonly done: Promise<void>;
  readonly drop: () => void;
}

function send(entries: readonly CatalogueEntry[], start: () => Carver): Share {
  let begun = false;
  let finish: () => void = () => undefined;
  const done = new Promise<void>((resolve) => { finish = resolve; });
  let carver: Carver | null = null;
  const drop = (): void => {
    carver?.terminate();
    carver = null;
    finish();
  };
  try {
    carver = start();
    carver.onmessage = ({ data }) => {
      if (data === 'started') {
        begun = true;
        return;
      }
      data.forEach((form, i) => {
        const entry = entries[i];
        if (entry) carvingGeometry(entry, form);
      });
      drop();
    };
    carver.onerror = drop;
    carver.postMessage({ distant: entries.flatMap((e) => carvingDetail(e.id, e.size)?.record ?? []) });
  } catch {
    // A page whose policy forbids workers still has its own thread.
    drop();
  }
  return { begun: () => begun, done, drop };
}

/** Lets the messages that came while the page was busy be handled. */
const turn = (): Promise<void> => new Promise((resolve) => { setTimeout(resolve, 0); });

export async function firstModel(steps: readonly StepDef[], cores = navigator.hardwareConcurrency, start: () => Carver = pageCarver): Promise<Timeline> {
  const sent = cores > CARVERS ? shares(CARVERS).map((entries) => send(entries, start)) : [];
  const prepared = new Map<StepDef, CollectedStep>();
  for (const step of steps) if (!holdsCarving(step)) prepared.set(step, collectStep(step));
  await turn();
  for (const share of sent) if (!share.begun()) share.drop();
  await Promise.all(sent.map((share) => share.done));
  return new Timeline(steps, prepared);
}
