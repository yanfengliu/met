/** The same bytes on Node, Chrome's main thread and in its worker. Independent of the
 * form registry, so a missing carving, a fallback to a generic or a new untested build fails. */
import type { FormRecord } from '../../../build/types.js';
import { ON_VIEW } from '../on-view.js';
import { carvingDetail } from './form.js';

export const CARVING_DIGESTS: Readonly<Record<number, string>> = {
  11476: 'f16564a7',
  10105: 'abbaebd2',
  12004: '1461d4b9',
  11477: 'ad811317',
  11952: 'd1b3ad99',
  12547: '05e34a7e',
  10909: '5d30e947',
  10912: '3540a577',
  11998: 'd3d6e0df',
  11951: '4d08eaec',
  247004: '7c50938a',
  250556: '34263cf3',
  247173: '890af4b5',
  856959: 'a8ed75fb',
  251838: 'fb83c1d3',
  247967: '68cddde9',
  251929: '4eb91bdc',
  253373: '24c66734',
  248268: '7fc9c5ed',
  248899: '114b3d8b',
};

export function sculptureRecord(id: number): FormRecord {
  const work = ON_VIEW.find(e => e.id === id);
  const detail = work && carvingDetail(id, work.size);
  if (!detail) throw new Error(`No placed sculpture ${String(id)}.`);
  return detail.record;
}
