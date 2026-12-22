/** The same bytes on Node, Chrome's main thread and in its worker. Independent of the
 * form registry, so a missing carving, a fallback to a generic or a new untested build fails. */
import type { FormRecord } from '../../../build/types.js';
import { CATALOGUE } from '../catalogue.js';
import { carvingDetail } from './form.js';

export const CARVING_DIGESTS: Readonly<Record<number, string>> = {
  11476: '71981249',
  10105: 'abbaebd2',
  12004: '1461d4b9',
  11477: '0af15c76',
  11952: 'd1b3ad99',
  12547: 'fb5a7443',
  10909: '9b56cb2d',
  11998: 'd3d6e0df',
  11951: '358352d1',
  247173: '890af4b5',
  251838: '0098cb94',
  247967: '68cddde9',
  251929: '4eb91bdc',
  253373: '24c66734',
  248268: '7fc9c5ed',
  248899: '114b3d8b',
};

export function sculptureRecord(id: number): FormRecord {
  const work = CATALOGUE.find(e => e.id === id);
  const detail = work && carvingDetail(id, work.size);
  if (!detail) throw new Error(`No placed sculpture ${String(id)}.`);
  return detail.record;
}
