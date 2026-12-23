/**
 * The type on the galleries' labels as texels: an alphabet of the letters they use, drawn once, and every line of every card set in it. The page's helpers can set
 * it while the model is built (src/model/prepared.ts), so nothing here imports three.js. gallery-type.ts draws the cards.
 */
export type Face = 'title' | 'text';

/** What a card says, one paragraph after another, an empty one for a blank line; and how many lines it has room for. */
export interface CardText {
  readonly lines: number;
  readonly says: readonly (readonly [face: Face, text: string])[];
}

/** A card's width, metres, and the steps along it. */
export const CARD_WIDTH = 0.22;
export const STEPS = 512;
/** In steps: the margin round the text, and the sizes of the type (9 mm and 7 mm). */
export const MARGIN = 26;
export const SIZE: Readonly<Record<Face, number>> = { title: 21, text: 16.3 };
/** The alphabet's cells, the letters' size in them, and where in its cell a letter stands. */
export const CELL = 64;
export const COLUMNS = 16;
export const EM = 44;
export const PAD = 6;
export const BASELINE = 46;
const FONT: Readonly<Record<Face, string>> = { title: `bold ${String(EM)}px Georgia, "Times New Roman", serif`, text: `${String(EM)}px Arial, Helvetica, sans-serif` };

interface Line {
  readonly face: Face;
  readonly text: string;
}

/** A letter's advance in ems, near enough to break lines by (the drawn widths are measured, and a line too long for its card is drawn closer). */
const ADVANCE = new Map<string, number>([...Array.from("iljftrI.,;:'’‘!|()[] -", (c) => [c, 0.33] as const), ...Array.from('mwMW—', (c) => [c, 0.9] as const), ...Array.from('ABCDEFGHJKLNOPQRSTUVXYZ', (c) => [c, 0.7] as const)]);

/** Breaks a text into the lines of a card. */
function wrap(text: string, face: Face): Line[] {
  const room = (STEPS - 2 * MARGIN) / SIZE[face];
  const lines: Line[] = [];
  let line = '';
  let used = 0;
  for (const word of text.normalize().split(/\s+/u)) {
    if (word === '') continue;
    let width = 0;
    for (const letter of word) width += ADVANCE.get(letter) ?? 0.55;
    if (line !== '' && used + 0.33 + width > room) {
      lines.push({ face, text: line });
      line = '';
      used = 0;
    }
    used += width + (line === '' ? 0 : 0.33);
    line = line === '' ? word : `${line} ${word}`;
  }
  if (line !== '') lines.push({ face, text: line });
  return lines;
}

const BLANK: Line = { face: 'text', text: '' };
/** The lines a card needs for what it says. */
export const linesIn = (says: CardText['says']): Line[] => says.flatMap(([face, text]) => (text === '' ? [BLANK] : wrap(text, face)));
/** A card's lines: as many as it has room for, blank ones after the last. */
export function linesOf({ lines: room, says }: CardText): Line[] {
  const lines = linesIn(says);
  return [...lines.slice(0, room), ...Array.from({ length: Math.max(0, room - lines.length) }, () => BLANK)];
}

/** A line's letters, each with the accents over it. */
const lettersOf = (text: string): readonly string[] => (/^[ -~]*$/u.test(text) ? text.split('') : (text.match(/\P{M}\p{M}*/gu) ?? []));

/** The letters each face needs, in the order they come. A cell's number says which face it is of: odd ones are the titles', even ones the texts', and 0 is blank. */
export function alphabetOf(lines: readonly Line[]): Readonly<Record<Face, readonly string[]>> {
  const letters = { title: new Set<string>(), text: new Set<string>() };
  for (const { face, text } of lines) for (const letter of lettersOf(text)) letters[face].add(letter);
  return { title: [...letters.title], text: [...letters.text] };
}
export const MOST = { title: 128, text: 127 } as const;
const cellOf = (face: Face, k: number): number => (face === 'title' ? 2 * k + 1 : 2 * k + 2);

/** Texels of the alphabet, a byte of coverage each, ahead of the set lines. */
export const ALPHABET = (COLUMNS * CELL) ** 2;
/** Lines side by side in a row of the texture that holds them, two bytes a step: the letter's cell, and how many steps into the letter this one is, from 1. */
export const ABREAST = 4;

/** The alphabet, then the lines of every card. */
export function setCards(cards: readonly CardText[]): Uint8Array {
  const lines = cards.flatMap(linesOf);
  const letters = alphabetOf(lines);
  const [width, height] = [COLUMNS * CELL, COLUMNS * CELL];
  const canvas = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width, height }) : new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D | null;
  if (ctx === null) throw new Error('No 2D canvas for the galleries’ labels.');
  ctx.fillStyle = '#fff';
  const cells = { title: new Map<string, { readonly id: number; readonly width: number }>(), text: new Map<string, { readonly id: number; readonly width: number }>() };
  // One face after the other: a change of font takes longer than a letter.
  for (const face of ['title', 'text'] as const) {
    if (letters[face].length > MOST[face]) throw new Error(`The galleries’ labels use ${String(letters[face].length)} letters of the ${face}'s face.`);
    ctx.font = FONT[face];
    letters[face].forEach((letter, k) => {
      const id = cellOf(face, k);
      ctx.fillText(letter, (id % COLUMNS) * CELL + PAD, Math.floor(id / COLUMNS) * CELL + BASELINE, CELL - 2 * PAD);
      cells[face].set(letter, { id, width: Math.min(CELL - 2 * PAD, ctx.measureText(letter).width) });
    });
  }
  const set = new Uint8Array(ALPHABET + ABREAST * STEPS * Math.max(1, Math.ceil(lines.length / ABREAST)) * 2);
  const ink = ctx.getImageData(0, 0, width, height).data;
  for (let i = 0; i < ALPHABET; i += 1) set[i] = ink[4 * i + 3] ?? 0;
  const run = set.subarray(ALPHABET);
  lines.forEach(({ face, text }, row) => {
    const line = lettersOf(text).map((letter) => cells[face].get(letter) ?? { id: 0, width: 0 });
    const scale = SIZE[face] / EM;
    const long = line.reduce((sum, cell) => sum + cell.width, 0) * scale;
    const squeeze = Math.min(1, (STEPS - 2 * MARGIN) / Math.max(1, long));
    let x = MARGIN;
    for (const cell of line) {
      const next = x + cell.width * scale * squeeze;
      const from = Math.round(x);
      for (let k = from; k < Math.min(STEPS, Math.round(next)); k += 1) {
        const i = (row * STEPS + k) * 2;
        run[i] = cell.id;
        run[i + 1] = k - from + 1;
      }
      x = next;
    }
  });
  return set;
}
