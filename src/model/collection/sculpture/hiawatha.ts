/** Augustus Saint-Gaudens, Hiawatha, 2001.641. The ground, stump and
 * figure share a single block of marble. The inscribed plinth is below it. */
import { finish } from './carve.js';
import { hiawathaBody } from './hiawatha-body.js';
import { hiawathaBow } from './hiawatha-bow.js';
import { hiawathaHead } from './hiawatha-head.js';
import { hiawathaHide } from './hiawatha-hide.js';
import { hiawathaIvy } from './hiawatha-ivy.js';
import { hiawathaLegs } from './hiawatha-legs.js';
import { planes } from './hiawatha-planes.js';
import { hiawathaRock } from './hiawatha-rock.js';
import { Out } from './out.js';
import type { Built } from './out.js';
import { noise, smooth } from './vec.js';

/** Cloudy iron staining and wear on the more exposed, upward-facing
 * planes. The material shader adds the fine grain at the fitted scale. */
function weather(out: Out): void {
  for (let k = 0; k < out.vertexCount; k++) {
    const j = k * 3, x = out.pos[j] ?? 0, y = out.pos[j + 1] ?? 0, z = out.pos[j + 2] ?? 0;
    const wash = noise(x * .018, y * .016, z * .015);
    const stain = noise(x * .039, y * .046, z * .041);
    const exposed = Math.max(0, out.nor[j + 1] ?? 0);
    const spots = smooth(.24, .93, stain + .26 * wash) * (.136 + .135 * exposed);
    out.shade[k] = (out.shade[k] ?? 1) * (.973 + .067 * wash - spots);
  }
}

export function hiawatha(near: boolean): Built {
  const out = new Out('marble', !near);
  hiawathaBody(out);
  planes(out, 0);
  const first = out.vertexCount;
  hiawathaLegs(out);
  planes(out, first, true);
  hiawathaHead(out);
  hiawathaRock(out);
  hiawathaHide(out);
  hiawathaBow(out);
  hiawathaIvy(out);
  weather(out);
  return finish(out, {
    marble: { colour: '#eae4d8', roughness: .509, metalness: 0 },
    stone: { colour: '#e4dbcb', roughness: .728, metalness: 0 },
    hide: { colour: '#e8dfcf', roughness: .568, metalness: 0 },
  });
}
