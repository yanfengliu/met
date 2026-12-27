/**
 * The Iris and B. Gerald Cantor Roof Garden (opened 1 August 1987; history.md, Chronology) and the Wallace Wing's glass, last of the wing. Both are read on the
 * architects' aerial photograph (exterior.md section 7) and drawn in ../roofscape/roof-garden.ts and ../roofscape/wallace-roofs.ts.
 */
import type { Kit, StepDef } from '../../build/types.js';
import { barkMaterial } from '../../planting/bark.js';
import { massMaterial } from '../../planting/mass-material.js';
import { plantMatrix } from '../../planting/plants.js';
import { CANTOR_TREES } from '../../planting/species.js';
import { cached } from '../lib/cache.js';
import { sheet } from '../lib/sheet.js';
import { CANTOR_PLANTS, roofGarden } from '../roofscape/roof-garden.js';
import { roofed } from '../roofscape/sheets.js';
import { panes, skyGlass } from '../roofscape/sky-glass.js';
import { wallaceGlass, wallaceSteel } from '../roofscape/wallace-roofs.js';
import { mat } from './materials.js';
import { at, bar, boxAt, UNIT_BOX } from './shapes.js';
import { ROOF_LIGHTS, WALLACE_ROOF_Y } from './wallace-plan.js';

const CHAPTER = 'roche-south-1990' as const;

// Keep the same bark and leaf colours as the park, but take the section plane with the roof.
const bark = barkMaterial('cantorBark', 'ridged');
const crown = massMaterial('cantorCrown', [0.07, 0.125, 0.034]);
bark.userData['sectionCut'] = true;
crown.userData['sectionCut'] = true;

/** The rafters under the slope over the tall gallery: their width, their depth, and how far their middles lie under the glass. */
const [RAFTER, RAFTER_DEEP, RAFTER_DROP] = [0.09, 0.22, 0.17];

function glass(kit: Kit): void {
  kit.add(cached('wallace-glass', {}, () => panes(wallaceGlass())), skyGlass, at(0, 0, 0));
  for (const [a, b] of wallaceSteel()) kit.add(UNIT_BOX, mat.steel, bar([a[0], a[1] - RAFTER_DROP, a[2]], [b[0], b[1] - RAFTER_DROP, b[2]], RAFTER, RAFTER_DEEP));
  // A diffusing laylight under each opening in the galleries' roof, flush with the roof's underside.
  for (const [x0, z0, x1, z1] of ROOF_LIGHTS) kit.add(UNIT_BOX, mat.laylight, boxAt([x0 + 0.2, WALLACE_ROOF_Y - 0.68, z0 + 0.2], [x1 - 0.2, WALLACE_ROOF_Y - 0.6, z1 - 0.2]));
}

export const roofGardenSteps: readonly StepDef[] = [
  {
    id: 'roof-garden',
    chapter: CHAPTER,
    year: '1987',
    title: 'Cantor Roof Garden',
    detail: 'The Iris and B. Gerald Cantor Roof Garden on the Wallace Wing: a pale paved terrace over the park with clipped hedges, small trees and a lift house. Closed in 2025.',
    build: (kit) => {
      roofed(kit, 'roof-garden', roofGarden);
      for (const plant of CANTOR_PLANTS) {
        const shape = CANTOR_TREES[plant.shape];
        if (shape === undefined) throw new Error('Missing a Cantor tree shape.');
        const matrix = plantMatrix(plant);
        kit.add(shape.wood, bark, matrix);
        // The frayed clumps consist of loose tilted faces (wood.ts, apart). Clip them without a solid cap.
        kit.add(sheet(shape.mass), crown, matrix);
      }
    },
  },
  {
    id: 'wallace-glass',
    chapter: CHAPTER,
    year: '1987',
    title: 'Wallace Wing glass to the park',
    detail: 'A slope of mirror glass over the tall gallery behind the park wall, a second one below the roof garden, and laylights over the second-floor galleries.',
    build: glass,
  },
];
