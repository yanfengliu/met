/**
 * Hunt facade, Karl Bitter's sculpture and the carved trim (1901–1902): six portrait medallions in the arches' spandrels, a helmeted head of Athena on each
 * keystone, four women who carry the flanks' entablature (./figures.ts), and the niches, bands and panels of the piers between them (./pier-parts.ts).
 * The niches stay empty (exterior.md H13).
 */
import * as THREE from 'three';

import type { StepDef } from '../../build/types.js';
import { palette } from '../palette.js';
import { HUNT_MEDALLION_CENTRE_Y } from '../frame.js';
import { ARCH_OUTER_SPAN, ARCH_SPRING_Y, BAY_X, EXT_ARCHITRAVE_H, EXT_FACE_Z, EXT_NORTH_X, EXT_ORDER_BOTTOM_Y, EXT_SOUTH_X, PAIR_X, PAVILION_HALF, WALL_Z } from './dims.js';
import { athenaKey, caryatid, CARYATID_H, medallions } from './figures.js';
import { FLANK_WOMAN_X, flankDressing, pierDressing } from './pier-parts.js';
import { at, scaled } from './shapes.js';

/** How far the medallions' middles stand from each arch's axis (front-axis zoomed). */
const MEDALLION_X = 4.92;
/** The keys hang this far below the arches' crowns (front-axis zoomed: Y 18.25). */
const KEY_DROP = 0.15;
/** The women stand on the blocks of ./pier-parts.ts and reach the architrave over them. */
const WOMAN_FOOT_Y = 13.72;

export const sculptureSteps: readonly StepDef[] = [
  {
    id: 'hunt-sculpture',
    chapter: 'hunt-1902',
    year: '1902',
    title: "Carve Bitter's medallions, masks and caryatids",
    detail: "Karl Bitter's six portrait medallions of old masters fill the spandrels, a head of Athena crowns each keystone, and four caryatids stand on the wings for painting, sculpture, architecture and music.",
    build(kit) {
      const stone = palette.limestone;
      kit.add(medallions(BAY_X.flatMap((x) => [-1, 1].map((s) => [x + s * MEDALLION_X, HUNT_MEDALLION_CENTRE_Y] as const))), stone, at(0, 0, WALL_Z));
      for (const x of BAY_X) kit.add(athenaKey(), stone, at(x, ARCH_SPRING_Y + ARCH_OUTER_SPAN / 2 - KEY_DROP, WALL_Z));
      for (const x of PAIR_X) kit.add(pierDressing(), stone, at(x, 0, WALL_Z));
      kit.add(flankDressing(), stone, new THREE.Matrix4());
      const stretch = (EXT_ORDER_BOTTOM_Y - EXT_ARCHITRAVE_H - WOMAN_FOOT_Y) / CARYATID_H;
      for (const [x0, x1] of [[EXT_SOUTH_X, -PAVILION_HALF], [PAVILION_HALF, EXT_NORTH_X]] as const) {
        for (const s of [-1, 1] as const) kit.add(caryatid(s), stone, scaled((x0 + x1) / 2 + s * FLANK_WOMAN_X, WOMAN_FOOT_Y, EXT_FACE_Z + 0.02, 1.08, stretch, 1.08));
      }
    },
  },
];
