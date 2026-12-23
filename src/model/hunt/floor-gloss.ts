/**
 * The polish of the Great Hall's floor. The page draws the hall from under the floor, as a mirror would show it, and filters it the way ground stone does for a finer
 * and a coarser grind (src/viewer/hall-mirror.ts); the stone here reads those pictures by its own roughness, moved by its own unevenness. How much comes back is the
 * material's own reflectance, as for every other light: little looking down, more at a glance along the floor. One bounce.
 */
import { Matrix4 } from 'three';
import type { MeshStandardMaterial, Texture } from 'three';

import { MAIN_FLOOR_Y } from '../frame.js';
import { HALL_WEST_Z, HALL_X, SCREEN_Z } from './dims.js';

/** What the mirror last drew, set by the page each frame; without a page its strength stays 0 and the floor reflects as other stone does. */
export const hallMirror = {
  fine: { value: null as Texture | null },
  coarse: { value: null as Texture | null },
  /** World to the mirror's clip space. */
  clip: { value: new Matrix4() },
  strength: { value: 0 },
};

/** The roughnesses the two pictures are filtered for (src/viewer/stone-lobe.ts), squared: a lobe's width goes with the square. */
export const GRINDS = [0.09, 0.25] as const;

const declarations = /* glsl */ `
  uniform sampler2D hallFine;
  uniform sampler2D hallCoarse;
  uniform highp mat4 hallClip;
  uniform float hallShine;

  vec2 hallAddress(vec3 at) {
    vec4 q = hallClip * vec4(at, 1.);
    return clamp(.5 + .5 * q.xy / max(q.w, 1e-4), vec2(0.), vec2(1.));
  }

  // v: unit, to the eye; n: the stone's normal there; rough: its roughness.
  vec3 hallMirrored(vec3 p, vec3 v, vec3 n, float rough) {
    vec2 uv = hallAddress(p);
    // The ray the uneven stone sends on, met where the thing it shows stands; the pictures' fourth channel says how far off that is.
    float seen = min(texture2D(hallCoarse, uv).a, .97);
    vec3 turned = reflect(-v, n);
    turned.y = max(turned.y, .3 * v.y);
    uv = hallAddress(p + turned * distance(cameraPosition, p) * seen / (1. - seen));
    return mix(texture2D(hallFine, uv).rgb, texture2D(hallCoarse, uv).rgb, clamp((rough * rough - ${GRINDS[0].toFixed(2)}) / ${(GRINDS[1] - GRINDS[0]).toFixed(2)}, 0., 1.));
  }
`;

const polish = /* glsl */ `
#include <lights_fragment_maps>
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  if (hallShine > 0. && vBuildingNormal.y > .98 && abs(vBuildingPosition.y - ${MAIN_FLOOR_Y.toFixed(3)}) < .04
    && abs(vBuildingPosition.x) < ${(HALL_X + 0.1).toFixed(3)} && vBuildingPosition.z > ${(HALL_WEST_Z - 0.1).toFixed(3)} && vBuildingPosition.z < ${(SCREEN_Z + 0.1).toFixed(3)}) {
    vec3 floorEye = normalize(cameraPosition - vBuildingPosition);
    vec3 floorNormal = transformNormalByInverseViewMatrix(normal, viewMatrix);
    radiance = mix(radiance, hallMirrored(vBuildingPosition, floorEye, floorNormal, material.roughness), hallShine);
    #ifdef USE_CLEARCOAT
      clearcoatRadiance = mix(clearcoatRadiance, hallMirrored(vBuildingPosition, floorEye, vec3(0., 1., 0.), material.clearcoatRoughness), hallShine);
    #endif
  }
#endif
`;

/** Lets `floor`, a surfaced material (src/model/finishes.ts), mirror the hall. */
export function mirrorsHall<T extends MeshStandardMaterial>(floor: T): T {
  const finish = floor.onBeforeCompile.bind(floor);
  const key = floor.customProgramCacheKey();
  floor.customProgramCacheKey = () => `${key}-mirrors-hall`;
  floor.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    shader.uniforms['hallFine'] = hallMirror.fine;
    shader.uniforms['hallCoarse'] = hallMirror.coarse;
    shader.uniforms['hallClip'] = hallMirror.clip;
    shader.uniforms['hallShine'] = hallMirror.strength;
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${declarations}\nvoid main() {`)
      .replace('#include <lights_fragment_maps>', polish);
  };
  return floor;
}
