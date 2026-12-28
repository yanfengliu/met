/**
 * The type of the vitrines' labels as texels: an alphabet of every letter the labels need, drawn once, and the lines set in it. A worker sets it while the page
 * starts (src/viewer/help.ts). No three.js here.
 */
export const WIDTH = 512;
export const SIZE = 64;
export const COLS = 16;
export const ROWS = 32;
export const TITLE = .68;
export const BODY = .51;
/** Lines on a label: title, date, medium and accession number. */
export const LINES = 4;
/** Texels of the alphabet, a byte of coverage each, ahead of the set lines, two bytes a texel. */
export const ALPHABET = COLS * SIZE * ROWS * SIZE;
/** At a distance, use the average ink in strips across each line. Keep one empty texel before the first letter. */
export const INK_BINS = 24;
export const INK_STEP = 20;
const MARGIN = INK_BINS + 1;
interface Glyph { id: number; width: number }

/** The alphabet, then the lines of `labels`, four to a label. */
export function setType(labels: readonly (readonly string[])[]): Uint8Array {
  const width = COLS * SIZE, height = ROWS * SIZE;
  const canvas = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width, height }) : new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D | null;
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
  const set = new Uint8Array(ALPHABET + labels.length * LINES * WIDTH * 2);
  const run = set.subarray(ALPHABET);
  labels.forEach((lines, row) => {
    lines.forEach((text, l) => {
      const title = l === 0;
      // Keep accents with their letters, including stacked marks in Yoruba names.
      const glyphs = Array.from(text.matchAll(/\P{M}\p{M}*/gu), ([c]) => letter(c, title));
      const ellipsis = letter('…', title);
      const limit = WIDTH - MARGIN;
      let x = MARGIN;
      for (let j = 0; j < glyphs.length; j++) {
        const current = glyphs[j];
        if (!current) break;
        const clipped = j + 1 < glyphs.length && x + current.width + ellipsis.width > limit;
        const g = clipped ? ellipsis : current;
        const next = x + g.width;
        for (let k = Math.round(x); k < Math.min(WIDTH, Math.round(next)); k++) {
          const i = ((row * LINES + l) * WIDTH + k) * 2;
          run[i] = g.id & 255;
          run[i + 1] = ((g.id >> 8) * 128) + k - Math.round(x);
        }
        x = next;
        if (clipped) break;
      }
    });
  });
  const ink = ctx.getImageData(0, 0, width, height).data;
  for (let i = 0; i < ALPHABET; i++) set[i] = ink[4 * i + 3] ?? 0;
  setInk(set, type.size);
  return set;
}

/**
 * Keep the density of ink in strips across each line. The atlas holds letters in arbitrary order, so taking
 * a smaller mip of a letter would pick up its neighbours there, even on a line with only a word or two.
 */
export function setInk(set: Uint8Array, lastGlyph: number): void {
  const width = COLS * SIZE, run = set.subarray(ALPHABET);
  // Sum the ink in each column of each letter, then follow the same positions and offsets as the shader.
  const columns = new Uint16Array((lastGlyph + 1) * SIZE);
  for (let id = 1; id <= lastGlyph; id++) {
    const start = Math.floor(id / COLS) * SIZE * width + id % COLS * SIZE;
    for (let x = 0; x < SIZE; x++) {
      let amount = 0;
      for (let y = 0; y < SIZE; y++) amount += set[start + y * width + x] ?? 0;
      columns[id * SIZE + x] = amount;
    }
  }
  for (let line = 0; line < run.length / (2 * WIDTH); line++) {
    const start = line * WIDTH * 2, title = line % LINES === 0;
    const scale = title ? TITLE : BODY;
    let previous = 0;
    for (let bin = 0; bin < INK_BINS; bin++) {
      let amount = 0;
      for (let k = 0; k < INK_STEP; k++) {
        const i = start + (MARGIN + bin * INK_STEP + k) * 2;
        const hi = run[i + 1] ?? 0, id = (run[i] ?? 0) + ((hi & 128) << 1);
        if (id === 0) continue;
        const x = Math.min(62, 7 + Math.floor(((hi & 127) + .5) / scale));
        amount += columns[id * SIZE + x] ?? 0;
      }
      // One fetch interpolates the previous strip and this one. Heights match the shader's bands.
      run[start + bin * 2] = previous;
      previous = Math.min(255, Math.round(amount * scale / (INK_STEP * (title ? 22 : 16))));
      run[start + bin * 2 + 1] = previous;
    }
  }
}
