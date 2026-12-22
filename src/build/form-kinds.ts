/**
 * The registry of detailed forms (docs/design/spec.md, Page: Detail layer): every kind a step's `DetailForm` record may name, and the builder that makes
 * its form (./forms.ts `FormBuilder`). The form worker (src/viewer/detail-worker.ts) imports it, so a builder imports no three.js and nothing that
 * does, and builds from its record alone.
 * - 'standing-armour': a standing armour of the armour kit's table, patterned (src/model/collection/armour/form.ts).
 * - 'mounted-armour': an armour for man and horse of the armour kit's table, the horse's body by the sculpture kit, patterned
 *   (src/model/collection/armour/mounted-form.ts).
 * - 'sculpture': one of the carvings in Engelhard Court and Gallery 153 (src/model/collection/sculpture/form.ts).
 * The patterned kinds' forms sample one tile (src/viewer/detail-pattern.ts): `PATTERN_TILE` draws it, in the form worker, never on the page's thread.
 */
import { STANDING_ARMOUR, standingArmourForm } from '../model/collection/armour/form.js';
import { MOUNTED_ARMOUR, mountedArmourForm } from '../model/collection/armour/mounted-form.js';
import { ornamentTile } from '../model/collection/armour/ornament.js';
import { SCULPTURE, sculptureForm } from '../model/collection/sculpture/form.js';
import type { FormRegistry } from './forms.js';

export const FORMS: FormRegistry = Object.freeze({ [STANDING_ARMOUR]: standingArmourForm, [MOUNTED_ARMOUR]: mountedArmourForm, [SCULPTURE]: sculptureForm });

/** The tile the patterned kinds' forms sample: the etched bands' ornament, drawn by code (src/model/collection/armour/ornament.ts). */
export const PATTERN_TILE: () => Uint8Array = ornamentTile;
