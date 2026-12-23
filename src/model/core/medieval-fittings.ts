/**
 * What the Medieval Sculpture Hall is dressed with beside its statues and its screen (docs/research/interior-images.md #72 and #P8): four banners of the
 * dukes of Burgundy on poles that slope up from the nave's walls, 1.95 m square, two a side before the choir screen; its hangings (./medieval-hangings.ts);
 * and its spotlights, on tracks up the windows' jambs and under the aisles' ceilings (./medieval-lamps.ts).
 */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import type { Kit } from '../../build/types.js';
import { sheet } from '../lib/index.js';
import { hang, heraldry } from '../mmw/armor-banners.js';
import { drawnOnce, Pen, tone } from '../mmw/armor-mesh.js';
import type { P3 } from '../mmw/armor-mesh.js';
import { mmwMaterials } from '../mmw/materials.js';
import { IRON, screenMetal } from './choir-metal.js';
import { L1 } from './constants.js';
import { FACE, LINES } from './medieval-dims.js';
import { hallHangings, hangings } from './medieval-hangings.js';
import { AISLE_SPOT_Y, AISLE_SPOTS, TRACK, TRACKS } from './medieval-lamps.js';
import { FACING, placed } from './shapes.js';

/** #72, solved: the cloth from 1.25 to 3.16 m out from the wall, its sleeve 7.32 to 7.75 m up; the pole meets the wall at 7.04 m. */
const CLOTH = { from: 1.25, to: 3.16, drop: 1.95 } as const;
const [POLE_FOOT, POLE_RISE] = [7.04, 0.225];
/** The coats by place (../mmw/armor-heraldry.ts): Burgundy, and Burgundy quartered with Bavaria and Hainault. */
const BANNERS: readonly (readonly [line: number, side: 1 | -1, coat: number])[] = [[4, -1, 15], [3, -1, 14], [4, 1, 14], [3, 1, 15]];
const frame = ([line, side]: (typeof BANNERS)[number]): Matrix4 => placed(side * FACE, L1 + POLE_FOOT, LINES[line] ?? 0, side > 0 ? FACING.south : FACING.north);

const cloths = (): BufferGeometry => {
  const pen = new Pen().use(tone('#ffffff'));
  for (const banner of BANNERS) {
    pen.at(frame(banner));
    hang(pen, banner[2], CLOTH, POLE_RISE, [16, 4]);
  }
  const geometry = sheet(pen.stone());
  geometry.deleteAttribute('color');
  return geometry;
};

const WHITE = tone('#d6d3ca', 0.5);
/** A small spotlight, its lit face toward +Y. */
const CAN = new Pen().use(WHITE);
CAN.lathe([[0, -0.07], [0.045, -0.05], [0.05, 0.08]], 6, 60);
const FACE_LIT = new Pen().use(tone('#ffffff'));
FACE_LIT.lathe([[0.046, 0.07], [0, 0.07]], 6, 60);
/** Stands one at `at` that looks toward `to`: a can and its lit face. */
function spot(pen: Pen, lens: Pen, at: P3, to: P3): void {
  const way = new Vector3(to[0] - at[0], to[1] - at[1], to[2] - at[2]).normalize();
  const turn = new Matrix4().lookAt(new Vector3(), way, new Vector3(0, Math.abs(way.y) > 0.95 ? 0 : 1, Math.abs(way.y) > 0.95 ? 1 : 0));
  // `lookAt` points the frame's −Z down the way: the can's own axis is its y.
  const stood = new Matrix4().makeTranslation(...at).multiply(turn).multiply(new Matrix4().makeRotationX(-Math.PI / 2));
  pen.join(CAN, stood);
  lens.join(FACE_LIT, stood);
}

/** Poles, tracks and cans in one mesh, their lit faces in another. */
const fixtures = (): { readonly metal: BufferGeometry; readonly lit: BufferGeometry } => {
  const [pen, lens] = [new Pen(), new Pen().use(tone('#ffffff'))];
  for (const banner of BANNERS) {
    pen.at(frame(banner)).use(IRON);
    const out = (d: number): P3 => [0, d * POLE_RISE, d];
    pen.tube([out(0), out(3.28)], 0.017, 5);
    pen.box(-0.045, -0.11, 0, 0.045, 0.11, 0.03, 'z');
  }
  pen.at(null);
  for (const [x, z, side] of TRACKS) {
    pen.use(WHITE).box(x - 0.018, L1 + TRACK.foot, z - 0.018, x + 0.018, L1 + TRACK.top, z + 0.018, 'y');
    TRACK.spots.forEach((y, k) => { spot(pen, lens, [x - side * 0.075, L1 + y, z + 0.03], [side * (2.6 - 2.4 * k), L1 + 1.4, z + 2.5 * (k - 1)]); });
  }
  AISLE_SPOTS.forEach(([x, z], k) => { spot(pen, lens, [x, AISLE_SPOT_Y, z], Math.floor(k / 2) % 2 === 0 ? [Math.sign(x) * 7, L1 + 1.7, z - 1.2] : [Math.sign(x) * 13.6, L1 + 2.6, z]); });
  for (const x of [-10.4, 10.4]) pen.box(x - 0.018, AISLE_SPOT_Y + 0.07, (LINES[0] ?? 0) + 0.4, x + 0.018, AISLE_SPOT_Y + 0.1, (LINES[6] ?? 0) - 0.4);
  return { metal: sheet(pen.arms()), lit: sheet(lens.stone()) };
};

export function hallFittings(kit: Kit): void {
  const { metal, lit } = fixtures();
  kit.add(drawnOnce('hall-banners', cloths), heraldry, new Matrix4());
  kit.add(drawnOnce('hall-hangings', hallHangings), hangings, new Matrix4());
  kit.add(drawnOnce('hall-fixtures', () => metal), screenMetal, new Matrix4());
  kit.add(drawnOnce('hall-lenses', () => lit), mmwMaterials.lampGlass, new Matrix4());
}
