/**
 * The stones the Egyptian galleries' statues are cut from (docs/research/interior-images.md #133, #136, #137 and #138): speckled pink granite, brown quartzite and
 * sandstone, buff limestone with the last of its paint, and dark fine greywacke; and the painted wood of coffins. The grain lies in world metres on all
 * three sides of a form. A piece's instance colour holds its own colour and which stone it is; the form's uv says which part a point is and how open it
 * lies (./loft.ts).
 */
import { MeshStandardMaterial } from 'three';

import type { InstanceColour } from '../../build/types.js';
import { grainTile } from '../finish-grain.js';
import { reflects } from '../reflects.js';
import { strokes } from './tomb-painting.js';

export const ROCK = { granite: 0, quartzite: 1, limestone: 2, greywacke: 3, painted: 4 } as const;
export const PART = { stone: 0, wig: 1, kilt: 2, ground: 3, stela: 4, coffin: 5, palm: 6, robe: 7, lion: 8 } as const;

/** A stone of the colour `hex`, packed as src/model/galleries/material.ts `finishColour` does. */
export function rock(hex: string, kind: number): InstanceColour {
  const rgb = Number.parseInt(hex.slice(1), 16);
  return [((rgb >>> 16) * 256 + kind) / 65536, (((rgb >>> 8) & 255) * 256) / 65536, (rgb & 255) / 256];
}

/**
 * The relief on the Stela of Raneb (Met 545799, interior-images.md #138), in metres on its face from the middle of its foot: how high it stands at a point.
 * Horus as a falcon, looking right, on a panel with a sun disc over a basket, and under it the niched front of a palace.
 */
const relief = /* glsl */ `
  float bar(vec2 p, vec2 a, vec2 b, float r0, float r1) {
    vec2 d = b - a;
    float t = clamp(dot(p - a, d) / dot(d, d), 0., 1.);
    return length(p - a - d * t) - mix(r0, r1, t);
  }
  float raised(vec2 p) {
    float falcon = bar(p, vec2(.076, .845), vec2(.02, .775), .05, .046);
    falcon = min(falcon, bar(p, vec2(.03, .78), vec2(-.155, .672), .045, .014));
    falcon = min(falcon, length((p - vec2(.093, .912)) / vec2(1., .84)) - .036);
    falcon = min(falcon, bar(p, vec2(.112, .908), vec2(.128, .892), .014, .005));
    falcon = min(falcon, bar(p, vec2(.045, .775), vec2(.03, .69), .016, .009));
    falcon = min(falcon, bar(p, vec2(.0, .75), vec2(.008, .69), .014, .009));
    falcon = min(falcon, bar(p, vec2(.0, .678), vec2(.075, .678), .008, .008));
    vec2 q = abs(p - vec2(.007, .55)) - vec2(.143, .117);
    float frame = abs(max(q.x, q.y) + .009) - .011;
    float sun = max(length(p - vec2(.02, .585)) - .046, .548 - p.y);
    float basket = max(length((p - vec2(.014, .54)) / vec2(1., .72)) - .098, p.y - .54);
    float bands = max(abs(p.x - .007) - .143, min(abs(p.y - .458) - .007, abs(p.y - .436) - .006));
    float ribs = max(max(abs(fract((p.x - .007) / .0318) - .5) * .0318 - .0088, abs(p.x - .007) - .143), abs(p.y - .315) - .108);
    float doors = max(abs(abs(p.x - .004) - .043) - .019, abs(p.y - .385) - .014);
    ribs = max(ribs, -doors);
    float d = min(min(min(falcon, frame), min(sun, basket)), min(bands, ribs));
    float round_ = .5 * smoothstep(.0, -.035, min(falcon, min(sun, basket)));
    return .0085 * (smoothstep(.0045, -.0045, d) + round_);
  }
`;

