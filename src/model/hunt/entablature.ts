/**
 * Hunt facade, the crowning storey: the entablature breaking forward over each column pair (architrave, frieze, modillioned cornice) with a cornice-only run
 * over the arches between the breaks, which passes on behind the outer breaks and turns the corners; the attic, which steps forward over each pair, with its
 * cornice and the cresting of heads and crescents; the four uncarved blocks on the breaks, each crowned by a palmette.
 * Evidence: Schneider 2019 (front-axis and its zoom), every height corrected to its own depth: breaks 3.67 m from the capitals to Y 21.7, heads 1.26 and
 * 3.78 m either side of each arch's axis with a crescent between each two, lions 2 m either side of each arch and pair; Epicgenius 2023 (frame 30) for the
 * breaks' returns and the blocks' depth. The parts are in ./cornice-parts.ts, ./blocks.ts and ./cresting.ts.
 */
import * as THREE from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { palette } from '../palette.js';
import { corniceRun, MeshBuilder, moulding, type V3 } from '../lib/index.js';
import { seededRandom } from '../lib/organic.js';
import { against, offWall } from '../lib/shown.js';
import { antefix } from './antefix.js';
import { blockCrown } from './block-crown.js';
import { uncarvedBlocks } from './blocks.js';
import { bracketPlaces, coffer, modillion } from './brackets.js';
import { CarvedBuilder } from './carve.js';
import { atticCrown, atticCrownInto, COFFER_D, corniceLamp, LAMP_D, mainCornice, MODILLION, soffitLamp } from './cornice-parts.js';
import { crescent, flankCrestingInto } from './cresting.js';
import {
  ATTIC_BACK_Z,
  ATTIC_BREAK_HALF,
  ATTIC_BREAK_Z,
  ATTIC_CORNICE_BOTTOM_Y,
  ATTIC_CORNICE_TOP_Y,
  ATTIC_END_X,
  BAY_X,
  BREAK_FACE_Z,
  BREAK_HALF,
  COLUMN_TOP_Y,
  CORNICE_P,
  CORNICE_TOP_Y,
  CREST_FOOT_Y,
  EXT_ARCHITRAVE_H,
  EXT_BASE_TOP_Y,
  EXT_CORNICE_Y,
  EXT_CROWN_H,
  EXT_FACE_Z,
  EXT_NORTH_X,
  EXT_ORDER_BOTTOM_Y,
  EXT_ORDER_CORNICE_H,
  EXT_SOUTH_X,
  FLANK_BACK_Z,
  FRIEZE_TOP_Y,
  PAIR_X,
  PAVILION_HALF,
  WALL_END_X,
  WALL_Z,
} from './dims.js';
import { lionHead } from './lion.js';
import { hunt } from './materials.js';
import { at, box } from './shapes.js';

/** Half the length of the cornice over each arch, between two breaks. */
const RUN_HALF = (PAIR_X[2] - PAIR_X[1]) / 2 - BREAK_HALF;
const evenly = (half: number, spaces: number): number[] => Array.from({ length: spaces + 1 }, (_, k) => -half + (2 * half * k) / spaces);
/** The corner modillions stand flush with the corner of the bed they hang from. */
const CORNER_INSET = MODILLION.w / 2 - MODILLION.d;

/** From a break's side to the wall's corner beyond the outer pairs: the cornice that turns each corner reaches as far back as along the front, so one shape serves both ends. */
const TURN = WALL_END_X - PAIR_X[3] - BREAK_HALF;
/** Depths of the modillions on a break's sides, from the front corner back; the last nearly meets the run's own by its tip (entrance-up; Epicgenius 2023, frame 29). */
const RETURN_Z = [0, 1, 2].map((k) => BREAK_FACE_Z - CORNER_INSET - k * MODILLION.pitch);
/** Over an arch their row starts just short of the breaks' own on both sides. */
const RUN_ROW = 4.7;

/** Lions hang on the gutter and the corona under it, their middles this high (Epicgenius 2023, frame 31), and this far back from its edge. */
const LION_Y = CORNICE_TOP_Y - 0.47;
const LION_BACK = 0.12;

