/**
 * The standing armours' forms (docs/design/spec.md, Page: Detail layer). The kind 'standing-armour' names an armour of the kit's table by its Met object
 * id (./standing.ts STANDING): its detailed form is the kit's whole figure on its stand, with its pattern (the etched bands, mail and flutes the
 * layer's patterned material draws); its far form, which the timeline keeps as the object's cheap piece, is the kit's far level, its bands drawn as
 * stripes of their mean tone in its colour and no pattern (./sculpt.ts). Both are in the armour's own frame, the middle of its stand's foot at the
 * origin, facing +Z, in metres. Like every form's builder this imports no three.js (src/build/form-kinds.ts).
 */
import type { FormBuilder, FormShape } from '../../../build/forms.js';
import type { FormRecord } from '../../../build/types.js';
import type { Built } from './sculpt.js';
import { STANDING, standingArmour } from './standing.js';
import type { Standing } from './standing.js';

export const STANDING_ARMOUR = 'standing-armour';

/** The record of standing armour `id`'s detailed form. */
export const standingRecord = (id: number): FormRecord => ({ kind: STANDING_ARMOUR, id });

/** The armour of the kit's table that `record` names, or a throw that says which ids the table has. */
function pieceOf(record: FormRecord): Standing {
  const piece = STANDING.find((p) => p.id === record.id);
  if (piece === undefined) throw new Error(`The kit's table has no standing armour ${JSON.stringify(record.id)}; it has ${STANDING.map((p) => String(p.id)).join(', ')} (src/model/collection/armour/standing.ts).`);
  return piece;
}

const unit = (value: number): number => Math.min(1, Math.max(0, value));

/** `built` as a form: its colour as the square roots of its linear values and its finish, in bytes (src/build/forms.ts), with its pattern or none. */
export function shapeOf(built: Built, patterned: boolean): FormShape {
  const count = built.mesh.position.length / 3;
  const colour = new Uint8Array(count * 3);
  for (let k = 0; k < count * 3; k += 1) colour[k] = Math.round(Math.sqrt(unit(built.colour[k] ?? 0)) * 255);
  const finish = new Uint8Array(count * 2);
  for (let k = 0; k < count * 2; k += 1) finish[k] = Math.round(unit(built.finish[k] ?? 0) * 255);
  return { position: built.mesh.position, normal: built.mesh.normal, colour, finish, index: built.mesh.index, ...(patterned ? { pattern: built.pattern } : {}) };
}

/** The detailed form's builder, registered in src/build/form-kinds.ts. */
export const standingArmourForm: FormBuilder = Object.assign((record: FormRecord): FormShape => shapeOf(standingArmour(pieceOf(record)), true), { patterned: true as const });

/** Standing armour `id`'s far form: its cheap piece in the timeline. */
export function standingArmourFar(id: number): FormShape {
  return shapeOf(standingArmour(pieceOf(standingRecord(id)), {}, true), false);
}
