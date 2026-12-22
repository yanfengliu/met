/** Roman marble torso of a youth, 17.230.21, The Met, Gallery 153.
 * Coordinates in millimetres at the top of the charcoal stand. See
 * docs/research/torso.md for the photographic stations and limits. */
import { Cage } from './cage.js';
import { finish, loft } from './carve.js';
import { Out } from './out.js';
import type { Built } from './out.js';
import { body } from './torso-body.js';
import { weather } from './torso-weather.js';
import { stone } from './torso-surface.js';

export function torso(near: boolean): Built {
  const o = new Out('marble', !near);
  const cage = new Cage();
  body(cage);
  o.part('fragment', () => {
    cage.draw(o, near ? 3 : 1, stone);
  });
  const { rough, ochre } = weather(o);
  // Two separate supports are visible in DP-14287-141 and in the room.
  // Their different exposed lengths follow the sloping thigh fractures.
  o.as('metal', () => {
    for (const [x, z, h] of [[-75.5, 3.3, 112], [57.7, 13.4, 263]] as const) {
      o.part('pin', () => {
        loft(o, [[x, 0, z, 17.2, 17.2], [x, .9, z, 18.1, 18.1],
          [x, h, z, 18.1, 18.1]], [14, 44], undefined, (_, t) => .82 + .18 * t, 1);
      });
    }
  });
  const result = finish(o, {
    marble: { colour: '#dbc4a4', roughness: .43, metalness: 0 },
    metal: { colour: '#d6d2c9', roughness: .19, metalness: .88 },
  });
  rough.forEach((r, i) => {
    const stain = ochre[i] ?? 0;
    result.colour[i * 3 + 1] = (1 - .084 * stain) * (result.colour[i * 3 + 1] ?? 0);
    result.colour[i * 3 + 2] = (1 - .26 * stain) * (result.colour[i * 3 + 2] ?? 0);
    result.finish[2 * i] = Math.min(.96, r);
  });
  return result;
}
