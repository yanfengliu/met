/** Randolph Rogers, Nydia, The Blind Flower Girl of Pompeii, 99.7.2.
 * See docs/research/nydia.md for the measured views and estimates. */
import { finish } from './carve.js';
import { body } from './nydia-body.js';
import { capital } from './nydia-capital.js';
import { feet } from './nydia-feet.js';
import { folds } from './nydia-folds.js';
import { head } from './nydia-head.js';
import { skirt } from './nydia-skirt.js';
import { tunic } from './nydia-tunic.js';
import { Out } from './out.js';
import type { Built } from './out.js';
import { noise, smooth } from './vec.js';

// DP340535 shows a polished figure with faint rust-coloured inclusions,
// warmer shading on the reed and a darker foot of the stone drum.
function surface({ mesh, colour, finish, partRanges }: Built): void {
  const [a, b] = partRanges['staff']?.[0] ?? [0, 0];
  for (let k = 0; k < colour.length; k += 3) {
    const x = mesh.position[k] ?? 0, y = mesh.position[k + 1] ?? 0, z = mesh.position[k + 2] ?? 0;
    const patch = noise(28 * x + 19 * z, 32 * y - 13 * x, 27 * z);
    const spot = noise(174 * x, 143 * y, 191 * z);
    const cloud = noise(8 * x, 14 * y - 7 * z + patch * .22, 6 * z);
    const foot = smooth(.077, .006, y);
    const reed = k >= 3 * a && k < 3 * b ? 1 : 0;
    const tint = .23 - .142 * smooth(1.02, 1.21, y);
    const rust = smooth(.67, .89, spot) * tint + foot * .041 + .061 * reed;
    const light = .996 + (.016 + .022 * foot) * patch + .022 * cloud - .75 * rust;
    colour[k] = (colour[k] ?? 0) * light;
    colour[k + 1] = (colour[k + 1] ?? 0) * (light - .41 * rust);
    colour[k + 2] = (colour[k + 2] ?? 0) * (light - .93 * rust);
    finish[k / 3 * 2] = .352 + .038 * patch + .12 * foot + .1 * reed + .08 * rust;
  }
}

export function nydia(near: boolean): Built {
  const o = new Out('marble', !near);
  body(o);
  head(o);
  feet(o);
  capital(o);
  skirt(o);
  folds(o);
  tunic(o);
  // Draw round the centre of the circular bed. The projecting elbow
  // moves the centre of the overall depth forward of the bearing.
  for (let i = 2; i < o.pos.length; i += 3) o.pos[i] = (o.pos[i] ?? 0) - 125;
  const marble = finish(o, {
    marble: { colour: '#eee9e1', roughness: .36, metalness: 0 },
  });
  if (near) surface(marble);
  return marble;
}