function entablature(kit: Kit): void {
  const stone = palette.limestone;
  const brackets: THREE.Matrix4[] = [];
  const panels: THREE.Matrix4[] = [];
  const hang = (origin: V3, t: V3, centres: readonly number[], coffers: readonly number[] = []): void => {
    const places = bracketPlaces(origin, t, centres, coffers);
    brackets.push(...places.brackets);
    panels.push(...places.coffers);
  };
  const lamp = (x: number, z: number, turn = 0): void => {
    kit.add(corniceLamp(), stone, at(x, FRIEZE_TOP_Y + MODILLION.y, z, turn));
  };
  for (const x of PAIR_X) {
    kit.add(mainCornice([[-BREAK_HALF, 0, WALL_Z], [-BREAK_HALF, 0, BREAK_FACE_Z], [BREAK_HALF, 0, BREAK_FACE_Z], [BREAK_HALF, 0, WALL_Z]], true), stone, at(x, COLUMN_TOP_Y, 0));
    const places = evenly(BREAK_HALF - CORNER_INSET, 6);
    hang([x, FRIEZE_TOP_Y, BREAK_FACE_Z], [1, 0, 0], places);
    const pitch = (places[1] ?? 0) - (places[0] ?? 0);
    for (const k of [-2.5, -1.5, 1.5, 2.5]) lamp(x + k * pitch, BREAK_FACE_Z + LAMP_D);
    for (const s of [1, -1]) {
      hang([x - s * BREAK_HALF, FRIEZE_TOP_Y, 0], [0, 0, s], RETURN_Z.map((z) => s * z));
      // The outer two breaks bear none on the sides they turn to the middle (Marlith's and Alomía Díaz's photographs of the north one).
      if (s * x < 20) lamp(x - s * (BREAK_HALF + LAMP_D), BREAK_FACE_Z - CORNER_INSET - MODILLION.pitch / 2, (-s * Math.PI) / 2);
      // One more coffer lies square in the corner between the two rows.
      hang([x, FRIEZE_TOP_Y, BREAK_FACE_Z], [1, 0, 0], [], [s * (BREAK_HALF + COFFER_D)]);
    }
  }
  for (const s of [-1, 1]) {
    kit.add(mainCornice([[-TURN, 0, 0], [0, 0, 0], [0, 0, -TURN]]), stone, at(s * WALL_END_X, FRIEZE_TOP_Y, WALL_Z, s < 0 ? -Math.PI / 2 : 0));
    const corner = WALL_END_X - CORNER_INSET;
    hang([0, FRIEZE_TOP_Y, WALL_Z], [1, 0, 0], [s * corner, s * (corner - MODILLION.pitch)], [s * (WALL_END_X + COFFER_D)]);
    hang([s * WALL_END_X, FRIEZE_TOP_Y, 0], [0, 0, -s], [0, 1, 2].map((k) => s * (CORNER_INSET + k * MODILLION.pitch)));
  }
  for (const x of BAY_X) {
    kit.add(mainCornice([[-RUN_HALF, 0, WALL_Z], [RUN_HALF, 0, WALL_Z]]), stone, at(x, FRIEZE_TOP_Y, 0));
    hang([x, FRIEZE_TOP_Y, WALL_Z], [1, 0, 0], evenly(RUN_ROW, 10));
  }
  for (const x of PAIR_X) for (const s of [-0.75, 0.75]) kit.add(soffitLamp(), hunt.latticeBronze, at(x + s, COLUMN_TOP_Y, 1));
  // Two of them, worn differently, in no order.
  const next = seededRandom(1900);
  for (const m of brackets) kit.add(modillion(next() < 0.5 ? 0 : 1), stone, m);
  for (const m of panels) kit.add(coffer(), stone, m);
  const lion = (x: number, z: number, turn: number): void => {
    kit.add(lionHead(), stone, at(x, LION_Y, z, turn));
  };
  for (const x of BAY_X) for (const s of [-2, 2]) lion(x + s, WALL_Z + CORNICE_P - LION_BACK, 0);
  for (const x of PAIR_X) {
    for (const s of [-1, 1]) {
      lion(x + 2 * s, BREAK_FACE_Z + CORNICE_P - LION_BACK, 0);
      if (Math.abs(x + s * BREAK_HALF) < PAIR_X[3]) lion(x + s * (BREAK_HALF + CORNICE_P - LION_BACK), 2.1, (s * Math.PI) / 2);
    }
  }
}

