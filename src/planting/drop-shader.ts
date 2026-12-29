/**
 * The drops of the fountains (./spray.ts), one small card each, turned to the eye. A drop leaves its nozzle in the jet and shares its arc until the jet lets go of
 * it; from there it flies on its own, a little to one side, held back by the air, the small ones most, so that they fall short of the arc as a thin rain under it.
 * Where jets land the water throws up others, and a few hop off each nozzle's lip. Each is drawn out along its way by as far as it goes while the picture is
 * exposed, and thinned by as much. All of it is worked out from the clock.
 */
import { DoubleSide, MeshStandardMaterial } from 'three';

import { FOUNTAIN_JETS } from '../model/frame.js';
import { JET_LIP, POOL_Y } from '../model/site/fountain.js';
import { G, JETS_GLSL, NOZZLE_RADIUS } from '../model/site/jets.js';
import { CHANCES_GLSL, CLEAR_WATER_GLSL, SHUTTER, WATER_LIGHT, WATER_NORMAL, giveWater } from './clear-water.js';
import { PARTED, ROUND, THROWN } from './drops.js';
import { STRANDS_GLSL } from './stream-shader.js';

const f = (x: number, digits = 4): string => x.toFixed(digits);

const PARS_VERTEX = /* glsl */ `
attribute vec4 drop;
/** One pixel's width a metre off, metres; how much larger each drop is where fewer are drawn. */
uniform float pixelAt;
uniform float dropGrow;
varying vec2 vAt;
flat varying vec2 vHalf;
flat varying vec3 vLook;
varying vec3 vWaterX;
varying vec3 vWaterY;
${JETS_GLSL}
${CHANCES_GLSL}
${STRANDS_GLSL}
`;

