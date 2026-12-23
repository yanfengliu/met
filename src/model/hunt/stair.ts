/**
 * The Grand Staircase (1902): two broad flights and a landing rising west from the Great Hall between rusticated walls; at the second floor fluted columns on
 * the shelves over those walls carry an entablature with a deep modillioned cornice, before an arcade of five arches on each side that opens onto the
 * galleries beside the stair; a white barrel vault lit from behind the cornice; the arch into the cross hall at the head, whose back wall opens on the axis
 * into gallery 600 through a round-arched doorway, the passage running on through the core's east wall, on which it stands, lined in granite
 * (src/model/core/vaux-east.ts).
 * Evidence: P3 (颐园居 2024) and interior-images.md #8, #9, #82, #83 and #89 (docs/research/interior.md, The Grand Staircase); sizes in ./stair-dims.ts, parts in
 * ./stair-walls.ts (flights and side walls), ./stair-rails.ts, ./stair-tablets.ts, ./stair-column.ts, ./stair-arcade.ts, ./stair-carving.ts, ./stair-vault.ts and ./stair-ends.ts.
 */
import type * as THREE from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { palette } from '../palette.js';
import { CROSS_HALL_FRONT_Z, HALL_WEST_WALL_Z, HALL_WEST_Z, MAIN, SECOND, STAIR_FOOT_Z, STAIR_RISERS } from './dims.js';
import { lazy } from './hall-build.js';
import { hall } from './hall-materials.js';
import { GALLERY_ROOF_Y } from './roof.js';
import { at, box } from './shapes.js';
import { arcadeWall, BALUSTER, BALUSTERS, bay } from './stair-arcade.js';
import { stairColumn, stairPier } from './stair-column.js';
import { ARCADE, COLUMN, CORNER_ALONG, LOW_ARCH, MID_Z, RISE, VAULT, WALL } from './stair-dims.js';
import { crossHall, ends, turnedBalusters } from './stair-ends.js';
import { sideGalleries } from './stair-galleries.js';
import { stair } from './stair-materials.js';
import { entablature, vault } from './stair-vault.js';
import { handrails } from './stair-rails.js';
import { tabletMarble, tablets } from './stair-tablets.js';
import { ARCH_X, COURSE, SIDE_WALLS, sideWalls, steps } from './stair-walls.js';
import { STAIR_GABLE_TOP_Y } from './walls.js';

/** The landing's level. */
export const STAIR_LANDING_Y = MAIN + STAIR_RISERS.lower * RISE;
/** The stair hall's side walls rise past the vault to the pitched roof, and their outer faces over the galleries' roofs. */
export const STAIR_WALL_TOP_Y = STAIR_GABLE_TOP_Y;
export const STAIR_HALL_OUTER_X = 5.15;

/** The two sides, north then south: a frame with x along the wall from the room's middle, y from the second floor, z into the stair from `x` off the axis. */
const side = (s: -1 | 1, x: number): THREE.Matrix4 => at(s * x, SECOND, MID_Z, s > 0 ? -Math.PI / 2 : Math.PI / 2);
const SIDES = [1, -1] as const;

const walls = lazy(sideWalls);
const flights = lazy(steps);
const rails = lazy(() => handrails(SIDE_WALLS));
const names = lazy(() => tablets(SIDE_WALLS, ARCH_X, COURSE.joint));
const column = lazy(stairColumn);
const pier = lazy(stairPier);
const arcade = lazy(arcadeWall);
const ornament = lazy(bay);
const order = lazy(entablature);
const barrel = lazy(vault);

