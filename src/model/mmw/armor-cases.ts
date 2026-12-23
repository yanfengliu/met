/**
 * The cases of the Arms and Armor Court (docs/research/interior-images.md #P7, #104 and #105; places and sizes read through cameras solved on #P7 and #105,
 * to about 0.1 m): three glazed cases on each long wall between and beyond the doors, 3.15 m wide and 3.45 m high, with a sky-blue back in a grey
 * frame; cases all of glass on low grey bases flanking the doors; and cherry pedestals under glass beside the middle ones. The court turned half round
 * about its middle case is itself, so the wall cases' contents are drawn once and stand twice. The contents are generic (./armor-arms.ts).
 */
import { Matrix4 } from 'three';
import type { BufferGeometry } from 'three';

import { card, crossbow, dagger, DARK, EBONY, ASH, frame, gauntlet, GILT, mace, morion, penned, poleArm, rapier, sallet, STEEL, sword, target, VELVET, wheelLock, WORN } from './armor-arms.js';
import type { Head } from './armor-arms.js';
import { AXIS_Z, FLOOR, WALL_EAST, WALL_WEST } from './armor-dims.js';
import { Pen, tone } from './armor-mesh.js';
import type { P3, Tone } from './armor-mesh.js';
import { armour, FREYBERGS, ITALIAN, LOCHNERS, unseated } from './armor-parts.js';

export const PAINT = tone('#8c8b8a', 0.5);
const SKY = tone('#b3c7d4');
const LINEN = tone('#d6d2c8');
const SLOT = tone('#2b2b2c');

/** The wall cases: their middles, half their width, their depth and their height. */
const WALL_CASES = [70.5, 79.35, 88.2] as const;
const HALF = 1.575;
const DEPTH = 1.12;
const HEIGHT = 3.45;
const DECK = 0.262;
const BAND = 0.16;
/** The turn that brings the west wall's cases to the east wall. */
export const ACROSS = new Matrix4().makeTranslation(WALL_CASES[1], 0, AXIS_Z).multiply(new Matrix4().makeRotationY(Math.PI)).multiply(new Matrix4().makeTranslation(-WALL_CASES[1], 0, -AXIS_Z));
const wallFrame = (x: number, east: boolean): Matrix4 => (east ? new Matrix4().makeRotationY(Math.PI).setPosition(x, FLOOR, WALL_EAST) : new Matrix4().makeTranslation(x, FLOOR, WALL_WEST));

/** A freestanding case: its middle, the side of its square plan, and what stands in it. */
interface Free { readonly x: number; readonly z: number; readonly side: number; readonly top: number; readonly holds: 'italian' | 'freyberg' | 'lochner' | 'shaffron' }
const FREE: readonly Free[] = [
  { x: 81.85, z: -74.75, side: 0.98, top: 2.4, holds: 'lochner' },
  { x: 81.8, z: -84.2, side: 0.92, top: 2.4, holds: 'freyberg' },
  { x: 85.75, z: -84.2, side: 0.92, top: 2.4, holds: 'shaffron' },
  { x: 85.75, z: -74.6, side: 0.92, top: 2.4, holds: 'italian' },
  { x: 90.75, z: -74.6, side: 0.92, top: 2.4, holds: 'lochner' },
];
/** How high the stand under each kind is: what it holds rests on its top. */
const STAND = { italian: 1.1, freyberg: 1.1, lochner: 1, shaffron: 1.02 } as const satisfies Record<Free['holds'], number>;
/** The bases of the freestanding cases, a slab over a recessed toe; the collection's armours stand on the same (../collection/spaces-a.ts). */
export const BASE = { toe: 0.1, height: 0.23 } as const;

/** The pedestals beside the middle doors, the fourth of them the collection's own case for the cantle plate 22761. */
const PEDESTAL = { half: 0.3, deep: 0.32, deck: 0.96, glass: 0.56 } as const;
const PEDESTALS = [[72.72, -84.42, 'crossbow'], [72.78, -74.38, 'gun'], [77.2, -74.38, 'morion']] as const;

/** Every glass box of the room: its middle in plan, its foot's height over the floor, its width, height and depth. */
export const GLASS: readonly Matrix4[] = [
  ...WALL_CASES.flatMap((x) => [false, true].map((east) => wallFrame(x, east).multiply(new Matrix4().makeTranslation(0, DECK, 0.05 + (DEPTH - 0.06) / 2)).multiply(new Matrix4().makeScale(2 * HALF - 0.02, HEIGHT - BAND + 0.02 - DECK, DEPTH - 0.06)))),
  ...FREE.map(({ x, z, side, top }) => new Matrix4().makeScale(side - 0.06, top - BASE.height, side - 0.06).setPosition(x, FLOOR + BASE.height, z)),
  ...PEDESTALS.map(([x, z]) => new Matrix4().makeScale(2 * PEDESTAL.half - 0.06, PEDESTAL.glass, 2 * PEDESTAL.deep - 0.06).setPosition(x, FLOOR + PEDESTAL.deck, z)),
];

