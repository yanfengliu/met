/**
 * The mounted armours' forms (docs/design/spec.md, Page: Detail layer). The kind 'mounted-armour' names an armour for man and horse of the kit's
 * table by its Met object id (./mounted.ts MOUNTED): its detailed form is the whole group, horse, bard, saddle, rider and tack, with its pattern;
 * its far form, which the timeline keeps as the object's cheap piece, is the kit's far level with no pattern. Both are in the group's own frame,
 * hooves on y = 0, the horse's middle over the origin, facing +X, in metres. Like every form's builder this imports no three.js.
 */
import type { FormBuilder, FormShape } from '../../../build/forms.js';
import type { FormRecord } from '../../../build/types.js';
import { shapeOf } from './form.js';
import { MOUNTED, mountedArmour } from './mounted.js';
import type { Mounted } from './mounted.js';

export const MOUNTED_ARMOUR = 'mounted-armour';

/** The record of mounted armour `id`'s detailed form. */
export const mountedRecord = (id: number): FormRecord => ({ kind: MOUNTED_ARMOUR, id });

function pieceOf(record: FormRecord): Mounted {
  const piece = MOUNTED.find((p) => p.id === record.id);
  if (piece === undefined) throw new Error(`The kit's table has no mounted armour ${JSON.stringify(record.id)}; it has ${MOUNTED.map((p) => String(p.id)).join(', ')} (src/model/collection/armour/mounted.ts).`);
  return piece;
}

/** The detailed form's builder. */
export const mountedArmourForm: FormBuilder = Object.assign((record: FormRecord): FormShape => shapeOf(mountedArmour(pieceOf(record)), true), { patterned: true as const });

/** Mounted armour `id`'s far form: its cheap piece in the timeline. */
export function mountedArmourFar(id: number): FormShape {
  return shapeOf(mountedArmour(pieceOf(mountedRecord(id)), {}, true), false);
}
