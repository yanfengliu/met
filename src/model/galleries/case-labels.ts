/** One alphabet for the case labels in catalogue order, wall cards in hang order and on the two tables, then room headings in reverse plan order. */
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RGFormat } from 'three';
import { plainText } from '../collection/plain-text.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { texelsOf } from '../prepared.js';
import { ALPHABET, BODY, COLS, INK_BINS, INK_STEP, LINES, ROWS, setType, SIZE, TITLE, WIDTH } from './case-type.js';
import { GALLERY_OBJECTS } from './objects.js';
import { PLACED, VIEWS } from './placed.js';
import { ROOMS } from './room-plan.js';
import { tableCards, wallCards, wallLines } from './wall-cards.js';

export const labelled = GALLERY_OBJECTS.filter((work) => work.display === 'vitrine');
const slot = new Map(labelled.map((work, i) => [work.id, i + 1]));
export const SLOTS = 8192;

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
export const labelText = (): string[][] => [...labelled.map(caseLines), ...wallCards().map(({ entry }) => wallLines(entry))];

/** Two rows per room, counted back from the end by its one-based room row. The map gives the heading and the gallery view picks a work. */
export function printedText(): string[][] {
  const rows = labelText(), views = new Map(VIEWS.map((v) => [v.number, v]));
  const records = new Map(GALLERY_OBJECTS.map((e) => [e.id, e])), placed = new Set(PLACED.map((p) => p.id));
  rows.push(...tableCards().map(caseLines));
  for (const [number] of [...ROOMS].reverse()) {
    const view = views.get(number), work = view && records.get(view.id);
    const heading = 'Gallery ' + number, title = plainText(view?.title ?? '').normalize();
    const lines = title === heading ? [] : title.match(/.{1,38}(?:\s|$)|\S+/gu) ?? [];
    rows.push(view ? [heading, ...lines.slice(0, LINES - 1).map((line) => line.trim())] : []);
    rows.push(work?.gallery === number && placed.has(work.id)
      ? ['Selected work', work.title || work.objectName, [work.maker, work.date].filter(Boolean).join(', '), 'Accession ' + work.accession].map((s) => plainText(s).normalize()) : []);
  }
  return rows;
}

interface Paper { readonly letters: DataTexture; readonly lines: DataTexture; readonly walls: DataTexture }
let paper: Paper | undefined;

/** The worker or the page sets the type once. Split the lines into two textures to keep each below 2048 rows. */
export function typeCase(): Paper {
  if (paper) return paper;
  const set = texelsOf(LABELS, () => setType(printedText()));
  const letters = new DataTexture(set.subarray(0, ALPHABET), COLS * SIZE, ROWS * SIZE, RedFormat);
  letters.magFilter = LinearFilter;
  letters.minFilter = LinearMipmapLinearFilter;
  letters.generateMipmaps = true;
  letters.anisotropy = 4;
  letters.needsUpdate = true;
  const split = ALPHABET + 2 * WIDTH * LINES * labelled.length;
  const lines = new DataTexture(set.subarray(ALPHABET, split), WIDTH * LINES, labelled.length, RGFormat);
  const walls = new DataTexture(set.subarray(split), WIDTH * LINES, (set.length - split) / (2 * WIDTH * LINES), RGFormat);
  lines.needsUpdate = walls.needsUpdate = true;
  return paper = { letters, lines, walls };
}

export const caseType = /* glsl */ `
  uniform sampler2D caseLetters;
  uniform sampler2D caseLines;
  float printedLine(vec2 p, int row, int line, float base) {
    float scale = line == 0 ? ${String(TITLE)} : ${String(BODY)};
    int x = clamp(int(floor(p.x)), ${String(INK_BINS)}, ${String(WIDTH - 1)});
    vec2 address = round(255. * texelFetch(caseLines, ivec2(x + line * ${String(WIDTH)}, row), 0).rg);
    float glyph = address.r + 256. * floor(address.g / 128.);
    vec2 cell = vec2(mod(glyph, ${String(COLS)}.), floor(glyph * ${String(1 / COLS)}));
    vec2 local = vec2(mod(address.g, 128.) + fract(p.x), p.y - base) / scale + vec2(7., 48.);
    vec2 size = vec2(${String(SIZE * COLS)}., ${String(SIZE * ROWS)}.);
    vec2 uv = (cell * ${String(SIZE)}. + clamp(local, vec2(2.), vec2(62.))) / size;
    vec2 dx = dFdx(p), dy = dFdy(p);
    float coverage = textureGrad(caseLetters, uv, dx / (scale * size), dy / (scale * size)).r;
    float pixel = max(length(dx), length(dy));
    if (pixel <= 4.) return coverage;

    // As letters fall below two pixels tall, filter across the whole line. Mipmaps of the
    // alphabet alone pick up the neighbouring letters in the atlas instead of the words.
    float bin = clamp((p.x - ${(INK_BINS + 1 - INK_STEP / 2).toFixed(1)}) / ${INK_STEP.toFixed(1)}, 0., ${String(INK_BINS - 1)}.999);
    vec2 levels = texelFetch(caseLines, ivec2(line * ${String(WIDTH)} + int(bin), row), 0).rg;
    float ink = mix(levels.r, levels.g, fract(bin));
    float spread = abs(dx.y) + abs(dy.y) + .001;
    float bottom = min(p.y + .5 * spread, base + (line == 0 ? 3. : 2.));
    float top = max(p.y - .5 * spread, base - (line == 0 ? 19. : 14.));
    float band = ink * max(0., bottom - top) / spread;
    return mix(coverage, band, smoothstep(4., 13., pixel)) * (1. - smoothstep(27., 51., pixel));
  }
  float printed(vec2 p, float code) {
    int line = p.y < 67. ? 0 : p.y < 104. ? 1 : p.y < 145. ? 2 : 3;
    float base = line == 0 ? 48. : line == 1 ? 88. : line == 2 ? 122. : 174.;
    return printedLine(p, int(round(code * ${String(SLOTS)}.)) - 1, line, base);
  }
`;
