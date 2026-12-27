/** Granular marble with a lighter cylinder of modern make-up between
 * the drums. The relief on the torus and the bolsters follows their
 * circumference so it survives walking round to the reverse. */
import { MeshStandardMaterial } from 'three';
import { exhibitLamp } from '../collection/exhibit-light.js';
import { grainTile } from '../finish-grain.js';
import { reflects } from '../reflects.js';
import { FOOT, HEIGHT, PLATFORM } from './sardis-plan.js';

const fields = /* glsl */ `
varying vec3 fragmentM, fragmentN;
`;

const carving = /* glsl */ `
uniform sampler2D mineral;
// One course of overlapping round-ended leaves. Each even row exposes
// the ribs in the valleys of the row below. Return height and cavity.
vec2 imbrication(vec2 q, float footprint) {
  float row = floor(q.y);
  float t = q.y - row;
  float x = 2. * abs(fract(q.x + .5 * row) - .5);
  float arch = .16 + .77 * sqrt(max(0., 1. - x * x));
  float cut = t - arch;
  float fw = clamp(footprint * 1.42, .026, .38);
  float under = smoothstep(-fw, fw, cut);
  float u = mix(x, 1. - x, under);
  float away = mix(arch - t, .16 + .77 * sqrt(1. - (1. - x) * (1. - x)) + 1. - t, under);
  float groove = (1. - smoothstep(.012, .042 + fw, u)) * (1. - smoothstep(.06, .32, fw));
  float spine = 1. - smoothstep(.03, .18 + fw, u);
  float shade = max(1. - smoothstep(0., .074 + 1.4 * fw, abs(cut)), smoothstep(.87 - fw, 1., u));
  float h = .78 - .48 * u * u + .16 * spine - .15 * groove + .38 * (1. - away);
  return (1. - smoothstep(.19, .84, footprint)) * vec2(h, .54 * shade + .31 * groove);
}

// Subpixel offsets in the leaf's own tangent plane. Derivatives of a
// discontinuous height taken across screen quads leave a two-pixel
// staircase along every leaf. Widen these taps as the eye recedes.
vec2 leafSlope(vec2 uv, float footprint) {
  float d = clamp(.63 * footprint, .016, .17);
  vec2 du = vec2(d, 0.), dv = du.yx;
  float x = imbrication(uv + du, footprint).x - imbrication(uv - du, footprint).x;
  float y = imbrication(uv + dv, footprint).x - imbrication(uv - dv, footprint).x;
  return vec2(x, y) / (d * 2.);
}
`;

const finish = /* glsl */ `
  vec3 q = fragmentM;
  vec3 W = pow(abs(normalize(fragmentN)), vec3(3.));
  W /= dot(W, vec3(1.));
  vec3 a = texture2D(mineral, q.yz * .73).rgb * W.x
    + texture2D(mineral, q.xz * .73).rgb * W.y
    + texture2D(mineral, q.xy * .73).rgb * W.z;
  vec3 b = texture2D(mineral, q.zy * 4.73).rgb * W.x
    + texture2D(mineral, q.xz * 4.73).rgb * W.y
    + texture2D(mineral, q.yx * 4.73).rgb * W.z;
  float grains = dot(a - .5, vec3(.091, -.058, .04)) + dot(b - .5, vec3(.086, -.041, .083));
  float pixelM = max(length(dFdx(q)), length(dFdy(q)));
  float r = length(q.xz);
  float turns = atan(q.x, q.z) * .159154943;
  float p = q.y;
  float angle = asin(clamp((p - .536) / .116, -.999, .999));
  vec2 baseUV = vec2(102. * turns, angle * 1.98 + 3.22);
  vec2 leaves = imbrication(baseUV, pixelM * 24.);
  float torus = step(.42, p) * step(p, .652) * smoothstep(.73, .78, r);
  vec2 spindle = vec2(abs(q.x) - .637, p - 3.069);
  vec2 rollUV = vec2(30. * atan(spindle.y, spindle.x) * .159154943, abs(q.z) * 18.9);
  vec2 scales = imbrication(rollUV, pixelM * 21.);
  float belt = smoothstep(.083, .091, abs(q.z)) * (1. - smoothstep(.467, .477, abs(q.z)))
    * (1. - smoothstep(.294, .309, length(spindle))) * smoothstep(.674, .695, abs(q.x));
  vec2 leaf = leaves * torus + scales * belt;
  float support = 1. - step(.0001, p);
  // Use the same angular limits as the change of course between
  // flutes six and seven and between twenty and twenty-one.
  float fullLength = smoothstep(-.148, -.135, turns) * (1. - smoothstep(.269, .282, turns));
  float joint = mix(1.519, 1.613, fullLength);
  float infill = step(1.372, p) * step(p, joint + .013) * (1. - smoothstep(.482, .497, r));
  float cap = smoothstep(2.88, 2.98, p);
  float bloom = smoothstep(.68, .76, p) * (1. - smoothstep(.8, 1.33, p));
  float grit = clamp(.62 + .45 * (a.r - .5) + .24 * (b.r - .5) + .12 * b.b - .12 * bloom, 0., 1.);
  vec3 ivory = mix(vec3(.381, .207, .072), vec3(.844, .676, .506), grit);
  ivory *= mix(vec3(1.), vec3(.89, .775, .69), max(cap, torus));
  vec3 tint = mix(ivory, vec3(.778, .675, .544), infill);
  // Broad age and shadowing beneath the rolls, the abacus and the
  // curved run-outs of the flutes. The smooth addition lacks the crust.
  float hollowRadius = mix(.597, .486, step(1.455, p));
  float radius = hollowRadius + mix(.07, .06, step(1.455, p));
  float flute = smoothstep(.748, .801, p) * (1. - smoothstep(2.805, 2.912, p)) * (1. - infill);
  float channel = flute * (1. - smoothstep(hollowRadius - .013, radius + .005, r));
  float recess = 1. - .395 * channel;
  // At the change of section the pale renewal shows a sharp lip of shadow.
  float crack = exp(-abs(p - joint) * 90.);
  float seat = exp(-abs(p - 1.39) * 96.);
  recess *= 1. - .33 * crack * infill;
  recess *= 1. - .21 * seat;
  recess *= 1. - .31 * smoothstep(2.62, 2.968, p) * (1. - smoothstep(.545, .704, r));
  recess *= 1. - .37 * smoothstep(2.92, 3.147, p) * (1. - smoothstep(.601, .76, max(abs(q.x), abs(q.z))));
  recess *= 1. - .34 * exp(-abs(p - 3.49) * 23.) * (1. - smoothstep(.68, .761, max(abs(q.x), abs(q.z))));
  recess *= 1. - .27 * exp(-abs(p - .415) * 72.) - .36 * exp(-abs(p - .654) * 90.);
  recess *= 1. - .29 * exp(-abs(p - joint) * 28.) * infill;
  recess *= 1. - .33 * exp(-abs(p - .009) * 55.);
  float rim = smoothstep(.713, .785, abs(q.z)) * (1. - smoothstep(.28, .415, length(spindle)));
  recess *= 1. - .32 * (1. - rim) * smoothstep(.67, .722, abs(q.z)) * (1. - smoothstep(.292, .407, length(spindle)));
  tint *= (1. + grains) * recess * (1. - leaf.y);
  vec3 slate = vec3(.081, .08, .085) * (1. + grains * 1.64 + .071 * b.b);
  slate *= .62 + .38 * smoothstep(-.365, -.265, p);
  diffuseColor.rgb *= mix(tint, slate, support);
  float heightM = .00031 * (b.r + .29 * a.b + .21 * a.g - .77) * (1. - .7 * infill);
`;

