/** Short case labels, facing out on the raked fascia of each vitrine. The full text remains
 * on the object card. Draw the alphabet once, then lay out the text in the catalogue's order. */
import { CanvasTexture, DataTexture, RGFormat } from 'three';
import type { PlaceholderEntry } from '../collection/types.js';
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
  [work.title, work.date, work.medium, work.accession].map((line) => line.normalize().replace(/\s+/gu, ' ').trim());

const WIDTH = 512;
const SIZE = 64;
const COLS = 16;
const ROWS = 32;
const CELL = 1 / COLS;
const TITLE = .68;
const BODY = .51;
interface Glyph { id: number; width: number }

export function typeCase(): { letters: CanvasTexture; lines: DataTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = COLS * SIZE;
  canvas.height = ROWS * SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No canvas for the vitrine labels');
  const type = new Map<string, Glyph>();
  const letter = (c: string, title: boolean): Glyph => {
    const key = (title ? 'T' : 'B') + c;
    const found = type.get(key);
    if (found) return found;
    const id = type.size + 1;
    if (id >= COLS * ROWS) throw new Error('The case label alphabet exceeds its texture');
    ctx.font = title ? 'bold 42px Georgia, serif' : '40px Arial, sans-serif';
    const width = ctx.measureText(c).width * (title ? TITLE : BODY);
    ctx.fillText(c, id % COLS * SIZE + 7, Math.floor(id / COLS) * SIZE + 48, 55);
    const glyph = { id, width };
    type.set(key, glyph);
    return glyph;
  };

  // One texel for each horizontal address on a line, including the offset into that
  // particular glyph. At any zoom, the ink comes from the same high-resolution alphabet.
  const run = new Uint8Array(labelled.length * 4 * WIDTH * 2);
  labelled.forEach((work, row) => {
    caseLines(work).forEach((text, l) => {
      const title = l === 0;
      // Keep accents with their letters, including stacked marks in Yoruba names.
      const glyphs = Array.from(text.matchAll(/\P{M}\p{M}*/gu), ([c]) => letter(c, title));
      const ellipsis = letter('…', title);
      const limit = WIDTH - 25;
      let x = 25;
      for (let j = 0; j < glyphs.length; j++) {
        const current = glyphs[j];
        if (!current) break;
        const clipped = j + 1 < glyphs.length && x + current.width + ellipsis.width > limit;
        const g = clipped ? ellipsis : current;
        const next = x + g.width;
        for (let k = Math.round(x); k < Math.min(WIDTH, Math.round(next)); k++) {
          const i = ((row * 4 + l) * WIDTH + k) * 2;
          run[i] = g.id & 255;
          run[i + 1] = ((g.id >> 8) * 128) + k - Math.round(x);
        }
        x = next;
        if (clipped) break;
      }
    });
  });
  const letters = new CanvasTexture(canvas);
  letters.flipY = false;
  letters.anisotropy = 4;
  const lines = new DataTexture(run, WIDTH * 4, labelled.length, RGFormat);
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
    vec2 cell = vec2(mod(glyph, ${String(COLS)}.), floor(glyph * ${String(CELL)}));
    vec2 local = vec2(mod(address.g, 128.) + fract(p.x), p.y - base) / scale + vec2(7., 48.);
    vec2 size = vec2(${String(SIZE * COLS)}., ${String(SIZE * ROWS)}.);
    vec2 uv = (cell * ${String(SIZE)}. + clamp(local, vec2(2.), vec2(62.))) / size;
    vec2 dx = dFdx(p), dy = dFdy(p);
    float coverage = textureGrad(caseLetters, uv, dx / (scale * size), dy / (scale * size)).a;
    float pixel = max(length(dx), length(dy));
    return coverage * (1. - smoothstep(4., 15., pixel));
  }
`;
