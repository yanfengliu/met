/**
 * The far works' share of the galleries' finish (../material.ts). An instance colour holds a work's first colour, its finish and the number of its second
 * colour in one list for all (./far-tones.ts); a far shape's corners say how dark each lies and how much of the second colour it takes. Near its reach a
 * work passes from its far shape to its near form a few pixels at a time: the detail layer writes how much of it is near in the state its fold reads.
 */
import { BufferAttribute } from 'three';
import type { BufferGeometry } from 'three';

import { DETAIL_SLOT, STATE_WIDTH } from '../../../build/detail.js';
import type { InstanceColour } from '../../../build/types.js';
import { SECOND } from './far-tones.js';

/** Two bytes a corner: how dark it lies, and its share of the second colour. */
export const TONE = 'tone';

/** The first colour's three bytes, each over a byte more: the roughness and the metalness in hundredths, and the second colour's number. */
export function workColour(hex: string, rough: number, metal: number, second: number): InstanceColour {
  const rgb = Number.parseInt(hex.slice(1), 16);
  return [((rgb >>> 16) * 256 + rough) / 65536, (((rgb >>> 8) & 255) * 256 + metal) / 65536, ((rgb & 255) * 256 + second) / 65536];
}

const linear = (byte: number): number => (byte <= 10 ? byte / 3294.6 : ((byte / 255 + 0.055) / 1.055) ** 2.4);
/** The second colours, linear. */
export const seconds = (): Float32Array => Float32Array.from({ length: 3 * 256 }, (_, i) => linear(Number.parseInt(SECOND.slice(2 * i, 2 * i + 2) || '80', 16)));

const plain = new WeakMap<BufferGeometry, BufferGeometry>();
/** A shape of one tone, for the forms that are not far works: the finish reads tones on every shape it draws. */
export function toned(form: BufferGeometry): BufferGeometry {
  if (form.hasAttribute(TONE)) return form;
  let own = plain.get(form);
  if (!own) {
    own = form.clone();
    own.name = form.name;
    own.setAttribute(TONE, new BufferAttribute(new Uint8Array(2 * form.getAttribute('position').count), 2, true));
    plain.set(form, own);
  }
  return own;
}

/** One of sixteen steps for each pixel of a square of four: what is under a share is the near form's, the rest the far shape's. */
export const EVEN = /* glsl */ `
float evenly(vec2 p) {
  ivec2 q = ivec2(p) & 3;
  int a = q.x ^ q.y;
  return (float((a & 1) * 8 + (q.y & 1) * 4 + ((a >> 1) & 1) * 2 + ((q.y >> 1) & 1)) + .5) / 16.;
}
`;

/** The steps from the far shape to the near form, and what one is worth in the detail layer's state, where 128 and more fold the far shape away. */
export const STEPS = 8;
export const STEP = 128 / STEPS;

export const TONE_VERTEX_HEAD = /* glsl */ `
attribute vec2 ${TONE};
uniform vec3 secondColours[256];
varying vec2 vTone;
flat varying vec3 vSecond;
flat varying float vNearShare;
`;
/** After the fold's own lines, which declare what it reads; only a material that folds has them. */
export const toneVertex = (folds: boolean): string => /* glsl */ `
  vTone = ${TONE};
  vSecond = vec3(.5);
  #ifdef USE_INSTANCING_COLOR
    vSecond = secondColours[int(mod(round(instanceColor.b * 65536.), 256.))];
  #endif
  vNearShare = 0.;
  ${folds ? `#ifdef USE_INSTANCING
  if (${DETAIL_SLOT} > .5) {
    int nearObject = int(${DETAIL_SLOT} + .5) - 1;
    float nearState = texelFetch(detailState, ivec2(nearObject % ${String(STATE_WIDTH)}, nearObject / ${String(STATE_WIDTH)}), 0).r * 255.;
    vNearShare = nearState < 127.5 ? nearState / 128. : 0.;
  }
  #endif` : ''}
`;
export const TONE_FRAGMENT_HEAD = /* glsl */ `
varying vec2 vTone;
flat varying vec3 vSecond;
flat varying float vNearShare;
${EVEN}`;
/** The pixel's colour and finish out of the instance's three numbers. */
export const TONE_FRAGMENT = /* glsl */ `
  if (vNearShare > 0. && evenly(gl_FragCoord.xy) < vNearShare) discard;
  vec3 channels = round(vColor.rgb * 65536.);
  vec2 finish = mod(channels.rg, 256.) * .01;
  vec3 firstColour = sRGBTransferEOTF(vec4(floor(channels / 256.) / 255., 1.)).rgb;
  diffuseColor.rgb *= mix(firstColour, vSecond, vTone.y) * (1. - vTone.x);
`;
