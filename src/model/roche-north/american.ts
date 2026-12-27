/**
 * The new American Wing (Kevin Roche John Dinkeloo and Associates, opened 11 June 1980), chapter `roche-north-1980`: the shell round the 1924 core.
 * Limestone walls on the park faces (Z −161.0, the step at X 87.6 and the north face X 140.5; exterior.md [K1]), a clerestory band high on the north face,
 * a glazed slot against the Sackler tower (King of Hearts 2013), gallery floors at the mezzanine and second floor, the galleries' ceilings and laylights, and
 * the glass slope down to the west wall. What lies over the ceilings is ../roofscape/american-roofs.ts. The court is engelhard.ts.
 * Walls on the lines shared with the McKim, Mead & White and core blocks (Z −96.0, X 49.4) belong to those older blocks; floors and roofs run up to them.
 */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { MeshBuilder, wall, windowUnit } from '../lib/index.js';
import type { Kit } from '../../build/types.js';
import { GROUND_FLOOR_Y, MAIN_FLOOR_Y } from '../frame.js';
import { palette } from '../palette.js';
import { WEST_SLOPE, americanWing, slopeAt } from '../roofscape/american-roofs.js';
import { roofed } from '../roofscape/sheets.js';
import { panes } from '../roofscape/sky-glass.js';
import { AW1924_PARAPET_Y } from './american-1924.js';
import { areaMaterials } from './materials.js';
import { AW1924, AW_EAST_Z, AW_MEZZANINE_Y, AW_NORTH_X, AW_SECOND_FLOOR_Y, AW_STAIR, AW_STEP_X, AW_UPPER_PLATES, AW_WEST_Z_NORTH, AW_WEST_Z_SOUTH, BANK_FRONT_X, BED_STEPS, COURT, COURT_EAST_FOOT_Y, COURT_EAVE_Y, CURTAIN_TOP, SACKLER_TOWER, TERRACE_Y } from './plan.js';
import { UNIT_BOX, boxAt, facingMatrix, memo, merge, prismZ } from './shapes.js';

const T = 1.2;
/** The footing's underside, just into the site's pad at GROUND_FLOOR_Y − 0.1 (the coordinator's terrain note, 2026-10-11). */
const FOOTING_Y = GROUND_FLOOR_Y - 0.15;
const SLAB = 0.35;
/** D: the parapet of the north wall, under its coping (camera solve of King of Hearts 2013: coping top 21.8, 1.2 m below the Sackler tower's), and the roofs inside it. */
export const AW_PARAPET_Y = 21.5;
export const AW_ROOF_Y = 20.2;
/** The west wall stops below the glass slope that climbs to the ridged roof (the architects' aerial photograph, its camera solved: exterior.md section 7). */
const WEST_WALL_TOP = 14.1;
/** The wall of the step at X 87.6, under the slope's edge strip. */
const STEP_WALL_TOP = 19.35;
/** The galleries under the ridged roof: over the 1924 core they stop at its west wall, north of it they run on to Z −120. */
const RIBBED = { minX: AW_STEP_X + T, maxX: AW_NORTH_X - T, minZ: WEST_SLOPE.top.z, northMaxZ: -120.0 } as const;
/** The glazed slot between the American Wing and the Sackler tower (orthophoto: X 140.4..145.7 under glass). */
export const AW_SLOT = { minX: AW_NORTH_X, maxX: SACKLER_TOWER.minX, minZ: -103.0, maxZ: SACKLER_TOWER.maxZ } as const;
/** Behind the Dendur back wall the strip's floors stop at its back face; at roof height the wall has leaned back further. */
const STRIP_MAX_Z = -96.3;
const STRIP_ROOF_MAX_Z = -97.6;

type Rect = readonly [number, number, number, number];

/** The 1980 wing in plan (x0, x1, z0, z1): the court zone, the north-west galleries, the galleries north and east of the 1924 core, the strip by the Sackler. */
const PLAN: readonly Rect[] = [
  [49.4, BANK_FRONT_X, AW_WEST_Z_SOUTH, AW_EAST_Z],
  [AW_STEP_X, AW_NORTH_X, AW_WEST_Z_NORTH, AW1924.minZ],
  [AW1924.maxX, AW_NORTH_X, AW1924.minZ, -103.0],
  [BANK_FRONT_X, AW1924.maxX, AW1924.maxZ, AW_EAST_Z],
  [AW1924.maxX, AW_SLOT.maxX, -103.0, STRIP_MAX_Z],
];

