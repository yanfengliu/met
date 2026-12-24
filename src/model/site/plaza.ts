/**
 * Chapter `koch-plaza-2014`: the David H. Koch Plaza by OLIN, dedicated 9 September 2014 (history.md section 9; exterior.md [P5]..[P10]).
 * Layout from frame.ts (FOUNTAIN_*, GROVE_*, ALLEE_*) and the 2018 orthophoto (the `ref-plan-ortho` photograph): granite paving from the facades to the curb,
 * two square fountains beside the steps, four groves of London planes on a grid turned 45°, two rows of 13 lindens in front of each end pavilion, the red
 * parasols over the benches before both end pavilions, planting beds along the Hunt extensions with a magnolia at each end of the steps.
 * Nothing stands within 1.5 m of the end pavilions' fronts (Z +9.85..+11.35), where their porches may project (coordinator, 2026-10-11).
 */
import { Matrix4 } from 'three';
import type { Material } from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import {
  FOUNTAIN_CENTRE_X,
  FOUNTAIN_CENTRE_Z,
  FOUNTAIN_SIZE,
  GROVE_CENTRE_X_INNER,
  GROVE_CENTRE_X_OUTER,
  GROVE_CENTRE_Z,
  GROVE_SIZE_X,
  GROVE_SIZE_Z,
  STEPS_BOTTOM_Z,
  STEPS_HALF_WIDTH,
} from '../frame.js';
import { LOW_STRETCH, STRETCH } from '../../planting/beds.js';
import { BED_SHRUBS } from '../../planting/species.js';
import { PLAZA_LIGHT, assembleBare } from '../../planting/street-pieces.js';
import { WEST_SIDE, coreOf } from '../../planting/street-plan.js';
import { FRONTAGE, PAVING_GAP, walkWestY } from './ground.js';
import { plates } from './grid.js';
import { BENCH, CHAIR, PARASOL_CANOPY, PARASOL_MAST, POLE_LENS, TABLE } from './furniture.js';
import { FOUNTAIN_RISE, fountainParts } from './fountain.js';
import { siteMaterials } from './materials.js';
import { seeded } from './random.js';
import { STEPS_BACK_Z } from './steps.js';
import { UNIT_BLOCK, UNIT_TILE, blockMatrix, planeMatrix, surfaceMatrix } from './tiles.js';
import { plantMatrix } from '../../planting/plants.js';
import type { PlantedShape } from '../../planting/plants.js';

/** The plaza's finished level: the granite lies a paving gap above the old sidewalk. */
export const plazaY = (x: number, z: number): number => walkWestY(x, z) + PAVING_GAP;

export interface Box2 {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}

const both = (x0: number, x1: number, z0: number, z1: number): Box2[] => [
  { x0, x1, z0, z1 },
  { x0: -x1, x1: -x0, z0, z1 },
];

/** The two fountains: squares FOUNTAIN_SIZE across at (±FOUNTAIN_CENTRE_X, FOUNTAIN_CENTRE_Z). */
export const FOUNTAINS: readonly Box2[] = both(FOUNTAIN_CENTRE_X - FOUNTAIN_SIZE / 2, FOUNTAIN_CENTRE_X + FOUNTAIN_SIZE / 2, FOUNTAIN_CENTRE_Z - FOUNTAIN_SIZE / 2, FOUNTAIN_CENTRE_Z + FOUNTAIN_SIZE / 2);
/** The four groves, GROVE_SIZE_X × GROVE_SIZE_Z at X ±GROVE_CENTRE_X_INNER and ±GROVE_CENTRE_X_OUTER. */
export const GROVES: readonly Box2[] = [GROVE_CENTRE_X_INNER, GROVE_CENTRE_X_OUTER].flatMap((cx) => both(cx - GROVE_SIZE_X / 2, cx + GROVE_SIZE_X / 2, GROVE_CENTRE_Z - GROVE_SIZE_Z / 2, GROVE_CENTRE_Z + GROVE_SIZE_Z / 2));
/** Planting beds along the Hunt extensions and the links (orthophoto 2018: green strips at X ±31..±59 and ±75..±87.5 from the facades; E). The first two reach out past the magnolias' stems. */
export const FACADE_BEDS: readonly Box2[] = [...both(31.2, 58.6, -1.7, 2.9), ...both(75.2, 87.4, -1.7, 1.7)];
/** The steps' stepped mass covers the paving from the podium's face to their foot. */
const STEPS_AREA: Box2 = { x0: -STEPS_HALF_WIDTH, x1: STEPS_HALF_WIDTH, z0: STEPS_BACK_Z, z1: STEPS_BOTTOM_Z };

