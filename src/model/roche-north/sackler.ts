/**
 * The Sackler Wing (Kevin Roche John Dinkeloo and Associates, begun 1974, opened 27 September 1978) and the Temple of Dendur, chapter `roche-north-1980`.
 * Order (docs/research/history.md section 7, interior.md "Proposed interior build steps"): foundations, the limestone end walls, the gallery floor, the granite
 * platform, the pool, the gate and the temple, the sloping stone back wall, then the glass: the sloped north wall, the hung ceiling and the glazed roof.
 * The McKim, Mead & White blocks own the walls on X 118.0 and Z −41.3 (exterior.md section 2); floors and roofs here run up to those lines.
 * Walking (work unit 2, M1; interior.md, The pool's edge and The gate's front and the forecourt; interior-images.md #37, #38, #39 and #40): the pool's bottom lies a
 * step under its square edge, so a visitor who stepped in steps out; the gate's passage is filled to the forecourt's level, walked into from the forecourt,
 * with a riser and a low steel rail toward the terrace, as there are no steps on the axis.
 */
import { Matrix4 } from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { FIT_OUT, artworkKit } from '../collection/fit-out.js';
import { SACKLER_NORTH_FACE_X } from '../frame.js';
import { palette } from '../palette.js';
import { laid, stonesOf } from './dendur-laid.js';
import { addPapyrus } from './dendur-papyrus.js';
import { floors, gateGranite, leaningWall, platformStones, poolStones } from './dendur-platform.js';
import { addWater } from './dendur-pool.js';
import { addRopes, railSteel } from './dendur-ropes.js';
import { dendurAshlar, dendurFloor, graniteStone } from './dendur-surface.js';
import { areaMaterials } from './materials.js';
import {
  BACK_WALL_LEAN_DEG,
  BACK_WALL_Z,
  PARTY_END_Z,
  DENDUR_FLOOR_Y,
  GATE_RAIL,
  GATE_THRESHOLD,
  GATE_X,
  GATE_Y,
  GATE_Z,
  PLATFORM,
  PLATFORM_Y,
  POOL,
  POOL_FLOOR_Y,
  SACKLER_BLOCK,
  SACKLER_FOOTING_Y,
  SACKLER_ROOF_Y,
  SACKLER_TOWER,
  SACKLER_TOWER_TOP_Y,
  TEMPLE_CORNER,
  TEMPLE_Y,
} from './plan.js';
import { BAY_LINES, addGlassWall, addRoof, glassX } from './sackler-glass.js';
import { addCeiling } from './dendur-ceiling.js';
import { boxAt } from './shapes.js';
import { templeStone } from './relief.js';

const CHAPTER = 'roche-north-1980';
/** Where what is laid out in world metres stands. */
const HERE = new Matrix4();
/** The structural deck under the paving; the pool's bottom is plan.ts POOL_FLOOR_Y. */
const DECK_TOP = DENDUR_FLOOR_Y - 0.1;
const { minX: X0, maxX: X1, minZ: Z0, maxZ: Z1 } = SACKLER_BLOCK;

type Rect = readonly [number, number, number, number];

/** How far the platform's lowest course stands back under the two above it (./dendur-platform.ts): the pool's bottom runs in to it. */
const RECESS = 0.36;
const [WEST, SOUTH, NORTH, EAST] = [POOL.armMinZ, PLATFORM.minX + RECESS, PLATFORM.maxX - RECESS, PLATFORM.maxZ - RECESS];
/** The pool in plan (x0, x1, z0, z1): the south arm, the north arm and the main basin, each run out to the block lines. */
const POOL_RECTS: readonly Rect[] = [
  [X0, SOUTH, WEST, EAST],
  [NORTH, POOL.maxX, WEST, EAST],
  [X0, POOL.maxX, EAST, Z1],
];
/** The deck at walkway level: the block less the pool. */
const DECK_RECTS: readonly Rect[] = [
  [X0, X1, Z0, WEST],
  [SOUTH, NORTH, WEST, EAST],
  [POOL.maxX, X1, WEST, Z1],
];

