/**
 * The fountains' jets as streams (./spray.ts): one ribbon to a jet, turned to the eye, along the arc of the water that left the nozzle a moment ago and still
 * flies. What is drawn on it is told by when that water left (src/planting/clear-water.ts `chanceAt`), so every bead and bend flies with its water. Three strands
 * leave the lip as one clear rope. Each swells and narrows ever more on its way, as falling water does by its own skin, and drifts off the others; where it narrows
 * to nothing it has parted, and flies on as lumps and drops of every size, in strings at first and then as a cloud (Hałun 2023, docs/research/exterior-images.md
 * #5). Those that leave the jet's way altogether are cards of their own (./drop-shader.ts).
 */
import { DoubleSide, MeshStandardMaterial } from 'three';

import { JET_LIP, POOL_Y } from '../model/site/fountain.js';
import { G, JETS_GLSL } from '../model/site/jets.js';
import { CHANCES_GLSL, CLEAR_WATER_GLSL, SHUTTER, WATER_LIGHT, WATER_NORMAL, giveWater } from './clear-water.js';

const f = (x: number, digits = 4): string => x.toFixed(digits);

/** How a jet comes apart, for its strands and for the drops that part from them. Both need `CHANCES_GLSL`. */
export const STRANDS_GLSL = /* glsl */ `
/** A gentle push sends up one clear rope, a hard one a torn sheaf of strands (0 to 1). */
float burstOf(float push) { return smoothstep(5.6, 7., push); }
/** Long before the water fans out, a low arc starts to pinch off near its crest. */
float frayOf(float push) { return smoothstep(1.7, 4.1, push); }
/** How far aside a strand may be "age" seconds after the lip, metres. */
float strayOf(float push, float age, float burst) { return push * mix(.022 * max(0., age - .05), .05 * age, burst); }
/** Which way a strand of the water that left at "left" drifts, slowly changing: four numbers from -1 to 1. */
vec4 strandDrift(float left, float jet, int strand) {
  vec4 slope;
  return chanceAt(left * 8. + 37. * jet + 91. * float(strand), int(jet) * 3 + strand + 41, slope);
}
`;

const PARS_VERTEX = /* glsl */ `
/** The jet's angle round the ring, and its number. */
attribute vec2 jet;
varying float vAge;
varying float vAcross;
varying float vPush;
varying float vInward;
varying vec2 vLean;
/** How far from end-on the eye sees the water's way: the sine of the angle between them. */
varying float vAslant;
flat varying float vJet;
varying vec3 vWaterX;
varying vec3 vWaterY;
${JETS_GLSL}
${CHANCES_GLSL}
${STRANDS_GLSL}
`;

const VERTEX = /* glsl */ `
vec3 transformed;
{
  vec3 outward = vec3(cos(jet.x), 0., -sin(jet.x));
  vec3 aside = vec3(-sin(jet.x), 0., -cos(jet.x));
  float flight = jetLanded(jet.x, fountainTime, ${f(JET_LIP - POOL_Y)});
  float age = position.x * flight;
  float height = jetHeight(jet.x, fountainTime - age);
  float push = sqrt(${f(2 * G)} * height);
  vec2 at = jetAt(height, age);
  vec3 place = outward * at.x + vec3(0., ${f(JET_LIP)} + at.y, 0.);
  vec3 along = normalize(outward * -jetInward(height) + vec3(0., push - ${f(G)} * age, 0.));
  vec3 over = cross(aside, along);
  vec3 eye = (cameraPosition - modelMatrix[3].xyz) * mat3(modelMatrix);
  vec3 toEye = normalize(eye - place);
  vec3 across = cross(toEye, along);
  // A jet that comes straight at the eye turns over on itself at its top; its ribbon then keeps its sides, level, all the way.
  vec2 middle = jetAt(height, .5 * flight);
  if (abs(dot(normalize(eye - outward * middle.x - vec3(0., ${f(JET_LIP)} + middle.y, 0.)), aside)) < .22) across = aside - toEye * dot(toEye, aside);
  across = normalize(across);
  vAcross = position.y * (.03 + 1.5 * strayOf(push, age, burstOf(push)));
  vAge = age;
  vPush = push;
  vInward = jetInward(height);
  vJet = jet.y;
  vLean = vec2(dot(across, aside), dot(across, over));
  vAslant = length(cross(toEye, along));
  transformed = place + across * vAcross;
  vWaterX = mat3(viewMatrix) * mat3(modelMatrix) * along;
  vWaterY = mat3(viewMatrix) * mat3(modelMatrix) * across;
}
`;

