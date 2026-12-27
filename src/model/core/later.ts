/**
 * The core area's later steps: the Medieval Sculpture Hall of 1936-39 inside the Vaux building, with the Valladolid choir screen installed in 1956
 * (chapter `mckim-mead-white-1926`; interior.md, "The Medieval Sculpture Hall"), and the European Paintings galleries as they
 * reopened in 2023 under renewed skylights (chapter `koch-plaza-2014`; interior.md and exterior.md [R2]: 30,000 sq ft of laminated insulated glass by
 * Beyer Blinder Belle), then the rooms of the other galleries on the lines of the floor map (../galleries/room-shell.ts).
 */
import { Matrix4 } from 'three';

import type { StepDef } from '../../build/types.js';
import { cached } from '../lib/cache.js';
import { coreRoofs, oldFrontSheet } from '../roofscape/core-roofs.js';
import { roofed } from '../roofscape/sheets.js';
import { skyGlass } from '../roofscape/sky-glass.js';
import { galleryRoomsStep } from '../galleries/room-shell.js';
import { medievalGalleries } from '../medieval/index.js';
import { choirScreen } from './choir-screen.js';
import { europeanPaintingsRooms, laylightsGlass } from './galleries.js';
import { hallFittings } from './medieval-fittings.js';
import { hallArcades, hallClerestoryVault, hallFloor, hallPiers } from './medieval-hall.js';

const HALL = 'mckim-mead-white-1926';

export const medievalHallSteps: readonly StepDef[] = [
  {
    id: 'medieval-hall-floor',
    chapter: HALL,
    year: '1939',
    title: 'Lay the Medieval Sculpture Hall floor',
    detail: "Otto R. Eggers's hall fills Vaux's central hall; first a floor of large flagstones, olive, grey and brown.",
    build: hallFloor,
  },
  {
    id: 'medieval-hall-piers',
    chapter: HALL,
    year: '1939',
    title: 'Raise two rows of piers in six bays',
    detail: 'Fourteen square piers of warm grey stone with a shaft in each corner, the end ones against the end walls.',
    build: hallPiers,
  },
  {
    id: 'medieval-hall-arcades',
    chapter: HALL,
    year: '1939',
    title: 'Turn the pointed arcades to the aisles',
    detail: 'Moulded, slightly pointed arches between the piers open the nave to its aisles, under the picture galleries of the second floor.',
    build: hallArcades,
  },
  {
    id: 'medieval-hall-clerestory-vault',
    chapter: HALL,
    year: '1939',
    title: 'Build the clerestory and the vault',
    detail: 'Tall round-headed windows under a white barrel vault that rests on corbels between them, and plaster end walls with their doorways and a balcony; the hall opens in January 1939.',
    build: hallClerestoryVault,
  },
  {
    id: 'medieval-hall-choir-screen',
    chapter: HALL,
    year: '1956',
    title: 'Install the Valladolid choir screen',
    detail: 'The 1763 wrought-iron screen from Valladolid Cathedral, 15.85 m high and 12.80 m wide, gilded and painted, across the nave; tapestries, altarpieces and banners round it.',
    build: (kit) => {
      choirScreen(kit);
      hallFittings(kit);
    },
  },
  {
    id: 'medieval-galleries',
    chapter: HALL,
    title: 'Fit out the medieval galleries',
    detail: "Plaster, marble and terrazzo over the bare walls and floors between the Great Hall and the hall: Byzantine art round the Grand Staircase, the canopy room, and the treasury to the north.",
    build: medievalGalleries,
  },
];

export const europeanPaintingsGlazing2023Steps: readonly StepDef[] = [
  {
    id: 'skylights-2023',
    chapter: 'koch-plaza-2014',
    year: '2023',
    title: 'Reopen the European Paintings galleries',
    detail: 'New skylights over every gallery, about 30,000 sq ft, replaced from 2018; the rooms reopen in November 2023 with coves, laylights, moved doorways and new wall colours.',
    build: (kit) => {
      europeanPaintingsRooms(kit);
      for (const block of ['a', 'b', 'c'] as const) laylightsGlass(kit, block);
      roofed(kit, 'core', coreRoofs);
      kit.add(cached('old-front-glass', {}, oldFrontSheet), skyGlass, new Matrix4());
    },
  },
  galleryRoomsStep,
];
