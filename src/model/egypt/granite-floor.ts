/**
 * The Egyptian galleries' floor: slabs of a salmon red granite, its grains drawn out along folds that swirl, with grey bands and short dark veins, honed until
 * it answers the lamps with a soft shine (docs/research/interior-images.md #131, #133, #134, #135 and #140). Slabs are 0.76 m long in courses 0.38 m wide
 * along Z, read from the photograph of 2003. The stone is one folded mass, and each slab a piece of it cut from somewhere else at a slant of its own.
 * It answers the page's floor mirror as the other polished floors do (src/model/floor-gloss.ts), where one is listed for it.
 */
import { MeshStandardMaterial } from 'three';

import type { Kit } from '../../build/types.js';
import { grainTile } from '../finish-grain.js';
import { polished } from '../floor-gloss.js';
import { UNIT_BOX, boxMatrix } from '../mmw/shapes.js';
import { reflects } from '../reflects.js';

const varyings = 'varying vec3 vBuildingPosition, vBuildingNormal;\n';

const gneiss = /* glsl */ `
  vec2 at = vBuildingPosition.xz;
  const vec2 slabSize = vec2(.38, .76);
  vec2 q = at / slabSize;
  float course = floor(q.x);
  q.y += .37 * course + .21 * fract(course * .618);
  vec2 slab = vec2(course, floor(q.y));
  vec3 dice = fract(vec3(slab.xyx) * vec3(.1031, .1030, .0973));
  dice += dot(dice, dice.yzx + 33.33);
  dice = fract((dice.xxy + dice.yzz) * dice.zyx);
  float slant = 2.2 * (dice.y - .5) + (dice.x > .5 ? 3.1416 : 0.);
  mat2 way = mat2(cos(slant), sin(slant), -sin(slant), cos(slant));
  vec2 cut = way * ((fract(q) - .5) * slabSize) + dice.yz * 9.;
  vec2 dx = way * dFdx(at), dy = way * dFdy(at);
  // Folded in wide turns and again in small ones; whatever is drawn out along the folds is sampled long that way.
  vec2 bent = cut + vec2(.5, .26) * (textureGrad(grain, cut * .31, dx * .31, dy * .31).r - .5) + vec2(.12, .05) * (textureGrad(grain, cut * 1.1 + .3, dx * 1.1, dy * 1.1).r - .5);
  const vec2 LONG = vec2(1., .24), VEIN = vec2(.62, .2), GRAIN = vec2(.8, .36);
  vec4 bands = textureGrad(grain, bent * LONG, dx * LONG, dy * LONG);
  vec4 wisps = textureGrad(grain, bent * LONG * 3.1 + .5, dx * LONG * 3.1, dy * LONG * 3.1);
  float vein = textureGrad(grain, bent * VEIN + .37, dx * VEIN, dy * VEIN).g;
  vec4 grains = textureGrad(grain, bent * GRAIN + .21, dx * GRAIN, dy * GRAIN);
  vec4 grit = textureGrad(grain, cut * 2.1, dx * 2.1, dy * 2.1);
  float grey = .8 * smoothstep(.34, .66, .6 * bands.r + .4 * wisps.r);
  float dark = smoothstep(.3, .8, vein * (.55 + wisps.r)) * .8;
  vec3 stone = mix(vec3(.285, .155, .092), vec3(.125, .096, .076), grey);
  // Grains of feldspar half a centimetre wide, mica between them, and finer grit.
  stone *= (.46 + 1.08 * grains.b) * (.72 + .56 * grit.b);
  stone = mix(stone, vec3(.042, .034, .028), .62 * dark * (.5 + grains.b));
  stone *= .93 + .14 * dice.x;
  vec2 rim = (.5 - abs(fract(q) - .5)) * slabSize;
  vec2 wide = max(vec2(.001), fwidth(at) * .8);
  vec2 gap = (1. - smoothstep(vec2(.0009), vec2(.0009) + wide, rim)) * min(vec2(1.), .0019 / wide);
  float floorJoint = max(gap.x, gap.y) * step(.5, abs(vBuildingNormal.y));
  diffuseColor.rgb *= mix(stone, vec3(.035, .028, .022), .65 * floorJoint);
  float honed = .3 + .1 * (grit.r - .5) - .06 * (grains.b - .5) + .08 * dark + .35 * floorJoint;
`;

const granite = new MeshStandardMaterial({ name: 'egypt-granite-floor', roughness: 0.32 });
granite.customProgramCacheKey = () => 'met-egypt-granite';
granite.onBeforeCompile = (shader) => {
  shader.uniforms['grain'] = { value: grainTile() };
  shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec4 slabPlace = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      slabPlace = instanceMatrix * slabPlace;
    #endif
    vBuildingPosition = (modelMatrix * slabPlace).xyz;
    vBuildingNormal = inverseTransformDirection(transformedNormal, viewMatrix);`);
  shader.fragmentShader = varyings + 'uniform sampler2D grain;\n' + shader.fragmentShader
    .replace('#include <color_fragment>', gneiss)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = honed;');
};
const graniteFloor = reflects(polished(granite), [0.175, 0.106, 0.07]);

/** The finish on Hunt's slab, whose top lies 3 cm under the main floor. */
export function lay(kit: Kit, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number): void {
  kit.add(UNIT_BOX, graniteFloor, boxMatrix(x0, y0, z0, x1, y1, z1));
}
