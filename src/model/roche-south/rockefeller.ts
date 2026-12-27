/**
 * The Michael C. Rockefeller Wing (KRJDA, 1982), first wing of chapter `roche-south-1990`.
 * Sources: docs/research/history.md section 8 (steps), exterior.md [K5] (the sloping south glass wall, src/model/frame.ts ROCKEFELLER_*) and [R3]
 * (ridge skylights); plan from the Met floor map (galleries 341–363 on the main floor, 800–830 on the second, blocks.ts MAP_Z).
 * Ridge skylights: counted on the 2018 orthophoto (exterior-images.md #9): eleven ridges along X at a 5.47 m pitch, valleys at Z −96.0
 * to −41.3. The eleventh straddles the block line Z −38.5: its north slope rises from the valley at −41.3 to its ridge at −38.6, on the line; its south
 * slope reaches about −36.8 west of X −121 and is cut by the south end pavilion's roof east of it (re-read 2026-10-13 by the integration worker). Ten are
 * built whole, and the eleventh's north slope as a lean-to against the south pavilion's raised wall on the line (mmw party-walls.ts), inside this block; their
 * glass and gutters are drawn in ../roofscape/rockefeller-roofs.ts.
 * Walls: the wing builds its west wall on Z −97.2 (the Wallace Wing came later) and its north wall on X −88.1 west of Z −64.94 (the Kravis Wing came
 * later; frame.ts KRAVIS_EAST_Z); the McKim, Mead & White blocks build the lines Z −38.5 and X −88.1 east of it.
 */
import { Matrix4, Vector3 } from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { GROUND_FLOOR_Y, KRAVIS_EAST_Z, MAIN_FLOOR_Y, ROCKEFELLER_GLASS_FACE_X, ROCKEFELLER_GLASS_RISE, ROCKEFELLER_GLASS_RUN, ROCKEFELLER_GLASS_SLOPE_DEG } from '../frame.js';
import { cached } from '../lib/cache.js';
import { laylight, MeshBuilder, sheet } from '../lib/index.js';
import { palette } from '../palette.js';
import { rockefellerGlass, rockefellerRoofs, type Ridges } from '../roofscape/rockefeller-roofs.js';
import { roofed } from '../roofscape/sheets.js';
import { panes, skyGlass } from '../roofscape/sky-glass.js';
import { OUTER_WALL, ROCHE_SECOND_FLOOR_Y } from './blocks.js';
import { mat } from './materials.js';
import type { P2 } from './poly.js';
import { TO_KRAVIS, TO_WALLACE, wallWithDoorways } from './doorways.js';
import { at, bar, boxAt, OPEN_BAR, OPEN_PANEL, prism, UNDERGROUND, UNIT_BOX, wallAlong } from './shapes.js';

const CHAPTER = 'roche-south-1990' as const;
const YEAR = '1982';

/** E: foot of the glass wall, on its stone base just under the main floor (photo ref-park-south: a white base course under the glass). */
export const RF_GLASS_FOOT_Y = MAIN_FLOOR_Y - 0.5;
export const RF_GLASS_TOP_Y = RF_GLASS_FOOT_Y + ROCKEFELLER_GLASS_RISE;
export const RF_GLASS_TOP_X = ROCKEFELLER_GLASS_FACE_X + ROCKEFELLER_GLASS_RUN;
/** E: roof deck top over the second-floor galleries, a little under the glass wall's top edge. */
export const RF_ROOF_Y = RF_GLASS_TOP_Y - 1.1;
const DECK = 0.6;
const SLAB = 0.6;
const PARAPET_Y = RF_GLASS_TOP_Y + 0.2;
const FOOTING_Y = GROUND_FLOOR_Y - SLAB - 1.0;

const X0 = -151.6;
const X1 = -88.1;
const SECOND_EDGE_X = -144.9;
const Z_WEST = -97.2;
const Z_EAST = -38.5;
const Z_IN = Z_WEST + OUTER_WALL;
const X_IN = X0 + OUTER_WALL;
/** Where the Kravis Wing meets the north wall (west of it the wall is this wing's; east of it the McKim, Mead & White south link's). */
const Z_KRAVIS = KRAVIS_EAST_Z;

