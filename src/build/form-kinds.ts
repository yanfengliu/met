/**
 * The registry of detailed forms (docs/design/spec.md, Page: Detail layer): every kind a step's `DetailForm` record may name, and the builder that makes
 * its form (./forms.ts `FormBuilder`). The form worker (src/viewer/detail-worker.ts) imports it, so a builder imports no three.js and nothing that
 * does, and builds from its record alone.
 * - 'standing-armour': a standing armour of the armour kit's table, patterned (src/model/collection/armour/form.ts).
 * - 'mounted-armour': an armour for man and horse of the armour kit's table, the horse's body by the sculpture kit, patterned
 *   (src/model/collection/armour/mounted-form.ts).
 */
import { STANDING_ARMOUR, standingArmourForm } from '../model/collection/armour/form.js';
import { MOUNTED_ARMOUR, mountedArmourForm } from '../model/collection/armour/mounted-form.js';
import type { FormRegistry } from './forms.js';

export const FORMS: FormRegistry = Object.freeze({ [STANDING_ARMOUR]: standingArmourForm, [MOUNTED_ARMOUR]: mountedArmourForm });
