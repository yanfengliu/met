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

/** The paint at p on a pedestal's sides, and the print at p on a case's label. */
const paint = /* glsl */ `
  float deckPaint(vec3 p, float glazed, float speckle) {
    float toe = 1. - step(.086, p.y);
    float joint = step(.926, p.y) * (1. - step(.947, p.y));
    float shade = glazed * step(.404, p.z) * (1. - smoothstep(.405, .409, p.z)) *
      (1. - smoothstep(.398, .443, abs(p.x))) * smoothstep(.61, .755, p.y);
    return (1. - .52 * shade) * (.81 + .16 * p.y + .06 * speckle) * (1. - toe * .58 - joint * .7);
  }
  vec3 deckPrint(vec3 p, float code) {
    vec2 printPos = vec2(256. + p.x * vDeckSize.x * 1610., (.913 - p.y) * 1310.);
    float ink = printed(printPos, code);
    return mix(vec3(.83, .796, .732), vec3(.036, .028, .021), ink);
  }
`;

const finish = /* glsl */ `
  vec2 metre = vDeck.xz * vDeckSize;
  float glazed = sign(vColor.b);
  float speckle = texture(deckFibre, metre * 3. + vDeck.y).b - .5;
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
    diffuseColor.rgb = deckPrint(vDeck, vColor.b);
  } else diffuseColor.rgb *= deckPaint(vDeck, glazed, speckle);
`;

export const DECK_REFLECTS = [.58, .55, .5] as const;
export const deck = reflects(new MeshStandardMaterial({ name: 'gallery-pedestal', color: 0xd3cfc6, roughness: .83 }), DECK_REFLECTS);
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
  shader.fragmentShader = varying + caseType + paint + 'uniform sampler2D deckFibre;\n' + shader.fragmentShader.replace('#include <color_fragment>', finish);
};
