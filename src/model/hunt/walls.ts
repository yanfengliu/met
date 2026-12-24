/**
 * Hunt wing, the limestone walls (1898–1900): the pavilion's front wall in two layers (a smooth skin with the arches' outer order and the niches,
 * and the thick body behind it with the inner order), its banded ends (./pier-parts.ts), the flanking extensions' fronts, the side walls on the
 * McKim, Mead & White seams, and the Great Hall's end and west walls up to the extensions' roofs.
 * Evidence: S7 (Schneider 2019) at 1:1 for the arches, piers and extensions; S7 and Hałun 2023 (fountain) for the banded ends; floor map for the hall walls.
 */
import type { Kit, StepDef } from '../../build/types.js';
import { palette } from '../palette.js';
import { wall, type Opening } from '../lib/index.js';
import { against } from '../lib/shown.js';
import {
  ARCH_INNER_SPAN,
  ARCH_OUTER_SPAN,
  ARCH_SKIN,
  ARCH_SPRING_Y,
  BACK_Z,
  BAY_X,
  CORNICE_TOP_Y,
  END_UPPER_WAYS,
  END_WAYS,
  EXT_BASE_TOP_Y,
  EXT_FACE_Z,
  EXT_NORTH_X,
  EXT_PARAPET_Y,
  EXT_SOUTH_X,
  EXT_WALL_T,
  HALL_END_WALL_X,
  HALL_WEST_WALL_Z,
  HALL_WEST_Z,
  HALL_X,
  LANDING,
  SECOND,
  ATTIC_BACK_Z,
  MAIN,
  NAVE_MID_Z,
  NICHE,
  PAIR_X,
  PAVILION_HALF,
  SEAM_PASSAGE_NORTH,
  SEAM_PASSAGE_SOUTH,
  SLAB,
  WALL_BACK_Z,
  WALL_END_W,
  WALL_END_X,
  WALL_Z,
} from './dims.js';
import { wallEnd } from './pier-parts.js';
import { FOUNDATION_TOP } from './podium.js';
import { at, box } from './shapes.js';
import { FLOORING, HALL_DOOR, LINING, SHELL_ARCH, WAY_IN } from './stair-dims.js';

/** Banded rustication on the flanks' base: courses of 0.6 m with 9 cm channels 8 cm deep (S7, S9). */
const RUSTICATION = { course: 0.6, joint: 0.09, depth: 0.08 } as const;

/** Top of the Great Hall's end and west walls: the wings' roofs lie over it, and from there the attic runs up along the hall's flanks (./entablature.ts) and across its back (./roof.ts). */
export const HALL_WALL_TOP_Y = CORNICE_TOP_Y + 0.1;
/** Top of the stair hall's walls, over the crown of its barrel vault (./stair-dims.ts), where its pitched roof sits. */
export const STAIR_GABLE_TOP_Y = 23.2;

const SKIN_HALF = WALL_END_X - WALL_END_W;
const WALL_H = CORNICE_TOP_Y - LANDING;

/** How deep the niches' openings go into the wall's body. */
const NICHE_DEPTH = NICHE.width / 2 + 0.06 - ARCH_SKIN;

/** The niches' openings, 2 cm clear of the linings that fill them (./pier-parts.ts), as deep as the half drum needs behind the skin. */
const nicheOpenings = (depth?: number): Opening[] =>
  PAIR_X.map((x) => ({ shape: 'arch', x, y: NICHE.sill - 0.02 - LANDING, width: NICHE.width + 0.04, height: NICHE.top - NICHE.sill + 0.04, ...(depth === undefined ? {} : { depth }) }));

function skinOpenings(): Opening[] {
  const arches: Opening[] = BAY_X.map((x) => ({ shape: 'arch', x, y: 0, width: ARCH_OUTER_SPAN, height: ARCH_SPRING_Y + ARCH_OUTER_SPAN / 2 - LANDING }));
  return [...arches, ...nicheOpenings()];
}

