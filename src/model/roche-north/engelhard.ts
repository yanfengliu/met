/**
 * The Charles Engelhard Court of the American Wing (1980; reworked 2009), chapter `roche-north-1980`: its floor, terraces, planting beds and pool,
 * the colonnades and glass-fronted balconies, Tiffany's Laurelton Hall loggia, the sculpture and fountains, the ribbed glass roof and the west curtain wall.
 * Plan from the Met map (shifted; plan.ts). Roof: seven east-west glazed ridges, their valleys on the six column lines 5.81 m apart, spanning X 53.4..94.0 as
 * the orthophoto shows (ridged roof X 53.2..93.9), a long slope of glass down to the west curtain wall and a short one over the east walk (P5: the pitched
 * glass on white tubular steel). Its heights and bars are the architects' aerial photograph's (exterior.md section 7), its glass ../roofscape/sky-glass.ts.
 */
import { CylinderGeometry, Matrix4 } from 'three';
import type { BufferGeometry } from 'three';

import { curtainWall, hedge, stairFlight, type V3 } from '../lib/index.js';
import type { Kit } from '../../build/types.js';
import { paving } from '../collection/paving.js';
import { loggia } from './loggia.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { palette } from '../palette.js';
import { courtEdges, slopeAt } from '../roofscape/american-roofs.js';
import { COVER } from '../roofscape/fabric.js';
import { Roof, roofed } from '../roofscape/sheets.js';
import { panes } from '../roofscape/sky-glass.js';
import { AW_SLOT } from './american.js';
import { americanCafe } from './cafe.js';
import { installDiana } from './figures.js';
import { courtStandards } from './standards.js';
import { areaMaterials } from './materials.js';
import {
  AW1924,
  AW_EAST_Z,
  AW_MEZZANINE_Y,
  AW_SECOND_FLOOR_Y,
  AW_SOUTH_X,
  AW_STAIR,
  AW_STEP_X,
  AW_WEST_Z_SOUTH,
  BANK_FRONT_X,
  BEDS,
  BED_STEPS,
  CAFE_WEST_ROW_Z,
  COLUMN_XS,
  COURT,
  COURT_AXIS_Z,
  COURT_EAST_FOOT_Y,
  COURT_EAVE_Y,
  COURT_POOL,
  CURTAIN_TOP,
  EAST_WALK_ROW_Z,
  TERRACE_Y,
} from './plan.js';
import { UNIT_BOX, boxAt, facingMatrix, memo } from './shapes.js';

const F = MAIN_FLOOR_Y;

const TERRACE_X = BED_STEPS.minX;
const RIDGE_WIDTH = 5.81;
const RIDGE_X0 = (COLUMN_XS[0] ?? 59.18) - RIDGE_WIDTH;
const WEST_EDGE = COURT.minZ;
const EAST_EDGE = COURT.maxZ;
/** A unit cylinder standing on its base, for the court's round columns. */
const POST = memo('rn-post', () => new CylinderGeometry(0.5, 0.5, 1, 16, 1, false).translate(0, 0.5, 0));

function post(kit: Kit, material: typeof areaMaterials.whiteSteel, x: number, z: number, y0: number, y1: number, diameter: number): void {
  kit.add(POST, material, new Matrix4().makeTranslation(x, y0, z).multiply(new Matrix4().makeScale(diameter, y1 - y0, diameter)));
}

/** Rogers's two marbles are on the lower grey pavement. The west
 * and east ends each have a short side stair behind the planting. */