function wallCase(pen: Pen): void {
  pen.use(PAINT);
  pen.box(-HALF + 0.05, 0, 0, HALF - 0.05, 0.07, DEPTH - 0.07, 'zyY');
  pen.box(-HALF, 0.07, 0, HALF, DECK - 0.012, DEPTH, 'z');
  for (const s of [-1, 1]) pen.box(Math.min(s * HALF, s * (HALF - 0.09)), DECK - 0.012, 0, Math.max(s * HALF, s * (HALF - 0.09)), HEIGHT, 0.09, 'zy');
  pen.box(-HALF + 0.09, HEIGHT - BAND, 0, HALF - 0.09, HEIGHT, 0.09, 'zxX');
  // The band round the head, open to the glass inside it.
  pen.box(-HALF, HEIGHT - BAND, DEPTH - 0.025, HALF, HEIGHT, DEPTH);
  for (const s of [-1, 1]) pen.box(Math.min(s * HALF, s * (HALF - 0.025)), HEIGHT - BAND, 0.09, Math.max(s * HALF, s * (HALF - 0.025)), HEIGHT, DEPTH - 0.025, 'zZ');
  pen.use(LINEN).box(-HALF + 0.01, DECK - 0.012, 0.03, HALF - 0.01, DECK, DEPTH - 0.02, 'zy');
  pen.use(SKY).face([[-HALF + 0.09, DECK, 0.04], [HALF - 0.09, DECK, 0.04], [HALF - 0.09, HEIGHT - BAND, 0.04], [-HALF + 0.09, HEIGHT - BAND, 0.04]]);
  pen.use(SLOT);
  for (const y of [0.115, 0.165]) {
    for (let k = 0; k < 9; k += 1) {
      const x = -1.42 + 0.32 * k;
      pen.face([[x, y, DEPTH + 0.001], [x + 0.28, y, DEPTH + 0.001], [x + 0.28, y + 0.022, DEPTH + 0.001], [x, y + 0.022, DEPTH + 0.001]]);
    }
  }
}

/** The room's cases in painted metal and linen: the wall cases, the low bases, the pedestals' decks and the posts. */
export function caseWork(pen: Pen): void {
  for (const x of WALL_CASES) for (const east of [false, true]) wallCase(pen.at(wallFrame(x, east)));
  for (const { x, z, side, holds } of FREE) {
    pen.at(new Matrix4().makeTranslation(x, FLOOR, z));
    const h = side / 2;
    pen.use(PAINT).box(-h + 0.07, 0, -h + 0.07, h - 0.07, BASE.toe, h - 0.07, 'yY');
    pen.box(-h, BASE.toe, -h, h, BASE.height, h);
    pen.box(-0.13, BASE.height, -0.12, 0.13, STAND[holds], 0.12, 'y');
  }
  const { half, deep, deck } = PEDESTAL;
  for (const [x, z] of PEDESTALS) {
    pen.at(new Matrix4().makeTranslation(x, FLOOR, z)).use(PAINT).box(-half + 0.012, deck - 0.03, -deep + 0.012, half - 0.012, deck, deep - 0.012, 'y');
    pen.use(SKY).box(-half + 0.12, deck, -deep + 0.13, half - 0.12, deck + 0.05, deep - 0.13, 'y');
  }
  pen.at(null);
}

/** The pedestals' cherry, for the material of the stage's rail (./armor-stage.ts). */
export function pedestalWood(pen: Pen): void {
  const { half, deep, deck } = PEDESTAL;
  for (const [x, z] of PEDESTALS) {
    pen.box(x - half + 0.025, FLOOR, z - deep + 0.025, x + half - 0.025, FLOOR + 0.09, z + deep - 0.025);
    pen.box(x - half, FLOOR + 0.09, z - deep, x + half, FLOOR + deck - 0.03, z + deep);
  }
}

/** A frame inside a case: the pen draws there, the armours are grafted there. */
type Put = (m: Matrix4) => Pen;

/** Shafts side by side from `x` on, `step` apart, their tops rising from `low` to `high`, held by a dark rail. */
function rank(put: Put, heads: readonly (readonly [head: Head, wood: Tone, fringed?: boolean])[], x: number, step: number, low: number, high: number): void {
  const n = heads.length - 1;
  const since = put(frame(0, 0, 0)).triangles;
  heads.forEach(([head, wood, fringed], k) => {
    const top = low + ((high - low) * k) / n;
    const pen = put(frame(0, 0, 0));
    poleArm(pen, (y) => { put(frame(x + k * step, DECK + y, 0.24, 0.25)); }, head, top - DECK, wood, fringed === true ? VELVET : undefined);
  });
  const pen = put(frame(0, 0, 0)).use(DARK);
  for (const t of [0.34, 0.8]) pen.tube([[x - 0.1, t * low, 0.262], [x + n * step + 0.1, t * high, 0.262]], 0.011, 4);
  // They stand a hand's breadth from the case's back.
  pen.hide(since, [0, 0, -1]);
}

