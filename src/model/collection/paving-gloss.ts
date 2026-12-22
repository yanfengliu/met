/** Two physical floor levels in the American Wing. Each reflection has
 * its own camera, clipped at exactly the height of the polished stone.
 * All these uniforms refer to the current frame, including camera cuts. */
import { Matrix4 } from 'three';
import { MAIN_FLOOR_Y } from '../frame.js';
import { TERRACE_Y } from '../roche-north/plan.js';
import type { Texture, WebGLProgramParametersWithUniforms } from 'three';

function plate() {
  return {
    colour: { value: null as Texture | null },
    clip: { value: new Matrix4() },
    strength: { value: 0 },
  };
}

export const gloss = {
  greek: plate(),
  court: plate(),
  landing: plate(),
};
export type Gloss = ReturnType<typeof plate>;

const declarations = /* glsl */ `
  uniform mat4 mainProjection, lowProjection;
  uniform sampler2D mainMirror, lowMirror;
  uniform vec2 floorMix;
`;

const polish = /* glsl */ `
  if (vBuildingNormal.y > .98) {
    bool lowFloor = p.y < ${((MAIN_FLOOR_Y + TERRACE_Y) * .5).toFixed(4)};
    float reception = lowFloor ? floorMix.y : floorMix.x;
    if (reception > 0.) {
      vec4 q = (lowFloor ? lowProjection : mainProjection) * vec4(p,1.);
      vec2 address = .5 + .5 * q.xy / max(.00001,q.w);
      vec2 frame = min(address,1. - address);
      float feather = smoothstep(.001,.054,min(frame.x,frame.y));
      // The honed face resolves the wood at a plinth's foot. Light at glancing
      // incidence extends in the plane of reflection and spreads at distance.
      vec3 toEye = cameraPosition - p;
      float gap = length(toEye);
      float slope = clamp(toEye.y / max(.001,gap),0.,1.);
      float incidence = pow(1. - slope, 4.);
      float fuzz = clamp(2.1 + 4.3 * (roughnessFactor - .33) + .64 * incidence, 1.45, 3.92);
      float streak = .0063 * (1. - slope);
      vec3 light;
      if (lowFloor) {
        light = textureLod(lowMirror, address, fuzz).rgb;
      } else {
        light = textureLod(mainMirror, address, fuzz).rgb * .5
          + textureLod(mainMirror, address + vec2(0.,streak), fuzz + .17).rgb * .25
          + textureLod(mainMirror, address - vec2(0.,streak), fuzz + .17).rgb * .25;
      }
      // Dielectric base reflectance at normal incidence. Limit the grazing
      // term for a rough, microscopically porous surface. Replace some of the
      // generic room reflection with this view before the final display pass.
      float fresnel = .041 + incidence * .296;
      float share = feather * reception * (1. - smoothstep(20.,43.,gap));
      float glossWeight = share * clamp(1.46 - 1.47 * roughnessFactor, .34, 1.);
      vec3 coat = max(vec3(0.), outgoingLight - reflectedLight.indirectSpecular * .68);
      outgoingLight = mix(outgoingLight, mix(coat, min(light,vec3(3.8)), fresnel), glossWeight);
    }
  }
`;

export function floorReflection(shader: WebGLProgramParametersWithUniforms, main: Gloss, low: Gloss): void {
  const mix = new Float32Array(2);
  shader.uniforms['mainMirror'] = main.colour;
  shader.uniforms['lowMirror'] = low.colour;
  shader.uniforms['mainProjection'] = main.clip;
  shader.uniforms['lowProjection'] = low.clip;
  shader.uniforms['floorMix'] = {
    get value() {
      mix[0] = main.strength.value;
      mix[1] = low.strength.value;
      return mix;
    },
  };
  shader.fragmentShader = declarations + shader.fragmentShader.replace('#include <opaque_fragment>', polish + '\n#include <opaque_fragment>');
}