/** The lines cut in the face of the Recumbent Lion (interior-images.md #133), in metres: the eyes, the lips, the nose and what joins them. */
const lion = /* glsl */ `
  float lionLines(vec3 p, float soft) {
    float s = 1.005 - p.z, x = abs(p.x);
    vec2 e = vec2(s - .482, p.y - .738);
    e = vec2(.96 * e.x + .28 * e.y, .96 * e.y - .28 * e.x);
    float d = abs(length(e / vec2(.027, .0115)) - 1.) * .0115 - .002;
    d = min(d, max(abs(p.y - .592 - .1 * (s - .33)) - .0026, s - .445));
    if (s < .36) {
      d = min(d, max(abs(p.y - .662 - .3 * x) - .003, x - .044));
      d = min(d, max(x - .0026, abs(p.y - .627) - .035));
      d = min(d, length(vec2(x - .021, 1.7 * (p.y - .681))) - .009);
    }
    return s > .56 ? 0. : 1. - smoothstep(-soft, soft, d);
  }
`;

/**
 * What is painted or cut on a coffin, in shares of its box: the wig's stripes, the face, a broad collar in rings, bands of signs down the middle and across,
 * and feathers between them. On stone only the signs are cut.
 */
const coffin = /* glsl */ `
  vec3 coffinPaint(vec3 stone, bool painted) {
    float t = .5 - vCarve.z, x = vCarve.x;
    float soft = max(.002, .7 * fwidth(t) + .7 * fwidth(x));
    vec3 paint = stone;
    vec2 long_ = vec2(x * .5, t * 2.);
    float across = min(min(abs(t - .5), abs(t - .34)), min(abs(t - .2), abs(t - .6)));
    bool signs = abs(x) < .075 && t < .6 || across < .014;
    if (signs) {
      vec3 ground = painted ? mix(stone, vec3(.5, .36, .13), .55) : stone;
      paint = tpSigns(ground, across < .014 ? long_.yx + .3 : long_, .036, soft);
      if (!painted) paint = mix(stone, stone * .55, smoothstep(.02, .2, distance(paint, stone)));
    } else if (painted) {
      vec2 q = vec2(x * 17., t * 34.);
      q.x += .5 * mod(floor(q.y), 2.);
      vec2 c = fract(q) - vec2(.5, 0.);
      float plume = length(c * vec2(1., .8));
      if (t < .6) paint = mix(stone, tpHue(tpDice(vec2(floor(q.y), 3.))), .55 * smoothstep(.62, .55, plume) * smoothstep(.2, .3, plume));
      float ring_ = length(vec2(x * .62, t - .86));
      if (t > .6 && t < .84 && ring_ < .25) paint = mix(tpHue(floor(ring_ * 40.) * .27), stone, .25 + .5 * step(.4, abs(fract(ring_ * 40.) - .5)));
      if (t >= .79 && (abs(x) > .17 || t > .955) && t > .8 - .1 * step(.17, abs(x))) paint = mix(vec3(.045, .1, .17), vec3(.55, .38, .12), smoothstep(-.2, .2, sin(t * 260.)));
      vec2 f = vec2(abs(x), t - .905);
      if (f.x < .17 && abs(f.y) < .055) {
        paint = mix(vec3(.55, .33, .13), stone, .3);
        float line = min(length((f - vec2(.075, .008)) / vec2(1., .32)) - .035, tpLimb(f, vec2(.03, .024), vec2(.12, .022), .004));
        line = min(line, tpLimb(f, vec2(0., -.03), vec2(.04, -.03), .004));
        paint = mix(paint, vec3(.02, .016, .014), tpInk(line, soft));
      }
    }
    // The lid's joint with the box, on its long sides.
    float joint = abs(vCarve.y - .42) - .006;
    return mix(paint, paint * .3, tpInk(joint, max(.004, fwidth(vCarve.y))));
  }
`;

