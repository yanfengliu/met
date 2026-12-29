/** A layer per close study. Mipmaps never reach a neighbouring work, even at a grazing angle. */
import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace } from 'three';

import type { InstanceColour } from '../../build/types.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { SHROUD } from '../egypt/shroud.js';
import { texelsOf } from '../prepared.js';
import { linenStudy } from './painted/linen.js';
import { OVERLAP, procession } from './painted/procession.js';
import { SAMPLE_SIDE, writeSamples } from './samples-decode.js';
import { STUDIES } from './studies.js';

// After the six sampled studies come a shroud and two overlapping halves of a relief.
const layers = STUDIES.length + 3;
export const PROCESSION: InstanceColour = [(STUDIES.length + 1) / layers, .25, 1];
const index = new Map(STUDIES.map(([id], i) => [id, i]));
export const STUDY_SIDE = SAMPLE_SIDE * 3;

/** Blue = 1 is reserved. In this case red encodes the layer and green marks the oval mount. */
export function studySlot(entry: PlaceholderEntry): InstanceColour | undefined {
  if (entry.id === SHROUD) return [STUDIES.length / layers, 0, 1];
  const i = index.get(entry.id);
  if (i === undefined) return;
  if (!entry.publicDomain || !entry.grid || !entry.image || entry.image.sha256 !== STUDIES[i]?.[1]) {
    throw new Error('Stale or ineligible study ' + String(entry.id));
  }
  return [i / layers, entry.id === 439405 ? 1 : 0, 1];
}

export function studyAtlas(): DataArrayTexture {
  const stride = STUDY_SIDE * STUDY_SIDE * 4;
  const data = new Uint8Array(stride * layers);
  STUDIES.forEach(([, , , tiles], layer) => {
    if (tiles.length !== 9) throw new Error('Incomplete colour study');
    const view = new DataView(data.buffer, layer * stride, stride);
    tiles.forEach((packed, i) => { writeSamples(packed, view, STUDY_SIDE, i % 3, Math.floor(i / 3)); });
  });
  data.set(texelsOf('linen', () => linenStudy(STUDY_SIDE)), stride * STUDIES.length);
  data.set(texelsOf('procession', () => procession(STUDY_SIDE)), stride * (STUDIES.length + 1));
  const atlas = new DataArrayTexture(data, STUDY_SIDE, STUDY_SIDE, layers);
  atlas.colorSpace = SRGBColorSpace;
  atlas.magFilter = LinearFilter;
  atlas.minFilter = LinearMipmapLinearFilter;
  atlas.generateMipmaps = true;
  atlas.anisotropy = 4;
  atlas.needsUpdate = true;
  return atlas;
}

export const studyColour = /* glsl */ `
  float layer = round(vColor.r * ${layers.toFixed(1)});
  vec3 paint;
  if (layer == ${(STUDIES.length + 1).toFixed(1)}) {
    // The gutters contain the same strokes. Let both halves minify before blending.
    float offset = ${(1 - OVERLAP / STUDY_SIDE).toFixed(8)};
    vec2 uv = vec2((pos.x + .5) * (1. + offset), pos.y + .5);
    vec4 left = texture(studyAtlas, vec3(uv, layer));
    vec4 right = texture(studyAtlas, vec3(uv.x - offset, uv.y, layer + 1.));
    vec4 slab = mix(left, right, smoothstep(-.007, .007, pos.x));
    // The figures belong to the fragments alone. The board behind the gaps
    // takes their shadows from the fourth channel, even from the side.
    paint = vArtPos.z < -.3 ? vec3(.245, .212, .172) * slab.a : slab.rgb;
  } else {
    paint = texture(studyAtlas, vec3(pos + .5, layer)).rgb;
  }
  if (vColor.g > .5) {
    // The pastel 439405 is oval. Its photographed surround is outside the work.
    float r = length(2. * pos);
    float aa = max(.0005, fwidth(r));
    vec3 liner = mix(vec3(.29, .142, .034), vec3(.78, .62, .36), smoothstep(.989 - aa, .989 + aa, r));
    vec3 card = mix(liner, vec3(.59, .519, .398), smoothstep(1. - aa, 1. + aa, r));
    paint = mix(paint, card, smoothstep(.974 - aa, .974 + aa, r));
  }
  diffuseColor.rgb *= 1.65 * paint;
`;