function landing(kit: Kit): void {
  const floor = TERRACE_Y, top = F + .48;
  boxAt(kit, paving('court'), [TERRACE_X, floor - .08, WEST_EDGE], [BANK_FRONT_X, floor, EAST_EDGE]);
  const { minX, maxX, steps } = BED_STEPS;
  const stair = (width: number, x: number, z: number, yaw: number, run: number): void => {
    const flight = stairFlight({ width, steps, riser: (F - floor) / steps, tread: run / steps, nosing: .014 });
    kit.add(flight.steps, palette.stoneFloor, new Matrix4().makeRotationY(yaw).setPosition(x, floor, z));
  };
  stair(BEDS.northMinZ - BEDS.southMaxZ, maxX, COURT_AXIS_Z, Math.PI / 2, maxX - minX);
  const edge = (BANK_FRONT_X + BEDS.maxX) * .5, width = BANK_FRONT_X - BEDS.maxX;
  const sideRun = 1.68;
  stair(width, edge, WEST_EDGE + sideRun, 0, sideRun);
  stair(width, edge, EAST_EDGE - sideRun, Math.PI, sideRun);
  // The low planting turns in two L shapes, with an open landing behind it.
  for (const [a, b, side] of [[WEST_EDGE, BEDS.southMaxZ, WEST_EDGE], [BEDS.northMinZ, EAST_EDGE, EAST_EDGE - 1.52]] as const) {
    const length = b - a;
    const front = hedge({ length: length - .32, height: .58, width: 1.1, seed: 3 });
    const rear = hedge({ length: BEDS.maxX - minX - 1.84, height: .96, width: 1.21, seed: 8 });
    boxAt(kit, palette.granite, [minX, floor, a], [minX + 1.52, top, b]);
    boxAt(kit, palette.granite, [minX + 1.52, floor, side], [BEDS.maxX, top, side + 1.52]);
    kit.add(front, palette.foliage, new Matrix4().makeRotationY(Math.PI / 2).setPosition(minX + .76, top - .05, (a + b) / 2));
    kit.add(rear, palette.foliage, new Matrix4().makeTranslation((minX + 1.52 + BEDS.maxX) / 2, top - .05, side + .76));
  }
}

function floor(kit: Kit): void {
  // Paving from the loggia strip to the terrace, under the cafe and along the east walk.
  const z0 = AW_WEST_Z_SOUTH + 0.4;
  // Keep the paving continuous around the pool. The course joints and
  // their fine chamfers are resolved in building metres by the material.
  boxAt(kit, paving('court'), [COURT.southX, F - .08, z0], [TERRACE_X, F, AW_EAST_Z]);
  // The cafe and east aisle continue straight at the upper level.
  boxAt(kit, paving('court'), [TERRACE_X, F - .08, z0], [AW_STEP_X, F, WEST_EDGE]);
  boxAt(kit, paving('court'), [AW_STEP_X, F - .08, AW1924.minZ], [BANK_FRONT_X, F, WEST_EDGE]);
  boxAt(kit, paving('court'), [TERRACE_X, F - .08, EAST_EDGE], [BANK_FRONT_X, F, AW_EAST_Z]);
  landing(kit);
  // The small pool in the court's southern half: a stone curb and the water.
  const { minX, maxX, minZ, maxZ } = COURT_POOL;
  boxAt(kit, palette.granite, [minX, F, minZ], [maxX, F + 0.42, minZ + 0.3]);
  boxAt(kit, palette.granite, [minX, F, maxZ - 0.3], [maxX, F + 0.42, maxZ]);
  boxAt(kit, palette.granite, [minX, F, minZ + 0.3], [minX + 0.3, F + 0.42, maxZ - 0.3]);
  boxAt(kit, palette.granite, [maxX - 0.3, F, minZ + 0.3], [maxX, F + 0.42, maxZ - 0.3]);
  boxAt(kit, palette.water, [minX + 0.3, F, minZ + 0.3], [maxX - 0.3, F + 0.32, maxZ - 0.3]);
  americanCafe(kit);
}

/** The same pale stone as the stair treads over a structural slab. */
function balcony(kit: Kit, x0: number, z0: number, x1: number, z1: number, y: number): void {
  boxAt(kit, areaMaterials.concrete, [x0, y - 0.4, z0], [x1, y - 0.04, z1]);
  boxAt(kit, palette.stoneFloor, [x0, y - 0.04, z0], [x1, y, z1]);
}