const SHAPE = /* glsl */ `
vec2 waterTilt = vec2(0.);
float waterWide = 1.;
float waterAir = 0.;
float waterGlint = 1.;
{
  float pixel = max(1e-5, length(vec2(dFdx(vAcross), dFdy(vAcross))));
  float age = vAge;
  float left = fountainBeat - age;
  float rise = vPush - ${f(G)} * age;
  float speed = sqrt(vInward * vInward + rise * rise);
  // The slower it flies the thicker it is.
  float swell = sqrt(length(vec2(vPush, vInward)) / speed);
  float burst = burstOf(vPush);
  // Beads to a second, so that they stand a thickness and a half apart at the top; two neighbouring octaves of one line of chances share them.
  float octave = log2(18. * vPush / 4.);
  float low = floor(octave);
  float up = octave - low;
  float beat1 = 4. * exp2(low);
  // On a middle arc all three strands narrow together, leaving gaps between the beads.
  // A short spout stays whole and a high jet soon fans out into separate strands.
  vec4 slope;
  vec4 gust = jetPacket(left, vJet, slope);
  float fray = frayOf(vPush);
  float clump = fray * smoothstep(.075, .33, age) * (1. - .75 * burst);
  float shake = min(2.2, mix(.12, .6, burst) * exp(min(age, .7) / mix(.13, .3, burst)) + .28 * clump);
  float late = max(0., age - mix(.42 - .204 * fray, .1, burst));
  float gone = late * mix(1.4 + .5 * fray, 3.6, burst) + 13. * burst * late * late + .09 * clump * (1. - gust.w);
  float stray = strayOf(vPush, age, burst);
  float open_ = 1.;
  float front = -1.;
  for (int i = 0; i < 6 && gone < 4.; i++) {
    // The outer strands come up with the push.
    float there = i < 3 ? 1. : clamp(4. * burst - float(i - 3), 0., 1.);
    if (there == 0.) break;
    int row = int(vJet) * 3 + i;
    float from = 37. * vJet + 91. * float(i);
    vec4 d1, d2;
    vec4 n1 = chanceAt(left * beat1 + from, row + 7 * int(low), d1);
    vec4 n2 = chanceAt(left * beat1 * 2. + from, row + 7 * int(low) + 7, d2);
    vec4 n = mix(n1, n2, up);
    float change = mix(d1.x * beat1, d2.x * 2. * beat1, up);
    n.x = mix(n.x, gust.w, .28 * clump);
    change = mix(change, 12. * slope.w, .28 * clump);
    vec4 slow = strandDrift(left, vJet, i);
    float d = vAcross - dot((.12 * n.yz + slow.yz) * stray + mix(.0022, .009, burst) * slow.xw, vLean);
    // Where it swells it draws the water out of its necks.
    float knot = exp(mix(1.15, .7, burst) * shake * n.x);
    float share = knot - gone - (i == 0 ? 0. : .1 * shake);
    if (share <= 0.) continue;
    float round_ = there * mix(i == 0 ? .006 : .0038, .0062, burst) * swell * sqrt(share * (1. + .5 * clump));
    float cover = clamp(.5 + (round_ - abs(d)) / pixel, 0., 1.) * min(1., 2. * round_ / pixel);
    open_ *= 1. - cover;
    float face = round_ * sqrt(max(0., 1. - d * d / (round_ * round_))) + .003 * slow.x;
    if (cover > 0. && face > front) {
      front = face;
      // It leans along its way where it narrows, and fine ripples run over it.
      vec4 d4;
      vec4 fine = chanceAt(left * beat1 * 4. + 1.4 * d / round_ + from, row + 23, d4);
      fine += .7 * chanceAt(left * beat1 * 12. - 2.3 * d / round_ + from, row + 29, d4) * (1. - smoothstep(.15, .6, pixel / round_));
      float loose = min(1., shake);
      waterTilt = vec2(.5 * round_ / share * knot * mix(1.15, .7, burst) * shake * change / speed, d / round_) + fine.xy * (.05 + .33 * loose);
      waterWide = pixel / round_;
      waterAir = .14 * burst + .25 * loose * smoothstep(-.2, .9, fine.z) + .3 * smoothstep(.3, 1.2, waterWide) * loose;
    }
  }
  // What the strands have come to. The water carries grids of cells along, and each cell holds one drop or none: coarse, middling and fine ones, and a fourth
  // that fills up as a hard jet's cloud falls.
  float since = age - mix(.22 - .11 * fray, .05, burst);
  float reach = .014 + vPush * mix(.018 + .005 * fray, .042, burst) * max(0., since);
  float way = .5 * speed * ${f(SHUTTER)};
  float most = 0.;
  // Where it comes end-on over its top the ribbon has an edge that water has not: there it thins out, and the cards take over.
  float grown = mix(.8, 1., burst) * (.8 + .7 * gust.x) * smoothstep(.14, .55, vAslant);
  int grids = since > .25 && burst > .3 ? 4 : since > 0. ? 3 : 0;
  for (int i = 0; i < grids; i++) {
    float rate = i == 0 ? 32. : i == 1 ? 48. : i == 2 ? 76. : 60.;
    float lanes = i == 0 ? 2. : i == 1 ? 3. : i == 2 ? 5. : 6.;
    float y = (vAcross / reach - .45 * gust.y) * lanes + 40. + .37 * float(i);
    // No two lanes keep step.
    vec2 q = vec2(left * rate + fract(.618034 * floor(y) + .29 * float(i)), y);
    ivec2 cell = ivec2(floor(q)) * ivec2(1, 7) + int(vJet) * ivec2(53, 3) + i * ivec2(11, 19);
    vec4 luck = texelFetch(chances, cell & ivec2(255, 63), 0);
    vec4 more = texelFetch(chances, (cell + ivec2(101, 29)) & ivec2(255, 63), 0);
    float off = (floor(q.y) + .5 - 40. - .37 * float(i)) / lanes;
    vec2 room = vec2(speed / rate, reach / lanes);
    // A lane bears drops once it is wide enough for them.
    float full = min(.95, grown * exp(-1.3 * off * off)) * smoothstep(.01, .032, room.y) * (i < 3 ? 1. : smoothstep(.25, .6, since) * smoothstep(.3, .8, burst));
    // Across: from 4 mm to 5 cm.
    float round_ = i == 0 ? .009 + .016 * luck.y * luck.y : i == 1 ? .0045 + .005 * luck.y : i == 2 ? .002 + .0025 * luck.y : .004 + .009 * luck.y * luck.y;
    round_ = min(round_ * mix(.75, 1., burst), .36 * room.y);
    vec2 at = (fract(q) - .5 - vec2(.24, .28) * (more.xy - .5)) * room;
    float lump = smoothstep(.0025, .007, round_) * (.24 * sin(at.x / round_ * 1.9 + 6.3 * more.z) + .16 * sin(at.x / round_ * 3.7 + 29. * more.z));
    float drawn = max(round_, .62 * pixel);
    float side = (at.y / drawn - .4 * lump) / (1. - .35 * abs(lump));
    float chord = drawn * sqrt(max(0., 1. - side * side));
    float stood = clamp((min(at.x + chord, way) - max(at.x - chord, -way)) / (2. * way), 0., 1.);
    float cover = luck.x < full ? round_ / drawn * clamp(.5 + (1. - abs(side)) * drawn / pixel, 0., 1.) * pow(stood, mix(.4, 1., smoothstep(.15, 1., round_ / way))) : 0.;
    // Cells too small to tell apart are a veil.
    cover = mix(cover, full * min(.6, 2. * round_ * (way + round_) / (room.x * room.y)), smoothstep(.3, .9, pixel / min(room.x, room.y)));
    open_ *= 1. - cover;
    if (cover > most) {
      most = cover;
      vec4 ripple = chanceAt(at.x / round_ * 1.1 + 200. * more.z + side, int(more.w * 60.), slope);
      waterWide = pixel / drawn;
      waterTilt = vec2(at.x / (way + drawn), side) + .5 * ripple.xy * (1. - smoothstep(.2, .7, waterWide));
      waterAir = .22 + .55 * more.w * more.w;
      waterGlint = waterFlash(more.z * 23.);
    }
  }
  diffuseColor.a = 1. - open_;
  if (diffuseColor.a < .004) discard;
  waterTilt = clamp(waterTilt, -.98, .98);
}
`;

/** The streams' material. It takes no shadow and throws none. Each ribbon shows the eye one side, so one pass draws them all. */
export function ropeMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name: 'fountain-streams', color: 0xffffff, roughness: 0.2, metalness: 0, side: DoubleSide, forceSinglePass: true, transparent: true, depthWrite: false });
  material.userData['castShadow'] = false;
  material.customProgramCacheKey = () => 'met-fountain-streams';
  material.onBeforeCompile = (shader) => {
    giveWater(shader, 'spray');
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${PARS_VERTEX}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
      .replace('#include <begin_vertex>', VERTEX);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\nvarying float vAge;\nvarying float vAcross;\nvarying float vPush;\nvarying float vInward;\nvarying vec2 vLean;\nvarying float vAslant;\nflat varying float vJet;\nvarying vec3 vWaterX;\nvarying vec3 vWaterY;\n${CHANCES_GLSL}\n${STRANDS_GLSL}\n${CLEAR_WATER_GLSL}`)
      .replace('#include <map_fragment>', SHAPE)
      .replace('#include <normal_fragment_begin>', WATER_NORMAL)
      .replace('#include <lights_fragment_end>', WATER_LIGHT);
  };
  return material;
}
