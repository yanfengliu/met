/** The page's side of the workers that make the visitors' parts: it shares out the work and gathers what comes back. */
import type { Mesh } from '../draw/mesh.js';
import type { Picture } from '../draw/atlas.js';
import { sheetOf, workOf } from './names.js';

/** Names made together, and the layer of the picture stack each of their sheets has. */
export interface Job {
  readonly names: readonly string[];
  readonly layers: Readonly<Record<string, number>>;
}
/** What comes back: each part's three meshes, and its sheet if it has one of its own. */
export type Goods = readonly { readonly name: string; readonly meshes: readonly Mesh[]; readonly sheet?: Picture }[];

/** All that is drawn of a crowd: meshes three by three in the order of the names, and pictures by layer. */
export interface Stock {
  readonly names: readonly string[];
  readonly meshes: readonly Mesh[];
  readonly pictures: readonly Picture[];
}

/** Milliseconds one core needs to make a part of each kind, about, and to let the cloth settle that several parts are then made of: fitted to the times of all jobs (2026-12-23). What is not named takes next to none. */
const EACH: Readonly<Record<string, number>> = { top: 70, bottom: 210, bag: 90, hair: 110, head: 130, shoes: 20, hat: 30, arms: 28 }, SETTLING: Readonly<Record<string, number>> = { top: 260, bottom: 150 };
const kindOf = (name: string): string => name.split('.')[0] ?? '';
const longOf = ({ names }: Job): number => names.reduce((sum, n) => sum + (EACH[kindOf(n)] ?? 2), SETTLING[kindOf(workOf(names[0] ?? ''))] ?? 0);

/** The jobs that make `names`, the longest first, and the order of the picture stack. */
export function jobsFor(names: readonly string[]): { readonly jobs: readonly Job[]; readonly sheets: readonly string[] } {
  const sheets = [...new Set(names.map(sheetOf).filter((s) => s !== undefined))], works = new Map<string, string[]>();
  for (const name of new Set(names)) works.set(workOf(name), [...(works.get(workOf(name)) ?? []), name]);
  const jobs = [...works.values()].map((list): Job => ({
    names: list, layers: Object.fromEntries(list.map(sheetOf).filter((s) => s !== undefined).map((s) => [s, sheets.indexOf(s)])),
  })).sort((a, b) => longOf(b) - longOf(a));
  return { jobs, sheets };
}

/** Shares the jobs out so that all are done at about the same time: each goes to whoever has least to do. */
export function shares(jobs: readonly Job[], hands: number): readonly (readonly Job[])[] {
  const lots = Array.from({ length: Math.min(hands, jobs.length) }, () => ({ jobs: [] as Job[], long: 0 }));
  for (const job of jobs) {
    const lot = lots.reduce((a, b) => (b.long < a.long ? b : a));
    lot.jobs.push(job);
    lot.long += longOf(job);
  }
  return lots.map((l) => l.jobs);
}

/** Puts together what the jobs gave. */
export function stockOf(names: readonly string[], sheets: readonly string[], goods: Iterable<Goods>): Stock {
  const parts = new Map([...goods].flat().map((g) => [g.name, g])), pictures = new Map([...parts.values()].flatMap((g) => (g.sheet === undefined ? [] : [[sheetOf(g.name) ?? '', g.sheet] as const])));
  const need = <T>(value: T | undefined, what: string): T => {
    if (value === undefined) throw new Error(`The visitors' ${what} was not made.`);
    return value;
  };
  return { names, meshes: names.flatMap((n) => need(parts.get(n), n).meshes), pictures: sheets.map((s) => need(pictures.get(s), s)) };
}

/**
 * Makes `names` in up to `most` workers. Release them on completion or failure, including a failure starting the next one.
 * Each gets all of its work at once: the page is busy building the museum meanwhile, and a worker that had to ask for more would wait for it.
 */
export async function make(names: readonly string[], most: number): Promise<Stock> {
  const { jobs, sheets } = jobsFor(names), goods: Goods[] = [], workers: Worker[] = [];
  if (jobs.length === 0) return stockOf(names, sheets, goods);
  try {
    await new Promise<void>((resolve, reject) => {
      for (const lot of shares(jobs, most)) {
        const worker = new Worker(new URL('./factory-worker.ts', import.meta.url), { type: 'module', name: 'met-visitors' });
        workers.push(worker);
        worker.onmessage = ({ data }: MessageEvent<Goods>) => {
          goods.push(data);
          if (goods.length === jobs.length) resolve();
        };
        worker.onerror = (event) => { reject(new Error(`A visitors' worker failed: ${event.message}`)); };
        worker.onmessageerror = () => { reject(new Error('Could not decode the visitor worker reply.')); };
        for (const job of lot) worker.postMessage(job);
      }
    });
  } finally {
    for (const worker of workers) worker.terminate();
  }
  return stockOf(names, sheets, goods);
}
