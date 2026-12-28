/**
 * Bark, drawn on each stem in its own metres: the London plane's, which flakes off in plates and leaves cream and olive patches among the grey, and the
 * ridged grey-brown of lindens, elms and oaks. Noise comes from the page's one grain tile (src/model/finish-grain.ts).
 */
import { Color, MeshStandardMaterial } from 'three';

import { grainTile } from '../model/finish-grain.js';
import { CROWN_LIGHT, CROWN_REACH } from './crown-light.js';
import type { Rgb } from './crown.js';

const SHADERS = {
  plane: /* glsl */ `
    // Plates of old bark over two younger layers.
    vec4 plates = barkAt(p * vec3(.62, .36, .62) + barkSeed);
    vec4 under = barkAt(p * vec3(1.1, .7, 1.1) + 3.1 * barkSeed + .4);
    float old = smoothstep(.46, .52, plates.r + .1 * (under.g - .5));
    float bare = smoothstep(.5, .55, under.r + .12 * (plates.b - .5));
    // Young stems keep their first bark at the foot.
    old = max(old, 1. - smoothstep(.1, .8, p.y));
    vec3 tone = mix(vec3(.24, .232, .16), vec3(.52, .49, .37), bare);
    tone = mix(tone, vec3(.21, .185, .145), old);
    tone *= .82 + .5 * (barkAt(p * vec3(5., 2.4, 5.)).b - .5) + .2;
    diffuseColor.rgb *= tone;
    barkHeight = .004 * old + .0015 * (1. - bare) + .001 * under.b;
  `,
  ridged: /* glsl */ `
    // Furrows run along the stem and part and join again round long flat ridges: the zeros of a wave round the stem, pushed about by a noise. As many go round a
    // thin stem as round a thick one, so its ridges are the narrower. From afar they give way to their mean.
    float round_ = atan(vBarkFace.z, vBarkFace.x) / 6.28319;
    vec2 seat = vec2(2. * barkSeed.x, 5. * barkSeed.x);
    vec4 far = textureLod(barkGrain, vec2(round_, .2 * p.y) + seat, 3.);
    vec4 near_ = textureLod(barkGrain, vec2(3. * round_, .85 * p.y) + seat.yx, 2.);
    float wave = 3.14159 * 34. * round_ + 13. * (far.r - .44) + 4.4 * (near_.r - .44);
    vec4 rough = barkAt(p * vec3(3.1, 1.2, 3.1) + barkSeed.yzx * 3.);
    vec4 fibre = barkAt(p * vec3(9., 2.4, 9.));
    float ridge = smoothstep(.0, .8, abs(sin(wave + 1.6 * (rough.r - .44))) - .8 * (fibre.r - .44));
    // Here and there a ridge is cracked across, and each has a tone of its own.
    float own = fract(sin(floor(wave / 3.14159) * 12.9898) * 437.585);
    float crack = smoothstep(.95, 1., abs(sin(3.14159 * (6. * p.y * (.7 + .6 * own) + 7. * own + 2. * near_.a)))) * smoothstep(.42, .6, near_.b);
    ridge = mix(ridge * (1. - .45 * crack), .66, smoothstep(.35, 1.3, 17. * length(fwidth(vBarkFace))));
    vec4 moss = barkAt(p * .5 + barkSeed);
    vec3 tone = mix(vec3(.042, .036, .029), vec3(.158, .14, .118), ridge);
    tone = mix(tone, vec3(.14, .152, .1), .35 * smoothstep(.5, .7, moss.r) * ridge);
    diffuseColor.rgb *= tone * (.2 + .2 * fibre.b + .75 * fibre.r + .55 * rough.r + .3 * far.r) * (.88 + .24 * own * ridge);
    // From afar a park tree's trunk stands in the shade of its own crown, which the coarser shadow maps let go: lit, it would show as a pale post under a dark one.
    diffuseColor.rgb *= mix(1., .22, smoothstep(34., 74., length(vViewPosition)));
    barkHeight = .012 * ridge + .006 * fibre.r;
  `,
} as const;

export function barkMaterial(name: string, kind: keyof typeof SHADERS, tint: Rgb = [1, 1, 1]): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name, color: new Color(tint[0], tint[1], tint[2]), roughness: 0.92, metalness: 0 });
  // Landscape: the section cut leaves it whole. A walker stops at it.
  material.userData['sectionCut'] = false;
  material.customProgramCacheKey = () => 'met-bark';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['barkGrain'] = { value: grainTile() };
    shader.uniforms['barkPlane'] = { value: kind === 'plane' };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBark;\nvarying vec3 vBarkFace;\nvarying float vBarkSeed;')
      .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
        vBark = position;
        vBarkFace = normal;
        vBarkSeed = 0.;
        #ifdef USE_INSTANCING
          vBark *= length(instanceMatrix[1].xyz);
          vBarkSeed = fract(dot(instanceMatrix[3].xz, vec2(.137, .271)));
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${CROWN_LIGHT}`)
      .replace('#include <common>', /* glsl */ `#include <common>
        ${CROWN_REACH}
        uniform sampler2D barkGrain;
        uniform bool barkPlane;
        varying vec3 vBark;
        varying vec3 vBarkFace;
        varying float vBarkSeed;
        vec4 barkAt(vec3 q) {
          vec3 w = vBarkFace * vBarkFace;
          w /= max(1e-4, w.x + w.y + w.z);
          // Each side reads a part of the tile of its own: with the same part, the corner between two sides would mirror one in the other.
          return w.x * texture2D(barkGrain, q.zy + vec2(.37, .59)) + w.y * texture2D(barkGrain, q.xz + .21) + w.z * texture2D(barkGrain, q.xy);
        }`)
      .replace('#include <map_fragment>', `vec3 p = vBark;\nvec3 barkSeed = vec3(vBarkSeed);\nfloat barkHeight;\nif (barkPlane) {${SHADERS.plane}} else {${SHADERS.ridged}}`)
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
        // The relief turns the surface, as a bump map does, the less the wider the pixel: under a crown the light comes from one side, and a plate's edge
        // that turned from it would show as a black speck.
        vec3 barkX = dFdx(-vViewPosition);
        vec3 barkY = dFdy(-vViewPosition);
        vec2 barkRise = vec2(dFdx(barkHeight), dFdy(barkHeight));
        float barkWide = min(length(barkX), length(barkY));
        barkRise *= min(1., mix(.45, .07, smoothstep(.0006, .003, barkWide)) * barkWide / max(length(barkRise), 1e-7));
        vec3 barkR1 = cross(barkY, normal);
        vec3 barkR2 = cross(normal, barkX);
        float barkDet = dot(barkX, barkR1);
        vec3 barkSlope = sign(barkDet) * (barkRise.x * barkR1 + barkRise.y * barkR2);
        normal = normalize(max(abs(barkDet), 1e-9) * normal - barkSlope);`);
  };
  return material;
}
