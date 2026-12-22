/** Restored loutrophoros, hanging mantle and the irregular marble floor. */
import { fringe, pleats, roll } from './aphrodite-drops.js';
import { borders, mantle } from './aphrodite-mantle.js';
import { ground, vessel } from './aphrodite-stone.js';
import type { Out } from './out.js';

export function support(o: Out): void {
  o.as('ground', () => { o.part('ground', () => { ground(o); }); });
  o.as('cloth', () => {
    o.part('vessel', () => { vessel(o); });
    o.part('cloth', () => {
      mantle(o);
      borders(o);
    });
    o.part('roll', () => { roll(o); });
    o.part('panel', () => { pleats(o); });
    o.part('fringe', () => { fringe(o); });
  });
}