function cells(rect: Rect, size: number, cell: (x0: number, x1: number, z0: number, z1: number) => void): void {
  const [x0, x1, z0, z1] = rect;
  const nx = Math.max(1, Math.round((x1 - x0) / size));
  const nz = Math.max(1, Math.round((z1 - z0) / size));
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) cell(x0 + ((x1 - x0) * i) / nx, x0 + ((x1 - x0) * (i + 1)) / nx, z0 + ((z1 - z0) * k) / nz, z0 + ((z1 - z0) * (k + 1)) / nz);
}

function foundations(kit: Kit): void {
  for (const rect of PLAN) cells(rect, 10, (x0, x1, z0, z1) => { boxAt(kit, areaMaterials.concrete, [x0, FOOTING_Y, z0], [x1, FOOTING_Y + 0.6, z1]); });
  // Retaining walls under the park faces, then the main-floor slab.
  const top = MAIN_FLOOR_Y - SLAB;
  boxAt(kit, areaMaterials.concrete, [AW_STEP_X, FOOTING_Y + 0.6, AW_WEST_Z_NORTH], [AW_NORTH_X, top, AW_WEST_Z_NORTH + T]);
  boxAt(kit, areaMaterials.concrete, [AW_NORTH_X - T, FOOTING_Y + 0.6, AW_WEST_Z_NORTH + T], [AW_NORTH_X, top, -103.0]);
  boxAt(kit, areaMaterials.concrete, [49.4, FOOTING_Y + 0.6, AW_WEST_Z_SOUTH], [AW_STEP_X, top, AW_WEST_Z_SOUTH + T]);
  boxAt(kit, areaMaterials.concrete, [AW_STEP_X, FOOTING_Y + 0.6, AW_WEST_Z_NORTH + T], [AW_STEP_X + T, top, AW_WEST_Z_SOUTH + T]);
  boxAt(kit, areaMaterials.concrete, [AW_SLOT.minX, FOOTING_Y + 0.6, AW_SLOT.minZ], [AW_SLOT.maxX, MAIN_FLOOR_Y - 0.05, AW_SLOT.minZ + T]);
  // Carry the slab down with the pavement at the north end of the court.
  // A slab left at the main level would make the descending steps solid.
  const bay = BED_STEPS.minX;
  const upper: Rect[] = [
    [49.4, bay, AW_WEST_Z_SOUTH, AW_EAST_Z],
    [bay, BANK_FRONT_X, AW_WEST_Z_SOUTH, COURT.minZ],
    [bay, BANK_FRONT_X, COURT.maxZ, AW_EAST_Z],
    ...PLAN.slice(1),
  ];
  const slab = (rect: Rect, y: number): void => {
    cells(rect, 8, (x0, x1, z0, z1) => { boxAt(kit, areaMaterials.concrete, [x0, y - SLAB, z0], [x1, y - .05, z1]); });
  };
  for (const rect of upper) slab(rect, MAIN_FLOOR_Y);
  slab([bay, BANK_FRONT_X, COURT.minZ, COURT.maxZ], TERRACE_Y);
}

