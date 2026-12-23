/** 03.12.17, a late Classical draped woman. See docs/research/draped-woman.md. */
import { finish } from './carve.js';
import { arms } from './draped-woman-arms.js';
import { chiton } from './draped-woman-chiton.js';
import { ends } from './draped-woman-ends.js';
import { ground } from './draped-woman-ground.js';
import { mantle } from './draped-woman-mantle.js';
import { stone } from './draped-woman-surface.js';
import { wrap } from './draped-woman-wrap.js';
import { Out } from './out.js';
import type { Built } from './out.js';

export function drapedWoman(near: boolean): Built {
  const o = new Out('marble', !near);
  ground(o);
  chiton(o);
  arms(o);
  mantle(o);
  wrap(o);
  ends(o);
  return stone(finish(o, {
    marble: { colour: '#e4d8bd', roughness: .51, metalness: 0 },
    bed: { colour: '#c7b79a', roughness: .68, metalness: 0 },
    plaster: { colour: '#e6dcc7', roughness: .79, metalness: 0 },
    break: { colour: '#cdbb9d', roughness: .74, metalness: 0 },
    hole: { colour: '#443328', roughness: .8, metalness: 0 },
  }));
}
