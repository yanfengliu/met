/**
 * The one material every detailed form is drawn with (docs/design/spec.md, Page: Detail layer). A form carries its look on its vertices
 * (src/build/forms.ts): its colour as the square roots of its linear values, which the vertex shader squares, and its finish, roughness and metalness
 * for the fragment shader. It is lit as the collection's objects are, the exhibit light included (src/model/collection/exhibit-light.ts).
 * A detailed form casts no shadow: its cheap form stays the caster, so the shadow map never changes with what is drawn in detail. Lit by the sun, the
 * form would then stand in its own cheap form's shadow; so it looks the sun's shadow up as far sunward of its surface as the form reaches (the
 * finish's third byte, in SUNWARD_SPAN metres), past its cheap form and short of what else shades it.
 */
import { MeshStandardMaterial } from 'three';

import { SUNWARD_SPAN } from '../build/forms.js';
import { exhibitLight } from '../model/collection/exhibit-light.js';

/** The attributes a form's geometry has beside its positions, normals and index. */
export const FORM_COLOUR = 'color';
export const FORM_FINISH = 'detailFinish';

const SUNWARD = /* glsl */ `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  vDirectionalShadowCoord[ 0 ].z -= length( vec3( directionalShadowMatrix[ 0 ][ 0 ][ 2 ], directionalShadowMatrix[ 0 ][ 1 ][ 2 ], directionalShadowMatrix[ 0 ][ 2 ][ 2 ] ) ) * ${FORM_FINISH}.z * ${SUNWARD_SPAN.toFixed(1)};
#endif`;

/** The detailed forms' material; its program-cache key is its own. */
export function detailMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name: 'detail-form', color: 0xffffff, vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `attribute vec3 ${FORM_FINISH};\nvarying vec2 vDetailFinish;\n${shader.vertexShader
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= vColor.rgb;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvDetailFinish = ${FORM_FINISH}.xy;`)
      .replace('#include <shadowmap_vertex>', `#include <shadowmap_vertex>\n${SUNWARD}`)}`;
    shader.fragmentShader = `varying vec2 vDetailFinish;\n${shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vDetailFinish.x;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vDetailFinish.y;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${exhibitLight}`)}`;
  };
  material.customProgramCacheKey = () => 'met-detail-form';
  return material;
}
