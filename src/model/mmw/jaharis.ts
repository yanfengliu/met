/** McKim, Mead & White's axial gallery, as reopened for Greek art in
 * 1999. Keep the thresholds on the floor map. See gallery-153.md. */
import { Matrix4 } from 'three';
import type { BufferGeometry } from 'three';

import type { Kit } from '../../build/types.js';
import { column, MeshBuilder } from '../lib/index.js';
import { LEVEL_1, LEVEL_2_FRONT, SLAB, SOUTH_LINK } from './dims.js';
import { CENTRE, DECK, HALFWIDTH, NORTH, OPENINGS, ORDER, OUTER, PORTAL, SOUTH, SPRING } from './jaharis-plan.js';
import { galleryStone } from './jaharis-stone.js';
import { jaharisVault } from './jaharis-vault.js';
import { addBox, placed } from './shapes.js';

const END = [SOUTH, NORTH] as const;
const SIGNS = [-1, 1] as const;
const RETURN = .45;
const INNER = HALFWIDTH;
const UPPER_SOFFIT = LEVEL_2_FRONT - LEVEL_1 - SLAB;
const GAP = .875;
const COLUMN_AXIS = 2.626;
const SHAFT = .807;
/** The stone goes down behind the paving, so that the floor's mirror, a little under it, never sees past the wall's foot. */
const FOOT = -.12;

export function jaharisWall(z0: number, z1: number): boolean {
  return z0 === z1 && Math.abs(Math.abs(z0 - CENTRE) - INNER - RETURN / 2) < .001;
}

type Band = readonly [number, number, number];
/** Heights above paving and the projection towards the visitor. */
const head: readonly Band[] = [
  [ORDER, ORDER + .054, .116], [7.064, 7.158, .088], [7.158, 7.221, .113],
  [7.221, 7.314, .147], [7.314, 7.367, .176], [7.367, 7.42, .212],
  [7.42, 7.782, .157], [7.782, 7.83, .194], [7.83, 7.923, .243],
  [7.923, 7.975, .295], [7.975, 8.035, .323], [8.035, 8.067, .358], [8.067, SPRING, .404],
];
const base: readonly Band[] = [[FOOT, .196, .028], [.196, .216, .049], [.216, .248, .056], [.248, .263, .041]];

/** The backs of the walls meet the adjacent ceilings. Above the
 * projecting cornice the two spandrels close the second-storey well. */
function bayWalls(kit: Kit): void {
  // Keep the backs as separate solid stretches. The adjacent galleries
  // hang their wall pieces directly on these faces.
  for (const s of SIGNS) {
    const z = CENTRE + s * INNER, far = z + s * RETURN;
    let start = SOUTH_LINK.x0;
    for (const end of [...OPENINGS.map(x => x - GAP), SOUTH_LINK.x1]) {
      addBox(kit, galleryStone('stone'), start, LEVEL_1 + FOOT, Math.min(z, far), end, LEVEL_1 + UPPER_SOFFIT, Math.max(z, far));
      start = end + 2 * GAP;
    }
  }
}