const inside = (b: Box2, x: number, z: number): boolean => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1;

// ---------------------------------------------------------------- paving

export const pavingStep: StepDef = {
  id: 'plaza-paving',
  chapter: 'koch-plaza-2014',
  year: '2014',
  title: 'Lay the plaza’s granite paving',
  detail: 'Grey granite replaces the 1970 plaza from the facades to the curb along the whole thousand-foot front, 80th to 84th Street.',
  build(kit) {
    const open = plates((cell, zone) => {
      const cx = (cell.x0 + cell.x1) / 2;
      const cz = (cell.z0 + cell.z1) / 2;
      return zone === 'walkWest' && cx >= FRONTAGE.x0 && cx <= FRONTAGE.x1 && ![STEPS_AREA, ...FOUNTAINS, ...GROVES, ...FACADE_BEDS].some((b) => inside(b, cx, cz));
    });
    for (const { x0, x1, z0, z1 } of open) kit.add(UNIT_TILE, siteMaterials.plazaGranite, surfaceMatrix(x0, x1, z0, z1, plazaY));
  },
};

// ---------------------------------------------------------------- fountains

/** A box's frame on the plaza: centred on it and tilted with the paving's slope (1% toward the curb, the avenue's fall along it). */
function frameOf(b: Box2): Matrix4 {
  return planeMatrix((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, plazaY, Math.max(b.x1 - b.x0, b.z1 - b.z0));
}

/** Where each fountain stands: over its square's middle, and level, since water lies in it; the paving round it falls toward the curb. */
export const FOUNTAIN_FRAMES: readonly Matrix4[] = FOUNTAINS.map(({ x0, x1, z0, z1 }) => {
  const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
  return new Matrix4().makeTranslation(x, plazaY(x, z) + FOUNTAIN_RISE, z);
});

export const fountainsStep: StepDef = {
  id: 'plaza-fountains',
  chapter: 'koch-plaza-2014',
  year: '2014',
  title: 'Set the two granite fountains',
  detail: 'Two level blocks of dark granite, 13.8 m across and as high as a seat, flank the steps; each holds a round basin over a shallow stone dome, ringed by 48 nozzles.',
  build(kit) {
    const f = fountainParts();
    FOUNTAIN_FRAMES.forEach((m) => {
      kit.add(f.stone, siteMaterials.darkGranite, m);
      kit.add(f.nozzles, siteMaterials.street, m);
    });
  },
};

export const fountainWaterStep: StepDef = {
  id: 'plaza-fountain-water',
  chapter: 'koch-plaza-2014',
  year: '2014',
  title: 'Turn on the fountains',
  detail: 'Water fills each basin in a thin sheet over the dome while 48 jets arc in from the rim; heated, they run all year.',
  build(kit) {
    const f = fountainParts();
    FOUNTAIN_FRAMES.forEach((m) => {
      kit.add(f.water, siteMaterials.water, m);
      kit.add(f.jets, siteMaterials.jet, m);
    });
  },
};

// ---------------------------------------------------------------- groves and beds

const BORDER = 0.6;
export const BORDER_HEIGHT = 0.12;

/** A raised rectangle of `fill` over b inside a granite border `width` wide, its top `height` above the paving, tilted with it. */
function bed(kit: Kit, b: Box2, fill: Material, width: number, height: number): void {
  const frame = frameOf(b);
  const depth = height + 0.5;
  const sx = b.x1 - b.x0;
  const sz = b.z1 - b.z0;
  const y0 = height - depth;
  const put = (material: Material, m: Matrix4): void => {
    kit.add(UNIT_BLOCK, material, frame.clone().multiply(m));
  };
  put(siteMaterials.granite, blockMatrix(0, y0, -sz / 2 + width / 2, sx, depth, width));
  put(siteMaterials.granite, blockMatrix(0, y0, sz / 2 - width / 2, sx, depth, width));
  put(siteMaterials.granite, blockMatrix(-sx / 2 + width / 2, y0, 0, width, depth, sz - 2 * width));
  put(siteMaterials.granite, blockMatrix(sx / 2 - width / 2, y0, 0, width, depth, sz - 2 * width));
  put(fill, blockMatrix(0, y0, 0, sx - 2 * width, depth - 0.04, sz - 2 * width));
}

/** A point of the plaza at (x, z) lifted `up` metres along the paving's normal, as a translation. */
function onPlaza(x: number, z: number, up: number): Matrix4 {
  return planeMatrix(x, z, plazaY).multiply(new Matrix4().makeTranslation(0, up, 0));
}

/** Grove trees on a grid turned 45°, 3.2 m apart: rows 2.26 m apart, three and two trees by turns (13 a grove, so 52 with 52 allée trees and two magnolias make the plaza's 106). */
export function groveTrees(b: Box2): [number, number][] {
  const cx = (b.x0 + b.x1) / 2;
  const cz = (b.z0 + b.z1) / 2;
  const d = 3.2 / Math.SQRT2;
  const out: [number, number][] = [];
  for (let j = -2; j <= 2; j += 1) {
    const xs = j % 2 === 0 ? [-2, 0, 2] : [-1, 1];
    for (const i of xs) out.push([cx + i * d, cz + j * d]);
  }
  return out;
}

/** The magnolias stand in the inner ends of the facade beds: where the ways to the north one's stem from the eyes of Hałun 2023 and Schneider 2019 cross, ±0.4 m. */
export const MAGNOLIA_X = 31.7;
export const MAGNOLIA_Z = 2.2;

/** The facade beds' height above the paving, and the soil in them. */
const BED = { width: 0.3, height: 0.4 } as const;
const SOIL = BED.height - 0.04;

/** The shrubs of the facade beds: stretches of one length end to end (src/planting/beds.ts), the low one where a magnolia stands, its foot in the bed. */
export const BED_PLANTS: readonly PlantedShape[] = FACADE_BEDS.flatMap((b, n) => {
  const count = Math.floor((b.x1 - b.x0 - 2 * BED.width + 0.6) / STRETCH);
  const [mid, z] = [(b.x0 + b.x1) / 2, b.z1 - 1.7];
  return Array.from({ length: count }, (_, k): PlantedShape => {
    const x = mid + (k - (count - 1) / 2) * STRETCH;
    const low = Math.abs(Math.abs(x) - MAGNOLIA_X) < STRETCH / 2;
    return { x, y: plazaY(x, z) + SOIL, z, scale: 1, yaw: 0, shape: low ? LOW_STRETCH : (k + n) % LOW_STRETCH };
  });
});

export const grovesStep: StepDef = {
  id: 'plaza-groves',
  chapter: 'koch-plaza-2014',
  year: '2014',
  title: 'Edge the groves and planting beds',
  detail: 'Four gravel groves with granite edges beside the fountains, and planted beds along the Hunt extensions and the links.',
  build(kit) {
    GROVES.forEach((b) => {
      bed(kit, b, siteMaterials.gravel, BORDER, BORDER_HEIGHT);
    });
    FACADE_BEDS.forEach((b) => {
      bed(kit, b, siteMaterials.mulch, BED.width, BED.height);
    });
    for (const p of BED_PLANTS) {
      const mass = BED_SHRUBS[p.shape];
      if (mass !== undefined) kit.add(mass, siteMaterials.crownShrub, plantMatrix(p));
    }
  },
};

// ---------------------------------------------------------------- furniture

/** The benches under the parasols before the north end pavilion (OSM bench nodes at Z +14.8), mirrored to the south (the orthophoto's red row there). */
const PARASOL_X: readonly number[] = [104.93, 110.52, 115.84, 121.06, 125.93, 131.6, 136.8];
const PARASOL_Z = 15.6;
const BENCH_Z = 14.8;
const POLE_SPOTS: readonly (readonly [number, number])[] = [
  [96.5, 15.5],
  [143.5, 15.5],
  [47.0, 22.2],
  [68.0, 22.2],
];
const POLES: readonly (readonly [number, number])[] = POLE_SPOTS.flatMap(([x, z]): (readonly [number, number])[] => [
  [x, z],
  [-x, z],
]);

/** The curb's furniture, the vendors and the plaza's lights, one mesh (src/planting/street-plan.ts). */
const CURB_THINGS = [...WEST_SIDE, ...POLES.map(([x, z]) => ({ piece: PLAZA_LIGHT, x, y: plazaY(x, z), z, turn: 0 }))];
const CURBSIDE = assembleBare(CURB_THINGS);

/** The groves' 30 tables, each clear of the trees, and the four chairs drawn up to each, their fronts to it. */
export const [TABLE_SPOTS, CHAIR_SPOTS] = ((): readonly [readonly Matrix4[], readonly Matrix4[]] => {
  const random = seeded(2014);
  const tables: Matrix4[] = [];
  const chairs: Matrix4[] = [];
  GROVES.forEach((b) => {
    const trees = groveTrees(b);
    const want = tables.length < 30 - 7 * 3 ? 8 : 7;
    let placed = 0;
    for (let attempt = 0; attempt < 400 && placed < want; attempt += 1) {
      const x = b.x0 + 1.6 + (b.x1 - b.x0 - 3.2) * random();
      const z = b.z0 + 1.6 + (b.z1 - b.z0 - 3.2) * random();
      if (trees.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 1.3)) continue;
      const up = BORDER_HEIGHT - 0.04;
      tables.push(onPlaza(x, z, up));
      const turn = random() * Math.PI * 2;
      for (let c = 0; c < 4; c += 1) {
        const a = turn + (c * Math.PI) / 2;
        chairs.push(onPlaza(x + 0.75 * Math.sin(a), z + 0.75 * Math.cos(a), up).multiply(new Matrix4().makeRotationY(a + Math.PI + (random() - 0.5) * 0.4)));
      }
      placed += 1;
    }
  });
  return [tables, chairs];
})();

