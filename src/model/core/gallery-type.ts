/**
 * Type set on small cards, sharp at any distance: one mesh of cards, each with its own lines. An alphabet is drawn once; a second texture holds, for every
 * step along every line, which letter stands there and how far into it that step is (gallery-cards.ts), so the shader finds a line's letter with two reads (as
 * galleries/case-labels.ts does for the cases). A card's instance colour is data: its first line, its number of lines and its paint.
 */
import { Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RGFormat, RedFormat } from 'three';

import type { InstanceColour } from '../../build/types.js';
import { texelsOf } from '../prepared.js';
import { reflects } from '../reflects.js';
import { textureUniform } from '../texture-uniform.js';
import { ABREAST, ALPHABET, BASELINE, CARD_WIDTH, CELL, COLUMNS, EM, MARGIN, PAD, SIZE, STEPS, setCards, type CardText } from './gallery-cards.js';

/** The type's name for the page's helpers (../prepared.ts). */
export const CARDS = 'gallery-cards';

const STEP = CARD_WIDTH / STEPS;
/** One line to the next, in steps. */
const PITCH = 27;

/** What an instance colour, three numbers from 0 to 1, carries: the card's first line, its number of lines and its paint (0xrrggbb), each exact in 24 bits. */
const [ROWS, LINES, PAINTS] = [65_536, 256, 16_777_216];
export const cardData = (first: number, lines: number, paint: number): InstanceColour => [first / ROWS, lines / LINES, paint / PAINTS];

export const cardHeight = (lines: number): number => (2 * MARGIN + lines * PITCH - 6) * STEP;

function typeset(cards: readonly CardText[]): { letters: DataTexture; setting: DataTexture } {
  const set = texelsOf(CARDS, () => setCards(cards));
  const letters = new DataTexture(set.subarray(0, ALPHABET), COLUMNS * CELL, COLUMNS * CELL, RedFormat);
  letters.anisotropy = 4;
  letters.minFilter = LinearMipmapLinearFilter;
  letters.magFilter = LinearFilter;
  letters.generateMipmaps = true;
  letters.needsUpdate = true;
  const setting = new DataTexture(set.subarray(ALPHABET), ABREAST * STEPS, (set.length - ALPHABET) / (2 * ABREAST * STEPS), RGFormat);
  setting.needsUpdate = true;
  return { letters, setting };
}

const varying = /* glsl */ `
  varying vec2 vCard;
  flat varying vec3 vCardData;
  flat varying float vCardFront;
`;

const print = /* glsl */ `
uniform sampler2D cardLetters;
uniform sampler2D cardSetting;
// How much of the pixel at p, in steps from the card's top left corner, is ink; dx and dy: how p changes from pixel to pixel. It runs the same way for every pixel:
// where a neighbour leaves early the graphics card loses the steps between them, and draws the letter there at its full size.
float cardInk(vec2 p, vec2 dx, vec2 dy, float first, float count) {
  float pixel = max(length(dx), length(dy));
  float down = p.y - ${MARGIN.toFixed(1)};
  float line = floor(down / ${PITCH.toFixed(1)});
  float on = step(0., line) * step(line, count - .5) * step(0., p.x) * step(p.x, ${(STEPS - 0.01).toFixed(2)});
  int row = int(first + clamp(line, 0., count - 1.) + .5);
  vec2 letter = floor(texelFetch(cardSetting, ivec2(int(clamp(p.x, 0., ${(STEPS - 1).toFixed(1)})) + ${String(STEPS)} * (row & 3), row >> 2), 0).rg * 255. + .5);
  on *= step(.5, letter.x + letter.y);
  float scale = (mod(letter.x, 2.) > .5 ? ${SIZE.title.toFixed(2)} : ${SIZE.text.toFixed(2)}) / ${EM.toFixed(1)};
  vec2 local = vec2(letter.y - 1. + fract(p.x), down - line * ${PITCH.toFixed(1)} - ${(PITCH * 0.72).toFixed(2)}) / scale + vec2(${PAD.toFixed(1)}, ${BASELINE.toFixed(1)});
  vec2 cell = vec2(mod(letter.x, ${COLUMNS.toFixed(1)}), floor(letter.x / ${COLUMNS.toFixed(1)}));
  const float ATLAS = ${(COLUMNS * CELL).toFixed(1)};
  float drawn = textureGrad(cardLetters, (cell * ${CELL.toFixed(1)} + clamp(local, 1.5, ${(CELL - 1.5).toFixed(1)})) / ATLAS, dx / (scale * ATLAS), dy / (scale * ATLAS)).r;
  // Far off, where a letter is a pixel or two, a line is a grey band, and farther off still the text is a grey block.
  float band = 1. - smoothstep(.2, .34, abs(fract(down / ${PITCH.toFixed(1)}) - .52));
  float grey = mix(.34 * band, .17, smoothstep(9., 16., pixel));
  return on * mix(drawn, grey, smoothstep(6., 11., pixel));
}
`;

let material: MeshStandardMaterial | undefined;
/** The cards' material, made once; `cards` gives what every card says, in the order the cards number their lines. */
export function printedCard(cards: () => readonly CardText[]): MeshStandardMaterial {
  if (material !== undefined) return material;
  const card = new MeshStandardMaterial({ name: 'core.galleryLabel', roughness: 0.7 });
  card.userData['castShadow'] = false;
  card.userData['solid'] = false;
  let set: ReturnType<typeof typeset> | undefined;
  const type = (): ReturnType<typeof typeset> => (set ??= typeset(cards()));
  const letters = textureUniform(card, () => type().letters);
  const setting = textureUniform(card, () => type().setting);
  card.customProgramCacheKey = () => 'met-gallery-label';
  card.onBeforeCompile = (shader) => {
    shader.uniforms['cardLetters'] = letters;
    shader.uniforms['cardSetting'] = setting;
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vCard = vec2((position.x + .5) * length(instanceMatrix[0].xyz), (1. - position.y) * length(instanceMatrix[1].xyz)) / ${STEP.toFixed(8)};
      vCardFront = normal.z > .5 ? 1. : 0.;
      vCardData = instanceColor * vec3(${ROWS.toFixed(1)}, ${LINES.toFixed(1)}, ${PAINTS.toFixed(1)});`);
    shader.fragmentShader = varying + print + shader.fragmentShader.replace('#include <color_fragment>', `
      {
        float paint = vCardData.b;
        vec3 srgb = vec3(floor(paint / 65536.), mod(floor(paint / 256.), 256.), mod(paint, 256.)) / 255.;
        vec3 card = mix(srgb / 12.92, pow((srgb + .055) / 1.055, vec3(2.4)), step(.04045, srgb));
        vec3 ink = dot(card, vec3(.2126, .7152, .0722)) < .22 ? vec3(.82) : vec3(.024);
        float inked = cardInk(vCard, dFdx(vCard), dFdy(vCard), vCardData.r, vCardData.g);
        // Its edges, two millimetres wide, are drawn dark: the upper one, bright under the laylight, would show from afar as a row of dashes.
        diffuseColor.rgb *= mix(.35 * card, mix(card, ink, inked), vCardFront);
      }`);
  };
  material = reflects(card, ([, , paint]) => {
    const { r, g, b } = new Color(Math.round(paint * PAINTS));
    return [r, g, b];
  });
  return material;
}
