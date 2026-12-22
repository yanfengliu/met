/** Marble statue of a wounded Amazon. Roman, 32.11.4. */
import { amazonBody } from './amazon-body.js';
import { amazonChiton } from './amazon-chiton.js';
import { amazonCuts } from './amazon-cuts.js';
import { amazonHead } from './amazon-head.js';
import { amazonLegs } from './amazon-legs.js';
import { amazonSkirt } from './amazon-skirt.js';
import { amazonStone } from './amazon-stone.js';
import { finish } from './carve.js';
import { Out } from './out.js';
import type { Built } from './out.js';

export function amazon(near: boolean): Built {
  const out = new Out('marble', !near);
  amazonStone(out);
  amazonBody(out);
  amazonLegs(out);
  amazonSkirt(out);
  amazonChiton(out);
  amazonHead(out);
  amazonCuts(out);
  return finish(out, {
    marble: { colour: '#e5d9c9', roughness: .51, metalness: 0 },
    plaster: { colour: '#d6cbbc', roughness: .64, metalness: 0 },
    base: { colour: '#dbd4c9', roughness: .615, metalness: 0 },
  });
}
