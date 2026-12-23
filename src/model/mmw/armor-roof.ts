/**
 * The clerestory of the Arms and Armor Court seen from the roofs, its ten great windows, and the gabled metal roof over the vault: eaves, ridge and ends as
 * the architects' aerial photograph gives them (exterior.md section 7; interior-images.md #P7 and #77 for the windows).
 */
import { Matrix4 } from 'three';
import type { BufferGeometry } from 'three';

import type { Kit } from '../../build/types.js';
import { sheet, wall } from '../lib/index.js';
import { palette } from '../palette.js';
import { COVER } from '../roofscape/fabric.js';
import { roofed } from '../roofscape/sheets.js';
import { BAYS, SILL, UPPER_HALF, WINDOW_HALF, WINDOW_SPRING, AXIS_Z } from './armor-dims.js';
import { Pen, tone } from './armor-mesh.js';
import type { P3 } from './armor-mesh.js';
import { arc } from './armor-strip.js';
import { REVEAL } from './armor-vault.js';
import { MORGAN_ROOF_Y, SLAB } from './dims.js';
import { mmwMaterials } from './materials.js';
import { merged } from './merge.js';
import { ARMOR_ROOF } from './roofs.js';
import { placed } from './shapes.js';

const FOOT = MORGAN_ROOF_Y - SLAB;
const EAVES = 23.7;
const THICK = 0.8;
const PITCH = Math.tan((21.5 * Math.PI) / 180);
/** The walls stand 2 cm behind the court's plaster. */
const HALF = UPPER_HALF + 0.02;
const [X0, , X1] = ARMOR_ROOF;
const plain = tone('#ffffff');

/**
 * The gabled roof: two slopes 0.6 m over the walls and 0.1 m over the gables, their edges 0.25 m thick, and the undersides of what hangs over. The roof, the
 * gables and the end walls have no inner faces: nobody sees into the space over the vault, and the light bake takes a place whose ways out lead through the
 * backs of faces for the inside of a wall, where a dark loft would shade the plaster under it (scripts/light/stand.ts).
 */
function roof(): BufferGeometry {
  const pen = new Pen().use(plain).at(new Matrix4().setPosition(0, 0, AXIS_Z));
  const out = HALF + THICK + 0.6;
  const ridge = EAVES + out * PITCH;
  const [a, b] = [X0 - THICK / 2 - 0.1, X1 + THICK / 2 + 0.1];
  const deep = 0.25;
  for (const s of [-1, 1]) {
    const [p, q] = s < 0 ? [a, b] : [b, a];
    pen.face([[p, EAVES, s * out], [p, ridge, 0], [q, ridge, 0], [q, EAVES, s * out]]);
    pen.face([[p, EAVES - deep, s * out], [q, EAVES - deep, s * out], [q, EAVES - deep + 0.6 * PITCH, s * (out - 0.6)], [p, EAVES - deep + 0.6 * PITCH, s * (out - 0.6)]]);
    pen.face([[p, EAVES, s * out], [q, EAVES, s * out], [q, EAVES - deep, s * out], [p, EAVES - deep, s * out]]);
    for (const [x, over] of [[a, 0.1], [b, -0.1]] as const) {
      const edge: P3[] = [[x, EAVES - deep, s * out], [x, ridge - deep, 0], [x, ridge, 0], [x, EAVES, s * out]];
      const under: P3[] = [[x, EAVES - deep, s * out], [x + over, EAVES - deep, s * out], [x + over, ridge - deep, 0], [x, ridge - deep, 0]];
      pen.face((x === a) === (s < 0) ? edge : edge.reverse());
      pen.face((x === a) === (s < 0) ? under : under.reverse());
    }
  }
  return sheet(pen.stone());
}

/** The end walls and their gables, up to the roof's underside: outer faces and corners. */
function ends(): BufferGeometry {
  const pen = new Pen().use(plain).at(new Matrix4().setPosition(0, 0, AXIS_Z));
  const half = HALF + THICK;
  const shoulder = EAVES + 0.6 * PITCH - 0.27;
  const top = EAVES + (half + 0.6) * PITCH - 0.27;
  for (const [x, s] of [[X0, -1], [X1, 1]] as const) {
    const face: P3[] = [[-half, FOOT], [half, FOOT], [half, shoulder], [0, top], [-half, shoulder]].map(([z = 0, y = 0]): P3 => [x + (s * THICK) / 2, y, z]);
    pen.face(s < 0 ? face : face.reverse());
    pen.box(x - THICK / 2, FOOT, -half, x + THICK / 2, shoulder, half, 'xXyY');
  }
  return sheet(pen.stone());
}

function pane(): BufferGeometry {
  const pen = new Pen().use(plain);
  const spring = WINDOW_SPRING - SILL;
  pen.board([[-WINDOW_HALF, 0], [WINDOW_HALF, 0], ...arc(0, spring, WINDOW_HALF, 0, Math.PI, 28)], 0, 0, 'f');
  return sheet(pen.stone());
}

let parts: { readonly roof: BufferGeometry; readonly ends: BufferGeometry; readonly pane: BufferGeometry } | null = null;

export function clerestory(kit: Kit): void {
  parts ??= { roof: roof(), ends: ends(), pane: pane() };
  // The long walls stop against the inner faces of the end walls, leaving each corner solid once.
  const width = X1 - X0 - THICK;
  const middle = (X0 + X1) / 2;
  const opening = (x: number): { shape: 'arch'; x: number; y: number; width: number; height: number } =>
    ({ shape: 'arch', x, y: SILL - FOOT - 0.02, width: 2 * WINDOW_HALF + 0.04, height: WINDOW_SPRING + WINDOW_HALF - SILL + 0.04 });
  // A half-turn about Y reverses the east wall's horizontal axis: its openings are mirrored so that both stand on the bays.
  const [west, east] = [1, -1].map((s) => wall({ width, height: EAVES - FOOT, thickness: THICK, openings: BAYS.map((x) => opening(s * (x - middle))), detail: 'high' }));
  if (west === undefined || east === undefined) return;
  kit.add(sheet(merged('armor-clerestory', [
    [west, placed(middle, FOOT, AXIS_Z - HALF)],
    [east, placed(middle, FOOT, AXIS_Z + HALF, Math.PI)],
    [parts.ends],
  ])), palette.limestone, new Matrix4());
  for (const x of BAYS) {
    for (const [z, turn] of [[AXIS_Z - UPPER_HALF - REVEAL, 0], [AXIS_Z + UPPER_HALF + REVEAL, Math.PI]] as const) {
      kit.add(parts.pane, mmwMaterials.courtGlass, placed(x, SILL, z, turn));
    }
  }
  const { roof: over } = parts;
  roofed(kit, 'armour', (r) => { r.add(COVER.fawn, over); }, true);
}
