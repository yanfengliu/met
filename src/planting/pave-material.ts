/**
 * What is walked on along the avenue, drawn in the world's own metres: the plaza's granite slabs, the concrete flags across the street, and the hexagonal asphalt
 * blocks that pave the sidewalk beside the park. Joints, gum and stains show near by and melt into each paving's own tone farther off.
 * Tones are linear reflectances: trodden grey granite sends back about 0.15 of the light, old concrete 0.17, weathered asphalt blocks 0.12. In Schneider's
 * photograph of the front (2019) the paving stands at a third of the wall's lightness, as the steps do, and fine lines about half a metre apart run out from
 * the steps: the slabs' long joints. Their length, the bond and everything that lies on them are estimates.
 */
import type { MeshStandardMaterial } from 'three';

import { grainTile } from '../model/finish-grain.js';
import { FOUNTAIN_CENTRE_X, FOUNTAIN_CENTRE_Z, FOUNTAIN_SIZE, STEPS_BOTTOM_Z, STEPS_HALF_WIDTH } from '../model/frame.js';

const PARS = /* glsl */ `
uniform sampler2D paveGrain;
varying vec3 vPave;
float paveRough = .85;
/** Width of a pixel on the ground, metres, along x and z. */
vec2 pavePixel;
vec3 paveHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
/** The grain at two turned scales at once, so no repeat shows. */
vec4 paveLoose(vec2 p) {
  return clamp((texture2D(paveGrain, p) + texture2D(paveGrain, vec2(.829 * p.x - .559 * p.y, .559 * p.x + .829 * p.y) * .737 + .37) - 1.) * .78 + .5, 0., 1.);
}
/** How much of the pixel a joint 2 w wide covers, whose middle is d away. */
float paveJoint(float d, float w, float pixel) {
  return clamp(w + .5 * pixel - d, 0., min(pixel, 2. * w)) / pixel;
}
/** Round flat spots strewn one to a cell, of radius r and up to twice that: how much of the pixel they cover, and the nearest one's own number. */
vec2 paveSpots(vec2 p, float cell, float r, float share) {
  float pixel = max(pavePixel.x, pavePixel.y);
  vec2 best = vec2(0.);
  vec2 home = floor(p / cell);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 id = home + vec2(float(i), float(j));
    vec3 h = paveHash(id);
    if (h.z > share) continue;
    vec2 d = p - (id + h.xy) * cell;
    float turn = 40. * h.x;
    d = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * d * vec2(1., 1.3);
    float size = r * (1. + h.y * h.y);
    float cover = clamp(.5 + (size * (1. + .12 * sin(3. * atan(d.y, d.x) + turn)) - length(d)) / pixel, 0., 1.);
    if (cover > best.x) best = vec2(cover, fract(h.x * 13. + h.y * 7.));
  }
  return best;
}
/** Trodden gum, black with age, and a fallen leaf here and there. */
vec3 paveLitter(vec3 tone, vec2 p, float gum, float leaves) {
  float near_ = 1. - smoothstep(.008, .03, max(pavePixel.x, pavePixel.y));
  if (near_ <= 0.) return tone * (1. - .035 * gum);
  vec2 spot = paveSpots(p, .46, .0105, gum);
  tone = mix(tone * (1. - .035 * gum * (1. - near_)), mix(vec3(.05, .048, .046), vec3(.13, .125, .118), spot.y), near_ * .8 * spot.x);
  vec2 leaf = paveSpots(p * vec2(1., .62) + 7.3, 1.3, .019, leaves);
  return mix(tone, mix(vec3(.17, .13, .05), vec3(.075, .11, .03), leaf.y), near_ * .85 * leaf.x);
}
`;

