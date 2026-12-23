/**
 * The limestone of the mastaba of Perneb, for the blocks of ./masonry.ts, whose uv it reads: warm, stained and pitted, each block its own piece of rock, dark
 * in the joints, and paler and rougher where a stone has flaked or broken (docs/research/interior-images.md #131, #132, #133 and #134). Colours are estimates of the
 * stone's own from pictures under several lights. Its grain is the finishes' shared tile, laid in world metres and moved from block to block.
 */
import { MeshStandardMaterial } from 'three';

import { grainTile } from '../finish-grain.js';
import { reflects } from '../reflects.js';
import { FLOOR, FRONT } from './dims.js';

/** What a block is: a wall's stone, one long out in the weather, and the plastered blocks beside the door with the two painted men. */
export const STONE = { wall: 0, weathered: 1, painted: 2 } as const;

/** Along the front from its south corner to a world Z, as a constant for the shader. */
const f = (v: number): string => v.toFixed(4);

/** Reads the block's mark and lays the grain: `stoneAt` in metres on the face, `tileA` and `tileB` the ways those run. */
const setup = /* glsl */ `
  vec3 stoneFacing = abs(normalize(vStoneN));
  bool level = stoneFacing.y > .62;
  bool across = stoneFacing.x > stoneFacing.z;
  vec2 stoneAt = level ? vStone.xz : vec2(across ? vStone.z : vStone.x, vStone.y);
  float stoneKind = floor(vMark.y + .0004);
  float own = vMark.y - stoneKind;
  vec2 stoneShift = own * vec2(7.31, 3.17);
  float broke = step(1.5, vMark.x);
  float flake = (1. - broke) * smoothstep(0., .8, -vMark.x);
  vec4 broad = texture(grain, stoneAt * .21 + stoneShift);
  vec4 mid = texture(grain, stoneAt * .83 + stoneShift.yx);
  vec4 fine = texture(grain, mat2(.83, .56, -.56, .83) * stoneAt * 3.1 + stoneShift);
  float joint = (1. - broke) * smoothstep(.15 + .9 * abs(mid.r - .5) + .5 * (fine.r - .5), 1., vMark.x);
  float pits = smoothstep(.66, .84, mid.b) * smoothstep(.35, .6, broad.b * .5 + mid.r * .5) + .55 * smoothstep(.7, .9, fine.b);
`;

/**
 * The two men at the door, about a metre tall, red on the pale ground, x along the wall toward the door, y up from his feet: head and wig from the side,
 * shoulders from the front, a waist drawn in, a kilt that stands forward to its hem, and a staff.
 */
const painted = /* glsl */ `
  float limb(vec2 p, vec2 a, vec2 b, float r) {
    vec2 d = b - a;
    return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)) - r;
  }
  float man(vec2 p) {
    float d = limb(p, vec2(-.012, .915), vec2(.012, .93), .043);
    d = min(d, limb(p, vec2(-.03, .89), vec2(-.026, .85), .026));
    d = min(d, limb(p, vec2(.03, .893), vec2(.043, .9), .014));
    d = min(d, limb(p, vec2(.006, .87), vec2(.0, .79), .022));
    d = min(d, limb(p, vec2(-.112, .785), vec2(.112, .785), .021));
    // The chest between the armpits, drawn in to the belt.
    d = min(d, max(abs(p.x) - .05 - .23 * max(0., p.y - .57), abs(p.y - .67) - .115));
    d = min(d, limb(p, vec2(-.115, .775), vec2(-.15, .6), .019));
    d = min(d, limb(p, vec2(-.15, .6), vec2(-.13, .46), .017));
    d = min(d, limb(p, vec2(.115, .775), vec2(.17, .65), .019));
    d = min(d, limb(p, vec2(.17, .65), vec2(.25, .74), .016));
    d = min(d, max(abs(p.x - .015 - .1 * (.57 - p.y)) - .055 - .2 * (.57 - p.y), abs(p.y - .475) - .095));
    // Thigh, calf and ankle, each narrower than the last.
    d = min(d, limb(p, vec2(-.022, .39), vec2(-.056, .22), .034));
    d = min(d, limb(p, vec2(-.056, .22), vec2(-.088, .03), .02));
    d = min(d, limb(p, vec2(.062, .39), vec2(.094, .22), .034));
    d = min(d, limb(p, vec2(.094, .22), vec2(.128, .03), .02));
    d = min(d, limb(p, vec2(-.1, .014), vec2(-.01, .014), .014));
    d = min(d, limb(p, vec2(.12, .014), vec2(.22, .014), .014));
    return min(d, limb(p, vec2(.255, .98), vec2(.255, .02), .006));
  }
`;