/** Glass seated in a low channel and capped by a white rail. */
function glassFront(kit: Kit, x0: number, z0: number, x1: number, z1: number, y: number): void {
  const along = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const min = (a: number, b: number): number => Math.min(a, b);
  const max = (a: number, b: number): number => Math.max(a, b);
  if (along) {
    boxAt(kit, areaMaterials.clearGlass, [min(x0, x1), y, z0 - 0.015], [max(x0, x1), y + 1.05, z0 + 0.015]);
    boxAt(kit, areaMaterials.whiteSteel, [min(x0, x1), y, z0 - 0.042], [max(x0, x1), y + 0.09, z0 + 0.042]);
    boxAt(kit, areaMaterials.whiteSteel, [min(x0, x1), y + 1.05, z0 - 0.05], [max(x0, x1), y + 1.12, z0 + 0.05]);
  } else {
    boxAt(kit, areaMaterials.clearGlass, [x0 - 0.015, y, min(z0, z1)], [x0 + 0.015, y + 1.05, max(z0, z1)]);
    boxAt(kit, areaMaterials.whiteSteel, [x0 - 0.042, y, min(z0, z1)], [x0 + 0.042, y + 0.09, max(z0, z1)]);
    boxAt(kit, areaMaterials.whiteSteel, [x0 - 0.05, y + 1.05, min(z0, z1)], [x0 + 0.05, y + 1.12, max(z0, z1)]);
  }
}

/** The west balconies, 707 on floor 1M and 706 on floor 2 (interior.md, Engelhard
 * Court and photo P5). The gallery slabs already cover the north-west corner.
 * Continue the court side up to the narrow return beside the bank. */
function westBalconies(kit: Kit): void {
  const rear = AW_WEST_Z_SOUTH + 1.4;
  const end = AW1924.minX - 0.6;
  for (const y of [AW_MEZZANINE_Y, AW_SECOND_FLOOR_Y]) {
    balcony(kit, COURT.southX, rear, AW_STAIR.landingX, WEST_EDGE, y);
    balcony(kit, AW_STAIR.landingX, AW1924.minZ, end, WEST_EDGE, y);
    // The upper gallery returns across the court over the loggia.
    const start = COURT.minX - 0.13;
    boxAt(kit, areaMaterials.whiteSteel, [start, y - 0.55, WEST_EDGE - 0.08], [end, y + 0.02, WEST_EDGE + 0.04]);
    glassFront(kit, start, WEST_EDGE - 0.1, end, WEST_EDGE - 0.1, y);
    // A narrow well between the balconies and the park glass.
    glassFront(kit, COURT.southX, rear + 0.1, AW_STAIR.landingX, rear + 0.1, y);
    if (y === AW_MEZZANINE_Y) {
      // The wall of 769 closes this corner upstairs. The mezzanine needs
      // a return over the 1.4 m gap between the rear glass and the park wall.
      const x = AW_STAIR.landingX;
      boxAt(kit, areaMaterials.whiteSteel, [x, y, rear + 0.05], [x + 0.1, y + 1.12, rear + 0.15]);
      glassFront(kit, x + 0.05, AW_WEST_Z_SOUTH, x + 0.05, rear + 0.05, y);
    }
  }
}

/** P5 puts the gallery along the east walk at the upper of the two western
 * levels. Continue it across the south end of the court as on map floor 2. */
