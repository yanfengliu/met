/** Short case labels, facing out on the raked fascia of each vitrine. The full text remains
 * on the object card. Draw the alphabet once, then lay out the text in the catalogue's order. */
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RGFormat } from 'three';
import { plainText } from '../collection/plain-text.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { texelsOf } from '../prepared.js';
import { ALPHABET, BODY, COLS, LINES, ROWS, setType, SIZE, TITLE, WIDTH } from './case-type.js';
import { GALLERY_OBJECTS } from './objects.js';

export const labelled = GALLERY_OBJECTS.filter((work) => work.display === 'vitrine');
const slot = new Map(labelled.map((work, i) => [work.id, i + 1]));
const SLOTS = 8192;

/** The blue channel of the pedestal. Zero means an open plinth. */
export function labelCode(id: number): number {
  const n = slot.get(id);
  if (n === undefined || n > SLOTS) throw new Error('Missing vitrine label ' + String(id));
  return n / SLOTS;
}

export const caseLines = (work: PlaceholderEntry): string[] =>
  [work.title, work.date, work.medium, work.accession].map((line) => plainText(line).normalize());

/** The type's name for the page's helpers (../prepared.ts), and what each label says. */
export const LABELS = 'labels';
export const labelText = (): string[][] => labelled.map(caseLines);

export function typeCase(): { letters: DataTexture; lines: DataTexture } {
  const set = texelsOf(LABELS, () => setType(labelText()));
  const letters = new DataTexture(set.subarray(0, ALPHABET), COLS * SIZE, ROWS * SIZE, RedFormat);
  letters.magFilter = LinearFilter;
  letters.minFilter = LinearMipmapLinearFilter;
  letters.generateMipmaps = true;
  letters.anisotropy = 4;
  letters.needsUpdate = true;
  const lines = new DataTexture(set.subarray(ALPHABET), WIDTH * LINES, labelled.length, RGFormat);
  lines.needsUpdate = true;
  return { letters, lines };
}

export const caseType = /* glsl */ `
  uniform sampler2D caseLetters;
  uniform sampler2D caseLines;
  float printed(vec2 p, float code) {
    int line = p.y < 67. ? 0 : p.y < 104. ? 1 : p.y < 145. ? 2 : 3;
    float base = line == 0 ? 48. : line == 1 ? 88. : line == 2 ? 122. : 174.;
    float scale = line == 0 ? ${String(TITLE)} : ${String(BODY)};
    int row = int(round(code * ${String(SLOTS)}.)) - 1;
    int x = clamp(int(floor(p.x)), 0, ${String(WIDTH - 1)});
    vec2 address = round(255. * texelFetch(caseLines, ivec2(x + line * ${String(WIDTH)}, row), 0).rg);
    float glyph = address.r + 256. * floor(address.g / 128.);
    vec2 cell = vec2(mod(glyph, ${String(COLS)}.), floor(glyph * ${String(1 / COLS)}));
    vec2 local = vec2(mod(address.g, 128.) + fract(p.x), p.y - base) / scale + vec2(7., 48.);
    vec2 size = vec2(${String(SIZE * COLS)}., ${String(SIZE * ROWS)}.);
    vec2 uv = (cell * ${String(SIZE)}. + clamp(local, vec2(2.), vec2(62.))) / size;
    vec2 dx = dFdx(p), dy = dFdy(p);
    float coverage = textureGrad(caseLetters, uv, dx / (scale * size), dy / (scale * size)).r;
    float pixel = max(length(dx), length(dy));
    return coverage * (1. - smoothstep(4., 15., pixel));
  }
`;