function walls(kit: Kit): void {
  const y0 = MAIN_FLOOR_Y - SLAB;
  // North wall on X 140.5: limestone to the parapet, a band of clerestory windows high on its eastern part (King of Hearts 2013, camera solve: Z −105..−118,
  // Y 17.6..18.5). Its local x runs along world −Z from the wall's centre at Z −132.
  // Its park end is cut to the west slope, whose glass turns the corner over it.
  const parkEnd = WEST_SLOPE.top.z;
  const centre = (parkEnd - 103.0) / 2;
  const band = { x: centre + 111.5, y: 17.6 - y0, width: 13.0, height: 0.9 };
  // A tall slot window, a small window and a low window below them (the same camera solve: Z −115.0, −109.2 and −115.6).
  const lights = [
    { x: centre + 115.03, y: 11.4 - y0, width: 0.65, height: 3.3 },
    { x: centre + 109.23, y: 11.2 - y0, width: 0.55, height: 2.45 },
    { x: centre + 115.6, y: 4.5 - y0, width: 2.9, height: 1.65 },
  ];
  const northWall = wall({ width: -103.0 - parkEnd, height: AW_PARAPET_Y - y0, thickness: T, openings: [band, ...lights] });
  const northAt = facingMatrix('+x', [AW_NORTH_X, y0, centre]);
  kit.add(northWall, palette.limestone, northAt);
  kit.add(slopedEnd(y0), palette.limestone, new Matrix4().makeTranslation(AW_NORTH_X, 0, 0));
  // Its windows, frames and glass each merged into one geometry in the wall's frame.
  const units = [{ ...band, cols: 9, rows: 1, depth: -0.25 }, ...lights.map((l) => ({ ...l, cols: l.width > 1 ? 3 : 1, rows: l.height > 2 ? 3 : 1, depth: -0.3 }))].map((o) => ({
    unit: windowUnit({ width: o.width, height: o.height, cols: o.cols, rows: o.rows, frame: 0.08 }),
    at: new Matrix4().makeTranslation(o.x, o.y, o.depth),
  }));
  kit.add(merge('rn-aw-north-metal', () => units.flatMap(({ unit, at }) => [[unit.frame, at] as const, [unit.bars, at] as const])), palette.metalDark, northAt.clone());
  kit.add(merge('rn-aw-north-glass', () => units.map(({ unit, at }) => [unit.glass, at] as const)), palette.glassDark, northAt.clone());
  boxAt(kit, palette.limestoneDark, [AW_NORTH_X - T - 0.05, AW_PARAPET_Y, parkEnd], [AW_NORTH_X + 0.12, AW_PARAPET_Y + 0.3, -103.0]);
  // West wall on Z −161 up to the gutter at the glass slope's foot; the wall of the step at X 87.6, its park end cut to the slope as well.
  boxAt(kit, palette.limestone, [AW_STEP_X, y0, AW_WEST_Z_NORTH], [AW_NORTH_X - T, WEST_WALL_TOP, AW_WEST_Z_NORTH + T]);
  boxAt(kit, palette.limestone, [AW_STEP_X, y0, parkEnd], [AW_STEP_X + T, STEP_WALL_TOP, AW_WEST_Z_SOUTH]);
  kit.add(slopedEnd(y0), palette.limestone, new Matrix4().makeTranslation(AW_STEP_X + T, 0, 0));
  // The court's tall north wall, built up from the 1924 parapet to the new roof, and its south end wall behind the loggia.
  courtEnd(kit);
  boxAt(kit, areaMaterials.buffWall, [COURT.southX - 0.6, y0, COURT.minZ], [COURT.southX, COURT_EAVE_Y, AW_EAST_Z]);
  boxAt(kit, areaMaterials.buffWall, [COURT.southX - 0.6, y0, AW_WEST_Z_SOUTH + 0.3], [COURT.southX, CURTAIN_TOP, COURT.minZ]);
}

/** At the bank, the pale north wall follows the two glass slopes (P5).
 * The flat cap on the west covers the service room behind the stair only.
 * The balconies themselves are open to the glass roof. */
