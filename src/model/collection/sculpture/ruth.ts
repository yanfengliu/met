/** Rogers, Ruth Gleaning, 99.7.1. See docs/research/court-sculpture.md. */
import { finish } from './carve.js';
import { Out } from './out.js';
import type { Built } from './out.js';
import { ruthBody } from './ruth-body.js';
import { ground } from './ruth-ground.js';
import { ruthMantle } from './ruth-mantle.js';
import { ruthHead } from './ruth-head.js';
import { ruthWheat } from './ruth-wheat.js';
import { ruthSkirt } from './ruth-skirt.js';

export function ruth(near: boolean): Built {
  const o = new Out('marble', !near);
  ruthBody(o);
  ruthMantle(o);
  ruthHead(o);
  ruthSkirt(o);
  ruthWheat(o);
  ground(o);
  return finish(o, {
    marble: { colour: '#eee8dc', roughness: .39, metalness: 0 },
    ground: { colour: '#e6ded1', roughness: .72, metalness: 0 },
  });
}
