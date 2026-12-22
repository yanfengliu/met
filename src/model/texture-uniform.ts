/** Compile the program first. The time it takes to make a procedural
 * texture can then overlap the driver's work. A draw without a preceding
 * compile (the parts viewer, a cut) still gets the very same pixels. */
import type { Material, Texture } from 'three';

const pending = new WeakMap<Material, (() => Texture)[]>();

export function textureUniform<T extends Texture>(material: Material, make: () => T): { readonly value: T } {
  let map: T | undefined;
  const get = () => map ??= make();
  const work = pending.get(material);
  if (work) work.push(get);
  else pending.set(material, [get]);
  return { get value() { return get(); } };
}

export function prepareTextures(materials: Iterable<Material>): void {
  for (const material of materials) {
    const requests = pending.get(material);
    if (!requests) continue;
    for (const get of requests) get();
    pending.delete(material);
  }
}
