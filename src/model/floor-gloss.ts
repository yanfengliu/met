/**
 * The polish of the museum's polished floors (./polished-floors.ts). The page draws a floor's room from under it, as a mirror would show it, and filters it the way
 * ground stone does for a finer and a coarser grind (src/viewer/floor-mirror.ts); the stone or wood here reads those pictures by its own roughness, moved by its own
 * unevenness. How much comes back is the material's own reflectance, as for every other light: little looking down, more at a glance along the floor. One bounce.
 */
import { Matrix4, Vector4 } from 'three';
import type { MeshStandardMaterial, Texture } from 'three';

/** What the mirror last drew, set by the page each frame; without a page its strength stays 0 and a floor reflects as other stone does. */
export const floorMirror = {
  /** The picture itself, for a finer polish than the finest grind. */
  sharp: { value: null as Texture | null },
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

/**
 * What a floor reads: `ground` the finer and the coarser grind, for a roughness from 0.3 up; `gloss` the picture itself and the finer grind, for one below that; `both` all
 * three, for a floor of both. A shader holds sixteen textures and the sun, the rooms' light and the finish take most of them, so a floor names only what it needs.
 */
export type Polish = 'ground' | 'gloss' | 'both';

const declarations = /* glsl */ `
  #ifdef FLOOR_GLOSS
    uniform sampler2D floorSharp;
  #endif
  uniform sampler2D floorFine;
  #ifdef FLOOR_GROUND
    uniform sampler2D floorCoarse;
  #endif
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
    #ifdef FLOOR_GROUND
      float seen = min(texture2D(floorCoarse, uv).a, .97);
    #else
      float seen = min(texture2D(floorFine, uv).a, .97);
    #endif
    vec3 turned = reflect(-v, n);
    turned.y = max(turned.y, .3 * v.y);
    uv = floorAddress(p + turned * distance(cameraPosition, p) * seen / (1. - seen));
    vec3 shown = texture2D(floorFine, uv).rgb;
    #ifdef FLOOR_GLOSS
      float grind = rough * rough / ${GRINDS[0].toFixed(2)};
      if (grind < 1.) return mix(textureLod(floorSharp, uv, 3.2 * grind + 1.6 * seen).rgb, shown, grind);
    #endif
    #ifdef FLOOR_GROUND
      shown = mix(shown, texture2D(floorCoarse, uv).rgb, clamp((rough * rough - ${GRINDS[0].toFixed(2)}) / ${(GRINDS[1] - GRINDS[0]).toFixed(2)}, 0., 1.));
    #endif
    return shown;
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
export function polished<T extends MeshStandardMaterial>(floor: T, grade: Polish = 'ground'): T {
  const finish = floor.onBeforeCompile.bind(floor);
  const key = floor.customProgramCacheKey();
  const reads = `${grade === 'ground' ? '' : '#define FLOOR_GLOSS\n'}${grade === 'gloss' ? '' : '#define FLOOR_GROUND\n'}`;
  floor.customProgramCacheKey = () => `${key}-polished-${grade}`;
  floor.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    if (grade !== 'ground') shader.uniforms['floorSharp'] = floorMirror.sharp;
    shader.uniforms['floorFine'] = floorMirror.fine;
    if (grade !== 'gloss') shader.uniforms['floorCoarse'] = floorMirror.coarse;
    shader.uniforms['floorClip'] = floorMirror.clip;
    shader.uniforms['floorEdges'] = floorMirror.edges;
    shader.uniforms['floorLevel'] = floorMirror.level;
    shader.uniforms['floorShine'] = floorMirror.strength;
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${reads}${declarations}\nvoid main() {`)
      .replace('#include <lights_fragment_maps>', polish);
  };
  return floor;
}
