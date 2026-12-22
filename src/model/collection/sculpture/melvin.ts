/**
 * Mourning Victory from the Melvin Memorial. The Met 15.75, French and the
 * Piccirilli brothers. Local +Z faces the visitor. See docs/research/melvin.md.
 */
import type { Built } from './out.js';
import { Marble } from './melvin-marble.js';
import { block, feathers } from './melvin-block.js';
import { figure } from './melvin-figure.js';
import { hair } from './melvin-hair.js';
import { laurel } from './melvin-laurel.js';
import { dress } from './melvin-dress.js';
import { foot } from './melvin-foot.js';
import { flag } from './melvin-flag.js';
import { trainAndPocket } from './melvin-train.js';
import { folds } from './melvin-folds.js';
import { finishStone } from './melvin-finish.js';
import { signature } from './melvin-signature.js';
import { portrait } from './melvin-portrait.js';

export function melvin(near: boolean): Built {
  const b = new Marble(near);
  b.part('block', () => { block(b); });
  if (near) b.part('signature', () => { signature(b); });
  b.part('feathers', () => { feathers(b); });
  flag(b);
  folds(b);
  trainAndPocket(b);
  figure(b);
  dress(b);
  b.part('foot', () => { foot(b); });
  b.part('hair', () => { hair(b); });
  b.part('portrait', () => { portrait(b); });
  b.part('laurel', () => { laurel(b); });
  return finishStone(b.finish({ marble: { colour: '#e9e5db', roughness: .47, metalness: 0 } }), near);
}