/** Calls `cell` for each panel of `rect` cut into pieces about `size` metres square. */
function panels(rect: Rect, size: number, cell: (x0: number, x1: number, z0: number, z1: number) => void): void {
  const [x0, x1, z0, z1] = rect;
  const nx = Math.max(1, Math.round((x1 - x0) / size));
  const nz = Math.max(1, Math.round((z1 - z0) / size));
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) cell(x0 + ((x1 - x0) * i) / nx, x0 + ((x1 - x0) * (i + 1)) / nx, z0 + ((z1 - z0) * k) / nz, z0 + ((z1 - z0) * (k + 1)) / nz);
}

function foundations(kit: Kit): void {
  // The mat, the park-side retaining walls and a column grid carrying the deck over the service level and garage.
  panels([X0, X1, Z0, Z1], 9, (x0, x1, z0, z1) => { boxAt(kit, areaMaterials.concrete, [x0, SACKLER_FOOTING_Y - 0.6, z0], [x1, SACKLER_FOOTING_Y, z1]); });
  boxAt(kit, areaMaterials.concrete, [X1 - 0.9, SACKLER_FOOTING_Y, Z0], [X1, DECK_TOP - 0.4, Z1]);
  boxAt(kit, areaMaterials.concrete, [SACKLER_TOWER.minX, SACKLER_FOOTING_Y, Z0], [X1 - 0.9, DECK_TOP - 0.4, Z0 + 0.9]);
  for (const x of [124.0, 130.0, 136.0, 142.0, 148.0]) {
    for (const line of BAY_LINES) {
      const z = Math.min(Math.max(line, Z0 + 0.4), Z1 - 0.4);
      boxAt(kit, areaMaterials.concrete, [x - 0.35, SACKLER_FOOTING_Y, z - 0.35], [x + 0.35, DECK_TOP - 0.4, z + 0.35]);
    }
  }
  for (const rect of DECK_RECTS) panels(rect, 7, (x0, x1, z0, z1) => { boxAt(kit, areaMaterials.concrete, [x0, DECK_TOP - 0.4, z0], [x1, DECK_TOP, z1]); });
  for (const rect of POOL_RECTS) panels(rect, 7, (x0, x1, z0, z1) => { boxAt(kit, areaMaterials.concrete, [x0, POOL_FLOOR_Y - 0.4, z0], [x1, POOL_FLOOR_Y, z1]); });
}

function endWalls(kit: Kit): void {
  // The limestone tower closing the glass wall's west end: park faces on the block lines, inner walls behind the leaning back wall.
  const { minX, maxX, minZ } = SACKLER_TOWER;
  const top = SACKLER_TOWER_TOP_Y;
  const back = SACKLER_TOWER.maxZ;
  boxAt(kit, palette.limestone, [maxX - 1.2, DECK_TOP - 0.4, minZ], [maxX, top, back]);
  boxAt(kit, palette.limestone, [minX, DECK_TOP - 0.4, minZ], [maxX - 1.2, top, minZ + 1.2]);
  boxAt(kit, palette.limestone, [minX, DECK_TOP - 0.4, minZ + 1.2], [minX + 0.8, top, back]);
  boxAt(kit, palette.limestone, [minX + 0.8, SACKLER_ROOF_Y - 0.6, back - 0.8], [maxX - 1.2, top, back]);
  // Coping round the tower's parapet and a plinth course along its park faces.
  boxAt(kit, palette.limestoneDark, [maxX - 1.3, top, minZ - 0.1], [maxX + 0.1, top + 0.3, back]);
  boxAt(kit, palette.limestoneDark, [minX, top, minZ - 0.1], [maxX - 1.3, top + 0.3, minZ + 1.3]);
  boxAt(kit, palette.limestoneDark, [maxX - 0.02, DENDUR_FLOOR_Y - 0.3, minZ - 0.02], [maxX + 0.12, DENDUR_FLOOR_Y + 0.9, back]);
  boxAt(kit, palette.limestoneDark, [minX, DENDUR_FLOOR_Y - 0.3, minZ - 0.12], [maxX + 0.12, DENDUR_FLOOR_Y + 0.9, minZ + 0.02]);
}

