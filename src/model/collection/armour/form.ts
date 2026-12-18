/**
 * The standing armours' forms (docs/design/spec.md, Page: Detail layer). The kind 'standing-armour' names an armour of the kit's table by its Met object
 * id (./standing.ts STANDING), and a record without a level its near form, with `level: 'mid'` its mid form: the kit's whole figure on its stand at
 * that level (./sculpt.ts `Level`), with its pattern (the etched bands, mail and flutes the layer's patterned material draws). Its far form, which the
 * timeline keeps as the object's cheap piece, is the kit's far level, its bands drawn as stripes of their mean tone in its colour and no pattern.
 * All three are in the armour's own frame, the middle of its stand's foot at the origin, facing +Z, in metres. Like every form's builder this imports
 * no three.js (src/build/form-kinds.ts).
 */
import type { FormBuilder, FormShape } from '../../../build/forms.js';
import type { FormRecord } from '../../../build/types.js';
import type { Built, Level } from './sculpt.js';
import { STANDING, standingArmour } from './standing.js';
import type { Standing } from './standing.js';

export const STANDING_ARMOUR = 'standing-armour';

/** The levels the detail layer draws an armour at, each built from a record: its near form, and its mid form. */
export type FormLevel = Exclude<Level, 'far'>;

/** The record of standing armour `id`'s near form, or of its mid form: the near form's names no level, so its key and bytes are as they were. */
export const standingRecord = (id: number, level: FormLevel = 'near'): FormRecord => (level === 'near' ? { kind: STANDING_ARMOUR, id } : { kind: STANDING_ARMOUR, id, level });

/** The level an armour's record names: none for the near form, 'mid' for the mid form, and any other a throw that says which there are. */
export function levelOf(record: FormRecord): FormLevel {
  const level = record['level'];
  if (level === undefined) return 'near';
  if (level === 'mid') return 'mid';
  throw new Error(`An armour's form record names the level ${JSON.stringify(level)}; its near form's names none and its mid form's 'mid'.`);
}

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

/** The near and mid forms' builder, registered in src/build/form-kinds.ts. */
export const standingArmourForm: FormBuilder = Object.assign((record: FormRecord): FormShape => shapeOf(standingArmour(pieceOf(record), {}, levelOf(record)), true), { patterned: true as const });

/** Standing armour `id`'s far form: its cheap piece in the timeline. */
export function standingArmourFar(id: number): FormShape {
  return shapeOf(standingArmour(pieceOf(standingRecord(id)), {}, 'far'), false);
}