const trims = new Map<number, THREE.BufferGeometry>();
let dentils: THREE.BufferGeometry | null = null;
/** Each wing's swept mouldings merged into one geometry, built once per wing. */
function wingTrim(key: number, parts: () => THREE.BufferGeometry[]): THREE.BufferGeometry {
  const hit = trims.get(key);
  if (hit !== undefined) return hit;
  const b = new MeshBuilder();
  for (const g of parts()) b.append(g);
  // The backs are on the wing's wall and the inner ends on the pavilion's side.
  const made = against(b.build(), ['-z', EXT_FACE_Z], ['+x', -PAVILION_HALF], ['-x', PAVILION_HALF]);
  trims.set(key, made);
  return made;
}

/**
 * The wings: a string course over the rusticated base, the band and dentilled cornice the caryatids carry, starting on the McKim, Mead & White links'
 * cornice top, and the plain crowning cornice at the end pavilions' parapet height (E43, E41; mmw/dims.ts).
 */
function wings(kit: Kit): void {
  for (const [x0, x1] of [
    [EXT_SOUTH_X, -PAVILION_HALF],
    [PAVILION_HALF, EXT_NORTH_X],
  ] as const) {
    const line = (y: number): V3[] => [
      [x0, y, EXT_FACE_Z],
      [x1, y, EXT_FACE_Z],
    ];
    const order1 = corniceRun({ path: line(EXT_ORDER_BOTTOM_Y), height: EXT_ORDER_CORNICE_H, projection: 0.5, modillions: false, dentils: true });
    const crown = corniceRun({ path: line(EXT_CORNICE_Y - EXT_CROWN_H), height: EXT_CROWN_H, projection: 0.85, modillions: false, dentils: false });
    // The four swept mouldings of one wing share a material: one geometry, so one mesh.
    const trim = wingTrim(x0, () => [
      moulding({ profile: 'string-course', path: line(EXT_BASE_TOP_Y), height: 0.4, projection: 0.22 }),
      moulding({ profile: 'architrave', path: line(EXT_ORDER_BOTTOM_Y - EXT_ARCHITRAVE_H), height: EXT_ARCHITRAVE_H, projection: 0.12 }),
      order1.moulding,
      crown.moulding,
    ]);
    kit.add(trim, palette.limestone, new THREE.Matrix4());
    // The dentils' backs stand on the frieze.
    if (order1.dentil !== undefined) {
      const dentil = (dentils ??= offWall(order1.dentil));
      for (const m of order1.dentils) kit.add(dentil, palette.limestone, m);
    }
    if (crown.modillion !== undefined) for (const m of crown.modillions) kit.add(crown.modillion, palette.limestone, m);
  }
}

/** The line of the attic's wall face seen from above, south to north, at height `y`: a little way back along each side and forward over each pair. */
function atticLine(y: number): V3[] {
  return [
    [-ATTIC_END_X, y, ATTIC_BACK_Z],
    [-ATTIC_END_X, y, WALL_Z],
    ...PAIR_X.flatMap((x): V3[] => [
      [x - ATTIC_BREAK_HALF, y, WALL_Z],
      [x - ATTIC_BREAK_HALF, y, ATTIC_BREAK_Z],
      [x + ATTIC_BREAK_HALF, y, ATTIC_BREAK_Z],
      [x + ATTIC_BREAK_HALF, y, WALL_Z],
    ]),
    [ATTIC_END_X, y, WALL_Z],
    [ATTIC_END_X, y, ATTIC_BACK_Z],
  ];
}

/** Out from the attic's wall: the plane the heads stand on, and the parapet's face the crescents and scrolls lie on. */
const HEAD_D = 0.34;
const PARAPET_D = 0.3;
const CORNER_IN = 0.07;

function cresting(kit: Kit): void {
  type Place = readonly [x: number, z: number, turn: number];
  const [heads, corners, moons]: [Place[], Place[], Place[]] = [[], [], []];
  for (const x of BAY_X) {
    for (const dx of [-3.78, -1.26, 1.26, 3.78]) heads.push([x + dx, HEAD_D, 0]);
    for (const dx of [-5.04, -2.52, 0, 2.52, 5.04]) moons.push([x + dx, PARAPET_D, 0]);
  }
  const quarter = Math.PI / 4;
  // The corners' heads stand a little in from them: 2.57 m from the middle of the pair.
  for (const x of PAIR_X) for (const s of [-1, 1]) corners.push([x + s * (ATTIC_BREAK_HALF + CORNER_IN), ATTIC_BREAK_Z + PARAPET_D, s * quarter]);
  for (const s of [-1, 1]) {
    corners.push([s * (ATTIC_END_X + CORNER_IN), WALL_Z + PARAPET_D, s * quarter]);
    moons.push([s * ((ATTIC_END_X + PAIR_X[3] + ATTIC_BREAK_HALF) / 2 + PARAPET_D), PARAPET_D, 0], [s * (ATTIC_END_X + PARAPET_D), WALL_Z - 0.62, s * 2 * quarter]);
  }
  // From south to north each differs from the one before it.
  for (const [places, part] of [[heads, (k: number) => antefix(k % 2)], [corners, () => antefix(2)], [moons, (k: number) => crescent(k % 2)]] as const) {
    [...places].sort((p, q) => p[0] - q[0]).forEach(([x, z, turn], k) => { kit.add(part(k), palette.limestone, at(x, CREST_FOOT_Y, z, turn)); });
  }
}