/** A square post `top` high, and what stands on it. */
function onPost(put: Put, x: number, z: number, top: number, half: number, draw: (at: Matrix4) => void, turn = 0): void {
  put(frame(x, DECK, z, turn)).use(PAINT).box(-half, 0, -half, half, top - DECK, half, 'y');
  draw(frame(x, top, z, turn));
}
const lowered = (at: Matrix4, y: number): Matrix4 => at.multiply(new Matrix4().makeTranslation(0, -y, 0));

/** The first case: glaives and halberds behind two half armours, a target, a sword for two hands and a morion. */
function glaives(put: Put): void {
  rank(put, [['spear', ASH], ['bill', EBONY], ['halberd', ASH], ['partisan', EBONY, true], ['corseque', ASH], ['glaive', EBONY], ['halberd', EBONY, true], ['glaive', ASH], ['axe', EBONY]], -1.38, 0.2, 2.0, 2.62);
  onPost(put, 0.56, 0.56, 1.0, 0.13, (at) => { armour(put(at), FREYBERGS.half, unseated(0.02, 1.42, 0.2)); }, 0.35);
  onPost(put, 1.2, 0.4, 1.06, 0.13, (at) => { armour(put(at), LOCHNERS.bust, unseated(0.1, 1.4, 0.12), [0.62, 0.58, 0.55]); }, -0.3);
  target(put(frame(-0.72, 0.62, 0.86, 0.1, -0.24)));
  sword(put(frame(-1.26, 1.36, 0.72, 0.3, 0, Math.PI)), 1.04, 0.3);
  onPost(put, -0.14, 0.62, 1.42, 0.05, (at) => { morion(put(at), WORN, GILT); }, 0.5);
  onPost(put, -1.0, 0.5, 1.2, 0.05, (at) => { sallet(put(at.multiply(new Matrix4().makeTranslation(0, 0.05, 0))), STEEL, true); }, 0.7);
  mace(put(frame(0.12, 0.5, 0.9, 0, 0, 0.35)));
  for (const [x, z, y] of [[-1.05, 0.98, 0], [-0.32, 0.98, 0.3], [0.3, 0.98, 0], [0.95, 0.95, 0.34]] as const) card(put(frame(x, DECK, z)), 0.2, 0.15, y);
}

/** The second case: a close rank of halberds and partisans, boar spears, and a half armour before them. */
function halberds(put: Put): void {
  const kinds = ['partisan', 'halberd', 'spear', 'axe', 'corseque', 'halberd', 'star', 'partisan', 'bill', 'halberd', 'corseque', 'axe', 'glaive'] as const;
  rank(put, kinds.map((head, k) => [head, k % 3 === 0 ? EBONY : ASH, k % 5 === 2] as const), -1.4, 0.135, 1.95, 2.62);
  rank(put, [['spear', ASH, true], ['spear', EBONY], ['spear', ASH, true], ['spear', EBONY], ['spear', ASH, true]], 0.5, 0.2, 2.6, 2.6);
  onPost(put, 0.78, 0.6, 0.98, 0.13, (at) => { armour(put(lowered(at, 0.76)), ITALIAN.half, new Matrix4(), [0.32, 0.3, 0.3]); }, -0.3);
  onPost(put, -0.95, 0.66, 1.18, 0.06, (at) => { morion(put(at), DARK, GILT); }, 0.4);
  onPost(put, -0.4, 0.72, 1.36, 0.06, (at) => { morion(put(at), STEEL, WORN, 0); }, 0.2);
  onPost(put, 0.1, 0.66, 1.05, 0.06, (at) => { sallet(put(at.multiply(new Matrix4().makeTranslation(0, 0.15, 0))), WORN, false); }, -0.2);
  target(put(frame(-1.2, 0.58, 0.88, 0.25, -0.24)), 0.25);
  for (const [x, z, y] of [[-0.75, 0.98, 0], [-0.1, 0.98, 0.3], [0.45, 0.98, 0], [1.2, 0.95, 0.34]] as const) card(put(frame(x, DECK, z)), 0.2, 0.15, y);
}