function courtEnd(kit: Kit): void {
  const { buffWall } = areaMaterials;
  const { landingX, footX, minZ, maxZ } = AW_STAIR;
  const base = AW1924_PARAPET_Y;
  const east = COURT.maxZ + 0.25;
  // Lap the flat roof and the ends of the ribs. Their fascias share the old block line.
  const face = facingMatrix('-x', [AW1924.minX - 0.06, 0, 0]);
  const rear = AW_WEST_Z_SOUTH + 2.2;
  const end = prismZ([
    [rear, base], [rear, AW_ROOF_Y], [slopeAt(COURT_EAVE_Y), COURT_EAVE_Y],
    [east, COURT_EAVE_Y], [AW_EAST_Z, COURT_EAST_FOOT_Y], [AW_EAST_Z, base],
  ], -0.62, 0);
  kit.add(end, buffWall, face);
  // The wall of 772 spans the stair. On floor 2 the map opens it
  // at Z -132.76..-130.98. Leave the full doorway to 774 below it.
  const top = AW_ROOF_Y - 0.45;
  boxAt(kit, buffWall, [landingX, AW_SECOND_FLOOR_Y, rear], [landingX + 0.18, top, minZ]);
  boxAt(kit, buffWall, [landingX + 0.18, AW_SECOND_FLOOR_Y, minZ - 0.18], [footX, top, minZ]);
  boxAt(kit, buffWall, [landingX, top, rear], [AW1924.minX, AW_ROOF_Y, minZ]);
  boxAt(kit, buffWall, [footX, AW_SECOND_FLOOR_Y, minZ], [AW1924.minX, AW_SECOND_FLOOR_Y + 2.6, -132.76]);
  boxAt(kit, buffWall, [footX, AW_SECOND_FLOOR_Y, -130.98], [AW1924.minX, base, AW1924.minZ]);
  boxAt(kit, buffWall, [footX, AW_SECOND_FLOOR_Y + 2.6, minZ], [AW1924.minX, base, -130.98]);
  boxAt(kit, buffWall, [footX, AW_MEZZANINE_Y + 2.6, maxZ], [AW1924.minX, AW_SECOND_FLOOR_Y - SLAB, AW1924.minZ]);
  // The gallery above the east passage ends at the door of 703.
  const jamb = AW1924.minX - 0.6;
  boxAt(kit, buffWall, [jamb, MAIN_FLOOR_Y - 0.05, -98.32], [AW1924.minX, AW_SECOND_FLOOR_Y - SLAB, AW_EAST_Z]);
  boxAt(kit, buffWall, [jamb, MAIN_FLOOR_Y + 4.05, AW1924.maxZ], [AW1924.minX, AW_SECOND_FLOOR_Y - SLAB, -98.32]);
  boxAt(kit, buffWall, [jamb, AW_SECOND_FLOOR_Y, -98.88], [AW1924.minX, base, AW_EAST_Z]);
  boxAt(kit, buffWall, [jamb, AW_SECOND_FLOOR_Y + 2.7, AW1924.maxZ], [AW1924.minX, base, -98.88]);
}

/** The park end of the walls the west slope runs out over: T thick to the south of X 0, from the block line back to the slope's top edge, its head cut to the slope. */
function slopedEnd(y0: number): BufferGeometry {
  return memo(`rn-aw-sloped-end-${String(y0)}`, () => {
    const { foot, top } = WEST_SLOPE;
    const b = new MeshBuilder();
    const [z0, z1, low, high] = [AW_WEST_Z_NORTH, top.z, foot.y - 0.3, top.y - 0.3];
    const at = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);
    for (const [x, s] of [[0, 1], [-T, -1]] as const) {
      const side = [at(x, y0, z1), at(x, y0, z0), at(x, low, z0), at(x, high, z1)];
      b.polygon(s > 0 ? side : side.reverse());
    }
    b.polygon([at(-T, low, z0), at(-T, high, z1), at(0, high, z1), at(0, low, z0)]);
    b.polygon([at(0, y0, z0), at(-T, y0, z0), at(-T, low, z0), at(0, low, z0)]);
    b.polygon([at(-T, y0, z1), at(0, y0, z1), at(0, high, z1), at(-T, high, z1)]);
    b.polygon([at(-T, y0, z0), at(0, y0, z0), at(0, y0, z1), at(-T, y0, z1)]);
    return b.build();
  });
}