/** The pavilion's front: skin (outer order, niches) and body (inner order), both from the landing to the cornice top, and the banded ends. The piers between are smooth ashlar with fine joints (S7, S10). */
function pavilionFront(kit: Kit): void {
  const skin = wall({ width: 2 * SKIN_HALF, height: WALL_H, thickness: ARCH_SKIN, openings: skinOpenings(), detail: 'high' });
  kit.add(against(skin, ['-z', -ARCH_SKIN]), palette.limestone, at(0, LANDING, WALL_Z));
  const body = wall({
    width: 2 * PAVILION_HALF - 0.04,
    height: WALL_H,
    thickness: -WALL_BACK_Z - ARCH_SKIN,
    openings: [
      ...BAY_X.map((x): Opening => ({ shape: 'arch', x, y: 0, width: ARCH_INNER_SPAN, height: ARCH_SPRING_Y + ARCH_INNER_SPAN / 2 - LANDING })),
      ...nicheOpenings(NICHE_DEPTH),
    ],
    detail: 'high',
  });
  // The niches' linings hide the backs of their openings.
  kit.add(against(body, ['+z', -NICHE_DEPTH]), palette.limestone, at(0, LANDING, WALL_Z - ARCH_SKIN));
  for (const s of [-1, 1]) kit.add(wallEnd(FOUNDATION_TOP), palette.limestone, at(s * WALL_END_X, 0, WALL_Z, s < 0 ? -Math.PI / 2 : 0));
}

/** S7 at the pavilion's ends, read on the wings' own plane: openings 1.5 m wide with their heads at Y 9.12, 5.7 m either side of each wing's middle; the planting hides their sills. */
export const EXT_WINDOW = { width: 1.5, sill: 5.4, height: 3.72, offset: 5.7, groundWidth: 1.3, groundSill: 1.2, groundHeight: 1.9 } as const;

/** One extension front, X from x0 to x1: rusticated base with ground-floor windows and two tall windows, up to the parapet; its bands and panels are in ./pier-parts.ts. */
function extensionFront(kit: Kit, x0: number, x1: number): void {
  const width = x1 - x0;
  const cx = (x0 + x1) / 2;
  const openings: Opening[] = [];
  for (const s of [-1, 1]) {
    openings.push({ x: s * EXT_WINDOW.offset, y: EXT_WINDOW.groundSill, width: EXT_WINDOW.groundWidth, height: EXT_WINDOW.groundHeight });
    openings.push({ x: s * EXT_WINDOW.offset, y: EXT_WINDOW.sill, width: EXT_WINDOW.width, height: EXT_WINDOW.height });
  }
  // From the footings (below the site's excavation pad) to the parapet: openings and rustication are measured from grade, so shift them by the depth.
  const depth = -FOUNDATION_TOP;
  const shifted = openings.map((o) => ({ ...o, y: (o.y ?? 0) + depth }));
  const front = wall({ width, height: EXT_PARAPET_Y + depth, thickness: EXT_WALL_T, openings: shifted, rustication: { ...RUSTICATION, start: depth + RUSTICATION.course, stop: depth + EXT_BASE_TOP_Y - 0.35 } });
  // Its inner end stands on the pavilion.
  kit.add(against(front, x1 < 0 ? ['+x', width / 2] : ['-x', -width / 2]), palette.limestone, at(cx, FOUNDATION_TOP, EXT_FACE_Z));
}