export const furnitureStep: StepDef = {
  id: 'plaza-furniture',
  chapter: 'koch-plaza-2014',
  year: '2014',
  title: 'Bring in benches, parasols, tables and lights',
  detail: 'Red angular parasols shade granite benches before both end pavilions; 30 tables and 120 chairs fill the groves; slim poles light the plaza.',
  build(kit) {
    for (const s of [-1, 1]) {
      for (const px of PARASOL_X) {
        const x = s * px;
        const y = plazaY(x, PARASOL_Z);
        const m = new Matrix4().makeTranslation(x, y, PARASOL_Z);
        kit.add(PARASOL_MAST, siteMaterials.metalDark, m);
        kit.add(PARASOL_CANOPY, siteMaterials.parasolRed, m);
        kit.add(BENCH, siteMaterials.granite, new Matrix4().makeTranslation(x, plazaY(x, BENCH_Z), BENCH_Z));
      }
    }
    // Plain ones: the page draws finer in their place (src/planting/cafe.ts).
    for (const m of TABLE_SPOTS) kit.add(TABLE, siteMaterials.seat, m);
    for (const m of CHAIR_SPOTS) kit.add(CHAIR, siteMaterials.seat, m);
    kit.add(CURBSIDE, siteMaterials.street, new Matrix4());
    for (const thing of CURB_THINGS) {
      const core = coreOf(thing);
      if (core !== null) kit.add(UNIT_BLOCK, siteMaterials.seat, core);
    }
    for (const [x, z] of POLES) {
      kit.add(POLE_LENS, siteMaterials.glass, new Matrix4().makeTranslation(x, plazaY(x, z), z));
    }
  },
};
