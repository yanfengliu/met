/**
 * The Great Hall (1897–1902), floor, piers and balcony: the terrazzo floor, the eight piers and the walls between them, the balcony on all four sides at
 * the second floor, and the Ionic columns that carry it: four in the middle of each long wall, four across each end, and a pair inside the entrance.
 * Plan: the floor map in the canonical frame (docs/research/interior.md, The Great Hall). Sizes and forms: ./hall-dims.ts, read from P1 and P2.
 */
import type { Kit, StepDef } from '../../build/types.js';
import { HALL_COLUMNS, IONIC_D } from './colonnade.js';
import { ARCH_INNER_SPAN, BAY_X, HALL_WEST_Z, HALL_X, MAIN, NAVE_MID_Z, SCREEN_Z, WALL_BACK_Z } from './dims.js';
import { balconyEdge } from './hall-balustrade.js';
import { lazy } from './hall-build.js';
import { hallColumn } from './hall-column.js';
import { ARCH_R, BAYS, BAY_HALF, COLUMN_PITCH, COLUMN_TOP, EDGE_SET, END_EDGE_X, RUN_HALF, SIDES } from './hall-dims.js';
import { hall } from './hall-materials.js';
import { piers } from './hall-piers.js';
import { balconyFloor, walls } from './hall-walls.js';
import { at, box } from './shapes.js';
import * as THREE from 'three';

export { HALL_NICHE } from './hall-niche.js';

/** The floor's thickness over the podium. */
const FLOOR_T = 0.03;

function floor(kit: Kit): void {
  box(kit, hall.floor, [-HALL_X, MAIN - FLOOR_T, HALL_WEST_Z], [HALL_X, MAIN, WALL_BACK_Z]);
  // The field runs on through each of the facade's arches to its screen, flush with the top of the steps inside the arch.
  for (const x of BAY_X) box(kit, hall.floor, [x - ARCH_INNER_SPAN / 2, MAIN - FLOOR_T, WALL_BACK_Z], [x + ARCH_INNER_SPAN / 2, MAIN, SCREEN_Z]);
}

const sideEdge = lazy(() => balconyEdge({ half: RUN_HALF, pitch: COLUMN_PITCH.side }));
const endEdge = lazy(() => balconyEdge({ half: ARCH_R, pitch: COLUMN_PITCH.end }));
const column = lazy(() => hallColumn(IONIC_D, COLUMN_TOP - MAIN));

function balcony(kit: Kit): void {
  balconyFloor(kit);
  for (const [x, z] of HALL_COLUMNS) kit.add(column(), hall.trim, at(x, MAIN, z));
  for (const side of SIDES) {
    for (const bay of BAYS) {
      const m = at(bay.x, 0, side.z + side.out * EDGE_SET, side.out > 0 ? Math.PI : 0);
      kit.add(sideEdge(), hall.carved, m.multiply(new THREE.Matrix4().makeScale(bay.half / BAY_HALF, 1, 1)));
    }
  }
  for (const s of [-1, 1]) kit.add(endEdge(), hall.carved, at(s * END_EDGE_X, 0, NAVE_MID_Z, s > 0 ? -Math.PI / 2 : Math.PI / 2));
}

export const hallSteps: readonly StepDef[] = [
  {
    id: 'great-hall-floor',
    chapter: 'hunt-1902',
    year: '1900',
    title: 'Lay the Great Hall floor',
    detail: 'The main floor of the Great Hall, 61 by 29 m: buff terrazzo poured in large fields between bands of a redder mix, with thin brown-red lines that draw an octagon in every bay.',
    build: floor,
  },
  {
    id: 'great-hall-piers',
    chapter: 'hunt-1902',
    year: '1900',
    title: "Raise the Great Hall's piers and walls",
    detail: 'Eight limestone piers rise on the long walls to the moulded imposts of the arches; the centre four hold gabled niches under medallions, and walls between tall openings close the side bays.',
    build(kit) {
      piers(kit);
      walls(kit);
    },
  },
  {
    id: 'great-hall-balcony',
    chapter: 'hunt-1902',
    year: '1901',
    title: 'Build the balcony and its Ionic colonnades',
    detail: 'The balcony runs round all four sides at the second floor on rows of fluted Ionic columns, behind a carved frieze and a balustrade of stone panels pierced in a crossed-petal pattern.',
    build: balcony,
  },
];