/** Ridge skylights: valleys from the orthophoto, the west hips just behind the glass wall's fascia, the east ends short of the north wall. */
const RIDGE_PITCH = 5.47;
const FIRST_VALLEY = -96.0;
export const RIDGES = 10;
const RIDGE_WIDTH = RIDGE_PITCH - 0.4;
const RIDGE_X0 = RF_GLASS_TOP_X + 0.9;
const RIDGE_X1 = -93.1;
const ROOFS: Ridges = { first: FIRST_VALLEY, pitch: RIDGE_PITCH, count: RIDGES, width: RIDGE_PITCH - 0.8, x: [RIDGE_X0, RIDGE_X1], roof: RF_ROOF_Y, end: Z_EAST - 0.03 };
/** The stone fascia that caps the glass wall's top edge (photo ref-park-south), which carries the white beam. */
const FASCIA_X: readonly [number, number] = [RF_GLASS_TOP_X - 0.15, RF_GLASS_TOP_X + 0.75];
/** The laylight ceiling under each ridge (the galleries' diffusing ceiling; interior.md, Second-floor European Paintings galleries). */
const LAYLIGHT = laylight({ width: RIDGE_WIDTH - 0.6, length: RIDGE_X1 - RIDGE_X0 - 0.8, cols: 3, rows: 24 });
/** Where the eleventh ridge's north slope begins, 0.2 m past the last valley's middle, and its laylight. */
const LEAN_Z0 = FIRST_VALLEY + RIDGE_PITCH * RIDGES + 0.2;
const LEAN_LAYLIGHT = laylight({ width: ROOFS.end - LEAN_Z0 - 0.6, length: RIDGE_X1 - RIDGE_X0 - 0.8, cols: 2, rows: 24 });

function ridgeCentreZ(k: number): number {
  return FIRST_VALLEY + RIDGE_PITCH * (k + 0.5);
}

/** The glass wall's grid: eight panels up the slope (2025 rebuild: eight panels high) and 1.09 m bays along it (3 ft 7 in panels). */
export const GLASS_ROWS = 8;
export const GLASS_COLS = Math.round((Z_EAST - Z_IN) / 1.09);
const SLOPE = (ROCKEFELLER_GLASS_SLOPE_DEG * Math.PI) / 180;
const OUT: [number, number, number] = [-Math.sin(SLOPE), Math.cos(SLOPE), 0];

function glassPoint(s: number, z: number): [number, number, number] {
  return [ROCKEFELLER_GLASS_FACE_X + ROCKEFELLER_GLASS_RUN * s, RF_GLASS_FOOT_Y + ROCKEFELLER_GLASS_RISE * s, z];
}

function foundations(kit: Kit): void {
  const footing = (a: P2, b: P2): void => {
    kit.add(UNDERGROUND, mat.concrete, wallAlong(a, b, FOOTING_Y, GROUND_FLOOR_Y - SLAB, 2.0));
  };
  footing([X0, Z_EAST], [X0, Z_WEST]);
  footing([X0, Z_WEST], [X1, Z_WEST]);
  footing([X1, Z_WEST], [X1, Z_KRAVIS]);
  kit.add(UNIT_BOX, palette.stoneFloor, boxAt([X_IN, GROUND_FLOOR_Y - SLAB, Z_IN], [X1, GROUND_FLOOR_Y, Z_EAST]));
}