/** The third case: rapiers and daggers in rows on the back, crossbows and firearms, a half armour, a horse's shaffron and gauntlets. */
function blades(put: Put): void {
  const pair = [true, false].map((gilt) => penned((pen) => { rapier(pen, 1.06, gilt); }));
  for (let k = 0; k < 7; k += 1) {
    const own = pair[k % 2];
    if (own !== undefined) put(frame(-1.36 + 0.23 * k, 2.76 - 0.035 * k, 0.1, 0, 0, Math.PI)).join(own);
  }
  for (let k = 0; k < 6; k += 1) dagger(put(frame(-1.32 + 0.19 * k, 1.36, 0.08, 0, 0, Math.PI)), 0.3 + 0.03 * (k % 3));
  const bow = penned(crossbow);
  put(frame(0.62, 2.1, 0.09)).join(bow);
  put(frame(1.18, 1.98, 0.09, 0, 0, 0.12)).join(bow);
  wheelLock(put(frame(0.6, 1.76, 0.1)), 0.62);
  wheelLock(put(frame(0.52, 1.5, 0.1)), 0.78);
  onPost(put, 0.18, 0.6, 0.95, 0.13, (at) => { armour(put(at), LOCHNERS.half, unseated(0.1, 1.4, 0.12)); }, 0.25);
  onPost(put, 1.1, 0.58, 1.0, 0.09, (at) => { armour(put(at), LOCHNERS.shaffron, unseated(1.05, 1.56, 0)); }, -0.45);
  onPost(put, -0.62, 0.7, 1.2, 0.06, (at) => { morion(put(at), GILT, WORN); }, 0.45);
  for (const s of [-1, 1] as const) onPost(put, -1.12 + 0.09 * s, 0.76, 0.86, 0.045, (at) => { gauntlet(put(at), STEEL, s); }, 0.3);
  sword(put(frame(-0.3, 1.32, 0.86, 0.1, 0, Math.PI)), 0.98, 0.18, true, 0.03);
  for (const [x, z, y] of [[-1.12, 1.0, 0], [-0.62, 0.98, 0.26], [0.45, 0.98, 0], [1.1, 0.95, 0.32]] as const) card(put(frame(x, DECK, z)), 0.2, 0.15, y);
}

/** What stands in the west wall's cases, and turned by `ACROSS` in the east wall's. */
export function wallContents(): BufferGeometry {
  const pen = new Pen();
  [glaives, halberds, blades].forEach((fill, k) => {
    const own = wallFrame(WALL_CASES[k] ?? 0, false);
    fill((m) => pen.at(own.clone().multiply(m)));
  });
  return pen.arms();
}

/** What stands in the freestanding cases and on the pedestals. */
export function freeContents(pen: Pen): void {
  for (const { x, z, holds } of FREE) {
    // Facing the parade, a little toward the door they come in by.
    const turn = z < AXIS_Z ? -0.35 : Math.PI + 0.35;
    const at = frame(x, FLOOR + STAND[holds], z, turn);
    pen.at(at);
    if (holds === 'italian') armour(pen.at(lowered(at, 0.8)), ITALIAN.bust, new Matrix4(), [0.34, 0.31, 0.3]);
    else if (holds === 'freyberg') armour(pen, FREYBERGS.bust, unseated(0.02, 1.42, 0.2), [0.3, 0.27, 0.25]);
    else if (holds === 'lochner') armour(pen, LOCHNERS.bust, unseated(0.1, 1.4, 0.12));
    else armour(pen, FREYBERGS.shaffron, unseated(1.02, 1.7, 0));
    const side = z < AXIS_Z ? 1 : -1;
    card(pen.at(frame(x + 0.24, FLOOR + BASE.height, z + side * 0.34, side > 0 ? 0 : Math.PI)), 0.2, 0.15, 0.3);
  }
  for (const [x, z, what] of PEDESTALS) {
    const [y, turn] = [FLOOR + PEDESTAL.deck + 0.05, z < AXIS_Z ? 0 : Math.PI];
    if (what === 'morion') {
      pen.at(frame(x, y, z, turn)).use(WORN).box(-0.02, 0, -0.02, 0.02, 0.17, 0.02, 'y');
      morion(pen.at(frame(x, y + 0.17, z, turn + 0.4)), GILT, WORN);
    } else if (what === 'gun') wheelLock(pen.at(frame(x, y + 0.2, z, turn + 0.3, 0, 0.5, 0.62)), 0.5);
    else crossbow(pen.at(frame(x, y + 0.02, z - 0.05, turn, -0.35, 0, 0.7)));
    card(pen.at(frame(x + 0.16, y - 0.05, z + (z < AXIS_Z ? 0.24 : -0.24), turn)), 0.12, 0.08, 0);
  }
  pen.at(null);
}

/** A colour for an instance of the armours' far form, whose material squares it. */
export const tinted = ([r, g, b]: P3): P3 => [Math.sqrt(r), Math.sqrt(g), Math.sqrt(b)];
