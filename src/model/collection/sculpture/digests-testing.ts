/** The same bytes on Node, Chrome's main thread and in its worker. Independent of the
 * form registry, so a missing carving, a fallback to a generic or a new untested build fails. */
import type { FormRecord } from '../../../build/types.js';
import { CATALOGUE } from '../catalogue.js';
import { carvingDetail } from './form.js';

export const CARVING_DIGESTS: Readonly<Record<number, string>> = {
  10909: 'd641118a',
  248268: '8e147ced',
  248899: '114b3d8b',
};

export function sculptureRecord(id: number): FormRecord {
  const work = CATALOGUE.find(e => e.id === id);
  const detail = work && carvingDetail(id, work.size);
  if (!detail) throw new Error(`No placed sculpture ${String(id)}.`);
  return detail.record;
}