const VERTEX = /* glsl */ `
vec3 transformed = vec3(0.);
vHalf = vec2(1e-3);
vLook = vec3(0.);
{
  float parted = step(drop.z, ${f(PARTED)});
  float thrown = (1. - parted) * step(drop.z, ${f(PARTED + THROWN)});
  // What flies far takes the whole round; a splash is over in a quarter of it, so each such drop makes four.
  float span = ${f(ROUND)} * mix(.25, 1., parted);
  float run = fountainBeat + drop.y * ${f(ROUND)};
  float turn = floor(run / span);
  float age = run - turn * span;
  // Each round its fate is another; after the clock's round, a multiple of eight of these, they come back.
  ivec2 cell = ivec2((gl_InstanceID + 96 * int(turn)) & 255, (gl_InstanceID >> 8) + 8 * int(turn));
  vec4 luck = texelFetch(chances, cell & ivec2(255, 63), 0);
  vec4 more = texelFetch(chances, (cell + ivec2(77, 31)) & ivec2(255, 63), 0);
  vec3 lean = normalize(more.xyz - .5 + 1e-3) * sqrt(more.w);
  // A drop goes with its own jet as readily as that is pushed, or else tries three others by chance, so most fly where most water does. One off the lip stays.
  float jet = drop.x;
  float height = jetHeight(jet, fountainTime - age);
  vec4 other = texelFetch(chances, (cell + ivec2(140, 11)) & ivec2(255, 63), 0);
  for (int i = 0; i < 3 && drop.z < ${f(PARTED + THROWN)}; i++) {
    if (fract(other[i] * 48. + drop.w) < .24 * sqrt(${f(2 * G)} * height) - .5) break;
    jet = (floor(${FOUNTAIN_JETS.toFixed(1)} * min(other[i], .999)) + .5) * JET_STEP;
    height = jetHeight(jet, fountainTime - age);
  }
  vec3 outward = vec3(cos(jet), 0., -sin(jet));
  vec3 aside = vec3(-sin(jet), 0., -cos(jet));
  // From 2 mm to 2.4 cm, half of them under 7 mm.
  float wide = .002 * pow(12., luck.y);
  float drawn = 0.;
  float shows = 0.;
  vec3 start = vec3(0.);
  vec3 push3 = vec3(0.);
  if (parted > .5) {
    float push = sqrt(${f(2 * G)} * height);
    // A lone arc begins to shed drops before it spreads into a fan.
    float burst = burstOf(push);
    float freed = mix(.26 - .14 * frayOf(push), .05, burst) + mix(.6, .5, burst) * luck.x * luck.x;
    float flight = jetFlight(height, ${f(JET_LIP - POOL_Y)});
    if (age > freed && freed < flight - .03) {
      vec2 at = jetAt(height, freed);
      push3 = outward * -jetInward(height) + vec3(0., push - ${f(G)} * freed, 0.);
      // It drifts with the strand it comes from.
      float number = floor(jet / JET_STEP);
      int strand = int(luck.z * mix(2.99, 5.99, burst));
      vec2 drift = strandDrift(fountainBeat - age, number, strand).yz * strayOf(push, freed, burst);
      vec3 aslant = aside * drift.x + cross(aside, normalize(push3)) * drift.y;
      start = outward * at.x + vec3(0., ${f(JET_LIP)} + at.y, 0.) + aslant;
      push3 += aslant / freed + lean * push * mix(.075, .028, luck.y);
      drawn = age - freed;
      shows = smoothstep(0., .05, drawn);
    }
  } else if (thrown > .5) {
    // It is thrown up by what landed then.
    float flight = jetLanded(jet, fountainTime - age, ${f(JET_LIP - POOL_Y)});
    height = jetHeight(jet, fountainTime - age - flight);
    float big = sqrt(height / 3.);
    start = outward * (jetAt(height, flight).x + (.16 + .3 * big) * (luck.x - .5)) + aside * (.1 + .3 * big) * (luck.z - .5) + vec3(0., ${f(POOL_Y)}, 0.);
    push3 = vec3(lean.x, 0., lean.z) * (.35 + .75 * big) - outward * .5 * big + vec3(0., (.35 + 1.9 * luck.w * luck.w) * (.5 + .65 * big), 0.);
    wide *= .45;
    drawn = age;
    shows = 1.;
  } else {
    start = outward * (${f(NOZZLE_RADIUS)} - .02 * luck.x) + aside * .022 * (luck.z - .5) + vec3(0., ${f(JET_LIP)}, 0.);
    push3 = outward * (.26 * lean.x - .2) + aside * .28 * lean.z + vec3(0., .15 + .75 * luck.w * luck.w, 0.);
    wide = min(.0045, .25 * wide);
    drawn = age;
    shows = 1.;
  }
  // The air holds a small drop back within a hand's breadth of time, a large one hardly.
  float hold = .3 + 95. * wide;
  float spent = 1. - exp(-drawn / hold);
  vec3 place = start + push3 * hold * spent + vec3(0., ${f(G)} * hold * (hold * spent - drawn), 0.);
  vec3 way = push3 * (1. - spent) - vec3(0., ${f(G)} * hold * spent, 0.);
  if (place.y < ${f(POOL_Y)} && way.y < 0.) shows = 0.;
  if (shows > 0.) {
    vec3 toEye = (cameraPosition - modelMatrix[3].xyz) * mat3(modelMatrix) - place;
    float away = length(toEye);
    toEye /= away;
    vec3 seen = way - toEye * dot(toEye, way);
    float speed = max(length(seen), 1e-3);
    vec3 along = seen / speed;
    vec3 across = cross(toEye, along);
    float pixel = pixelAt * away;
    // What flies past right before a lens is a blur in no picture.
    float real = .5 * wide * dropGrow * shows * smoothstep(.3, 1.3, away);
    float half_ = max(real, .62 * pixel);
    vHalf = vec2(half_ + .5 * speed * ${f(SHUTTER)}, half_);
    vLook = vec3(real / half_, pixel, luck.z);
    vAt = position.xy * (vHalf + .75 * pixel);
    transformed = place + along * vAt.x + across * vAt.y;
    vWaterX = mat3(viewMatrix) * mat3(modelMatrix) * along;
    vWaterY = mat3(viewMatrix) * mat3(modelMatrix) * across;
  }
}
`;