const colour = /* glsl */ `
  vec2 packed = round(vColor.rg * 65536.);
  int rockKind = int(mod(packed.x, 256.) + .5);
  int part = int(vPart.x + .5);
  vec3 own = sRGBTransferEOTF(vec4(vec3(floor(packed / 256.), round(vColor.b * 256.)) / 255., 1.)).rgb;
  vec3 w = pow(abs(normalize(vStoneN)), vec3(4.));
  w /= w.x + w.y + w.z;
  vec4 coarse = texture(grain, vStone.xy * 1.35) * w.z + texture(grain, vStone.zy * 1.35 + .37) * w.x + texture(grain, vStone.xz * 1.35 + .71) * w.y;
  vec4 fine = texture(grain, vStone.xy * 4.7 + .2) * w.z + texture(grain, vStone.zy * 4.7) * w.x + texture(grain, vStone.xz * 4.7 + .5) * w.y;
  vec4 cloud = texture(grain, vStone.zy * .43) * (w.x + .5 * w.y) + texture(grain, vStone.xy * .43) * (w.z + .5 * w.y);
  vec3 stone = own;
  float stoneRough = .62;
  if (rockKind == 0) {
    // Pink feldspar and pale quartz in grains of about a centimetre, black mica between them, all of it close and even (interior-images.md #133, #134).
    vec4 grains = texture(grain, vStone.xy * .92 + .11) * w.z + texture(grain, vStone.zy * .92 + .43) * w.x + texture(grain, vStone.xz * .92 + .77) * w.y;
    vec4 specks = texture(grain, vStone.yx * 1.25 + .61) * w.z + texture(grain, vStone.yz * 1.25 + .29) * w.x + texture(grain, vStone.zx * 1.25 + .83) * w.y;
    float grey = smoothstep(.3, .7, fine.r * .3 + grains.b * .7);
    // From farther off the grains run together.
    float blur = clamp(.62 * log2(max(length(dFdx(vStone)), length(dFdy(vStone))) * 250.), 0., 1.);
    grey = mix(grey, .5, blur);
    stone = mix(own * vec3(1.2, .97, .85), own * vec3(1.16, 1.22, 1.25), grey);
    float mica = mix(max(smoothstep(.66, .8, specks.b), .8 * smoothstep(.78, .92, 1. - grains.b)), .22, blur);
    stone = mix(stone, own * vec3(.17, .16, .165), .8 * mica);
    stoneRough = .55 - .12 * mica;
  } else if (rockKind == 1) {
    stone *= 1. + .55 * (coarse.r - .5) + .35 * (fine.r - .5) + .3 * (fine.b - .5);
    stone = mix(stone, stone * vec3(.7, .48, .36), smoothstep(.5, .85, cloud.r) * .6);
  } else if (rockKind == 2) {
    stone *= 1. + .3 * (coarse.r - .5) + .2 * (fine.r - .5) - .3 * smoothstep(.66, .85, coarse.b);
    float worn = smoothstep(.36, .62, .55 * coarse.r + .45 * cloud.r);
    if (part == 1) stone = mix(stone, vec3(.05, .042, .036), .72 * worn);
    else if (part == 2) stone = mix(stone, vec3(.68, .64, .55), .45 * worn);
    else if (part == 0) stone = mix(stone, stone * vec3(.88, .52, .36), .4 * worn);
    stoneRough = .8;
  } else if (rockKind == 3) {
    stone *= 1. + .28 * (coarse.r - .5) + .22 * (fine.b - .5);
    stoneRough = .38;
  } else {
    stone *= 1. + .3 * (coarse.r - .5) + .2 * (fine.b - .5);
    stoneRough = .5;
  }
  // The wig is cut in tiers of small locks, the kilt in pleats.
  if (part == 1) {
    float tier = vStone.y / .0135;
    float line = abs(fract(tier) - .5) * 2.;
    float around = atan(vStoneN.z, vStoneN.x) * 9. + .5 * mod(floor(tier), 2.);
    float lock = abs(fract(around) - .5) * 2.;
    float seen = 1. - smoothstep(.25, .7, fwidth(tier));
    stone *= 1. - .42 * seen * max(smoothstep(.62, .95, line), smoothstep(.7, .98, lock) * .8);
  } else if (part == 2) {
    float pleat = (abs(vStoneN.x) > abs(vStoneN.z) ? vStone.z : vStone.x) / .011;
    stone *= 1. - .26 * (1. - smoothstep(.25, .7, fwidth(pleat))) * smoothstep(.55, .95, abs(fract(pleat) - .5) * 2.);
  }
  if (part == 5) stone = coffinPaint(stone, rockKind == 4);
  if (part == 8) stone *= 1. - .55 * lionLines(vCarve * vec3(.73, .87, 2.01), max(.0012, .6 * length(fwidth(vStone))));
  if (part == 6) {
    // Five cords, over them the leaflets cut slanting down from each frond's rib, and on the shaft the king's names in a panel.
    float turn = atan(vCarve.z, vCarve.x) * 9. / 6.2832 + .5;
    float leaf = vCarve.y * 70. - abs(fract(turn) - .5) * 9.;
    float seen = 1. - smoothstep(.2, .6, fwidth(leaf));
    if (vCarve.y > .69) stone *= 1. - .42 * seen * smoothstep(.55, .95, abs(fract(leaf) - .5) * 2.) - .3 * (1. - smoothstep(.02, .06, abs(fract(turn) - .5)));
    else if (vCarve.y > .62) stone *= 1. - .6 * smoothstep(.62, 1., abs(fract((vCarve.y - .62) / .014) - .5) * 2.);
    vec2 panel = vec2(atan(vCarve.x, vCarve.z) * .45, (vCarve.y - .3) * 6.3);
    if (abs(panel.x) < .24 && panel.y > 0. && panel.y < .9) stone = mix(stone, tpSigns(stone, panel + vec2(.24, 0.), .12, max(.002, fwidth(panel.y))), .5);
  }
  if (part == 7) stone = mix(vec3(.4, .29, .165), stone, .22 + .5 * smoothstep(.5, .78, coarse.r)) * (.86 + .5 * (cloud.r - .3));
  vec2 turned = vec2(0.);
  if (part == 4 && vCarveN.z > .9) {
    vec2 at = vCarve.xy * vec2(.42, 1.);
    const vec2 e = vec2(.0022, 0.);
    float high = raised(at);
    turned = vec2(raised(at + e) - high, raised(at + e.yx) - high) / e.x;
    // The ground close under a raised edge lies in its shade.
    stone *= 1. - .38 * smoothstep(.004, .0, high) * smoothstep(.0, .006, raised(at + vec2(-.0115, .012)));
  }
  diffuseColor.rgb = stone * mix(.34, 1., vPart.y * vPart.y);
`;

