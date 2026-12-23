/**
 * Sailcloth stretched on a frame, as on the plaza's red parasols: from below it glows with the sun on its other side. Its seams run from the back edge to the
 * front. The same glow serves the vendors' sunshades (./coat-material.ts).
 */
import { Color, MeshStandardMaterial } from 'three';

/** The share of the sun a cloth lets through, against what it sends back; it leaves out what shades the cloth from above. An estimate for a coated weave. */
export const THROUGH = /* glsl */ `
  #if NUM_DIR_LIGHTS > 0
    reflectedLight.directDiffuse += .34 * max(0., -dot(normal, directionalLights[0].direction)) * directionalLights[0].color * BRDF_Lambert(material.diffuseColor);
  #endif
`;

/** `half_` is half the cloth's width at its back and front edges, which lie at Z ∓`deep`. */
export function canvasMaterial(name: string, colour: string, half_: readonly [number, number], deep: number): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name, color: new Color(colour), roughness: 0.82, metalness: 0 });
  material.userData['sectionCut'] = false;
  material.customProgramCacheKey = () => 'met-canvas';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['canvasHalf'] = { value: [...half_, deep] };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCanvas;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCanvas = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCanvas;\nuniform float canvasHalf[3];')
      .replace('#include <map_fragment>', /* glsl */ `
        // Four breadths of cloth, sewn where they overlap, and a hem.
        float wide = mix(canvasHalf[0], canvasHalf[1], .5 + .5 * vCanvas.z / canvasHalf[2]);
        float across = vCanvas.x / wide;
        float seam = abs(fract(2. * across + .5) - .5) * .5 * wide;
        float hem = min(wide - abs(vCanvas.x), canvasHalf[2] - abs(vCanvas.z));
        float soft = max(.004, .7 * fwidth(vCanvas.x) + .7 * fwidth(vCanvas.z));
        float twice = max(1. - smoothstep(.022, .022 + soft, seam), 1. - smoothstep(.05, .05 + soft, hem));
        diffuseColor.rgb *= 1. - .3 * twice * min(1., .03 / soft);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${THROUGH}`);
  };
  return material;
}
