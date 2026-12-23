/**
 * The Leon Levy and Shelby White Court (gallery 162), the Roman court of the south end pavilion (Wing K): McKim, Mead & White finished it in 1926 (opened 6 April
 * 1926, Heckscher pp. 51–53); Kevin Roche's restoration reopened it on 20 April 2007 with a second storey and a raised skylight (interior.md).
 * Plan (map, world frame): the court with its covered walk X −139.25..−99.35 by Z −32.05..−2.5; a peristyle of 16 columns, rows at Z −24.93 and −10.27 with columns
 * at X −131.52, −126.75, −121.80, −116.86, −111.91, −107.15, the short rows at X −131.52 and −107.15 carrying two more at Z −20.10 and −15.10; two more columns in
 * each end opening (X −139.25, −99.37); a round fountain about 3 m across at the centre (X −119.32, Z −17.6). Sizes and sources: ./roman-plan.ts.
 * The parts: ./roman-floor.ts, ./roman-order.ts (entablatures), ./roman-ambulatory.ts (the covered walk), ./roman-upper.ts (upper storey and vault),
 * ./roman-fountain.ts, ./roman-lamps.ts, and one material for all its stone, plaster and paint, ./roman-paint.ts.
 */
import { Color, Matrix4, MeshStandardMaterial } from 'three';
import type { BufferGeometry } from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { hippedSkylight } from '../lib/index.js';
import { cached } from '../lib/cache.js';
import { unitBox } from '../collection/kinds.js';
import { vitrineGlass } from '../collection/vitrine.js';
import { palette } from '../palette.js';
import { END_ROOF_Y, LEVEL_1, SOUTH_HIP_RISE } from './dims.js';
import { courtColumn } from './court-columns.js';
import { ambulatory, CASE_BASE, CASE_DEPTH, CASE_GLASS, CASES, lenses } from './roman-ambulatory.js';
import { romanFloor } from './roman-floor.js';
import { fountainStone, fountainWater, romanWater } from './roman-fountain.js';
import { belfer } from './roman-belfer.js';
import { furniture } from './roman-furniture.js';
import { lowerEntablature, SIDES, upperEntablature } from './roman-order.js';
import { Painted, paintedColumn, romanSurface, TONE } from './roman-paint.js';
import { DORIC, END_X, FLOOR_Y, FOUNTAIN, IONIC, LOWER_TOP_Y, PERISTYLE, ROW_X, ROW_Z, SHORT_Z, WALLS } from './roman-plan.js';
import { upperWalls, vaultSteel } from './roman-upper.js';
import { addBox, placed } from './shapes.js';
import { ROMAN_COURT, ROMAN_WELL } from './wings.js';

const HERE = new Matrix4();
/** One geometry of everything `parts` paint, built once. */
const painted = (key: string, ...parts: ((into: Painted) => void)[]): BufferGeometry => cached(`roman-court-${key}`, {}, () => {
  const paint = new Painted();
  for (const part of parts) part(paint);
  return paint.build();
});

/** The lit mouths of the ambulatory's lamps. */
const lampLight = new MeshStandardMaterial({ name: 'romanCourtLamp', color: new Color('#fff1da'), emissive: new Color('#ffdcae'), emissiveIntensity: 1.1, roughness: 0.6 });

function buildFloor(kit: Kit): void {
  const [x0, z0, x1, z1] = ROMAN_COURT;
  addBox(kit, romanFloor, x0, LEVEL_1, z0, x1, FLOOR_Y, z1);
}

/** The 1926 peristyle and the covered walk behind it: twenty fluted Doric columns, their entablature, the flat ceiling with its lamps, the walls, the cases, the krater and the benches. */
function buildPeristyle(kit: Kit): void {
  const shaft = cached('roman-court-doric', {}, () => paintedColumn(courtColumn('peristyle', DORIC.diameter, DORIC.height), TONE.limestone));
  for (const [x, z] of [...PERISTYLE, ...END_X.flatMap((ex) => SHORT_Z.map((ez) => [ex, ez] as const))]) kit.add(shaft, romanSurface, placed(x, FLOOR_Y, z));
  kit.add(painted('lower', lowerEntablature, ambulatory, furniture, belfer), romanSurface, HERE);
  kit.add(painted('lenses', lenses), lampLight, HERE);
  for (const { x, half } of CASES) {
    kit.add(unitBox(), vitrineGlass, placed(x, FLOOR_Y + CASE_BASE, WALLS.west + 0.03 + CASE_DEPTH / 2, 0, 2 * half - 0.01, CASE_GLASS, CASE_DEPTH - 0.01));
  }
}