/** Everything the columns, arches and balusters of one side stand on lies along that side's frame. */
function arcades(kit: Kit): void {
  for (const s of SIDES) {
    const onAxis = side(s, COLUMN.x);
    const wall = side(s, ARCADE.face);
    for (const x of COLUMN.along) for (const t of [-1, 1]) kit.add(column(), stair.column, onAxis.clone().multiply(at(t * x, 0, 0)));
    // A corner pier shows the faces toward the stair and toward the room's middle: turned so that its +X face is the second of them.
    for (const t of [-1, 1]) kit.add(pier(), stair.column, onAxis.clone().multiply(at(t * CORNER_ALONG, 0, 0, t > 0 ? -Math.PI / 2 : 0)));
    kit.add(arcade(), stair.wall, wall);
    for (const x of ARCADE.along) {
      const middle = wall.clone().multiply(at(x, 0, 0));
      kit.add(ornament(), stair.carved, middle);
      for (const u of BALUSTERS) kit.add(turnedBalusters(), stair.wall, middle.clone().multiply(at(u, BALUSTER.y, BALUSTER.z)));
    }
  }
}

export const stairSteps: readonly StepDef[] = [
  {
    id: 'grand-stair-flights',
    chapter: 'hunt-1902',
    year: '1901',
    title: 'Build the Grand Staircase flights',
    detail: 'Two broad flights and a landing climb west from the Great Hall to the second floor between walls of rusticated stone, tall courses and low ones in turn, crowned by a shelf with raised discs.',
    build(kit) {
      kit.add(flights(), stair.steps, at(0, 0, 0));
      // The hall's floor runs on under the bridge to the lowest step, and into the passages on both sides.
      box(kit, hall.floor, [-WALL.face - 0.02, MAIN - 0.03, STAIR_FOOT_Z], [WALL.face + 0.02, MAIN, HALL_WEST_Z]);
      for (const s of SIDES) box(kit, hall.floor, [s > 0 ? WALL.face : -WALL.back, MAIN - 0.03, LOW_ARCH.z - LOW_ARCH.half], [s > 0 ? WALL.back : -WALL.face, MAIN, LOW_ARCH.z + LOW_ARCH.half]);
      kit.add(walls(), stair.carved, at(0, 0, 0));
      kit.add(names(), tabletMarble, at(0, 0, 0));
      kit.add(rails(), stair.brass, at(0, 0, 0));
    },
  },
  {
    id: 'grand-stair-arcades',
    chapter: 'hunt-1902',
    year: '1902',
    title: 'Raise the staircase colonnades and arcades',
    detail: "At the second floor eight fluted columns a side rise on the walls of the stair before an arcade of five arches that opens onto the galleries, with Karl Bitter's trumpeting angels in the spandrels.",
    build(kit) {
      arcades(kit);
      ends(kit);
    },
  },
  {
    id: 'grand-stair-vault',
    chapter: 'hunt-1902',
    year: '1902',
    title: 'Vault the staircase and its top hall',
    detail: 'An entablature with dentils and scrolled modillions runs round the room, and a plain white barrel vault lit from behind its cornice closes it; an arch at the head leads into the cross hall.',
    build(kit) {
      kit.add(order(), stair.paint, at(0, 0, 0));
      kit.add(barrel(), stair.paint, at(0, SECOND + VAULT.spring, MID_Z));
      // Behind the vault's foot the side walls go on to the galleries' ceilings, and over their roofs to the stair's own.
      for (const s of SIDES) {
        const span = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
        const [x0, x1] = span(ARCADE.face + 0.17, WALL.back);
        box(kit, stair.cream, [x0, SECOND + VAULT.spring - 0.06, CROSS_HALL_FRONT_Z], [x1, GALLERY_ROOF_Y - 0.36, HALL_WEST_WALL_Z]);
        const [u0, u1] = span(ARCADE.face + 0.37, STAIR_HALL_OUTER_X);
        box(kit, palette.limestone, [u0, GALLERY_ROOF_Y - 0.4, CROSS_HALL_FRONT_Z - 0.8], [u1, STAIR_WALL_TOP_Y, HALL_WEST_WALL_Z]);
      }
      box(kit, palette.limestone, [-STAIR_HALL_OUTER_X, GALLERY_ROOF_Y - 0.4, CROSS_HALL_FRONT_Z - 0.8], [STAIR_HALL_OUTER_X, STAIR_WALL_TOP_Y, CROSS_HALL_FRONT_Z + 0.2]);
      crossHall(kit);
      sideGalleries(kit);
    },
  },
];