const KINDS = {
  /** Slabs 0.6 by 1.2 m, their length toward the steps, each row's ends set off by a third or two. */
  granite: /* glsl */ `
    vec4 broad = paveLoose(p * .031);
    vec4 middle = paveLoose(p * .23 + 3.);
    float row = floor(p.x / .6);
    float along = p.y + 1.2 * floor(3. * paveHash(vec2(row, 3.)).x) / 3.;
    vec2 slab = vec2(row, floor(along / 1.2));
    vec3 own = paveHash(slab + 71.);
    vec2 edge = vec2(.3 - abs(p.x - .6 * (row + .5)), .6 - abs(along - 1.2 * (slab.y + .5)));
    // Three quarries' greys, and every slab a little its own.
    vec3 tone = vec3(.149, .145, .138) * (.88 + .24 * own.x) * (1. + (own.y - .5) * vec3(.026, 0., -.03));
    vec2 q = p + own.xy * 7.;
    vec4 speck = texture2D(paveGrain, q * 1.27);
    tone *= 1. + .5 * (speck.b - .5) + .2 * (texture2D(paveGrain, q * 3.9).b - .5) + .14 * (broad.r - .5) + .1 * (middle.r - .5);
    // Most feet go along the avenue between the trees and the carts, and to and from the steps.
    float steps_ = (1. - smoothstep(${(STEPS_HALF_WIDTH - 3).toFixed(1)}, ${(STEPS_HALF_WIDTH + 6).toFixed(1)}, abs(p.x))) * (1. - smoothstep(${(STEPS_BOTTOM_Z + 2).toFixed(1)}, ${(STEPS_BOTTOM_Z + 12).toFixed(1)}, p.y));
    float feet = clamp(max(steps_, 1. - abs(p.y - 23.4) / 4.6) + .7 * (middle.g - .3) * (broad.r - .2), 0., 1.);
    tone *= 1. - .1 * feet;
    paveRough = .84 - .1 * feet;
    float joint = max(paveJoint(edge.x, .0035, pavePixel.x), paveJoint(edge.y, .0035, pavePixel.y));
    // Grime gathers along the joints, wider than they are.
    float grime = (1. - smoothstep(0., .035, min(edge.x, edge.y))) * (1. - smoothstep(.02, .08, pavePixel.y));
    tone *= (1. - .62 * joint) * (1. - .09 * grime);
    // Old spills, darkest where the carts stand along the curb.
    float carts = smoothstep(25.6, 27.4, p.y);
    float spill = smoothstep(.6 - .1 * carts, .78, paveLoose(p * .17 + 11.).r) * (.35 + .65 * carts);
    tone *= 1. - .2 * spill;
    tone = paveLitter(tone, p, .16 + .5 * feet, .06 + .24 * smoothstep(46., 52., abs(p.x)));
    // Round a fountain the wind keeps the slabs wet by turns, and the water leaves its salts at the rim.
    vec2 far_ = abs(vec2(abs(p.x) - ${FOUNTAIN_CENTRE_X.toFixed(2)}, p.y - ${FOUNTAIN_CENTRE_Z.toFixed(2)})) - ${(FOUNTAIN_SIZE / 2).toFixed(2)};
    float off = length(max(far_, 0.)) + 1.5 * (paveLoose(p * .11 + 5.).r - .5) + .35 * (middle.r - .5);
    if (off < 3.) {
      float wet = 1. - smoothstep(.1, .62, off + .5 * (texture2D(paveGrain, q * .61).r - .5));
      float drops = paveSpots(p, .14, .007, .55 * (1. - smoothstep(.4, 2.2, off))).x;
      tone *= 1. + .1 * smoothstep(.42, .58, off) * (1. - smoothstep(.6, 1.3, off));
      wet = max(wet, .8 * drops);
      tone *= mix(vec3(1.), vec3(.52, .505, .48), wet);
      paveRough = mix(paveRough, .46, wet);
    }
  `,
  /** Across the avenue concrete flags five feet square, as the city lays them; on the park's side blocks eight inches across, as round all of Central Park. */
  sidewalk: /* glsl */ `
    vec4 broad = paveLoose(p * .037);
    vec4 middle = paveLoose(p * .29 + 1.);
    vec4 fine = texture2D(paveGrain, p * 1.6);
    vec3 tone;
    if (p.y > 36.) {
      vec2 flag = floor(p / 1.524);
      vec3 own = paveHash(flag + 13.);
      vec2 edge = .762 - abs(p - 1.524 * (flag + .5));
      // Now and then a flag has been laid anew.
      tone = vec3(.176, .171, .162) * (.92 + .16 * own.x) * (own.y > .92 ? 1.16 : 1.) * (1. + .3 * (broad.r - .5) + .16 * (middle.r - .5) + .24 * (fine.b - .5));
      float joint = max(paveJoint(edge.x, .005, pavePixel.x), paveJoint(edge.y, .005, pavePixel.y));
      tone *= (1. - .55 * joint) * (1. - .1 * (1. - smoothstep(0., .06, min(edge.x, edge.y))) * (1. - smoothstep(.03, .1, pavePixel.y)));
      tone *= 1. - .24 * smoothstep(.62, .8, paveLoose(p * .19 + 2.).r);
      tone = paveLitter(tone, p, .4, .12);
    } else {
      // The nearest of two staggered lattices of middles is the block's.
      const vec2 lay = vec2(.203, .3516);
      vec2 a = mod(p, lay) - .5 * lay, b = mod(p - .5 * lay, lay) - .5 * lay;
      vec2 in_ = dot(a, a) < dot(b, b) ? a : b;
      vec3 own = paveHash(floor((p - in_) / lay * 2. + .5));
      float edge = .1015 - max(abs(in_.x), dot(abs(in_), vec2(.5, .8660254)));
      float pixel = max(pavePixel.x, pavePixel.y);
      float seen = 1. - smoothstep(.05, .14, pixel);
      tone = vec3(.122, .12, .115) * (1. + seen * .22 * (own.x - .5)) * (1. + .34 * (broad.r - .5) + .2 * (middle.r - .5) + .3 * (fine.b - .5));
      tone *= 1. - .5 * seen * paveJoint(edge, .003, pixel);
      tone = paveLitter(tone, p, .1, .4);
      paveRough = .9;
    }
  `,
} as const;

function paved<T extends MeshStandardMaterial>(material: T, kind: keyof typeof KINDS): T {
  material.customProgramCacheKey = () => `met-pave-${kind}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms['paveGrain'] = { value: grainTile() };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPave;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvPave = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;\n#else\nvPave = (modelMatrix * vec4(position, 1.)).xyz;\n#endif');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace('#include <map_fragment>', `{\nvec2 p = vPave.xz;\npavePixel = max(fwidth(p), vec2(1e-4));\n${KINDS[kind]}\ndiffuseColor.rgb = tone;\n}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = paveRough;')
      // Rough stone keeps little of the sheen that a smooth face shows an eye that looks along it.
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nfloat paveSheen = mix(1., .4, smoothstep(.35, .7, paveRough));\nmaterial.specularColor *= paveSheen;\nmaterial.specularColorBlended *= paveSheen;\nmaterial.specularF90 = paveSheen;');
  };
  return material;
}

/** Turns `material` into the plaza's granite. Its own colour stays what the traced light bounces off, as below. */
export const slabbed = <T extends MeshStandardMaterial>(material: T): T => paved(material, 'granite');

/** Turns `material` into the avenue's two sidewalks. */
export const flagged = <T extends MeshStandardMaterial>(material: T): T => paved(material, 'sidewalk');