/**
 * The attic along one flank of the hall, from the front's own to the hall's back: the plain wall over the wing's roof, the crown and the cresting. Its
 * face is on z = 0 looking along +Z, its middle on x = 0, heights the world's; the two flanks are one shape turned about.
 */
function flankAttic(): THREE.BufferGeometry {
  if (flank !== undefined) return flank;
  const b = new CarvedBuilder();
  const half = (ATTIC_BACK_Z - FLANK_BACK_Z) / 2;
  b.soot = (_x, y) => (y > ATTIC_CORNICE_BOTTOM_Y ? 0.3 : 0.05);
  b.box([-half, CORNICE_TOP_Y + 0.12, ATTIC_BACK_Z], [half, ATTIC_CORNICE_TOP_Y, 0]);
  atticCrownInto(b, [[-half, ATTIC_CORNICE_BOTTOM_Y, 0], [half, ATTIC_CORNICE_BOTTOM_Y, 0]], false);
  const mark = b.vertexCount;
  flankCrestingInto(b, 13, 2.52, HEAD_D - PARAPET_D);
  b.transform(mark, new THREE.Matrix4().makeTranslation(0, CREST_FOOT_Y, HEAD_D));
  flank = b.build();
  return flank;
}
let flank: THREE.BufferGeometry | undefined;

export const entablatureSteps: readonly StepDef[] = [
  {
    id: 'hunt-entablature',
    chapter: 'hunt-1902',
    year: '1900',
    title: 'Set the entablature and its breaks',
    detail: 'The entablature breaks forward over each column pair and wraps the corners; between the breaks a cornice on carved modillions runs over the arches, with lions’ heads along its gutter.',
    build(kit) {
      entablature(kit);
      wings(kit);
    },
  },
  {
    id: 'hunt-attic',
    chapter: 'hunt-1902',
    year: '1901',
    title: 'Build the attic and its cresting',
    detail: 'A plain attic storey rises to a cornice of small dentils, crowned by women’s heads under scallop shells with crescents between them, and runs back along both flanks of the Great Hall.',
    build(kit) {
      box(kit, palette.limestone, [-ATTIC_END_X, CORNICE_TOP_Y, ATTIC_BACK_Z], [ATTIC_END_X, ATTIC_CORNICE_TOP_Y, WALL_Z]);
      for (const x of PAIR_X) box(kit, palette.limestone, [x - ATTIC_BREAK_HALF, CORNICE_TOP_Y, WALL_Z], [x + ATTIC_BREAK_HALF, ATTIC_CORNICE_TOP_Y, ATTIC_BREAK_Z]);
      kit.add(atticCrown(atticLine(ATTIC_CORNICE_BOTTOM_Y)), palette.limestone, new THREE.Matrix4());
      cresting(kit);
      for (const s of [-1, 1]) kit.add(flankAttic(), palette.limestone, at(s * ATTIC_END_X, 0, (ATTIC_BACK_Z + FLANK_BACK_Z) / 2, (s * Math.PI) / 2));
    },
  },
  {
    id: 'hunt-blocks',
    chapter: 'hunt-1902',
    year: '1902',
    title: 'Hoist the four uncarved blocks',
    detail: 'Over each column pair a plinth and a stepped pile of rough limestone wait on the breaks: blocks left for sculpture groups of four great periods of art that were never carved.',
    build(kit) {
      kit.add(uncarvedBlocks(PAIR_X), palette.limestone, at(0, CORNICE_TOP_Y, WALL_Z));
      for (const x of PAIR_X) kit.add(blockCrown(), palette.limestone, at(x, CREST_FOOT_Y, ATTIC_BREAK_Z + PARAPET_D));
    },
  },
];
