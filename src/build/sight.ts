/**
 * Sight distance, a material's flag (docs/design/spec.md, Build-step API: Materials): `userData.sight`, a finite number of metres above zero. In walk
 * mode the page draws a mesh of such a material only while the walker's eye is within that distance of the mesh, and the orbit view always draws it
 * (docs/design/spec.md, Page: Sight distance). It is for a detailed object that is one of a kind, a mesh of its own: from across the building it adds
 * nothing to a walking frame, so the plaza, where the walking frame budget is tightest, pays for none of them.
 * A material that carries one is walked through (`userData.solid === false`), casts no shadow, is not landscape and is no door leaf's; the page
 * refuses any other when it is set up, naming it.
 * `seenWithin` sets the flag and `sightOf` reads it. A builder may write `userData.sight` itself, as the other flags are written: the reader refuses
 * a value that is no distance, so a wrong one cannot stand for "none".
 */
import type { Material } from 'three';

/** How a message names `material`: its name in quotes, or its three.js type when it has none. */
export function materialName(material: Material): string {
  return material.name === '' ? `an unnamed ${material.type}` : `"${material.name}"`;
}

/** `value` as a sight distance of `material`, or the refusal that names the material and the value. */
function checked(material: Material, value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value;
  const shown = typeof value === 'string' ? `the text "${value}"` : typeof value === 'number' || typeof value === 'boolean' || value === null ? String(value) : `a value of type ${typeof value}`;
  throw new Error(`Material ${materialName(material)}: a sight distance (userData.sight) of ${shown} is not a finite number of metres above zero. Give the distance within which walk mode draws its meshes, or leave the flag out to draw them from anywhere.`);
}

/** Gives `material` a sight distance of `metres` and returns it; a distance that is not a finite number above zero is refused and nothing is written. */
export function seenWithin<T extends Material>(material: T, metres: number): T {
  material.userData['sight'] = checked(material, metres);
  return material;
}

/** The sight distance `material` carries, in metres, or null when it carries none; a `userData.sight` that is not a finite number above zero is refused. */
export function sightOf(material: Material): number | null {
  const value: unknown = material.userData['sight'];
  return value === undefined ? null : checked(material, value);
}
