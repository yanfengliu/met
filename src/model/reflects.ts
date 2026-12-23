/**
 * What a material reflects where its own colour cannot say: its shader paints the colour, or its instance colours carry other data (a frame's profile, a slot in an
 * atlas, a plinth's footprint). Linear light, the mean over the surface, with no shade in it. The light bake reads it (scripts/light/scene.ts); nothing drawn does.
 */
import type { Material } from 'three';

type Colour = readonly [number, number, number];
/** One mean for all of it, or the mean of an instance from the colour attribute it carries. */
export type Reflects = Colour | ((own: Colour) => Colour);

export function reflects<T extends Material>(material: T, what: Reflects): T {
  material.userData['reflects'] = what;
  return material;
}

export function reflectsOf(material: Material): Reflects | null {
  return (material.userData['reflects'] as Reflects | undefined) ?? null;
}