function floor(kit: Kit): void {
  // All the paving: the walkways round the platform (the north walk along the glass, and the strips beside the long sides), the platform and the dais.
  kit.add(laid('dendur-floors', (b) => { floors(b, [
    [POOL.maxX, glassX(DENDUR_FLOOR_Y) - 1.1, BAY_LINES[0] ?? Z0, Z1],
    [PLATFORM.maxX, POOL.maxX, BAY_LINES[0] ?? Z0, POOL.armMinZ],
    [X0, PLATFORM.minX, BAY_LINES[0] ?? Z0, POOL.armMinZ],
  ]); }), dendurFloor, HERE);
}

function platform(kit: Kit): void {
  kit.add(laid('dendur-platform', platformStones), graniteStone, HERE);
}

function pool(kit: Kit): void {
  kit.add(laid('dendur-pool', poolStones), graniteStone, HERE);
  addWater(kit);
  addPapyrus(kit);
}

function gate(kit: Kit): void {
  kit.add(laid('dendur-gate-granite', gateGranite), graniteStone, HERE);
  kit.add(stonesOf('dendur-plinths'), templeStone, HERE);
  // The gate is the temple's, one object of the collection with it (The Met's 547802): its stones carry the artwork's tag, so a look or a click on
  // them shows the temple's card; the plinths beside it and the rail before it are the hall's and carry none.
  artworkKit(kit, FIT_OUT.templeOfDendur).add(stonesOf('dendur-gate'), templeStone, new Matrix4().makeTranslation(GATE_X, GATE_Y, GATE_Z));
  // Low frameless glass lines each jamb (#13 and #40 in interior-images.md). The panes stand just clear of the stone, a little short of the battered ends.
  const t = GATE_THRESHOLD;
  for (const x of [t.minX + 0.04, t.maxX - 0.04]) {
    boxAt(kit, areaMaterials.clearGlass, [x - 0.006, t.topY, t.minZ + 0.23], [x + 0.006, t.topY + 1.05, t.maxZ - 0.09]);
  }
  // The low steel rail on the terrace before the gate's front: nine posts and a top bar, returned at its ends (interior-images.md #13 and #16).
  const r = GATE_RAIL;
  const top = PLATFORM_Y + r.height;
  const posts = 9;
  for (let k = 0; k < posts; k++) {
    const x = r.minX + ((r.maxX - r.minX) * k) / (posts - 1);
    boxAt(kit, railSteel, [x - 0.011, PLATFORM_Y, r.z - 0.011], [x + 0.011, top - 0.03, r.z + 0.011]);
  }
  boxAt(kit, railSteel, [r.minX - 0.016, top - 0.03, r.z - 0.016], [r.maxX + 0.016, top, r.z + 0.016]);
  for (const x of [r.minX, r.maxX]) {
    boxAt(kit, railSteel, [x - 0.016, top - 0.03, r.z - r.back], [x + 0.016, top, r.z - 0.016]);
    boxAt(kit, railSteel, [x - 0.011, PLATFORM_Y, r.z - r.back], [x + 0.011, top - 0.03, r.z - r.back + 0.022]);
  }
}

function temple(kit: Kit): void {
  // The temple's own stones carry the artwork's tag (The Met's 547802), as the gate's do; the granite that stands for its cliff carries none.
  const frame = new Matrix4().makeTranslation(TEMPLE_CORNER.x, TEMPLE_Y, TEMPLE_CORNER.z);
  artworkKit(kit, FIT_OUT.templeOfDendur).add(stonesOf('dendur-temple'), templeStone, frame);
  kit.add(stonesOf('dendur-bank'), graniteStone, frame);
  addRopes(kit);
}

function backWall(kit: Kit): void {
  // One slab, leaning back like a cliff face; its north end follows the glass, and the shader draws its courses.
  const lean = Math.tan((BACK_WALL_LEAN_DEG * Math.PI) / 180);
  kit.add(laid('dendur-back-wall', (b) => { leaningWall(b, X0, SACKLER_ROOF_Y + 0.4, DECK_TOP - 0.4, (y) => glassX(y) - 0.15, BACK_WALL_Z, lean, PARTY_END_Z); }), dendurAshlar, HERE);
}