function floors(kit: Kit): void {
  // The mezzanine and second-floor plates of the galleries round the court and the 1924 core (the court zone is engelhard.ts'), stopping at the inner faces of
  // the park walls. What carries them stands inside the galleries' walls (../galleries/room-shell.ts).
  const plate = (rect: Rect, level: number): void => {
    cells(rect, 9, (a, b, c, d) => { boxAt(kit, areaMaterials.concrete, [a, level - SLAB, c], [b, level, d]); });
  };
  for (const [r0, r1, q0, q1] of PLAN.slice(1)) {
    // The mezzanine over the east passage stops behind the wall of the court.
    const x0 = q0 === AW1924.maxZ ? AW1924.minX : Math.max(r0, AW_STEP_X + T);
    const x1 = Math.min(r1, AW_NORTH_X - T);
    const z0 = Math.max(q0, AW_WEST_Z_NORTH + T);
    const z1 = q1;
    const rect: Rect = [x0, x1, z0, z1];
    plate(rect, AW_MEZZANINE_Y);
    if (q1 === AW1924.minZ) {
      for (const [south, west, north, east] of AW_UPPER_PLATES) plate([south, north, west, east], AW_SECOND_FLOOR_Y);
    } else plate(rect, AW_SECOND_FLOOR_Y);
  }
  // The glazed slot: a stair hall between the galleries and the Sackler Wing, with landings.
  for (const level of [AW_MEZZANINE_Y, AW_SECOND_FLOOR_Y]) boxAt(kit, areaMaterials.concrete, [AW_SLOT.minX, level - SLAB, AW_SLOT.minZ + 2.2], [AW_SLOT.maxX, level, AW_SLOT.maxZ]);
}

function roofs(kit: Kit): void {
  // Ceilings under the roofs: north of the 1924 core, the galleries by the court's north-west corner, the strip east of the core and the strip by the Sackler.
  const flat: readonly Rect[] = [
    [AW1924.maxX, AW_NORTH_X - T, RIBBED.northMaxZ, -103.0],
    [AW1924.minX, AW1924.maxX, AW1924.maxZ, AW_EAST_Z],
    [AW1924.maxX, AW_SLOT.minX, -103.0, STRIP_ROOF_MAX_Z],
    [49.4, COURT.southX - 0.6, AW_WEST_Z_SOUTH + 3.9, AW_EAST_Z],
  ];
  for (const rect of flat) cells(rect, 10, (x0, x1, z0, z1) => { boxAt(kit, palette.roofLead, [x0, AW_ROOF_Y - 0.45, z0], [x1, AW_ROOF_Y, z1]); });
  // Under the ridges, the galleries' laylight ceilings.
  // Beside the court it ends short of the court's own slope, through whose glass its edge would show.
  boxAt(kit, areaMaterials.ceilingGlass, [RIBBED.minX, AW_ROOF_Y - 0.75, RIBBED.minZ], [RIBBED.maxX, AW_ROOF_Y - 0.7, -140.5]);
  boxAt(kit, areaMaterials.ceilingGlass, [94.6, AW_ROOF_Y - 0.75, -140.5], [RIBBED.maxX, AW_ROOF_Y - 0.7, AW1924.minZ - 0.6]);
  boxAt(kit, areaMaterials.ceilingGlass, [AW1924.maxX, AW_ROOF_Y - 0.75, AW1924.minZ - 0.6], [RIBBED.maxX, AW_ROOF_Y - 0.7, RIBBED.northMaxZ]);
  // The glass slope from the west wall up to the ridged roof, on white rafters; it turns its corners over the walls' cut ends.
  const { x: [outer, west, north, end], foot, top } = WEST_SLOPE;
  kit.add(memo('rn-aw-west-slope', () => panes(([[outer, west, 'rungs'], [west, north, 'west'], [north, end, 'rungs']] as const).map(([a, b, bay]) => (
    { bay, corners: [[b, foot.y, foot.z], [a, foot.y, foot.z], [a, top.y, top.z], [b, top.y, top.z]] })))), areaMaterials.mirrorGlass, new Matrix4());
  const [rise, run] = [top.y - foot.y, top.z - foot.z];
  const slope = new Matrix4().makeRotationX(-Math.atan2(rise, run));
  for (let k = 0; k <= 20; k++) {
    const at = new Matrix4().makeTranslation(west + ((north - west) * k) / 20, foot.y + rise / 2 - 0.22, foot.z + run / 2).multiply(slope);
    kit.add(UNIT_BOX, areaMaterials.whiteSteel, at.multiply(new Matrix4().makeScale(0.1, 0.16, Math.hypot(rise, run) - 0.4)));
  }
  roofed(kit, 'american', americanWing);
}

export { floors as americanFloors, foundations as americanFoundations, roofs as americanRoofs, walls as americanWalls };
