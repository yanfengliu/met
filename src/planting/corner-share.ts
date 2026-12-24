/**
 * How much of a leaf's light the page's corners may keep out (src/viewer/contact-shading.ts). An opaque surface tells them in its fourth channel how much of its light
 * is soft, and they leave the sun's beam alone (src/viewer/light/frame-shader.ts). A leaf's fourth channel cuts its outline out of its card, so its corners took the
 * sun too, over the dark that a crown already draws inside itself: magnolias in the sun stood near black. The blending writes a share for the whole plant instead.
 */
import { ConstantAlphaFactor, CustomBlending, OneFactor, ZeroFactor } from 'three';
import type { Material } from 'three';

/** A crown shades its own inside, so what is left to the corners is where one blade lies on another. */
export const CORNER_SHARE = 0.25;

/** For a material that cuts its outline with alpha to coverage: call once, as it is made. */
export function cornered(material: Material, share = CORNER_SHARE): void {
  material.alphaToCoverage = true;
  material.blending = CustomBlending;
  material.blendSrc = OneFactor;
  material.blendDst = ZeroFactor;
  material.blendSrcAlpha = ConstantAlphaFactor;
  material.blendDstAlpha = ZeroFactor;
  material.blendAlpha = share;
}