function topGalleries(kit: Kit): void {
  const { whiteSteel } = areaMaterials;
  const y = AW_SECOND_FLOOR_Y;
  const edge = COURT.minX - 0.03;
  const end = AW1924.minX - 0.6;
  // Gallery 705 between the upper western balcony and 704.
  balcony(kit, COURT.southX, WEST_EDGE, edge, EAST_EDGE, y);
  boxAt(kit, whiteSteel, [edge - 0.08, y - 0.55, WEST_EDGE], [edge + 0.04, y + 0.02, EAST_EDGE]);
  glassFront(kit, edge - 0.1, WEST_EDGE - 0.1, edge - 0.1, EAST_EDGE + 0.1, y);
  // Gallery 704 meets the 1980 slab and the back of the bank at the north end.
  balcony(kit, COURT.southX, EAST_EDGE, end, AW_EAST_Z, y);
  boxAt(kit, palette.stoneFloor, [end, y - 0.35, AW1924.maxZ], [AW1924.minX, y, AW_EAST_Z]);
  boxAt(kit, whiteSteel, [edge, y - 0.55, EAST_EDGE - 0.04], [end, y + 0.02, EAST_EDGE + 0.08]);
  glassFront(kit, edge - 0.1, EAST_EDGE + 0.1, end, EAST_EDGE + 0.1, y);
}

function colonnades(kit: Kit): void {
  // Tall white tubular columns on the court's west and east edges carry the roof; the cafe row carries the balconies.
  for (const x of COLUMN_XS) {
    post(kit, areaMaterials.whiteSteel, x, WEST_EDGE, F, COURT_EAVE_Y, 0.56);
    post(kit, areaMaterials.whiteSteel, x, EAST_WALK_ROW_Z, F, COURT_EAVE_Y, 0.56);
    post(kit, areaMaterials.whiteSteel, x, CAFE_WEST_ROW_Z, F, AW_SECOND_FLOOR_Y, 0.42);
  }
  westBalconies(kit);
  topGalleries(kit);
  balconyStairs(kit);
}

/** The two stair bays on the map's floors 1, 1M and 2. The west face of
 * gallery 701 holds the first flight. The next climbs south from 774. */
function balconyStairs(kit: Kit): void {
  const { clearGlass, whiteSteel } = areaMaterials;
  const y = AW_MEZZANINE_Y;
  const flight = (at: Matrix4, width: number, steps: number, rise: number, run: number): void => {
    const tread = run / steps, riser = rise / steps;
    const stair = stairFlight({ width, steps, riser, tread, cheeks: { width: 0.1, height: 1.05 } });
    kit.add(stair.steps, palette.stoneFloor, at);
    if (stair.cheeks !== undefined) kit.add(stair.cheeks, clearGlass, at);
    // The cheek flattens over the last tread.
    for (const side of [-1, 1]) {
      const x = side * (width / 2 + 0.05);
      const rail = new Matrix4().makeRotationX(Math.atan2(riser, tread));
      rail.setPosition(x, (rise + riser) / 2 + 1.08, -(run - tread) / 2);
      kit.add(UNIT_BOX, whiteSteel, at.clone().multiply(rail).multiply(new Matrix4().makeScale(0.07, 0.07, Math.hypot(run - tread, rise - riser))));
      kit.add(UNIT_BOX, whiteSteel, at.clone().multiply(new Matrix4().makeTranslation(x, rise + 1.08, -run + tread / 2)).multiply(new Matrix4().makeScale(0.07, 0.07, tread)));
    }
  };

  // Preserve the loggia's parapet. Open the slab over the top four metres
  // of the stair so the head of the flight joins 707 on the level.
  const edge = COURT.southX + 1.6, back = WEST_EDGE + 4;
  balcony(kit, edge, WEST_EDGE, COURT.minX - 0.03, EAST_EDGE, y);
  balcony(kit, COURT.southX, back, edge, EAST_EDGE, y);
  // The lower landing ends above the loggia, with no balcony to the east.
  glassFront(kit, COURT.southX, EAST_EDGE - 0.08, COURT.minX - 0.03, EAST_EDGE - 0.08, y);
  glassFront(kit, edge + 0.05, WEST_EDGE, edge + 0.05, back, y);
  glassFront(kit, COURT.southX, back + 0.05, edge + 0.05, back + 0.05, y);
  // Keep the lower end clear of Northrop's window and the case beside it.
  const run = 7.4;
  flight(new Matrix4().makeTranslation(COURT.southX + 0.8, F, WEST_EDGE + run), 1.35, 32, y - F, run);
  // The sloping rails stand on the stair cheeks. Return to the level rail at each landing.
  boxAt(kit, whiteSteel, [edge - 0.11, y + 1.045, WEST_EDGE - 0.07], [edge + 0.1, y + 1.115, WEST_EDGE]);

  const { landingX, footX, minZ, maxZ } = AW_STAIR;
  const at = new Matrix4().makeRotationY(Math.PI / 2).setPosition(footX, y, (minZ + maxZ) / 2);
  flight(at, maxZ - minZ - 0.24, 21, AW_SECOND_FLOOR_Y - y, footX - landingX);
  // The west and north sides of the opening already meet walls.
  glassFront(kit, landingX, maxZ + 0.05, footX, maxZ + 0.05, AW_SECOND_FLOOR_Y);
  boxAt(kit, whiteSteel, [landingX - 0.07, AW_SECOND_FLOOR_Y + 1.045, maxZ - 0.105], [landingX, AW_SECOND_FLOOR_Y + 1.115, maxZ + 0.1]);
}

