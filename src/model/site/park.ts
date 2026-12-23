/** Chapter `site`: the park's trees (./park-trees.ts): the stem and limbs of each, and the plain mass of its crown. */
import type { StepDef } from '../../build/types.js';
import { plantMatrix } from '../../planting/plants.js';
import { PARK_WOOD } from '../../planting/species.js';
import { siteMaterials } from './materials.js';
import { PARK_PLANTS } from './park-trees.js';
import { rockStep } from './rocks.js';

export { rockStep };

export const parkTreesStep: StepDef = {
  id: 'site-trees-park',
  chapter: 'site',
  title: 'Plant the park trees',
  detail: 'Trees fill the wood south of the museum, ring the lawns and line East Drive, kept clear of the facades.',
  build(kit) {
    for (const p of PARK_PLANTS) {
      const shape = PARK_WOOD[p.shape];
      if (shape === undefined) continue;
      const m = plantMatrix(p);
      kit.add(shape.wood, siteMaterials.bark, m);
      kit.add(shape.mass, siteMaterials.crownPark, m);
    }
  },
};