/** The fountain at the centre. The court's sculpture is the collection's, set in 2007 (src/model/collection/spaces-a.ts). */
function buildFountain(kit: Kit): void {
  kit.add(fountainStone(), romanSurface, placed(FOUNTAIN.x, FLOOR_Y, FOUNTAIN.z));
  kit.add(fountainWater(), romanWater, placed(FOUNTAIN.x, FLOOR_Y, FOUNTAIN.z));
}

/** The 2007 storey: Ionic columns over the Doric ones, before a wall with a grilled window in each bay, their entablature and the lunettes under the vault. */
function buildUpperStorey(kit: Kit): void {
  const ionic = cached('roman-court-ionic', {}, () => paintedColumn(courtColumn('upper', IONIC.diameter, IONIC.height), TONE.upperStone));
  // A corner column belongs to the long side: its volutes face across the court.
  for (const x of ROW_X) {
    kit.add(ionic, romanSurface, placed(x, LOWER_TOP_Y, ROW_Z[0]));
    kit.add(ionic, romanSurface, placed(x, LOWER_TOP_Y, ROW_Z[1], Math.PI));
  }
  for (const s of SIDES.slice(2)) {
    for (const z of SHORT_Z) {
      const [x] = s.at(z, 0);
      kit.add(ionic, romanSurface, placed(x, LOWER_TOP_Y, z, s.turn));
    }
  }
  kit.add(painted('upper', upperEntablature, upperWalls), romanSurface, HERE);
}

/** The glass barrel's steel, and over it the skylight of 2007 on the light well's curb, two storeys above the court. */
function buildSkylight(kit: Kit): void {
  const [wx0, wz0, wx1, wz1] = ROMAN_WELL;
  const glass = hippedSkylight({ width: wz1 - wz0, length: wx1 - wx0, pitch: 16, curbHeight: 0.3, bays: 10 });
  const m = placed((wx0 + wx1) / 2, END_ROOF_Y + 0.4 + SOUTH_HIP_RISE, (wz0 + wz1) / 2, Math.PI / 2);
  kit.add(glass.frame, palette.metalDark, m);
  kit.add(glass.glass, palette.glass, m);
  kit.add(painted('vault', vaultSteel), romanSurface, HERE);
}

export const romanCourtSteps: readonly StepDef[] = [
  {
    id: 'greek-court-floor',
    chapter: 'mckim-mead-white-1926',
    year: '1926',
    title: 'Lay the Roman court\'s marble floor',
    detail: 'The court of the south end pavilion, opened on 6 April 1926: slate slabs round panels of red and green breccia, and a mosaic of dark tesserae in the covered walk.',
    build: buildFloor,
  },
  {
    id: 'greek-court-peristyle',
    chapter: 'mckim-mead-white-1926',
    year: '1926',
    title: 'Raise the court\'s Doric peristyle',
    detail: 'Sixteen fluted Doric columns ring the court, two more stand in each end opening, under a full entablature and the covered walk\'s flat ceiling.',
    build: buildPeristyle,
  },
  {
    id: 'greek-court-fountain',
    chapter: 'mckim-mead-white-1926',
    year: '1926',
    title: 'Set the round basin in the peristyle',
    detail: 'A shallow bowl of black polished stone on a turned foot at the centre of the peristyle, with a low jet.',
    build: buildFountain,
  },
];

export const greekCourt2007: readonly StepDef[] = [
  {
    id: 'greek-court-upper-storey',
    chapter: 'koch-plaza-2014',
    year: '2007',
    title: 'Add the Roman court\'s upper storey',
    detail: 'Kevin Roche\'s restoration, reopened 20 April 2007, raises the court a storey: Ionic columns over the Doric ones, framing grilled windows.',
    build: buildUpperStorey,
  },
  {
    id: 'greek-court-skylight',
    chapter: 'koch-plaza-2014',
    year: '2007',
    title: 'Glaze the raised skylight',
    detail: 'The skylight, one storey above the court since 1926, rises another storey in 2007: a glazed barrel on white steel ribs over a two-storey hall.',
    build: buildSkylight,
  },
];