function sculpture(kit: Kit): void {
  installDiana(kit);
  courtStandards(kit);
}

/** Half the width of the dark gutter between two of the court's ridges. */
const GUTTER = 0.14;

function glassRoof(kit: Kit): void {
  // Box trusses on the column lines span the court; seven hipped ridges between them; lean-tos fall west to the curtain wall and east over the walk.
  const span = EAST_EDGE - WEST_EDGE;
  for (let k = 0; k <= COLUMN_XS.length + 1; k++) {
    const x = Math.min(Math.max(RIDGE_X0 + RIDGE_WIDTH * k, COURT.southX + 0.2), BANK_FRONT_X + 1.2);
    boxAt(kit, areaMaterials.whiteSteel, [x - 0.15, COURT_EAVE_Y - 0.8, WEST_EDGE - 0.15], [x + 0.15, COURT_EAVE_Y, EAST_EDGE + 0.15]);
  }
  boxAt(kit, areaMaterials.whiteSteel, [COURT.southX, COURT_EAVE_Y - 0.6, WEST_EDGE - 0.25], [BANK_FRONT_X + 1.4, COURT_EAVE_Y, WEST_EDGE + 0.25]);
  boxAt(kit, areaMaterials.whiteSteel, [COURT.southX, COURT_EAVE_Y - 0.6, EAST_EDGE - 0.25], [BANK_FRONT_X + 1.4, COURT_EAVE_Y, EAST_EDGE + 0.25]);
  const { frame, glass } = ridge(span);
  for (let k = 0; k < COLUMN_XS.length + 1; k++) {
    const at = new Matrix4().makeTranslation(RIDGE_X0 + RIDGE_WIDTH * (k + 0.5), COURT_EAVE_Y, (WEST_EDGE + EAST_EDGE) / 2);
    kit.add(frame, areaMaterials.whiteSteel, at);
    kit.add(glass, areaMaterials.mirrorGlass, at);
  }
  // The slopes: the long one runs on to the south behind the old wing's roof, its corner cut along the seam between the two.
  const [x0, x1, seam] = [COURT.southX, BANK_FRONT_X + 1.4, 45.2];
  const [low, high] = [slopeAt(CURTAIN_TOP + 0.14), slopeAt(COURT_EAVE_Y)];
  const east: readonly [number, number] = [COURT_EAST_FOOT_Y, AW_EAST_Z];
  kit.add(memo('rn-court-slopes', () => panes([
    { bay: 'slope', corners: [[x1, CURTAIN_TOP + 0.14, low], [x0, CURTAIN_TOP + 0.14, low], [x0, COURT_EAVE_Y, high], [x1, COURT_EAVE_Y, high]] },
    { bay: 'slope', corners: [[x0, CURTAIN_TOP + 0.14, low], [seam, COURT_EAVE_Y, high], [x0, COURT_EAVE_Y, high]] },
    { bay: 'slope', corners: [[x0, ...east], [x1, ...east], [x1, COURT_EAVE_Y, EAST_EDGE + 0.25], [x0, COURT_EAVE_Y, EAST_EDGE + 0.25]] },
  ])), areaMaterials.mirrorGlass, new Matrix4());
  rafters(kit, low, CURTAIN_TOP + 0.14, high, COURT_EAVE_Y);
  rafters(kit, east[1], east[0], EAST_EDGE + 0.25, COURT_EAVE_Y);
  roofed(kit, 'engelhard', (roof) => {
    courtEdges(roof);
    // The dark gutters between the ridges.
    for (let k = 0; k <= COLUMN_XS.length + 1; k += 1) {
      const x = RIDGE_X0 + RIDGE_WIDTH * k;
      roof.box(COVER.gutter, x - GUTTER, COURT_EAVE_Y + 0.01, WEST_EDGE + 0.3, x + GUTTER, COURT_EAVE_Y + 0.23, EAST_EDGE - 0.3);
    }
  });
}

