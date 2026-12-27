/** A wider sheen cut also darkened straps, wood and leather in the standing and mounted armours. */
import { expect, it } from 'vitest';

import { HORSE_ROLES } from '../sculpture/horse/horse.js';
import { MATTE_FROM } from './metal-light.js';
import { BRIGHT, LOCHNER_COLOURS, WORKED } from './riders.js';
import { palette, type Finish } from './roles.js';

it('cuts the reflection only on the cloth reins, dark recesses and horses’ coats', () => {
  for (const colours of [palette(), palette(BRIGHT), palette(LOCHNER_COLOURS), palette(WORKED), HORSE_ROLES]) {
    for (const [name, finish] of Object.entries<Finish>(colours)) {
      const matte = colours === HORSE_ROLES ? name === 'coat' : name === 'rein' || name === 'void';
      const roughness = Math.round(finish.roughness * 255) / 255;
      if (matte) expect([roughness, finish.metalness], name).toEqual([1, 0]);
      else expect(roughness, name).toBeLessThanOrEqual(MATTE_FROM);
    }
  }
});
