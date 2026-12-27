/**
 * The site's trees as they stand in the model: for each shape of each kind (./kinds.ts, ./park-kinds.ts) its wood, which a walker meets, and the plain mass of its crown, which
 * throws its shade. Their leaves are grown apart (./grow.ts).
 */
import type { BufferGeometry } from 'three';

import { STRETCHES, stretchMass } from './beds.js';
import { CANTOR, LINDENS, MAGNOLIAS, PLANES } from './kinds.js';
import type { Kind } from './kinds.js';
import { PARK_KINDS } from './park-kinds.js';
import { massOf, woodOf } from './wood.js';

export interface Shape {
  readonly wood: BufferGeometry;
  /** The stem and its great limbs alone, for trees outside the model. */
  readonly stem: () => BufferGeometry;
  readonly mass: BufferGeometry;
}

const shape = ({ habit, foliage, mass, tree }: Kind): Shape => ({
  wood: woodOf(tree(), foliage.twig),
  stem: () => woodOf(tree(), habit.girth * 0.4),
  mass: massOf(tree().clumps, habit.seed, mass),
});

export const GROVE_PLANES: readonly Shape[] = PLANES.map(shape);
export const ALLEE_LINDENS: readonly Shape[] = LINDENS.map(shape);
export const FRONT_MAGNOLIAS: readonly Shape[] = MAGNOLIAS.map(shape);
export const CANTOR_TREES: readonly Shape[] = CANTOR.map(shape);
export const PARK_WOOD: readonly Shape[] = PARK_KINDS.map(shape);
/** The mass of each stretch of the beds' shrubs. */
export const BED_SHRUBS: readonly BufferGeometry[] = Array.from({ length: STRETCHES }, (_, k) => stretchMass(k));