/**
 * One of the court's ridges, its foot's middle at the origin, along Z: low panes between dark gutters, a metre high, their hips 2.3 m long under pale bars, as the
 * architects' photograph from the air gives them (docs/research/exterior.md section 7).
 */
function ridge(span: number): { readonly frame: BufferGeometry; readonly glass: BufferGeometry } {
  const [half, end, hip, foot, top] = [RIDGE_WIDTH / 2 - GUTTER, span / 2, 2.3, 0.25, 1.25];
  const corners: readonly V3[] = [[-half, foot, end], [half, foot, end], [half, foot, -end], [-half, foot, -end]];
  const [a, b, c, d] = corners as [V3, V3, V3, V3];
  const [near, far]: [V3, V3] = [[0, top, end - hip], [0, top, hip - end]];
  return {
    frame: memo('rn-court-ridge-frame', () => {
      const roof = new Roof();
      for (const s of [-1, 1]) {
        roof.box(COVER.white, -half, 0, s * end - 0.06, half, foot, s * end + 0.06);
      }
      for (const [p, q] of [[a, near], [b, near], [c, far], [d, far]] as const) roof.rail(COVER.white, p, [q[0], q[1] + 0.03, q[2]], 0.1, 0.12);
      return roof.rail(COVER.steel, [0, top + 0.04, end - hip], [0, top + 0.04, hip - end], 0.06, 0.1).build();
    }),
    glass: memo('rn-court-ridge-glass', () => panes([
      { bay: 'ridge', corners: [b, c, far, near] },
      { bay: 'ridge', corners: [d, a, near, far] },
      { bay: 'hip', corners: [a, b, near] },
      { bay: 'hip', corners: [c, d, far] },
    ])),
  };
}

/** White rafters under a slope across the court's length, from (zLow, yLow) up to (zHigh, yHigh). */
function rafters(kit: Kit, zLow: number, yLow: number, zHigh: number, yHigh: number): void {
  const [run, rise] = [zHigh - zLow, yHigh - yLow];
  const tilt = new Matrix4().makeRotationX(-Math.atan2(rise, run));
  const [x0, x1] = [COURT.southX + 0.08, BANK_FRONT_X + 1.32];
  for (let k = 0; k <= 26; k++) {
    const at = new Matrix4().makeTranslation(x0 + ((x1 - x0) * k) / 26, (yLow + yHigh) / 2 - 0.2, (zLow + zHigh) / 2).multiply(tilt);
    kit.add(UNIT_BOX, areaMaterials.whiteSteel, at.multiply(new Matrix4().makeScale(0.12, 0.2, Math.hypot(run, rise) - 0.3)));
  }
}