function walls(kit: Kit): void {
  // The stone base under the glass wall, the west wall (later inside the Wallace Wing) and the north wall up to the Kravis Wing.
  kit.add(UNIT_BOX, palette.limestone, wallAlong([X0, Z_EAST], [X0, Z_IN], GROUND_FLOOR_Y - SLAB, RF_GLASS_FOOT_Y, OUTER_WALL));
  // The west wall stops 1 m short of the south face: photo ref-park-south shows a dark reveal between the glass and the stone block west of it.
  wallWithDoorways(kit, palette.limestone, [X0 + 1.0, Z_WEST], [X1, Z_WEST], GROUND_FLOOR_Y - SLAB, PARAPET_Y, OUTER_WALL, TO_WALLACE);
  // The Kravis Wing's upper storeys stand on the north wall's head.
  wallWithDoorways(kit, palette.limestone, [X1, Z_WEST], [X1, Z_KRAVIS], GROUND_FLOOR_Y - SLAB, RF_ROOF_Y, OUTER_WALL, TO_KRAVIS);
  // The upper galleries back onto the two-storey hall behind the sloping glass. The floor map puts their boundary at the slab edge.
  // The plaster wall runs up to the fascia, with its inner face behind the linings of 805 to 830 (../galleries/room-plan.ts).
  kit.add(UNIT_BOX, palette.plaster, boxAt([SECOND_EDGE_X, ROCHE_SECOND_FLOOR_Y, Z_IN], [-144.72, RF_ROOF_Y - DECK, Z_EAST]));
}

function floors(kit: Kit): void {
  // Main floor out to the glass; second floor set back 5.5 m from the south face (map: floor 2 starts at X −144.9), leaving the hall behind the glass two storeys high.
  kit.add(UNIT_BOX, palette.stoneFloor, boxAt([X0 + 0.4, MAIN_FLOOR_Y - SLAB, Z_IN], [X1, MAIN_FLOOR_Y, Z_EAST]));
  kit.add(UNIT_BOX, palette.parquet, boxAt([SECOND_EDGE_X, ROCHE_SECOND_FLOOR_Y - SLAB, Z_IN], [X1, ROCHE_SECOND_FLOOR_Y, Z_EAST]));
}

function roof(kit: Kit): void {
  const holes = Array.from({ length: RIDGES }, (_, k): P2[] => {
    const z = ridgeCentreZ(k);
    const h = RIDGE_WIDTH / 2 - 0.1;
    return [
      [RIDGE_X0 + 0.2, z - h],
      [RIDGE_X1 - 0.2, z - h],
      [RIDGE_X1 - 0.2, z + h],
      [RIDGE_X0 + 0.2, z + h],
    ];
  });
  // Under the lean-to; a strip of deck stays along the north wall under its high edge.
  holes.push([
    [RIDGE_X0 + 0.2, LEAN_Z0 + 0.1],
    [RIDGE_X1 - 0.2, LEAN_Z0 + 0.1],
    [RIDGE_X1 - 0.2, Z_EAST - 0.2],
    [RIDGE_X0 + 0.2, Z_EAST - 0.2],
  ]);
  const deckX0 = RF_GLASS_TOP_X - 0.6;
  kit.add(prism([[deckX0, Z_IN], [X1, Z_IN], [X1, Z_EAST], [deckX0, Z_EAST]], holes, RF_ROOF_Y - DECK, RF_ROOF_Y), mat.roof, at(0, 0, 0));
  kit.add(UNIT_BOX, palette.limestone, boxAt([FASCIA_X[0], RF_ROOF_Y - DECK, Z_IN], [FASCIA_X[1], PARAPET_Y, Z_EAST]));
  roofed(kit, 'rockefeller', (sheets) => {
    rockefellerRoofs(sheets, ROOFS, { x: FASCIA_X, head: PARAPET_Y });
  });
}

function skylights(kit: Kit): void {
  kit.add(cached('rockefeller-glass', {}, () => panes(rockefellerGlass(ROOFS))), skyGlass, at(0, 0, 0));
  // The laylights under them, without their bars: the galleries' own ceilings hang below, and the glass alone is seen through the ridges from above.
  // The library's ridge runs along its local Z, so each is turned a quarter to run north–south.
  const under = (z: number): Matrix4 => at((RIDGE_X0 + RIDGE_X1) / 2, RF_ROOF_Y - DECK - 0.15, z).multiply(new Matrix4().makeRotationY(Math.PI / 2));
  for (let k = 0; k < RIDGES; k++) {
    kit.add(LAYLIGHT.glass, mat.laylight, under(ridgeCentreZ(k)));
  }
  const lean = under((LEAN_Z0 + 0.1 + Z_EAST - 0.2) / 2);
  kit.add(LEAN_LAYLIGHT.glass, mat.laylight, lean);
}

