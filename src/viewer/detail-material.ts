/**
 * The materials every detailed form is drawn with (docs/design/spec.md, Page: Detail layer). A form carries its look on its vertices
 * (src/build/forms.ts): its colour as the square roots of its linear values, which the vertex shader squares, and its finish, roughness and metalness
 * for the fragment shader. It is lit as the collection's objects are, the exhibit light included (src/model/collection/exhibit-light.ts).
 * A detailed form casts no shadow: its cheap form stays the caster, so the shadow map never changes with what is drawn in detail. Lit by the sun, the
 * form would then stand in its own cheap form's shadow; so it looks the sun's shadow up as far sunward of its surface as the form reaches (the
 * finish's third byte, in SUNWARD_SPAN metres), past its cheap form and short of what else shades it.
 * The patterned material is the same with a pattern's tile: it draws a patterned kind's forms (./detail-pattern.ts), from both sides, since those
 * are worked sheets of metal open at their edges; its program is its own, so no program reads an attribute its geometry lacks.
 * The patterned one is polished steel (src/build/steel.ts), with the raised reflection and the shoulder polished plate takes: the viewer has it mirror
 * the steel environment, as the armours' far forms do (./steel-environment.ts), each pixel's reflection kept near its supersampled self
 * (./specular-aa.ts). The plain one, which draws no armour, mirrors the room, as the collection's other objects do.
 */
import { DoubleSide, MeshStandardMaterial } from 'three';
import type { Texture } from 'three';

import { SUNWARD_SPAN } from '../build/forms.js';
import { isPolishedSteel, polishedSteel, roomIrradiance } from '../build/steel.js';
import { exhibitLight } from '../model/collection/exhibit-light.js';
import { plainAddress, surface } from '../model/collection/sculpture/surface.js';
import { EVEN } from '../model/galleries/forms/far-material.js';
import { workLit } from '../model/galleries/forms/near-light.js';
import {
  PATTERN_COLOUR,
  PATTERN_FINISHING,
  PATTERN_FRAGMENT_HEAD,
  PATTERN_METALNESS,
  PATTERN_NORMAL,
  PATTERN_ROUGHNESS,
  PATTERN_SURROUNDINGS,
  PATTERN_VERTEX,
  PATTERN_VERTEX_HEAD,
  SURROUNDINGS,
} from './detail-pattern.js';
import { specularAntialiasing } from './specular-aa.js';

/** The attributes a form's geometry has beside its positions, normals and index. */
export const FORM_COLOUR = 'color';
export const FORM_FINISH = 'detailFinish';

const SUNWARD = /* glsl */ `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  vDirectionalShadowCoord[ 0 ].z -= length( vec3( directionalShadowMatrix[ 0 ][ 0 ][ 2 ], directionalShadowMatrix[ 0 ][ 1 ][ 2 ], directionalShadowMatrix[ 0 ][ 2 ][ 2 ] ) ) * ${FORM_FINISH}.z * ${SUNWARD_SPAN.toFixed(1)};
#endif`;

/**
 * The detailed forms' material, or with `pattern`'s tile the patterned forms' one; each program-cache key is its own. With `share` under 1 the plain one
 * draws that part of its pixels, evenly strewn (./detail-dissolve.ts): the same program with another number.
 */
export function detailMaterial(pattern?: Texture, share = 1): MeshStandardMaterial {
  const patterned = pattern !== undefined;
  const made = new MeshStandardMaterial({ name: patterned ? 'detail-form-patterned' : 'detail-form', color: 0xffffff, vertexColors: true });
  const material = patterned ? polishedSteel(made) : made;
  if (patterned) material.side = DoubleSide;
  else plainAddress(material);
  const after = (anchor: string, code: string): [string, string] => [anchor, `${anchor}\n${code}`];
  material.onBeforeCompile = (shader) => {
    const vertex: [string, string][] = [
      after('#include <color_vertex>', 'vColor.rgb *= vColor.rgb;'),
      after('#include <begin_vertex>', `vDetailFinish = ${FORM_FINISH}.xy;${patterned ? `\n${PATTERN_VERTEX}` : ''}`),
      after('#include <shadowmap_vertex>', SUNWARD),
    ];
    const fragment: [string, string][] = [
      ...(patterned ? [after('#include <color_fragment>', PATTERN_COLOUR), after('#include <normal_fragment_maps>', PATTERN_NORMAL)] : []),
      after('#include <roughnessmap_fragment>', patterned ? PATTERN_ROUGHNESS : 'roughnessFactor = vDetailFinish.x;'),
      after('#include <metalnessmap_fragment>', patterned ? PATTERN_METALNESS : 'metalnessFactor = vDetailFinish.y;'),
      after('#include <lights_fragment_end>', patterned ? `${PATTERN_SURROUNDINGS}\n${exhibitLight}\n${PATTERN_FINISHING}` : exhibitLight),
    ];
    const missing = [...vertex.filter(([a]) => !shader.vertexShader.includes(a)), ...fragment.filter(([a]) => !shader.fragmentShader.includes(a))];
    if (missing.length > 0) throw new Error(`detailMaterial: three.js's standard shader has no ${missing.map(([a]) => `"${a}"`).join(', ')} to add the form's look after.`);
    if (patterned) {
      shader.uniforms.detailOrnament = { value: pattern };
      shader.uniforms.detailSurroundings = { value: SURROUNDINGS };
    }
    shader.vertexShader = `attribute vec3 ${FORM_FINISH};\nvarying vec2 vDetailFinish;\n${patterned ? PATTERN_VERTEX_HEAD : ''}${vertex.reduce((s, [a, b]) => s.replace(a, b), shader.vertexShader)}`;
    shader.fragmentShader = `varying vec2 vDetailFinish;\n${patterned ? PATTERN_FRAGMENT_HEAD : ''}${fragment.reduce((s, [a, b]) => s.replace(a, b), shader.fragmentShader)}`;
    if (isPolishedSteel(material)) roomIrradiance(shader, material);
    if (!patterned) {
      surface(shader, material);
      workLit(shader);
      shader.uniforms.nearShare = { value: share };
      shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform float nearShare;\n${EVEN}\nvoid main() {\n  if (nearShare < 1. && evenly(gl_FragCoord.xy) >= nearShare) discard;`);
    }
    if (patterned) specularAntialiasing(shader, material.name, PATTERN_NORMAL);
  };
  material.customProgramCacheKey = () => (patterned ? 'met-detail-form-patterned' : 'met-detail-form');
  return material;
}