function towerRoof(kit: Kit): void {
  const { minX, maxX, minZ } = SACKLER_TOWER;
  boxAt(kit, palette.roofLead, [minX + 0.8, SACKLER_TOWER_TOP_Y - 0.6, minZ + 1.2], [maxX - 1.2, SACKLER_TOWER_TOP_Y - 0.3, -98.5]);
}

const year = (y: number): string => String(y);

export const sacklerSteps: readonly StepDef[] = [
  {
    id: 'sackler-foundations',
    chapter: CHAPTER,
    year: year(1975),
    title: 'Sackler Wing foundations and deck',
    detail: 'A concrete mat, retaining walls on the park side and a column grid carry the gallery deck over a service level and garage (Aldred 1978).',
    build: foundations,
  },
  {
    id: 'sackler-walls',
    chapter: CHAPTER,
    year: year(1976),
    title: 'Limestone end walls of the Sackler Wing',
    detail: 'A limestone tower closes the west end of the coming glass wall, its park faces on the building line.',
    build: endWalls,
  },
  {
    id: 'dendur-floor',
    chapter: CHAPTER,
    year: year(1977),
    title: 'Lay the gallery floor',
    detail: 'Stone paving for the walkways round the platform, along the glass and beside its long sides.',
    build: floor,
  },
  {
    id: 'dendur-platform',
    chapter: CHAPTER,
    year: year(1977),
    title: 'Granite platform, the ancient quay',
    detail: 'A granite-faced platform a metre high stands for the quay on the Nile, with side flights, a paved terrace and a coping to sit on.',
    build: platform,
  },
  {
    id: 'dendur-pool',
    chapter: CHAPTER,
    year: year(1977),
    title: 'Fill the reflecting pool',
    detail: 'The pool wraps the terrace on three sides and fills the east end, suggesting the Nile before the temple.',
    build: pool,
  },
  {
    id: 'dendur-gate',
    chapter: CHAPTER,
    year: year(1978),
    title: 'Re-erect the gate of the Temple of Dendur',
    detail: 'The sandstone gate goes up course by course on a granite block between beds of old paving, 6.4 m to what is left of its winged cornice.',
    build: gate,
  },
  {
    id: 'dendur-temple',
    chapter: CHAPTER,
    year: year(1978),
    title: 'Re-erect the Temple of Dendur',
    detail: 'Nubian sandstone carved about 15 BC, put back stone by stone: a porch of two columns and the rooms behind it, its cornice gone but for stumps.',
    build: temple,
  },
  {
    id: 'dendur-back-wall',
    chapter: CHAPTER,
    year: year(1978),
    title: 'The sloping stone back wall',
    detail: 'A wall of pale ashlar leans back behind the temple like the cliffs at Dendur, and a bank of split granite stands at the temple\u2019s rear.',
    build: backWall,
  },
  {
    id: 'dendur-glass-wall',
    chapter: CHAPTER,
    year: year(1978),
    title: 'The sloped glass wall facing the park',
    detail: 'Stippled glass on white steel fins leans in from the park: the "outdoor glass display case" Thomas Hoving promised.',
    build: addGlassWall,
  },
  {
    id: 'dendur-ceiling',
    chapter: CHAPTER,
    year: year(1978),
    title: 'Hang the satin glass ceiling',
    detail: 'A flat ceiling of satin glass panes hangs 16 m over the walkways, with rows of white spotlights under its bars.',
    build: addCeiling,
  },
  {
    id: 'sackler-roof',
    chapter: CHAPTER,
    year: year(1978),
    title: 'The Sackler Wing glass roof',
    detail: 'Steel girders and ten glazed ridges close the wing; the end tower gets its roof. The wing opened on 27 September 1978.',
    build(kit) {
      addRoof(kit);
      towerRoof(kit);
    },
  },
];

/** Exported for the tests: the block lines this file builds up to. */
export const SACKLER_LINES = { southX: X0, northX: SACKLER_NORTH_FACE_X, westZ: Z0, eastZ: Z1 } as const;
