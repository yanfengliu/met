/**
 * The near form of a work in the numbered galleries, from its object ID and its size: the line of words that describes it (./lines.ts, which
 * `npm run met-forms` writes) built by the makers. Only the form worker and the tests load this file.
 */
import type { FormShape } from '../../../build/forms.js';
import type { FormRecord } from '../../../build/types.js';
import { galleryWorks } from './hook.js';
import { LINES } from './lines.js';
import { work } from './makers.js';

interface Line { readonly sample: string; readonly turn: number; readonly grow: number; readonly fine: number; readonly words: string }
let lines: Map<number, Line> | undefined;

/** Every line of the table: `id sample turn grow fine words`, a semicolon after each. */
function read(): Map<number, Line> {
  const all = new Map<number, Line>();
  for (const line of LINES.split(/[;\n]+/)) {
    const [id, sample, turn, grow, fine] = line.split(' ', 5);
    if (id && sample) all.set(Number(id), { sample: '#' + sample, turn: Number(turn), grow: Number(grow), fine: Number(fine), words: line.split(' ').slice(5).join(' ') });
  }
  return all;
}

const measure = (record: FormRecord, name: string): number => { const v = record[name]; if (typeof v !== 'number' || !(v > 0)) throw new Error(`A gallery work's record has no ${name}.`); return v; };

export function nearWork(record: FormRecord): FormShape {
  const id = measure(record, 'id'), line = (lines ??= read()).get(id);
  if (!line) throw new Error(`Object ${String(id)} has no line in src/model/galleries/forms/lines.ts; run npm run met-forms.`);
  return work(line.words, { sample: line.sample, seed: id % 9973, size: { w: measure(record, 'w'), h: measure(record, 'h'), d: measure(record, 'd') }, turn: line.turn, grow: line.grow, fine: line.fine });
}

galleryWorks.build = nearWork;
