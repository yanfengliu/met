/**
 * Chapter `koch-plaza-2014`: the plaza's 106 trees (exterior.md [P5]..[P10]): 52 London planes in four groves, 52 little-leaf lindens clipped as aerial
 * hedges in front of the end pavilions, and a southern magnolia at each end of the steps. Each tree's stem and limbs stand here for the walk and the shadows,
 * with a plain mass for its crown; the page's leaves grow on the same trees (src/planting/planting.ts).
 */
import type { Kit, StepDef } from '../../build/types.js';
import { PLANES, topOf } from '../../planting/kinds.js';
import { ALLEE_LINDENS, FRONT_MAGNOLIAS, GROVE_PLANES } from '../../planting/species.js';
import type { Shape } from '../../planting/species.js';
import { plantMatrix } from '../../planting/plants.js';
import type { PlantedShape } from '../../planting/plants.js';
import { ALLEE_NORTH_MIN_X, ALLEE_ROW_Z_INNER, ALLEE_ROW_Z_OUTER, ALLEE_SOUTH_MAX_X, ALLEE_SPACING, ALLEE_TREES_PER_ROW } from '../frame.js';
import { siteMaterials } from './materials.js';
import { BORDER_HEIGHT, GROVES, MAGNOLIA_X, MAGNOLIA_Z, groveTrees, plazaY } from './plaza.js';
import { seeded } from './random.js';
import { UNIT_BLOCK, blockMatrix, planeMatrix } from './tiles.js';

function plant(kit: Kit, shapes: readonly Shape[], trees: readonly PlantedShape[], bark: typeof siteMaterials.bark, mass: typeof siteMaterials.crownPlane): void {
  for (const p of trees) {
    const shape = shapes[p.shape];
    if (shape === undefined) continue;
    const m = plantMatrix(p);
    kit.add(shape.wood, bark, m);
    kit.add(shape.mass, mass, m);
  }
}

/** A leaf colour a little off its kind's, so that neighbours differ: `spread` either way, more in yellow than in blue. */
function offTint(random: () => number, spread: number): [number, number, number] {
  const light = 1 + spread * (random() - 0.5) * 2;
  const warm = spread * (random() - 0.5) * 2;
  return [light * (1 + 0.9 * warm), light * (1 + 0.25 * warm), light * (1 - 0.6 * warm)];
}

/** No plane rises over this level: the floor picker cuts the second floor at 12.7 m, and one tree over the cut would hide every other of its shape. */
const CLEAR_Y = 12.6;

/** The groves' planes: each takes the next of the shapes, its own size and its own turn, so no two neighbours match. */
export const GROVE_PLANTS: readonly PlantedShape[] = ((): PlantedShape[] => {
  const random = seeded(106);
  const tops = PLANES.map(topOf);
  return GROVES.flatMap(groveTrees).map(([x, z], k) => {
    const [y, shape] = [plazaY(x, z) + BORDER_HEIGHT - 0.05, k % GROVE_PLANES.length];
    return { x, y, z, scale: Math.min(0.88 + 0.24 * random(), (CLEAR_Y - y) / (tops[shape] ?? 1)), yaw: random() * Math.PI * 2, shape, tint: offTint(random, 0.13) };
  });
})();

/** A magnolia at each end of the steps, standing in the facade bed's earth, the south one a little lower. Neither is turned: each has grown away from the block beside it (src/planting/kinds.ts). */
export const MAGNOLIA_PLANTS: readonly PlantedShape[] = [-1, 1].map((s, k) => ({ x: s * MAGNOLIA_X, y: plazaY(s * MAGNOLIA_X, MAGNOLIA_Z) + 0.33, z: MAGNOLIA_Z, scale: 0.96 + 0.04 * k, yaw: 0, shape: k }));

export const groveTreesStep: StepDef = {
  id: 'plaza-grove-trees',
  chapter: 'koch-plaza-2014',
  year: '2014',
  title: 'Plant the groves',
  detail: 'Fifty-two London planes, thirteen to a grove on a grid turned 45° to the avenue, and a magnolia at each end of the steps.',
  build(kit) {
    plant(kit, GROVE_PLANES, GROVE_PLANTS, siteMaterials.barkPlane, siteMaterials.crownPlane);
    plant(kit, FRONT_MAGNOLIAS, MAGNOLIA_PLANTS, siteMaterials.barkMagnolia, siteMaterials.crownMagnolia);
  },
};

export function alleeTrees(): [number, number][] {
  const out: [number, number][] = [];
  for (const z of [ALLEE_ROW_Z_INNER, ALLEE_ROW_Z_OUTER]) {
    for (let k = 0; k < ALLEE_TREES_PER_ROW; k += 1) {
      out.push([ALLEE_NORTH_MIN_X + k * ALLEE_SPACING, z]);
      out.push([ALLEE_SOUTH_MAX_X - k * ALLEE_SPACING, z]);
    }
  }
  return out;
}

/** The lindens stand square to the avenue, turned end for end by turns: the shears keep every crown to one line. */
export const ALLEE_PLANTS: readonly PlantedShape[] = ((): PlantedShape[] => {
  const random = seeded(52);
  return alleeTrees().map(([x, z], k) => ({ x, y: plazaY(x, z), z, scale: 1, yaw: random() < 0.5 ? 0 : Math.PI, shape: (k >> 1) % ALLEE_LINDENS.length, tint: offTint(random, 0.1) }));
})();

export const alleesStep: StepDef = {
  id: 'plaza-allees',
  chapter: 'koch-plaza-2014',
  year: '2014',
  title: 'Plant the linden allées',
  detail: 'Four rows of 13 lindens before the end pavilions, pruned into aerial hedges in line with the facade windows.',
  build(kit) {
    // Each square of gravel lies on the plaza's own slope, its top a centimetre over the paving.
    for (const p of ALLEE_PLANTS) kit.add(UNIT_BLOCK, siteMaterials.gravel, planeMatrix(p.x, p.z, plazaY).multiply(blockMatrix(0, -0.02, 0, 1.6, 0.03, 1.6)));
    plant(kit, ALLEE_LINDENS, ALLEE_PLANTS, siteMaterials.bark, siteMaterials.crownLinden);
  },
};
