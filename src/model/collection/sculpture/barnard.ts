/** George Grey Barnard, 96.11. Millimetres in the camera studies, metres in
 * the model. See docs/research/barnard.md for the four views. */
import { bat } from './barnard-bat.js';
import { bodies } from './barnard-body.js';
import { heads } from './barnard-heads.js';
import { stone } from './barnard-stone.js';
import { pointStone } from './barnard-surface.js';
import { finish } from './carve.js';
import { Out } from './out.js';
import type { Built } from './out.js';

export function barnard(near: boolean): Built {
  const out = new Out('marble', !near);
  stone(out);
  const stoneEnd = out.vertexCount;
  bodies(out);
  const figuresEnd = out.vertexCount;
  heads(out);
  const batStart = out.vertexCount;
  bat(out);
  pointStone(out, stoneEnd, figuresEnd, batStart);
  return finish(out, {
    marble: { colour: '#eee8dc', roughness: .39, metalness: 0 },
    rough: { colour: '#e5ddcf', roughness: .73, metalness: 0 },
  });
}
