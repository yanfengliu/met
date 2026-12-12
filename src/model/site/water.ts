/** Frozen spray and a broken reflection around the ring where the jets land (exterior-images.md #5). */
import type { MeshStandardMaterial } from 'three';

import { grainTile } from '../finish-grain.js';
import { JET_LANDING, NOZZLE_RADIUS } from './fountain.js';

const jet = /* glsl */ `
  float inward = 1. - smoothstep(${JET_LANDING.toFixed(1)}, ${NOZZLE_RADIUS.toFixed(2)}, length(vFountain.xz));
  vec2 spray = (vFountain.xy + vFountain.zy * vec2(.83, .31)) * vec2(.69, .46);
  vec4 drops = texture(waterGrain, spray);
  float breakup = smoothstep(.18, .85, drops.b + .72 * (drops.r - .5));
  float glint = smoothstep(.57, .84, drops.b);
  diffuseColor.rgb *= vec3(.58, .68, .77) + .75 * glint;
  diffuseColor.a *= mix(.55 + .45 * glint, .035 + breakup * breakup, .2 + .8 * inward);
`;

const basin = /* glsl */ `
  vec2 p = vFountain.xz;
  vec4 water = texture(waterGrain, p * .38);
  float distanceToJet = length(p) - ${JET_LANDING.toFixed(1)} + .22 * (water.r - .5);
  float white = 1. - smoothstep(.02, .34, abs(distanceToJet));
  diffuseColor.rgb += vec3(.48, .58, .62) * white * smoothstep(.24, .83, water.b);
  diffuseColor.rgb *= .9 + .25 * water.r;
`;

const ripple = /* glsl */ `
  vec2 slopes = texture(waterGrain, p * .16).ra - .5;
  vec2 outward = p / max(.01, length(p));
  slopes += .18 * outward * sin(38. * distanceToJet) / (1. + abs(distanceToJet));
  normal = normalize(normal + mat3(viewMatrix) * vec3(slopes.x, 0., slopes.y) * (.32 + .8 * white));
`;

/** Local metre coordinates, shared by both fountains. The temple pool keeps its own material. */
export function fountainSurface<T extends MeshStandardMaterial>(material: T, part: 'jet' | 'basin'): T {
  material.customProgramCacheKey = () => 'met-fountain-' + part;
  material.onBeforeCompile = (shader) => {
    shader.uniforms['waterGrain'] = { value: grainTile() };
    const varying = 'varying vec3 vFountain;\n';
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFountain = position;');
    shader.fragmentShader = varying + 'uniform sampler2D waterGrain;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (part === 'jet' ? jet : basin))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (part === 'jet' ? '' : ripple));
  };
  return material;
}
