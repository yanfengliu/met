/** The Met 06.311. See docs/research/eirene.md. */
import { finish } from './carve.js';
import { Out } from './out.js';
import type { Built } from './out.js';
import { ground } from './eirene-ground.js';
import { sides } from './eirene-sides.js';
import { shoulders } from './eirene-shoulders.js';
import { skirt } from './eirene-skirt.js';
import { deposits } from './eirene-surface.js';
import { waist } from './eirene-waist.js';
import { tunic } from './eirene-tunic.js';

export function eirene(near: boolean): Built {
  const o = new Out('marble', !near);
  skirt(o);
  tunic(o);
  ground(o);
  sides(o);
  shoulders(o);
  waist(o);
  for (let i = 0; i < o.pos.length; i++) o.pos[i] = (o.pos[i] ?? 0) * 3.55;
  return deposits(finish(o, {
    marble: { colour: '#ded0b6', roughness: .58, metalness: 0 },
    cut: { colour: '#cbb79b', roughness: .76, metalness: 0 },
    grit: { colour: '#c4ae90', roughness: .84, metalness: 0 },
    dark: { colour: '#524431', roughness: .77, metalness: .08 },
  }));
}
