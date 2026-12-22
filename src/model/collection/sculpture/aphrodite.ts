/** L.2023.5, Greek and Roman Art, Gallery 153. See docs/research/aphrodite.md. */
import { aphroditeBody } from './aphrodite-body.js';
import { struts } from './aphrodite-hands.js';
import { aphroditeHead } from './aphrodite-head.js';
import { marble } from './aphrodite-marble.js';
import { support } from './aphrodite-support.js';
import { finish } from './carve.js';
import { Out } from './out.js';
import type { Built } from './out.js';

export function aphrodite(near: boolean): Built {
  const o = new Out('marble', !near);
  aphroditeBody(o);
  struts(o);
  aphroditeHead(o);
  support(o);
  return marble(finish(o, {
    marble: { colour: '#e0d6c8', roughness: .49, metalness: 0 },
    ground: { colour: '#aa9e8e', roughness: .74, metalness: 0 },
    cloth: { colour: '#e1d9cb', roughness: .54, metalness: 0 },
  }));
}
