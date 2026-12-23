/**
 * The polish of the museum's polished floors (./polished-floors.ts). The page draws a floor's room from under it, as a mirror would show it, and filters it the way
 * ground stone does for a finer and a coarser grind (src/viewer/floor-mirror.ts); the stone or wood here reads those pictures by its own roughness, moved by its own
 * unevenness. How much comes back is the material's own reflectance, as for every other light: little looking down, more at a glance along the floor. One bounce.
 */
import { Matrix4, Vector4 } from 'three';
import type { MeshStandardMaterial, Texture } from 'three';

/** What the mirror last drew, set by the page each frame; without a page its strength stays 0 and a floor reflects as other stone does. */
export const floorMirror = {
  fine: { value: null as Texture | null },
  coarse: { value: null as Texture | null },
  /** World to the mirror's clip space. */
  clip: { value: new Matrix4() },
  /** The edges of the floor that mirrors, low and high x, then low and high z. */
  edges: { value: new Vector4() },
  level: { value: 0 },
  strength: { value: 0 },
};

/** The roughnesses the two pictures are filtered for (src/viewer/stone-lobe.ts), squared: a lobe's width goes with the square. */
export const GRINDS = [0.09, 0.25] as const;

const declarations = /* glsl */ `
  uniform sampler2D floorFine;
  uniform sampler2D floorCoarse;
  uniform highp mat4 floorClip;
  uniform highp vec4 floorEdges;
  uniform highp float floorLevel;
  uniform float floorShine;

  vec2 floorAddress(vec3 at) {
    vec4 q = floorClip * vec4(at, 1.);
    return clamp(.5 + .5 * q.xy / max(q.w, 1e-4), vec2(0.), vec2(1.));
  }

  // v: unit, to the eye; n: the floor's normal there; rough: its roughness.
  vec3 floorMirrored(vec3 p, vec3 v, vec3 n, float rough) {
    vec2 uv = floorAddress(p);
    // The ray the uneven floor sends on, met where the thing it shows stands; the pictures' fourth channel says how far off that is.
    float seen = min(texture2D(floorCoarse, uv).a, .97);
    vec3 turned = reflect(-v, n);
    turned.y = max(turned.y, .3 * v.y);
    uv = floorAddress(p + turned * distance(cameraPosition, p) * seen / (1. - seen));
    return mix(texture2D(floorFine, uv).rgb, texture2D(floorCoarse, uv).rgb, clamp((rough * rough - ${GRINDS[0].toFixed(2)}) / ${(GRINDS[1] - GRINDS[0]).toFixed(2)}, 0., 1.));
  }
`;

const polish = /* glsl */ `
#include <lights_fragment_maps>
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  if (floorShine > 0. && vBuildingNormal.y > .98 && abs(vBuildingPosition.y - floorLevel) < .04
    && vBuildingPosition.x > floorEdges.x && vBuildingPosition.x < floorEdges.y && vBuildingPosition.z > floorEdges.z && vBuildingPosition.z < floorEdges.w) {
    vec3 floorEye = normalize(cameraPosition - vBuildingPosition);
    vec3 floorNormal = transformNormalByInverseViewMatrix(normal, viewMatrix);
    radiance = mix(radiance, floorMirrored(vBuildingPosition, floorEye, floorNormal, material.roughness), floorShine);
    #ifdef USE_CLEARCOAT
      clearcoatRadiance = mix(clearcoatRadiance, floorMirrored(vBuildingPosition, floorEye, vec3(0., 1., 0.), material.clearcoatRoughness), floorShine);
    #endif
  }
#endif
`;

/** Lets `floor`, a surfaced material (./finishes.ts), mirror the room it lies in, wherever it is laid as one of the polished floors. */
export function polished<T extends MeshStandardMaterial>(floor: T): T {
  const finish = floor.onBeforeCompile.bind(floor);
  const key = floor.customProgramCacheKey();
  floor.customProgramCacheKey = () => `${key}-polished`;
  floor.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    shader.uniforms['floorFine'] = floorMirror.fine;
    shader.uniforms['floorCoarse'] = floorMirror.coarse;
    shader.uniforms['floorClip'] = floorMirror.clip;
    shader.uniforms['floorEdges'] = floorMirror.edges;
    shader.uniforms['floorLevel'] = floorMirror.level;
    shader.uniforms['floorShine'] = floorMirror.strength;
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${declarations}\nvoid main() {`)
      .replace('#include <lights_fragment_maps>', polish);
  };
  return floor;
}