const SHAPE = /* glsl */ `
vec2 waterTilt;
float waterWide;
float waterAir;
float waterGlint;
{
  float pixel = vLook.y;
  // The larger ones are lumps, not balls.
  float lump = smoothstep(.0025, .007, vHalf.y) * (.2 * sin(vAt.x / vHalf.y * 1.9 + 6.3 * vLook.z) + .14 * sin(vAt.x / vHalf.y * 3.7 + 29. * vLook.z));
  float side = (vAt.y / vHalf.y - .4 * lump) / (1. - .35 * abs(lump));
  float chord = vHalf.y * sqrt(max(0., 1. - side * side));
  // For which part of the exposure it stood here: it went from one end of its streak to the other.
  float way = vHalf.x - vHalf.y;
  float met = min(vAt.x + chord, way) - max(vAt.x - chord, -way);
  float stood = way > .5 * pixel ? clamp(met / (2. * way), 0., 1.) : clamp(.5 + (chord - abs(vAt.x)) / pixel, 0., 1.);
  float edge = clamp(.5 + (1. - abs(side)) * vHalf.y / pixel, 0., 1.);
  // An eye and a film both take a bright thing that passes for more than its time.
  diffuseColor.a = vLook.x * edge * pow(stood, mix(.4, 1., smoothstep(.15, 1., vHalf.y / way)));
  if (diffuseColor.a < .004) discard;
  waterWide = pixel / vHalf.y;
  vec4 slope;
  vec4 ripple = chanceAt(vAt.x / vHalf.y * 1.1 + 200. * vLook.z + side, int(vLook.z * 60.), slope);
  waterTilt = clamp(vec2(vAt.x / vHalf.x * mix(1., .35, smoothstep(0., 1.5, way / vHalf.y)), side) + .5 * ripple.xy * (1. - smoothstep(.2, .7, waterWide)), -.98, .98);
  // Seen small, a drop is the mean of all that stands in it; none is quite as clear as the next. It quivers as it flies, so that few at a time flash in the sun.
  float own = fract(vLook.z * 61.);
  waterAir = (.06 + .22 * smoothstep(.2, 1., waterWide)) * (.3 + 1.4 * own);
  waterGlint = waterFlash(own * 23.);
}
`;

/** The drops' material. It takes no shadow and throws none, and is drawn in one pass, since a card shows one side. `pixelAt` and `grow` are the uniforms of those names. */
export function dropMaterial(pixelAt: { value: number }, grow: { value: number }): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name: 'fountain-drops', color: 0xffffff, roughness: 0.2, metalness: 0, side: DoubleSide, forceSinglePass: true, transparent: true, depthWrite: false });
  material.userData['castShadow'] = false;
  material.customProgramCacheKey = () => 'met-fountain-drops';
  material.onBeforeCompile = (shader) => {
    giveWater(shader, 'spray');
    shader.uniforms['pixelAt'] = pixelAt;
    shader.uniforms['dropGrow'] = grow;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${PARS_VERTEX}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
      .replace('#include <begin_vertex>', VERTEX);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\nvarying vec2 vAt;\nflat varying vec2 vHalf;\nflat varying vec3 vLook;\nvarying vec3 vWaterX;\nvarying vec3 vWaterY;\n${CHANCES_GLSL}\n${CLEAR_WATER_GLSL}`)
      .replace('#include <map_fragment>', SHAPE)
      .replace('#include <normal_fragment_begin>', WATER_NORMAL)
      .replace('#include <lights_fragment_end>', WATER_LIGHT);
  };
  return material;
}