const cutNormal = /* glsl */ `
  vec3 sx = -dFdx(vViewPosition), sy = -dFdy(vViewPosition);
  vec3 ux = cross(sy, normal), uy = cross(normal, sx);
  float cellVolume = dot(sx, ux);
  vec3 slope = (ux * dFdx(heightM) + uy * dFdy(heightM)) * sign(cellVolume) / max(1.e-10, abs(cellVolume));
  if (belt + torus > 0.) {
    vec3 across, along;
    vec2 slopeUV;
    if (torus > 0.) {
      across = vec3(q.z, 0., -q.x) / r;
      along = vec3(-q.x * sin(angle) / r, cos(angle), -q.z * sin(angle) / r);
      slopeUV = leafSlope(baseUV, pixelM * 24.) * torus * vec2(.177, .164);
    } else {
      across = normalize(vec3(-spindle.y * sign(q.x), spindle.x, 0.));
      along = vec3(0., 0., sign(q.z));
      slopeUV = leafSlope(rollUV, pixelM * 21.) * belt * .16;
    }
    vec3 g = across * slopeUV.x + along * slopeUV.y;
    vec3 slopeView = mat3(viewMatrix) * vec3(g.z, g.y, -g.x);
    slope += slopeView - dot(slopeView, normal) * normal;
  }
  normal = normalize(normal - slope / max(1., 1.12 * length(slope)));
`;

// Estimate the mean of the warm flutes, pale fills and darker foot in linear light.
export const sardisStone = reflects(new MeshStandardMaterial({ name: 'gallery-sardis', roughness: .625 }), [0.5, 0.39, 0.26]);
sardisStone.customProgramCacheKey = () => 'met-sardis';
sardisStone.onBeforeCompile = shader => {
  shader.uniforms['mineral'] = { value: grainTile() };
  const dimensions = `vec3(${String(PLATFORM)}, ${String(HEIGHT + FOOT)}, ${String(PLATFORM)})`;
  shader.vertexShader = fields + shader.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    fragmentM = position * ${dimensions} - vec3(0., ${String(FOOT)}, 0.);
    fragmentN = normal / ${dimensions};
  `);
  shader.fragmentShader = fields + carving + shader.fragmentShader
    .replace('#include <color_fragment>', finish)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor += .31 * grains - .21 * support;')
    .replace('#include <normal_fragment_maps>', cutNormal)
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n'
      + exhibitLamp('mat3(viewMatrix) * normalize(vec3(.298, .68, .701))', 'vec3(2.28, 2.06, 1.81) * recess'));
};