function curtain(kit: Kit): void {
  // The park-side curtain wall of reflecting glass (Heckscher p. 73) on the block line, and the glazed slot beside the Sackler tower.
  const width = AW_STEP_X - COURT.southX;
  const height = CURTAIN_TOP - (F - 0.3);
  const { frame } = curtainWall({ width, height, cols: 48, rows: 10, mullionWidth: 0.055, mullionDepth: 0.2 });
  const at = facingMatrix('-z', [(COURT.southX + AW_STEP_X) / 2, F - 0.3, AW_WEST_Z_SOUTH + 0.03]);
  kit.add(frame, areaMaterials.whiteSteel, at);
  kit.add(memo('rn-court-wall-glass', () => panes([{ bay: 'curtain', corners: [[-width / 2, 0, -0.05], [width / 2, 0, -0.05], [width / 2, height, -0.05], [-width / 2, height, -0.05]] }])), areaMaterials.mirrorGlass, at);
  // The stone pier at the court's south end, from the 1894 wing's corner to the curtain wall. Its park face stands 2 cm behind the block line, so the old wing's
  // trim, which returns along their shared line to the corner, ends just proud of it instead of in its plane; it stops at the court's south wall, and a strip
  // in front of that wall's end closes the corner (integration, 2026-10-13: the trim's ends and the pier's face z-fought, and a 4 cm slot opened at the corner).
  const pierFace = AW_WEST_Z_SOUTH + 0.02;
  boxAt(kit, palette.limestone, [AW_SOUTH_X, F - 0.4, pierFace], [COURT.southX - 0.6, CURTAIN_TOP + 0.3, AW_WEST_Z_SOUTH + 1.2]);
  boxAt(kit, palette.limestone, [COURT.southX - 0.6, F - 0.4, pierFace], [COURT.southX, CURTAIN_TOP + 0.3, AW_WEST_Z_SOUTH + 0.3]);
  // The slot (King of Hearts 2013): a grid of square panes from the lawn up to a sloped glass step, then a set-back upper wall of glass under a glass roof.
  const slotWidth = AW_SLOT.maxX - AW_SLOT.minX;
  const lowTop = 16.4;
  const step = 2.4;
  const low = curtainWall({ width: slotWidth, height: lowTop - F, cols: 6, rows: 11, mullionWidth: 0.07, mullionDepth: 0.2 });
  const lowAt = facingMatrix('-z', [(AW_SLOT.minX + AW_SLOT.maxX) / 2, F, AW_SLOT.minZ + 0.03]);
  kit.add(low.frame, palette.metalDark, lowAt);
  kit.add(low.glass, palette.glassDark, lowAt);
  const high = curtainWall({ width: slotWidth, height: 21.4 - (lowTop + 1.6), cols: 6, rows: 3, mullionWidth: 0.07, mullionDepth: 0.2 });
  const highAt = facingMatrix('-z', [(AW_SLOT.minX + AW_SLOT.maxX) / 2, lowTop + 1.6, AW_SLOT.minZ + step]);
  kit.add(high.frame, palette.metalDark, highAt);
  kit.add(high.glass, palette.glassDark, highAt);
  const tilt = new Matrix4().makeTranslation((AW_SLOT.minX + AW_SLOT.maxX) / 2, lowTop + 0.8, AW_SLOT.minZ + step / 2).multiply(new Matrix4().makeRotationX(-Math.atan2(1.6, step)));
  kit.add(UNIT_BOX, palette.glassDark, tilt.clone().multiply(new Matrix4().makeScale(slotWidth, 0.04, Math.hypot(1.6, step))));
  const { minX, maxX, minZ, maxZ } = AW_SLOT;
  kit.add(memo('rn-slot-lid', () => panes([{ bay: 'square', corners: [[minX, 21.45, maxZ], [maxX, 21.45, maxZ], [maxX, 21.4, minZ + step], [minX, 21.4, minZ + step]] }])), areaMaterials.mirrorGlass, new Matrix4());
}

export { colonnades as engelhardColonnades, curtain as engelhardCurtain, floor as engelhardFloor, glassRoof as engelhardGlassRoof, loggia as engelhardLoggia, sculpture as engelhardSculpture };
