/** Greek bronze, 07.286.87. See docs/research/diskos.md. */
import { finish } from './carve.js';
import { athlete } from './diskos-body.js';
import { head } from './diskos-head.js';
import { disk, pins } from './diskos-limbs.js';
import { accession, patina } from './diskos-surface.js';
import { Out } from './out.js';
import type { Built } from './out.js';

export function diskos(near: boolean): Built {
  const o = new Out('bronze', !near);
  head(o, athlete(o));
  o.part('disk', () => { disk(o); });
  const count = o.vertexCount;
  accession(o);
  pins(o);
  return patina(finish(o, {
    bronze: { colour: '#3f4b4a', metalness: .68, roughness: .367 },
    red: { colour: '#b4381c', metalness: .16, roughness: .62 },
    mount: { colour: '#372c2a', metalness: .75, roughness: .46 },
  }), count);
}
