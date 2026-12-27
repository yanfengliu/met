/**
 * What a material reflects where its own colour cannot say: its shader paints the colour, or its instance colours carry other data (a frame's profile, a slot in an
 * atlas, a plinth's footprint). Linear light, the mean over the surface, with no shade in it. The light bake reads it (scripts/light/scene.ts); nothing drawn does.
 */
import type { Material } from 'three';

type Colour = readonly [number, number, number];
/** One mean for all of it, or the mean of an instance from its colour attribute and plan position. */
export type Reflects = Colour | ((own: Colour, x: number, z: number) => Colour);

/** The bake spreads this fraction of a metal's reflection over the hemisphere. */
export const METAL_SPREAD = 0.6;

export function reflects<T extends Material>(material: T, what: Reflects): T {
  material.userData['reflects'] = what;
  return material;
}

/** Says of a material that its vertices keep their colours as square roots, which its shader squares: a carving's do (./collection/sculpture/far.ts). */
export function rooted<T extends Material>(material: T): T {
  material.userData['rooted'] = true;
  return material;
}

export const isRooted = (material: Material): boolean => material.userData['rooted'] === true;

export function reflectsOf(material: Material): Reflects | null {
  return (material.userData['reflects'] as Reflects | undefined) ?? null;
}