const colour = /* glsl */ `
  vec3 stone = mix(vec3(.56, .45, .3), vec3(.5, .385, .235), smoothstep(.1, .8, own));
  stone = mix(stone, vec3(.44, .375, .275), smoothstep(.84, .87, own));
  float stain = smoothstep(.45, .9, broad.r) * (.1 + .6 * pow(fract(own * 17.), 2.));
  if (stoneKind > .5 && stoneKind < 1.5) {
    stone = vec3(.33, .265, .175);
    stain = .35 + .5 * broad.r;
  }
  stone *= 1. + .5 * (mid.r - .5) + .22 * (fine.r - .5) + .16 * (fine.b - .5);
  stone = mix(stone, stone * vec3(.52, .45, .38), stain);
  vec3 fresh = vec3(.61, .505, .355) * (.7 + .5 * mid.r + .2 * fine.r);
  stone = mix(stone, fresh, max(.75 * broke, .5 * flake));
  stone *= 1. - .55 * pits * (1. - .5 * broke);
  if (stoneKind > 1.5) {
    stone = mix(stone, vec3(.6, .52, .36) * (.8 + .4 * mid.r), .55);
    vec2 wall = vec2(vStone.z - (${f(FRONT.axis)}), vStone.y - (${f(FLOOR + 1.05)}));
    vec2 p = vec2(.885 - abs(wall.x), wall.y);
    if (max(abs(p.x), abs(p.y - .5)) < .56) {
      float d = man(p);
      float soft = max(.004, fwidth(p.y));
      float worn = smoothstep(.2, .62, mid.r * .55 + fine.r * .45);
      stone = mix(stone, stone * vec3(.68, .3, .2), .78 * worn * (1. - smoothstep(-soft, soft, d)));
    }
  }
  stone *= 1. - .78 * joint;
  diffuseColor.rgb *= stone;
`;

/** The face's small unevenness, as a turn of its normal: lumps a few centimetres wide, tool marks and pits; a broken face has much more. */
const relief = /* glsl */ `
  #include <normal_fragment_maps>
  {
    const vec2 e = vec2(.0046, 0.);
    vec2 c = stoneAt * .83 + stoneShift.yx;
    vec2 g = mat2(.83, .56, -.56, .83) * stoneAt * 3.1 + stoneShift;
    float rough = 1. + .7 * broke + .5 * flake;
    vec2 lumps = vec2(texture(grain, c + e.xy).r - texture(grain, c - e.xy).r, texture(grain, c + e.yx).r - texture(grain, c - e.yx).r);
    vec2 tooth = vec2(texture(grain, g + e.xy).r - texture(grain, g - e.xy).r, texture(grain, g + e.yx).r - texture(grain, g - e.yx).r);
    tooth = transpose(mat2(.83, .56, -.56, .83)) * tooth;
    vec2 swell = vec2(texture(grain, c * .4 + e.xy).r - texture(grain, c * .4 - e.xy).r, texture(grain, c * .4 + e.yx).r - texture(grain, c * .4 - e.yx).r);
    vec2 turn = rough * (.9 * lumps + .55 * tooth) + (.35 + 1.3 * broke) * swell;
    vec3 along = level ? vec3(1., 0., 0.) : across ? vec3(0., 0., 1.) : vec3(1., 0., 0.);
    vec3 upward = level ? vec3(0., 0., 1.) : vec3(0., 1., 0.);
    normal = normalize(normal - mat3(viewMatrix) * (along * turn.x + upward * turn.y) * (1. - .6 * joint));
  }
`;

const varyings = 'varying vec3 vStone, vStoneN;\nvarying vec2 vMark;\n';

export const limestoneBlocks = new MeshStandardMaterial({ name: 'egypt-limestone-blocks', roughness: 0.93 });
limestoneBlocks.customProgramCacheKey = () => 'met-egypt-blocks';
limestoneBlocks.onBeforeCompile = (shader) => {
  shader.uniforms['grain'] = { value: grainTile() };
  shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec4 stonePlace = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      stonePlace = instanceMatrix * stonePlace;
    #endif
    vStone = (modelMatrix * stonePlace).xyz;
    vStoneN = inverseTransformDirection(transformedNormal, viewMatrix);
    vMark = uv;`);
  shader.fragmentShader = varyings + 'uniform sampler2D grain;\n' + painted + shader.fragmentShader
    .replace('#include <color_fragment>', setup + colour)
    .replace('#include <normal_fragment_maps>', relief);
};
reflects(limestoneBlocks, [0.44, 0.335, 0.2]);
