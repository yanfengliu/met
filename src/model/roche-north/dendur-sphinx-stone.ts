/**
 * The red granite of the Sphinx of Hatshepsut, and the black block the museum stands it on. In The Met's photographs of it the granite is rose and buff feldspar with
 * black flecks about a centimetre long over a fifth of it; its mean colour is told by its ratio to the block's black and to the grey ground, an estimate to a fifth.
 * It is laid on in world metres from three sides, so that no fleck is drawn out over the form.
 */
import { MeshStandardMaterial } from 'three';
import type { Material } from 'three';

import { grainTile } from '../finish-grain.js';
import { reflects } from '../reflects.js';

/** The mean of the shader's crystals, by their shares of the tile. */
const MEAN = [0.335, 0.213, 0.123] as const;

const varyings = /* glsl */ `
  varying vec3 vBuildingPosition;
`;

const crystals = /* glsl */ `
  vec3 at = vBuildingPosition;
  vec3 sides = pow(abs(normalize(cross(dFdx(at), dFdy(at)))), vec3(6.));
  sides /= sides.x + sides.y + sides.z;
  #define CRYSTALS(scale, shift) (texture(finishGrain, at.zy * scale + shift).b * sides.x + texture(finishGrain, at.xz * scale + shift + .3).b * sides.y + texture(finishGrain, at.xy * scale + shift + .6).b * sides.z)
  float coarse = CRYSTALS(.86, 0.), other = CRYSTALS(.61, .17), small = CRYSTALS(2.3, .41);
  float grain = coarse + .45 * (small - .5);
  vec3 granite = mix(vec3(.36, .25, .145), vec3(.49, .235, .12), smoothstep(.42, .7, other));
  granite = mix(granite, vec3(.52, .4, .27), .6 * smoothstep(.66, .86, grain));
  granite = mix(granite, vec3(.07, .066, .058), 1. - smoothstep(.2, .46, grain));
  // The black gathers here and there, which is seen from across the room.
  float cloud = texture(finishGrain, at.zy * .7 + at.x * .4).r + texture(finishGrain, at.xy * .7 + at.z * .4).r - 1.;
  // From afar a pixel holds many crystals, and shows their mean.
  float pitch = sqrt(length(dFdx(at)) * length(dFdy(at)));
  diffuseColor.rgb *= mix(granite, vec3(${MEAN.join(', ')}), smoothstep(.004, .012, pitch)) * (1. + .3 * cloud);
`;

const stone = reflects(new MeshStandardMaterial({ name: 'rn-dendurSphinx', color: '#ffffff', roughness: 0.62 }), MEAN);
stone.customProgramCacheKey = () => 'met-dendur-sphinx';
stone.onBeforeCompile = (shader) => {
  shader.uniforms['finishGrain'] = { value: grainTile() };
  shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
  vec4 sphinxAt = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    sphinxAt = instanceMatrix * sphinxAt;
  #endif
  vBuildingPosition = (modelMatrix * sphinxAt).xyz;`);
  shader.fragmentShader = varyings + 'uniform sampler2D finishGrain;\n' + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + crystals);
};

/** Painted black and satin: a ninth as bright as the granite in the front photograph. */
const block = new MeshStandardMaterial({ name: 'rn-dendurBlock', color: '#2d2c2b', roughness: 0.55 });

/** What a piece of gallery 131 and its support are made of, where that is not the collection's shared stone and plinth. */
export const dendurDress = (id: number): { readonly object: Material; readonly plinth: Material } | undefined => (id === 544442 ? { object: stone, plinth: block } : undefined);
