/**
 * The red granite of Cleopatra's Needle: weathered grey and rose, with three columns of signs cut into each face of the shaft. The signs are generic strokes,
 * discs and waves of about the real ones' size and spacing, not a reading of the inscriptions. A face's `uv` is metres from its middle and metres up
 * (src/model/site/rocks.ts).
 */
import type { MeshStandardMaterial } from 'three';

import { grainTile } from '../model/finish-grain.js';

const PARS = /* glsl */ `
uniform sampler2D needleGrain;
varying vec2 vNeedle;
varying vec3 vNeedleAt;
float needleHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
/** Metres outside the sign cut in its cell, 0.5 m wide; q is metres from the cell's middle. */
float needleSign(vec2 q, float pick, float turn) {
  if (turn > .5) q.x = -q.x;
  float d;
  if (pick < .16) d = abs(length(q) - .1) - .018;
  else if (pick < .32) d = max(abs(abs(q.y) - .05) - .016, abs(q.x) - .17);
  else if (pick < .46) d = max(abs(q.y - .028 * sin(q.x * 52.)) - .017, abs(q.x) - .18);
  else if (pick < .6) d = max(abs(max(abs(q.x) - .11, abs(q.y) - .09)) - .015, -q.y - .06);
  else if (pick < .74) d = min(max(abs(q.x + .04) - .014, abs(q.y) - .16), max(abs(q.x + .04 - .3 * (q.y - .05)) - .05, abs(q.y - .09) - .06));
  // A bird: a body, a head and two legs.
  else d = min(min(length((q - vec2(-.01, .0)) * vec2(.8, 1.45)) - .085, length(q - vec2(.075, .1)) - .035), max(abs(abs(q.x) - .03) - .01, abs(q.y + .12) - .055));
  return d;
}
`;

const FRAGMENT = /* glsl */ `
{
  float away = distance(cameraPosition, vNeedleAt);
  vec4 a = texture2D(needleGrain, vNeedleAt.xy * vec2(.31, .17) + vNeedleAt.z * .23);
  vec4 b = texture2D(needleGrain, vNeedleAt.zy * 2.1 + vNeedleAt.x);
  diffuseColor.rgb = mix(vec3(.31, .225, .18), vec3(.335, .29, .245), smoothstep(.2, .8, a.r)) * (.72 + .3 * a.r + .28 * b.b);
  // Rain has washed the ledges dark.
  diffuseColor.rgb *= 1. - .22 * smoothstep(.55, .8, texture2D(needleGrain, vec2(vNeedle.x * .4 + vNeedleAt.x, vNeedleAt.y * .03)).r);
  float high = vNeedle.y - 5.6;
  if (high > 0. && high < 14.8) {
    float side = 1.12 - .0205 * high;
    float column = side * .58;
    float k = clamp(floor(vNeedle.x / column + .5), -1., 1.);
    float row = floor(high / .46);
    vec2 q = vec2(vNeedle.x - k * column, high - (row + .5) * .46);
    vec2 cell = vec2(k + 7. * floor(vNeedleAt.x), row + 31. * floor(vNeedleAt.z * .5));
    float d = needleSign(q * (.9 + .25 * needleHash(cell + 3.)), needleHash(cell), needleHash(cell + 9.));
    // The lines that part the columns.
    d = min(d, abs(abs(vNeedle.x) - column * .5) - .012);
    d = min(d, abs(abs(vNeedle.x) - column * 1.46) - .012);
    float soft = max(.008, fwidth(vNeedle.x) + fwidth(vNeedle.y));
    // Worn away in places.
    float cut = (1. - smoothstep(-soft, soft, d)) * min(1., .05 / soft) * smoothstep(.2, .5, a.r + .3 * (b.r - .5));
    diffuseColor.rgb *= 1. - .5 * cut;
  }
}
`;

export function inscribed<T extends MeshStandardMaterial>(material: T): T {
  material.customProgramCacheKey = () => 'met-needle';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['needleGrain'] = { value: grainTile() };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vNeedle;\nvarying vec3 vNeedleAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvNeedle = uv;\nvNeedleAt = position;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}`).replace('#include <map_fragment>', FRAGMENT);
  };
  return material;
}
