/**
 * Loose ground on the plaza, drawn in the world's own metres: the fine tan gravel under the groves' trees and in the lindens' squares, and the bark mulch of
 * the planting beds. Grains and chips show near by and melt into the ground's own tone farther off. A few leaves lie on both.
 */
import { MeshStandardMaterial } from 'three';
import type { Color } from 'three';

import { grainTile } from '../model/finish-grain.js';

const PARS = /* glsl */ `
uniform sampler2D gritGrain;
uniform bool gritMulch;
varying vec3 vGrit;
float gritHigh;
vec3 gritHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
/** Bits strewn one to a cell, each turned its own way: how far inside the nearest one p lies, and its own random numbers. Long ellipses, or with pointed ends. */
vec4 gritStrewn(vec2 p, float cell, vec2 half_, float share, bool pointed) {
  vec4 best = vec4(-1., 0., 0., 0.);
  vec2 home = floor(p / cell);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 id = home + vec2(float(i), float(j));
    vec3 h = gritHash(id);
    if (h.z > share) continue;
    vec2 d = p - (id + h.xy) * cell;
    float turn = 6.283 * fract(h.x * 17. + h.y * 5.);
    d = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * d / half_;
    float inside = 1. - (pointed ? abs(d.y) / max(1. - d.x * d.x, 1e-3) : length(d * vec2(1., 1. + .35 * d.x)));
    if (pointed && abs(d.x) >= 1.) continue;
    if (inside > best.x) best = vec4(inside, h);
  }
  return best;
}
`;

const KINDS = {
  gravel: /* glsl */ `
    vec4 broad = texture2D(gritGrain, vGrit.xz * .043);
    vec4 middle = texture2D(gritGrain, vGrit.zx * .21 + .3);
    vec4 fine = texture2D(gritGrain, at * 1.9);
    vec3 tone = mix(vec3(.265, .235, .19), vec3(.345, .315, .265), clamp(.5 + 1.4 * (broad.r - .5) + .8 * (middle.r - .5), 0., 1.));
    // Grains of three sizes, grey, rust and white among the tan.
    float near_ = 1. - smoothstep(2.5, 8., away);
    vec4 stone = gritStrewn(at, .0145, vec2(.0062, .005), .8, false);
    vec4 pebble = gritStrewn(at + 3.7, .085, vec2(.011, .008), .22, false);
    float round_ = smoothstep(0., .35, stone.x);
    tone *= 1. + near_ * (.34 * (round_ - .42) + .42 * (stone.y - .5) * round_);
    tone = mix(tone, mix(vec3(.17, .155, .14), vec3(.4, .37, .32), pebble.y) * (.85 + .3 * pebble.x), .8 * near_ * smoothstep(0., .3, pebble.x));
    gritHigh = near_ * (.0018 * round_ + .004 * max(0., pebble.x));
    tone *= .84 + .32 * fine.r;
    vec4 leaf = gritStrewn(at, .52, vec2(.058, .034), .42 * smoothstep(.36, .66, middle.g + .25 * broad.g), true);
    tone = mix(tone, mix(vec3(.2, .13, .055), vec3(.12, .15, .045), step(.55, leaf.z)) * (.7 + .6 * leaf.y), smoothstep(0., .12, leaf.x) * (1. - smoothstep(14., 30., away)));
  `,
  mulch: /* glsl */ `
    vec4 broad = texture2D(gritGrain, vGrit.xz * .19);
    vec3 tone = vec3(.062, .042, .028) * (.7 + .6 * broad.r);
    vec4 low = gritStrewn(at, .034, vec2(.026, .0085), .95, false);
    vec4 top = gritStrewn(at.yx + 1.3, .047, vec2(.034, .01), .7, false);
    float near_ = 1. - smoothstep(4., 12., away);
    tone *= mix(1., .45 + .9 * smoothstep(0., .4, low.x) * (.6 + .8 * low.y), near_);
    tone = mix(tone, vec3(.105, .07, .045) * (.55 + .9 * top.y), near_ * smoothstep(0., .2, top.x));
    gritHigh = near_ * (.006 * max(0., low.x) + .008 * max(0., top.x));
  `,
} as const;

export function gritMaterial(name: string, kind: keyof typeof KINDS, bounce: Color): MeshStandardMaterial {
  // Its own colour stays what the traced light bounces off.
  const material = new MeshStandardMaterial({ name, color: bounce, roughness: 1, metalness: 0 });
  material.userData['castShadow'] = false;
  material.userData['sectionCut'] = false;
  material.customProgramCacheKey = () => 'met-grit';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['gritGrain'] = { value: grainTile() };
    shader.uniforms['gritMulch'] = { value: kind === 'mulch' };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGrit;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvGrit = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;\n#else\nvGrit = (modelMatrix * vec4(position, 1.)).xyz;\n#endif');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace('#include <map_fragment>', `{\nfloat away = distance(cameraPosition, vGrit);\n// Height moves the pattern too, or the upright side of a bed would show it as bars.\nvec2 at = vGrit.xz + vGrit.y * vec2(.71, .7);\nif (gritMulch) {${KINDS.mulch} diffuseColor.rgb = tone;} else {${KINDS.gravel} diffuseColor.rgb = tone;}\n}`)
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
        {
          // The relief turns the surface, as a bump map does; a grain narrower than the pixel turns it no farther than about 25 degrees.
          vec3 gx = dFdx(-vViewPosition);
          vec3 gy = dFdy(-vViewPosition);
          vec2 rise = vec2(dFdx(gritHigh), dFdy(gritHigh));
          rise *= min(1., .45 * min(length(gx), length(gy)) / max(length(rise), 1e-7));
          vec3 r1 = cross(gy, normal);
          vec3 r2 = cross(normal, gx);
          float det = dot(gx, r1);
          normal = normalize(max(abs(det), 1e-9) * normal - sign(det) * (rise.x * r1 + rise.y * r2));
        }`);
  };
  return material;
}
