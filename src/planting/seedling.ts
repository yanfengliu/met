/**
 * The planting layer before anything has grown (./grow.ts): one speck in place of every mesh and list. A layer built round it (src/viewer/avenue.ts) has each
 * material and each kind of mesh of the real one, which is all that three.js writes a shader program from, so the page can have the programs linked while the
 * leaves, the land and the city still grow (src/viewer/early-links.ts). It is never drawn. ./seedling.test.ts holds the two layers' programs against each other.
 */
import { STRETCHES } from './beds.js';
import type { Arrays } from './arrays.js';
import { CARD_INDICES } from './crown.js';
import type { CrownMesh } from './crown.js';
import type { Field } from './fields.js';
import type { Planted } from './grow.js';
import { CANTOR, LINDENS, MAGNOLIAS, PLANES } from './kinds.js';
import { PARK_KINDS } from './park-kinds.js';
import { VEHICLES } from './vehicles.js';

/** One triangle of no size. */
const SPECK: Arrays = {
  parts: { position: { array: new Float32Array(9), size: 3 }, normal: { array: new Float32Array(9), size: 3 } },
  index: new Uint16Array(3), ball: [0, 0, 0, 1],
};
const CROWN: CrownMesh = { ...SPECK, cards: 1, indices: CARD_INDICES };
const NOTHING: Field = { count: 0, parts: {}, squares: new Float32Array(0) };

const crowns = (kinds: readonly unknown[]): CrownMesh[] => kinds.map(() => CROWN);

export const SEEDLING: Planted = {
  leaves: { planes: crowns(PLANES), lindens: crowns(LINDENS), magnolias: crowns(MAGNOLIAS), park: crowns(PARK_KINDS), cantor: crowns(CANTOR), beds: Array.from({ length: STRETCHES }, () => CROWN) },
  round: {
    ground: { land: SPECK, asphalt: SPECK, sidewalk: SPECK, granite: SPECK, wall: SPECK, paint: SPECK },
    trees: NOTHING,
    town: { houses: NOTHING, tanks: NOTHING, shade: new Uint8Array(0), cuts: [] },
  },
  // One tree of each shape, for the stems that stand outside the model.
  ring: PARK_KINDS.map((_, shape) => ({ x: 0, y: 0, z: 0, scale: 1, yaw: 0, shape, tint: [1, 1, 1] })),
  levels: new Float32Array(0),
  street: { curb: SPECK, starts: [], balls: [], lamps: SPECK, corners: [], vehicles: VEHICLES.map(() => SPECK), plain: SPECK },
  drops: new Float32Array(4),
};