function masonry(b: MeshBuilder): void {
  for (const s of SIGNS) {
    const z = CENTRE + s * INNER;
    const wall = (a: number, d: number, low: number, high: number, front: number, rear: number) => {
      const q = z - s * front, r = z - s * rear;
      b.box([a, low, Math.min(q, r)], [d, high, Math.max(q, r)]);
    };
    let start = SOUTH_LINK.x0;
    const pier = (end: number) => {
      // The upright stone itself is in bayWalls.
      for (const [y0, y1, reach] of base) wall(start, end, y0, y1, reach, 0);
    };
    for (const door of OPENINGS) {
      pier(door - GAP);
      wall(door - GAP, door + GAP, PORTAL, UPPER_SOFFIT, 0, -RETURN);
      start = door + GAP;
    }
    pier(SOUTH_LINK.x1);
    wall(SOUTH, NORTH, SPRING, UPPER_SOFFIT, INNER - OUTER, 0);
    for (const [y0, y1, reach] of head) wall(SOUTH, NORTH, y0, y1, reach, 0);
  }
  for (const x of END) {
    const sign = x === SOUTH ? 1 : -1;
    const seam = x === SOUTH ? SOUTH_LINK.x0 : SOUTH_LINK.x1;
    const crossing = (a: number, d: number, y0: number, y1: number, depth: number) => {
      const g = x + sign * depth;
      b.box([Math.min(seam, g), y0, CENTRE + a], [Math.max(seam, g), y1, CENTRE + d]);
    };
    for (const s of SIGNS) {
      const edge = s * (INNER - .638);
      crossing(Math.min(edge, s * INNER), Math.max(edge, s * INNER), FOOT, ORDER, 0);
      const axis = CENTRE + s * (INNER - .333);
      const pier = (a: number, d: number, w: number, depth: number) => {
        b.box([Math.min(x, x + sign * depth), a, axis - w], [Math.max(x, x + sign * depth), d, axis + w]);
      };
      pier(FOOT, .326, .364, .372);
      pier(.326, .423, .356, .328);
      pier(.423, 6.668, .315, .274);
      pier(6.668, 6.737, .333, .301);
      pier(6.737, 6.887, .356, .34);
      pier(6.887, ORDER, .383, .411);
    }
    // The end lintels also carry the blind half-rounds at each end of the barrel.
    crossing(-INNER, INNER, ORDER, UPPER_SOFFIT, 0);
    crossing(-OUTER, OUTER, UPPER_SOFFIT + SLAB, DECK, 0);
    // The facing carries past the exposed edge of the upper slab.
    const face = x + sign * .044;
    b.box([Math.min(x, face), SPRING, CENTRE - OUTER], [Math.max(x, face), DECK, CENTRE + OUTER]);
    for (const [y0, y1, reach] of head) {
      const edge = x + sign * (reach + .29);
      b.box([Math.min(x, edge), y0, CENTRE - INNER], [Math.max(x, edge), y1, CENTRE + INNER]);
    }
  }
}

/** Return the stone around each door into the reveals. Keep all moulding
 * outside the 1.75 m clear opening used by the walk. */
function portals(b: MeshBuilder): void {
  for (const s of SIGNS) for (const x of OPENINGS) {
    const wall = CENTRE + s * INNER;
    const face = (x0: number, x1: number, y0: number, y1: number, depth: number) => {
      const z = wall - s * depth;
      b.box([x + x0, y0, Math.min(wall, z)], [x + x1, y1, Math.max(wall, z)]);
    };
    for (const [a, d, reach] of [[0, .031, .068], [.031, .094, .046], [.094, .122, .069], [.122, .166, .083], [.166, .184, .106]] as const) {
      face(-GAP - d, -GAP - a, FOOT, PORTAL + a, reach);
      face(GAP + a, GAP + d, FOOT, PORTAL + a, reach);
      face(-GAP - d, GAP + d, PORTAL + a, PORTAL + d, reach);
    }
    if (x !== OPENINGS[1]) continue;
    // The taller central doorway has a full overdoor on two brackets.
    face(-1.048, 1.048, 3.964, 4.366, .095);
    face(-1.125, 1.125, 4.366, 4.422, .183);
    face(-1.155, 1.155, 4.422, 4.5, .252);
    face(-1.204, 1.204, 4.5, 4.543, .296);
    face(-1.238, 1.238, 4.543, 4.625, .342);
    for (const side of SIGNS) {
      const centre = side * .977;
      face(centre - .09, centre + .09, 3.693, 4.39, .14);
      face(centre - .076, centre + .076, 3.895, 4.39, .18);
      face(centre - .093, centre + .093, 4.177, 4.39, .23);
      face(centre - .097, centre + .097, 4.267, 4.42, .285);
    }
  }
}

interface Surfaces {
  walls: BufferGeometry;
  vault: BufferGeometry;
  ionic: BufferGeometry;
}

function construct(): Surfaces {
  const b = new MeshBuilder();
  masonry(b);
  portals(b);
  const walls = b.build();
  walls.name = 'jaharis-limestone';
  const ionic = column({ order: 'ionic', diameter: SHAFT, height: ORDER, fluted: true, detail: 'low' });
  return { walls, vault: jaharisVault(), ionic };
}

let saved: Surfaces | undefined;
export function buildJaharis(kit: Kit): void {
  const { walls, vault, ionic } = saved ??= construct();
  const floor = new Matrix4().makeTranslation(0, LEVEL_1, 0);
  bayWalls(kit);
  kit.add(walls, galleryStone('stone'), floor);
  kit.add(vault, galleryStone('vault'), floor);
  for (const x of END) for (const s of SIGNS) {
    const sign = x === SOUTH ? 1 : -1;
    kit.add(ionic, galleryStone('ionic'), placed(x + sign * .165, LEVEL_1, CENTRE + s * COLUMN_AXIS, sign * Math.PI / 2));
  }
}
