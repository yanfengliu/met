/** Direct sun on a face. The front rows of body/face.ts rise above the cheeks
 * in a few millimetres, less than one sample of the plaza's shadow.
 */
import { glsl } from './glsl.js';
import { SLOT, SLOTS } from './slots.js';

export const PROFILE = glsl`
#ifndef HAIR
// Project the solar ray onto the nearest part of an ellipsoid. Round off
// contacts under 8 mm to avoid shadowing the very skin casting the shadow.
float stopped(vec3 p, vec3 light, vec3 radius, float blur) {
  vec3 start = p / radius, ray = light / radius;
  float t = -dot(start, ray) / dot(ray, ray);
  float inset = (1. - length(start + t * ray)) * radius.z;
  return smoothstep(3., 8., t) * smoothstep(-.93 - blur, 1.45 + blur, inset);
}
float faceCover(vec3 toSun, float pixel) {
  if (vKind.x != ${SLOT.skin} || vKind.z != 1 || gOrigin.z <= 0. || pixel > .009) return 0.;
  vec3 p = (vFace - vec3(0., gOrigin.xy)) * gOrigin.z;
  if (p.y > 14. || p.y < -105. || abs(p.x) > 64.) return 0.;
  vec3 ray = normalize(faceNormal(transpose(vTurn), toSun));
  vec4 nose = texelFetch(uLooks, ivec2(${SLOTS * 2 + 4}, vKind.w), 0);
  float wide = gOrigin.w;
  // A pixel's diagonal here is in rest metres. Spread small shadows
  // across its footprint and give them up once a tip is two pixels wide.
  float blur = max(0., .41 * pixel * gOrigin.z - .34);
  vec3 tip = p - nose.xyz;
  float shadow = stopped(tip + vec3(0., .4, 9.), ray, vec3(12.4 * wide, 8.3, 8.72), blur);
  shadow = max(shadow, stopped(tip + vec3(0., 1.9, 14.6), ray, vec3(17.6 * wide, 5.4, 5.08), blur));
  // The bridge slopes toward the tip. Shear it upright along with the ray.
  float slope = (nose.z - nose.w) / (nose.y + 10.);
  vec3 bridge = p - vec3(0., -15., nose.w - 5.22);
  bridge.z -= slope * bridge.y;
  shadow = max(shadow, stopped(bridge, vec3(ray.xy, ray.z - slope * ray.y), vec3(7.7, 25., 6.94), blur));
  vec3 brow = p - vec3(0., 21., 59. - .63 * smoothstep(-40., -30., nose.y));
  shadow = max(shadow, stopped(brow, ray, vec3(44., 13., 22.3), blur));
  float edge = smoothstep(-105., -83., p.y) * (1. - smoothstep(5., 14., p.y)) * (1. - smoothstep(45., 64., abs(p.x)));
  return shadow * edge * (1. - smoothstep(.004, .009, pixel));
}
#endif
`;