/** The Great Hall's end walls (doors at both floors) and west wall (the stair's arch and the way in under it, doors), up to the wings' roofs. */
function hallWalls(kit: Kit, floor: number): void {
  const height = HALL_WALL_TOP_Y - floor;
  const lift = MAIN - floor;
  // End walls, laid along Z: on the main floor the ways out to the galleries, wider than they are clear by their lining (./hall-ways.ts), and the balcony's doors.
  // Alike to either side of the hall's axis, so the same geometry serves both ends; plain wall runs on from there to the west wall's back.
  const run = WALL_BACK_Z - NAVE_MID_Z;
  const open = (x: number, y: number, half: number, head: number): Opening => ({ x, y, width: 2 * half, height: head });
  const end = wall({
    width: 2 * run,
    height,
    thickness: HALL_END_WALL_X - HALL_X,
    openings: [
      ...END_WAYS.at.map((x) => open(x, lift, END_WAYS.half + END_WAYS.lining, END_WAYS.head + END_WAYS.lining)),
      ...END_UPPER_WAYS.map(({ z, half, head }) => open(z - NAVE_MID_Z, SECOND - floor, half, head)),
    ],
  });
  for (const s of [-1, 1]) {
    kit.add(end, palette.limestone, at(s * HALL_X, floor, NAVE_MID_Z, (-s * Math.PI) / 2));
    box(kit, palette.limestone, [Math.min(s * HALL_X, s * HALL_END_WALL_X), floor, HALL_WEST_WALL_Z], [Math.max(s * HALL_X, s * HALL_END_WALL_X), floor + height, NAVE_MID_Z - run]);
  }
  // West wall: the way in to the Grand Staircase, the arch over it and the doorways beside both (./stair-bay.ts), and a door to the galleries behind each side bay's
  // aisle. Over the wings' roofs it rises on as the stair hall's gable.
  const balcony = SECOND - floor;
  const west = wall({
    width: 2 * HALL_END_WALL_X,
    height,
    thickness: HALL_WEST_Z - HALL_WEST_WALL_Z,
    openings: [
      { x: 0, y: lift - FLOORING, width: 2 * (WAY_IN.half + LINING), height: balcony + WAY_IN.head + LINING - lift + FLOORING },
      { shape: 'arch', x: 0, y: balcony - FLOORING, width: 2 * SHELL_ARCH.half, height: SHELL_ARCH.spring + SHELL_ARCH.half + FLOORING },
      ...[-HALL_DOOR.x, HALL_DOOR.x].flatMap((x): Opening[] => [
        { x, y: lift - FLOORING, width: 2 * (HALL_DOOR.half + LINING), height: balcony + HALL_DOOR.low + LINING - lift + FLOORING },
        { x, y: balcony - FLOORING, width: 2 * (HALL_DOOR.half + LINING), height: HALL_DOOR.head + LINING + FLOORING },
      ]),
      { x: -16, y: lift, width: 2.0, height: 4.4 },
      { x: 16, y: lift, width: 2.0, height: 4.4 },
    ],
  });
  kit.add(against(west, ['+z', 0]), palette.limestone, at(0, floor, HALL_WEST_Z));
  box(kit, palette.limestone, [-4.55, HALL_WALL_TOP_Y - 0.02, HALL_WEST_WALL_Z], [4.55, STAIR_GABLE_TOP_Y, HALL_WEST_Z]);
  // The front wall's body rises behind the attic.
  box(kit, palette.limestone, [-PAVILION_HALF + 0.02, CORNICE_TOP_Y, WALL_BACK_Z], [PAVILION_HALF - 0.02, HALL_WALL_TOP_Y, ATTIC_BACK_Z]);
}

const SEAM_WALL_T = 1.2;

/**
 * A side wall on a McKim, Mead & White seam, from the core's east face (BACK_Z) to the extension's front, `floor` to `top`, with its main-floor passage (dims.ts SEAM_PASSAGE_*)
 * from the main floor to the underside of the second floor. `x` is its face toward the hall; `side` is +1 for the north wall (its body to +X), −1 for the south.
 */
function seamWall(kit: Kit, x: number, side: 1 | -1, passage: { readonly z0: number; readonly z1: number }, floor: number, top: number): void {
  const z0 = BACK_Z;
  const z1 = EXT_FACE_Z - 0.02;
  const mid = (z0 + z1) / 2;
  // Turned so the wall runs along Z, its front face on X = x toward the hall: in its own frame, x then runs toward +Z on the north wall and −Z on the south.
  const along = (z: number): number => side * (z - mid);
  const geometry = wall({
    width: z1 - z0,
    height: top - floor,
    thickness: SEAM_WALL_T,
    openings: [{ x: (along(passage.z0) + along(passage.z1)) / 2, y: MAIN - floor, width: passage.z1 - passage.z0, height: SECOND - SLAB - MAIN }],
  });
  kit.add(geometry, palette.limestone, at(x, floor, mid, (-side * Math.PI) / 2));
}

export const wallSteps: readonly StepDef[] = [
  {
    id: 'hunt-walls',
    chapter: 'hunt-1902',
    year: '1899',
    title: 'Raise the limestone walls',
    detail: "Indiana limestone walls rise on the steel frame: the pavilion's thick front with its three arched openings and niches, its banded end piers, and the lower flanking wings.",
    build(kit) {
      pavilionFront(kit);
      extensionFront(kit, EXT_SOUTH_X, -PAVILION_HALF);
      extensionFront(kit, PAVILION_HALF, EXT_NORTH_X);
      const top = EXT_PARAPET_Y;
      const floor = MAIN - SLAB;
      // Side walls on the McKim, Mead & White seams, each with the main floor's passage into the wing beyond, and the extensions' inner walls against the hall.
      seamWall(kit, EXT_SOUTH_X + SEAM_WALL_T, -1, SEAM_PASSAGE_SOUTH, floor, top);
      seamWall(kit, EXT_NORTH_X - SEAM_WALL_T, 1, SEAM_PASSAGE_NORTH, floor, top);
      hallWalls(kit, floor);
    },
  },
];
