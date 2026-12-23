/** Plain capitals drawn with flat strokes, for the court's lettering: each glyph in a box 1 high, as strokes, with its width. */
import type { P2, Pen } from './armor-mesh.js';
import { section } from './armor-mesh.js';
import { arc, strip } from './armor-strip.js';
import type { Skin } from './armor-strip.js';

interface Glyph {
  readonly width: number;
  readonly strokes: readonly (readonly P2[])[];
}
const bowl = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, n: number): P2[] =>
  arc(0, 0, 1, from * Math.PI, to * Math.PI, n).map(([x, y]): P2 => [cx + rx * x, cy + ry * y]);

const GLYPHS: Readonly<Record<string, Glyph>> = {
  A: { width: 0.78, strokes: [[[0.02, 0], [0.39, 1], [0.76, 0]], [[0.16, 0.34], [0.62, 0.34]]] },
  R: { width: 0.62, strokes: [[[0.06, 0], [0.06, 0.95], [0.32, 0.95], ...bowl(0.32, 0.72, 0.24, 0.23, 0.4, -0.5, 6), [0.06, 0.49]], [[0.28, 0.49], [0.6, 0]]] },
  M: { width: 0.92, strokes: [[[0.06, 0], [0.12, 1], [0.46, 0.12], [0.8, 1], [0.86, 0]]] },
  S: { width: 0.54, strokes: [[...bowl(0.27, 0.73, 0.2, 0.23, 0.15, 1.5, 7), ...bowl(0.27, 0.26, 0.23, 0.23, 0.5, -0.85, 7)]] },
  N: { width: 0.82, strokes: [[[0.06, 0], [0.06, 1], [0.76, 0], [0.76, 1]]] },
  D: { width: 0.78, strokes: [[[0.06, 0.04], [0.06, 0.96], [0.3, 0.96], ...bowl(0.3, 0.5, 0.42, 0.46, 0.42, -0.42, 8), [0.3, 0.04], [0.06, 0.04]]] },
  O: { width: 0.94, strokes: [bowl(0.47, 0.5, 0.42, 0.47, 0, 2, 16)] },
  C: { width: 0.8, strokes: [bowl(0.47, 0.5, 0.42, 0.47, 0.25, 1.75, 11)] },
  U: { width: 0.76, strokes: [[[0.06, 1], [0.06, 0.34], ...bowl(0.38, 0.34, 0.32, 0.31, 1, 2, 7), [0.7, 1]]] },
  T: { width: 0.66, strokes: [[[0.33, 0], [0.33, 0.96]], [[0.02, 0.96], [0.64, 0.96]]] },
};
const GAP = 0.2;
const SPACE = 0.5;

/** Writes `text` centred on (a, b), its foot, in letters `size` high on `skin`, 3 mm off it. */
export function write(pen: Pen, skin: Skin, text: string, a: number, b: number, size: number): void {
  const advance = (c: string): number => (GLYPHS[c]?.width ?? SPACE) + GAP;
  let x = a - (size * (text.split(' ').reduce((sum, word) => sum + Array.from(word, advance).reduce((a, c) => a + c, 0) + SPACE + GAP, 0) - SPACE - 2 * GAP)) / 2;
  const w = 0.055 * size;
  const stroke = section([[w, 0.003], [-w, 0.003]], {}, false);
  for (const c of Array.from(text)) {
    for (const line of GLYPHS[c]?.strokes ?? []) strip(pen, skin, line.map((q): P2 => [x + q[0] * size, b + q[1] * size]), stroke);
    x += size * advance(c);
  }
}