const varyings = 'varying vec3 vStone, vStoneN, vCarve, vCarveN, vAcross, vUpward;\nvarying vec2 vPart;\n';

export const statuary = new MeshStandardMaterial({ name: 'egypt-statuary', roughness: 0.6 });
statuary.customProgramCacheKey = () => 'met-egypt-statuary';
statuary.onBeforeCompile = (shader) => {
  shader.uniforms['grain'] = { value: grainTile() };
  shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec4 stonePlace = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      stonePlace = instanceMatrix * stonePlace;
    #endif
    vStone = (modelMatrix * stonePlace).xyz;
    vStoneN = inverseTransformDirection(transformedNormal, viewMatrix);
    vPart = uv;
    vCarve = position;
    vCarveN = normal;
    mat3 carveTurn = mat3(modelViewMatrix);
    #ifdef USE_INSTANCING
      carveTurn *= mat3(instanceMatrix);
    #endif
    vAcross = carveTurn[0];
    vUpward = carveTurn[1];`);
  shader.fragmentShader = varyings + 'uniform sampler2D grain;\n' + relief + lion + strokes + coffin + shader.fragmentShader
    .replace('#include <color_fragment>', colour)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = stoneRough;')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (part == 4 && vCarveN.z > .9) normal = normalize(normal - turned.x * normalize(vAcross) - turned.y * normalize(vUpward));`);
};
const linear = (byte: number): number => (byte <= 10 ? byte / 3294.6 : ((byte / 255 + 0.055) / 1.055) ** 2.4);
reflects(statuary, ([r, g, b]) => [linear(Math.floor((r * 65536) / 256)), linear(Math.floor((g * 65536) / 256)), linear(Math.round(b * 256))]);
