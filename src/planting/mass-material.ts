/**
 * The surface of a crown's mass (./wood.ts): plain green lumps, mottled as leaves are. Where the page draws the leaves themselves (./presence.ts) the lumps
 * shrink away near by, and stand dark and a little smaller inside far crowns. Only the picture changes: the shadows keep the whole lumps, with the leaves'
 * gaps cut out of them (./shade-tile.ts).
 */
import { Color, DoubleSide, FrontSide, MeshStandardMaterial } from 'three';

import { grainTile } from '../model/finish-grain.js';
import { CORNER_SHARE } from './corner-share.js';
import { CROWN_LIGHT, CROWN_REACH } from './crown-light.js';
import type { Rgb } from './crown.js';
import { LEAVES } from './presence.js';
import { frayedTile, shadeTile } from './shade-tile.js';

/** Between these distances the lumps grow back into the crown, metres, and between the next two they lighten to what the leaves were. */
const BACK_FROM = 56;
const BACK_AT = 135;
const LIGHT_FROM = 110;
const LIGHT_AT = 260;
/** The same for a dense evergreen, whose few leaves are too small to cover its inside from much nearer. */
const DENSE_FROM = 24;
const DENSE_AT = 130;

/**
 * `near` is the share of its size a mass keeps close by: 0 for open crowns, more for dense evergreens, whose dark insides it then is; `far` its share from
 * afar; `dark` what is left of its colour under the leaves near by. `loose` for a mass whose faces stand apart (`frayed` in ./wood.ts): they throw their
 * shade whichever way they lean.
 */
export function massMaterial(name: string, colour: Rgb, near = 0, far: number | { value: number } = 0.72, dark = near > 0 ? 0.08 : 0.58, loose = near === 0): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name, color: new Color(colour[0], colour[1], colour[2]), roughness: 0.95, metalness: 0, alphaMap: loose ? frayedTile() : shadeTile(), alphaTest: 0.5, side: loose ? DoubleSide : FrontSide });
  // Landscape: the section cut leaves it whole, and a walker passes through leaves.
  material.userData['sectionCut'] = false;
  material.userData['solid'] = false;
  material.customProgramCacheKey = () => 'met-crown-mass';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['leavesShown'] = LEAVES.shown;
    shader.uniforms['massNear'] = { value: near };
    shader.uniforms['massFar'] = typeof far === 'number' ? { value: far } : far;
    // In a cut the park has no far trees. Bring its own masses back by 93 m, halfway through the fade of PARK_LEAVES.
    shader.uniforms['massScale'] = { value: far === LEAVES.parkFar ? BACK_AT / 93 : 1 };
    shader.uniforms['massDark'] = { value: dark };
    shader.uniforms['massLoose'] = { value: loose ? 1 : 0 };
    shader.uniforms['massGrain'] = { value: grainTile() };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 anchor;\nuniform float leavesShown;\nuniform float massNear;\nuniform float massFar;\nuniform float massScale;\nvarying vec3 vMass;\nvarying vec3 vMassOut;\nvarying vec3 vMassReach;\nvarying float vMassDark;')
      .replace('#include <begin_vertex>', /* glsl */ `
        vec3 transformed = vec3(position);
        vMassDark = 0.;
        #ifdef USE_INSTANCING
          float massAway = massScale * distance(cameraPosition, (modelMatrix * instanceMatrix * vec4(anchor, 1.)).xyz);
          float massBack = mix(1., max(massNear, massFar * smoothstep(${BACK_FROM.toFixed(1)}, ${BACK_AT.toFixed(1)}, massAway)), leavesShown);
          transformed = anchor + (transformed - anchor) * massBack;
          vMassDark = leavesShown * (massNear > 0. ? 1. - .82 * smoothstep(${DENSE_FROM.toFixed(1)}, ${DENSE_AT.toFixed(1)}, massAway) : 1. - .7 * smoothstep(${LIGHT_FROM.toFixed(1)}, ${LIGHT_AT.toFixed(1)}, massAway));
        #endif
        vMass = position;
        vMassOut = position - anchor;
        vMassReach = anchor + 1.2 * vMassOut - transformed;
        #ifdef USE_INSTANCING
          vMassOut = mat3(instanceMatrix) * vMassOut;
          vMassReach = mat3(instanceMatrix) * vMassReach;
        #endif
        vMassOut = normalMatrix * vMassOut;
        vMassReach = mat3(modelMatrix) * vMassReach;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float massNear;\nuniform float massDark;\nuniform float massLoose;\nuniform sampler2D massGrain;\nvarying vec3 vMass;\nvarying vec3 vMassOut;\nvarying vec3 vMassReach;\nvarying float vMassDark;\n' + CROWN_REACH)
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${CROWN_LIGHT}`)
      .replace('#include <map_fragment>', /* glsl */ `
        crownReach = vMassReach + .5 * normalize(vMassReach + vec3(0., 1e-3, 0.));
        // Near by an evergreen's inside is to stay dark behind its leaves.
        if (massNear > 0.) crownReach *= 1. - vMassDark;
        vec4 massA = texture2D(massGrain, vMass.xz * .31 + vMass.y * .17);
        vec4 massB = texture2D(massGrain, vMass.zy * .29 + vMass.x * .13);
        float massShade = 1.7 * (massA.r + massB.r - 1.) + .9 * (massA.b + massB.b - 1.);
        // An evergreen's inside shows leaves too, in among the dark between them.
        float massLeaf = massNear > 0. ? min(.55, 2. * massDark) * smoothstep(.35, .65, texture2D(alphaMap, vAlphaMapUv * 2.7).g) : 0.;
        diffuseColor.rgb *= clamp(.9 + massShade, .3, 1.9) * mix(1., massDark + massLeaf, vMassDark);`)
      // The holes are the shadows' alone; an evergreen's inside is frayed with them, finer, where a lump turns from the eye. An open crown's lumps have holes as large as sprays, which
      // blur shut with distance.
      .replace('#include <alphamap_fragment>', /* glsl */ `
        if (massNear * vMassDark > 0. && massLoose == 0. && texture2D(alphaMap, vAlphaMapUv * 2.7).g < 1.02 * smoothstep(.85, .3, dot(normalize(vMassOut), normalize(vViewPosition)))) discard;
        if (massLoose == 1. && (massNear > 0. || vMassDark == 0.) && texture2D(alphaMap, vAlphaMapUv).g < .5) discard;
        if (massNear == 0. && vMassDark > 0. && .5 * (texture2D(massGrain, vMass.xy * .47 + vMass.z * .31).r + texture2D(massGrain, vMass.zy * .43 - vMass.x * .37).r) < .44) discard;`)
      .replace('#include <alphatest_fragment>', '')
      // The crown's own dark is drawn above, so of the page's corners it takes the share its leaves do (./corner-share.ts).
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.a *= mix(1., ${CORNER_SHARE.toFixed(2)}, vMassDark);`)
      // Either side of a loose face is lit as the crown is there.
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.;\nvec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;')
      // Leaves in the shade of leaves show no gloss.
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = material.specularColorBlended = vec3(0.);\nmaterial.specularF90 = 0.;');
  };
  return material;
}