/** The posts part the wall into its panes; the level bars, the glass and the opaque row at its top run its whole length between them. */
function glassWall(kit: Kit): void {
  for (let j = 0; j <= GLASS_COLS; j++) {
    const z = Z_IN + ((Z_EAST - Z_IN) * j) / GLASS_COLS;
    kit.add(UNIT_BOX, mat.steel, bar(glassPoint(0, z), glassPoint(1, z), 0.06, 0.16, OUT));
  }
  for (let i = 0; i <= GLASS_ROWS; i++) {
    const s = i / GLASS_ROWS;
    kit.add(OPEN_BAR, mat.steel, bar(glassPoint(s, Z_IN), glassPoint(s, Z_EAST), 0.06, 0.16, OUT));
  }
  const top = (GLASS_ROWS - 1) / GLASS_ROWS;
  // The opaque top row of the 2025 wall: fritted spandrel panels.
  const mid = (Z_IN + Z_EAST) / 2;
  kit.add(OPEN_PANEL, mat.spandrel, bar(glassPoint(top, mid), glassPoint(1, mid), Z_EAST - Z_IN, 0.03, OUT));
  const lift = 0.02;
  const lifted = (s: number, z: number): [number, number, number] => {
    const p = glassPoint(s, z);
    return [p[0] + OUT[0] * lift, p[1] + OUT[1] * lift, p[2]];
  };
  // The glass is a shape of its own, not two unit triangles: a piece's box is its shape's box turned into place, and half of a slanted unit square would reach far above the roof.
  const glass = new MeshBuilder();
  glass.polygon([lifted(0, Z_IN), lifted(0, Z_EAST), lifted(top, Z_EAST), lifted(top, Z_IN)].map((p) => new Vector3(...p)));
  kit.add(sheet(glass.build()), mat.glassFritted, new Matrix4());
}


export const rockefellerSteps: readonly StepDef[] = [
  { id: 'rockefeller-foundations', chapter: CHAPTER, year: YEAR, title: 'Rockefeller Wing foundations', detail: 'Footings and the ground-floor plate of the wing at the south end, built for the arts of Africa, Oceania and the Americas.', build: foundations },
  { id: 'rockefeller-walls', chapter: CHAPTER, year: YEAR, title: 'Rockefeller Wing limestone walls', detail: 'A stone base along the south face for the glass wall, and limestone walls to the west and north, the west one inside the later Wallace Wing.', build: walls },
  { id: 'rockefeller-floors', chapter: CHAPTER, year: YEAR, title: 'Main and second floors', detail: 'The main floor runs out to the glass; the second floor stops 5.5 m short of it, so the hall behind the glass is two storeys high.', build: floors },
  { id: 'rockefeller-roof', chapter: CHAPTER, year: YEAR, title: 'Roof deck over the paintings galleries', detail: 'The roof over the second floor, open in ten long bays for skylights, and the stone fascia along the top of the south face.', build: roof },
  { id: 'rockefeller-skylights', chapter: CHAPTER, year: YEAR, title: 'Ridge skylights over the galleries', detail: 'Glass ridges running north–south over the second-floor galleries of nineteenth-century European paintings, with laylights under them.', build: skylights },
  {
    id: 'rockefeller-glass-wall',
    chapter: CHAPTER,
    year: YEAR,
    title: 'The sloping south glass wall',
    detail: 'A wall of glass 61 m long and 18 m high on the slope, leaning back at 70°. Rebuilt 2021–25 to the same look: triple glazed, fritted, opaque top row.',
    build: glassWall,
  },
];
