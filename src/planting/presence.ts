/**
 * What the page draws besides the model (src/viewer/avenue.ts), told to the model's own materials. Where the leaves are drawn, the model's crown masses step back:
 * near by they are gone from the picture, so sky shows through the leaves, and far off they stand as the dark inside of each crown; their shadows stay. The
 * chairs and the fountains' plain streams give way in the same way to the fine ones. Without that layer (one chapter on its own, the bake, the tests) the
 * model's own are all there is.
 */
import type { Material } from 'three';

export const LEAVES = { shown: { value: 0 } };

/** Turns `material` into one whose picture gives way where the page draws something finer in its place; its shadow, and what walks into it, stay. */
export function givesWay<T extends Material>(material: T): T {
  material.customProgramCacheKey = () => 'met-gives-way';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['leavesShown'] = LEAVES.shown;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float leavesShown;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= 1. - leavesShown;');
  };
  return material;
}

/** The fountains' moment, seconds on the page's clock: 0 is the still picture. */
export const FOUNTAINS_AT = { value: 0 };
