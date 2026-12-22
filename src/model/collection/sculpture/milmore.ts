/**
 * The Met 26.120, French's Milmore Memorial as carved by the Piccirilli brothers.
 * Built in metres, facing +Z. See docs/research/milmore.md for DT96 and both side views.
 */
import type { Built } from './out.js';
import { Stone } from './milmore-stone.js';
import { screen, sphinx } from './milmore-ground.js';
import { wings } from './milmore-wings.js';
import { angel } from './milmore-angel.js';
import { sculptor } from './milmore-sculptor.js';
import { hands } from './milmore-hands.js';
import { faces } from './milmore-faces.js';

export function milmore(near: boolean): Built {
  const b = new Stone(near);
  b.part('arch', () => { screen(b); });
  b.part('sphinx', () => { sphinx(b); });
  b.part('wings', () => { wings(b); });
  angel(b);
  sculptor(b);
  hands(b);
  faces(b);
  return b.finish({ marble: { colour: '#ebe4d8', roughness: .45, metalness: 0, shading: .85 } });
}
