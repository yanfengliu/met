/** The Met 25.116. See docs/research/warrior.md. */
import { finish } from './carve.js';
import { Out } from './out.js';
import type { Built } from './out.js';
import { remnants } from './warrior-arms.js';
import { warriorHead } from './warrior-head.js';
import { fragments, stain } from './warrior-surface.js';
import { cloak } from './warrior-cloak.js';
import { support } from './warrior-support.js';
import { warriorBody } from './warrior-body.js';

export function warrior(near: boolean): Built {
  const o = new Out('marble', !near);
  warriorBody(o);
  remnants(o);
  support(o);
  warriorHead(o);
  cloak(o);
  fragments(o);
  return stain(finish(o, {
    marble: { colour: '#d9cdb2', roughness: .57, metalness: 0 },
    cut: { colour: '#c7b493', roughness: .77, metalness: 0 },
    mantle: { colour: '#d6bf9f', roughness: .62, metalness: 0 },
    rock: { colour: '#b9a98f', roughness: .77, metalness: 0 },
  }));
}
