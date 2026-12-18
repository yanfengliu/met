/**
 * Polished steel, a material's flag (docs/design/spec.md, Build-step API: Materials): `userData.steel === true`, set by `polishedSteel` and read by
 * `isPolishedSteel`. The page has such a material mirror the steel environment, a court drawn in code (src/viewer/steel-environment.ts), in place of
 * the scene's room environment. The armours' far forms' material carries it (src/model/collection/armour/far.ts), and so do the detail layer's
 * materials, which draw their mid and detailed forms (src/viewer/detail-material.ts): an armour's every form mirrors the same, and none changes
 * tone where one gives way to another. Only a MeshStandardMaterial may carry it; the page refuses any other, naming it.
 */
import type { Material } from 'three';

/** Flags `material` as polished steel and returns it. */
export function polishedSteel<T extends Material>(material: T): T {
  material.userData['steel'] = true;
  return material;
}

/** Whether `material` is flagged as polished steel. */
export const isPolishedSteel = (material: Material): boolean => material.userData['steel'] === true;
