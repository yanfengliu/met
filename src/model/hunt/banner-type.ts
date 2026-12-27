/**
 * What is written on the three banners, drawn once on a sheet the cloth's shader reads (./banner-print.ts).
 * Evidence: Schneider 2019 (front-axis, zoomed) for how each is set: THE over MET in high-contrast capitals 0.62 and 0.6 m tall, nearly touching, 1.3 m wide in
 * the middle of a cloth 7.8 m wide; on one side arch dark capitals high on the picture under two small lines in its corner, on the other light, wide capitals
 * low on it, the last line and the small one by the foot in yellow. The words, the letters' shapes and the setting are this model's own, no museum's logo.
 */
import { CanvasTexture, LinearMipmapLinearFilter, RedFormat } from 'three';

import { PRINTS, SIDE_CLOTH, CENTRE_CLOTH } from './banner-works.js';

/** The sheet, in white on black at 3.9 mm a texel, about one screen pixel from four metres. */
export const TYPE = { perMetre: 256, width: 1792, height: 1200 } as const;

interface Block {
  /** Its place on the sheet, pixels from the top left. */
  readonly at: readonly [number, number];
  /** Its lower left corner on its cloth and its size, metres. */
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
/** The red cloth's words; the south and the north cloth's titles; the lines at the feet of those two. */
export const BLOCKS: readonly [Block, Block, Block, Block, Block] = [
  { at: [1300, 8], x: CENTRE_CLOTH.w / 2 - 0.75, y: 0.17, w: 1.5, h: 1.5 },
  { at: [8, 8], x: 0.4, y: SIDE_CLOTH.h - 2.45, w: 5, h: 2 },
  { at: [8, 536], x: SIDE_CLOTH.w / 2 - 2.75, y: 1.2, w: 5.5, h: 2.1 },
  { at: [8, 1096], x: 0.5, y: 0.36, w: 2.9, h: 0.36 },
  { at: [800, 1096], x: 0.6, y: 0.36, w: 2.9, h: 0.36 },
];

/** Capitals with thin flat serifs, heavy stems and hairlines, one unit tall from the line up: how wide each is, and its outline. */
const HEAVY: Readonly<Record<string, readonly [width: number, outline: string]>> = {
  T: [0.66, 'M0 1L.66 1L.66 .74L.635 .74Q.6 .93 .47 .955L.41 .955L.41 .07Q.41 .035 .5 .03L.5 0L.16 0L.16 .03Q.25 .035 .25 .07L.25 .955L.19 .955Q.06 .93 .025 .74L0 .74Z'],
  H: [0.74, 'M0 1L.29 1L.29 .97Q.22 .965 .22 .93L.22 .535L.52 .535L.52 .93Q.52 .965 .45 .97L.45 1L.74 1L.74 .97Q.67 .965 .67 .93L.67 .07Q.67 .035 .74 .03L.74 0L.45 0L.45 .03Q.52 .035 .52 .07L.52 .49L.22 .49L.22 .07Q.22 .035 .29 .03L.29 0L0 0L0 .03Q.07 .035 .07 .07L.07 .93Q.07 .965 0 .97Z'],
  E: [0.58, 'M0 1L.54 1L.54 .76L.515 .76Q.48 .93 .35 .955L.22 .955L.22 .535Q.36 .535 .385 .64L.41 .64L.41 .385L.385 .385Q.36 .49 .22 .49L.22 .045L.37 .045Q.51 .07 .555 .26L.58 .26L.55 0L0 0L0 .03Q.07 .035 .07 .07L.07 .93Q.07 .965 0 .97Z'],
  M: [0.88, 'M0 1L.2 1L.455 .3L.665 1L.88 1L.88 .97Q.81 .965 .81 .93L.81 .07Q.81 .035 .88 .03L.88 0L.59 0L.59 .03Q.66 .035 .66 .07L.66 .87L.41 .02L.385 .02L.125 .8L.125 .07Q.125 .035 .2 .03L.2 0L0 0L0 .03Q.09 .035 .09 .07L.09 .93Q.09 .965 0 .97Z'],
};

/** Capitals of one light line, of the old inscriptions' proportions, one unit tall: how wide each is, and the strokes that make it. */
const LIGHT: Readonly<Record<string, readonly [width: number, strokes: string]>> = {
  A: [0.78, 'M0 0L.39 1L.78 0M.14 .34L.64 .34'],
  C: [0.84, 'M.82 .83A.47 .49 0 1 1 .82 .17'],
  E: [0.48, 'M.46 .97L.04 .97L.04 .03L.48 .03M.04 .52L.41 .52'],
  G: [0.88, 'M.82 .83A.47 .49 0 1 1 .84 .15L.84 .43L.6 .43'],
  H: [0.76, 'M.04 0L.04 1M.72 0L.72 1M.04 .52L.72 .52'],
  I: [0.08, 'M.04 0L.04 1'],
  M: [0.92, 'M.02 0L.14 1L.46 .16L.78 1L.9 0'],
  N: [0.8, 'M.04 0L.04 1L.76 0L.76 1'],
  O: [0.98, 'M.02 .5A.47 .49 0 1 0 .96 .5A.47 .49 0 1 0 .02 .5'],
  P: [0.56, 'M.04 0L.04 .97L.28 .97Q.54 .97 .54 .72Q.54 .46 .28 .46L.04 .46'],
  R: [0.62, 'M.04 0L.04 .97L.28 .97Q.54 .97 .54 .73Q.54 .49 .28 .49L.04 .49M.26 .49L.62 0'],
  T: [0.66, 'M0 .97L.66 .97M.33 .97L.33 0'],
  U: [0.72, 'M.04 1L.04 .36Q.04 .02 .36 .02Q.68 .02 .68 .36L.68 1'],
  W: [1.18, 'M0 1L.31 0L.59 .95L.87 0L1.18 1'],
  Y: [0.72, 'M0 1L.36 .46L.72 1M.36 .46L.36 0'],
};
const SPACE = 0.36;

/** Sets a line of drawn capitals `size` pixels tall with its left end or its middle at x, its foot at y; `gap` between letters and `line` the stroke, in units of the size. */
function set(pen: CanvasRenderingContext2D, words: string, face: typeof LIGHT, x: number, y: number, size: number, gap: number, line?: number): void {
  const glyphs = Array.from(words.toUpperCase(), (c) => face[c]);
  const wide = glyphs.reduce((sum, g, i) => sum + (g?.[0] ?? SPACE) + (i > 0 ? gap : 0), 0);
  let at = x - (wide * size) / 2;
  for (const glyph of glyphs) {
    if (glyph !== undefined) {
      // The page's Y runs down and the letters' up.
      pen.setTransform(size, 0, 0, -size, at, y);
      const path = new Path2D(glyph[1]);
      if (line === undefined) pen.fill(path);
      else {
        pen.lineWidth = line;
        pen.stroke(path);
      }
    }
    at += ((glyph?.[0] ?? SPACE) + gap) * size;
  }
  pen.setTransform(1, 0, 0, 1, 0, 0);
}

export function typeTexture(): CanvasTexture {
  const sheet = document.createElement('canvas');
  sheet.width = TYPE.width;
  sheet.height = TYPE.height;
  const pen = sheet.getContext('2d', { willReadFrequently: true });
  if (!pen) throw new Error('No 2D canvas to letter the banners on.');
  pen.fillStyle = 'black';
  pen.fillRect(0, 0, sheet.width, sheet.height);
  pen.fillStyle = 'white';
  pen.strokeStyle = 'white';
  pen.miterLimit = 3;
  const m = TYPE.perMetre;
  /** A point of a block, metres from its top left, on the sheet. */
  const spot = (block: Block, x: number, down: number): [number, number] => [block.at[0] + x * m, block.at[1] + down * m];
  const [red, southTitle, northTitle, southFoot, northFoot] = BLOCKS;
  // Two lines of three capitals, set to one width. The head of the upper is 0.25 m under the cloth's.
  set(pen, 'THE', HEAVY, ...spot(red, 0.75, 0.72), 0.625 * m, 0.02);
  set(pen, 'MET', HEAVY, ...spot(red, 0.75, 1.42), 0.59 * m, 0.02);
  // South: small upright type in the corner, and the title in two lines of plain capitals to one width.
  const plain = (weight: string, size: number): string => `${weight} ${String(size * m)}px "Helvetica Neue", Arial, sans-serif`;
  pen.font = plain('600', 0.27);
  ['The Metropolitan', 'Museum of Art'].forEach((line, i) => { pen.fillText(line, ...spot(southTitle, 0.1, 0.24 + 0.27 * i)); });
  const [first, second] = PRINTS[0].title;
  for (const [line, size, down] of [[first, 0.62, 1.25], [second, 0.446, 1.72]] as const) {
    pen.font = plain('500', size);
    pen.fillText(line.toUpperCase(), ...spot(southTitle, 0.08, down));
  }
  PRINTS[1].title.forEach((line, i) => { set(pen, line, LIGHT, ...spot(northTitle, 2.75, 0.62 + 0.67 * i), 0.5 * m, 0.17, 0.085); });
  pen.font = plain('600', 0.27);
  for (const [block, { maker }] of [[southFoot, PRINTS[0]], [northFoot, PRINTS[1]]] as const) pen.fillText(maker, ...spot(block, 0.02, 0.26));
  const type = new CanvasTexture(sheet);
  type.format = RedFormat;
  type.flipY = false;
  type.minFilter = LinearMipmapLinearFilter;
  type.anisotropy = 8;
  return type;
}
