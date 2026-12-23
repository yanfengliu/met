/** The numbered galleries' existing pedestal, with a recessed toe, shadow joint and a neutral lined deck.
 * The footprint is that of the bottom of the work, not the whole overspill of its handles or rim. */
import { MeshStandardMaterial } from 'three';
import type { BufferGeometry, Matrix4 } from 'three';

import type { InstanceColour } from '../../build/types.js';
import { grainTile } from '../finish-grain.js';
import { reflects } from '../reflects.js';
import { textureUniform } from '../texture-uniform.js';
import { caseType, typeCase } from './case-labels.js';

const feet = new WeakMap<BufferGeometry, readonly [number, number]>();

/** Half-width and depth of the lowest 3% of the object in deck coordinates. */
export function contact(form: BufferGeometry, object: Matrix4, base: Matrix4, code: number): InstanceColour {
  let foot = feet.get(form);
  if (!foot) {
    const p = form.getAttribute('position');
    let x = 0, z = 0;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > .03) continue;
      x = Math.max(x, Math.abs(p.getX(i)));
      z = Math.max(z, Math.abs(p.getZ(i)));
    }
    foot = [x, z];
    feet.set(form, foot);
  }
  const ratio = (i: number): number => {
    const length = (m: Matrix4): number => Math.hypot(...m.elements.slice(i, i + 3));
    return length(object) / length(base);
  };
  return [Math.min(.5, foot[0] * ratio(0)), Math.min(.5, foot[1] * ratio(8)), code];
}

const varying = 'varying vec3 vDeck; flat varying vec2 vDeckSize; flat varying float vDeckTop;\n';

const finish = /* glsl */ `
  vec2 metre = vDeck.xz * vDeckSize;
  float glazed = sign(vColor.b);
  float speckle = texture(deckFibre, metre * 3. + vDeck.y).b - .5;
  float toe = 1. - step(.086, vDeck.y);
  float joint = step(.926, vDeck.y) * (1. - step(.947, vDeck.y));
  if (vDeckTop > .99 && vDeck.y > .99) {
    vec2 foot = max(vec2(.009), vColor.rg * vDeckSize);
    float overhang = length(metre / foot);
    float shadow = exp(-6. * max(0., overhang - .93));
    float pool = exp(-1.8 * dot(metre, metre) / max(.003, dot(foot, foot)));
    vec2 selvage = (.5 - abs(vDeck.xz)) * vDeckSize;
    float rebate = 1. - smoothstep(.003, .012, min(selvage.x, selvage.y));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.79, .75, .7), glazed) *
      (1. + .22 * speckle) * (1. - .53 * shadow - .32 * pool) * (1. - .75 * rebate * glazed);
  } else if (glazed > .5 && vDeckTop > .3 && vDeckTop < .8 && vDeck.z > .408) {
    vec2 printPos = vec2(256. + metre.x * 1610., (.913 - vDeck.y) * 1310.);
    float ink = printed(printPos, vColor.b);
    diffuseColor.rgb = mix(vec3(.83, .796, .732), vec3(.036, .028, .021), ink);
  } else {
    float shade = glazed * step(.404, vDeck.z) * (1. - smoothstep(.405, .409, vDeck.z)) *
      (1. - smoothstep(.398, .443, abs(vDeck.x))) * smoothstep(.61, .755, vDeck.y);
    diffuseColor.rgb *= 1. - .52 * shade;
    diffuseColor.rgb *= (.81 + .16 * vDeck.y + .06 * speckle) * (1. - toe * .58 - joint * .7);
  }
`;

export const deck = reflects(new MeshStandardMaterial({ name: 'gallery-pedestal', color: 0xd3cfc6, roughness: .83 }), [.58, .55, .5]);
let paper: ReturnType<typeof typeCase> | undefined;
const labels = () => paper ??= typeCase();
const letters = textureUniform(deck, () => labels().letters);
const lines = textureUniform(deck, () => labels().lines);
deck.customProgramCacheKey = () => 'met-display-deck';
deck.onBeforeCompile = (shader) => {
  shader.uniforms['caseLetters'] = letters;
  shader.uniforms['caseLines'] = lines;
  shader.uniforms['deckFibre'] = { value: grainTile() };
  shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    vDeck = position;
    vDeckTop = normal.y;
    vDeckSize = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz));
  `);
  shader.fragmentShader = varying + caseType + 'uniform sampler2D deckFibre;\n' + shader.fragmentShader.replace('#include <color_fragment>', finish);
};
