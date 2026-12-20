/**
 * The Arms and Armor Court's relative tones, read in its render from fixed cameras (work unit 35: the court-colour pass set them from the court's
 * photographs, the steel room pass re-pinned them when the steel came to mirror the court as the page draws it, at its own reflectance, and the
 * parade's pass when the court's overhead it mirrors, its skylight and lamps, became the page's own too; the photographs' readings and the
 * render's, before and after, are in docs/work/35_artifacts-and-exhibits/plan.md). Each value is the parade's pass's reading in this browser,
 * held within 15%: the placed armours' steel against the court's wall; the horses' coat and 35739's olive reins
 * against it, in light, warmth (R/B) and green (G/B); 35739's haute-piece against its breastplate; and the back rank's placeholder steel against
 * the wall, which mirrors the placed armours' court and so reads within their plates' tones in the same frame, where before the court-colour pass
 * it read a tenth of them, near black. Two read further from their photographs under the page's overhead than under the photographs' own,
 * 35739's breastplate and its haute-piece over it: the real court's bright clerestory windows and lamps, which the page does not draw, light
 * them there. 35739's far form is held within a tenth of its mid form's tone across the hand-over, 12 m off, where the
 * far form read 14% and 32% lighter before the court-colour pass. And 22973's breastplate seen from above at close range, against the wall, where
 * the plates mirror the floor before them, which no camera at the floor's height reads, its plates there mirroring the walls: it read near black
 * when the court the steel mirrors had a floor far darker than the page draws (docs/learning/defect-register.md).
 * Every box lies wholly inside its part in a render of the same camera that drew each role in a flat colour of its own; a box's reading is its
 * mean linear colour, read from the drawing buffer.
 */
import { expect, test, type Page } from '@playwright/test';

import { open, watchErrors } from './helpers.js';

/** A box in CSS pixels from the canvas's top left: left, top, right, bottom. */
type Box = readonly [number, number, number, number];

interface Tone {
  /** Linear luminance. */
  readonly y: number;
  /** Linear red over blue, and green over blue. */
  readonly rb: number;
  readonly gb: number;
}

/** Each box's mean linear colour in the frame drawn last (the renderer keeps its drawing buffer). */
async function read(page: Page, boxes: Readonly<Record<string, Box>>): Promise<(name: string) => Tone> {
  const got = await page.evaluate((all) => {
    const canvas = document.querySelector('canvas');
    const gl = canvas?.getContext('webgl2');
    if (!canvas || !gl) throw new Error('The page has no WebGL2 canvas.');
    const [w, h] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
    const k = w / canvas.clientWidth;
    const px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const linear = (v: number): number => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
    const out: Record<string, { y: number; rb: number; gb: number }> = {};
    for (const [name, [x0, y0, x1, y1]] of Object.entries(all)) {
      const sum = [0, 0, 0];
      let n = 0;
      for (let y = Math.round(y0 * k); y < Math.round(y1 * k); y++) {
        for (let x = Math.round(x0 * k); x < Math.round(x1 * k); x++) {
          const i = ((h - 1 - y) * w + x) * 4;
          for (let c = 0; c < 3; c++) sum[c] = (sum[c] ?? 0) + linear(px[i + c] ?? 0);
          n++;
        }
      }
      const [r = 0, g = 0, b = 0] = sum.map((s) => s / n);
      out[name] = { y: 0.2126 * r + 0.7152 * g + 0.0722 * b, rb: r / b, gb: g / b };
    }
    return out;
  }, boxes);
  return (name) => {
    const tone = got[name];
    if (tone === undefined) throw new Error(`No box "${name}" was read.`);
    return tone;
  };
}

/** Holds `got` within `share` of `want`, softly, so that one run names every tone that moved; and prints it, so that a run records its readings. */
function near(got: number, want: number, share: number, what: string): void {
  console.log(`${what}: ${got.toFixed(3)}, held at ${String(want)} within ${String(share * 100)}%`);
  expect.soft(Math.abs(got / want - 1), `${what}: ${got.toFixed(3)}, held at ${String(want)} within ${String(share * 100)}%`).toBeLessThanOrEqual(share);
}

test('the court’s steel, coat, olive reins, haute-piece and back rank keep the tones its photographs set, against its wall', async ({ page }) => {
  const errors = watchErrors(page);
  // As DP272451, 35739 close from its right front, 3:4: three armours drawn by the detail layer, two of them in their mid forms.
  await page.setViewportSize({ width: 900, height: 1200 });
  const close = await open(page, 'shot=1&noui=1&cam=68.6,5.66,-83.6,70.3,5.96,-80.4');
  expect([close.detail.drawn, close.detail.mid], 'the armours drawn by the detail layer, and those in their mid forms').toEqual([3, 2]);
  const c = await read(page, {
    wall: [550, 150, 800, 280],
    breast: [323, 445, 347, 465],
    peytralLeft: [365, 715, 405, 745],
    peytralRight: [530, 747, 570, 777],
    haute: [319, 374, 331, 382],
    coat: [347, 950, 371, 990],
    rein: [564, 529, 588, 541],
  });
  const wall = c('wall');
  for (const [part, want] of [['breast', 0.332], ['peytralLeft', 0.495], ['peytralRight', 0.334]] as const) near(c(part).y / wall.y, want, 0.15, `35739’s ${part} against the wall`);
  near(c('haute').y / c('breast').y, 0.573, 0.15, 'the haute-piece’s face against the breastplate');
  for (const [part, light, warmth, green] of [['coat', 0.064, 2.356, 1.349], ['rein', 0.067, 2.276, 1.657]] as const) {
    near(c(part).y / wall.y, light, 0.15, `the ${part}’s light against the wall`);
    near(c(part).rb / wall.rb, warmth, 0.15, `the ${part}’s warmth against the wall`);
    near(c(part).gb / wall.gb, green, 0.15, `the ${part}’s green against the wall`);
  }
  // As gallery 371 _02, the front pair from the south at floor level, with the back rank's placeholder figures behind them: each back rider's
  // torso within the placed armours' plates, their peytrals and breastplates, in the same frame (src/model/mmw/materials.ts `backRankSteel`).
  // The detail layer draws one of the pair there, in its mid form; the other stands in its far form, in the timeline. The back rank's bounds come
  // from the pair's plates, which move with the form that draws them.
  await page.setViewportSize({ width: 1500, height: 1000 });
  const south = await open(page, 'shot=1&noui=1&cam=57.9,5.66,-82,67.454,7.015,-79.375');
  expect([south.detail.drawn, south.detail.mid], 'the armours drawn by the detail layer, and those in their mid forms').toEqual([1, 1]);
  const a = await read(page, {
    wall: [1100, 350, 1300, 480],
    peytral35739: [570, 654, 594, 666],
    peytral22874: [728, 649, 752, 661],
    breast35739: [589, 594, 601, 606],
    breast22874: [718, 594, 728, 606],
    backLeft: [524, 565, 534, 601],
    backRight: [649, 568, 659, 604],
  });
  const tone = (part: string): number => a(part).y / a('wall').y;
  const plates = ['peytral35739', 'peytral22874', 'breast35739', 'breast22874'].map(tone);
  const [low, high] = [Math.min(...plates), Math.max(...plates)];
  for (const [part, want] of [['backLeft', 0.414], ['backRight', 0.475]] as const) {
    near(tone(part), want, 0.15, `the back rank’s ${part} against the wall`);
    expect.soft(tone(part), `the back rank’s ${part}, ${tone(part).toFixed(3)}, at least the placed armours’ darkest plate, ${low.toFixed(3)}`).toBeGreaterThanOrEqual(low);
    expect.soft(tone(part), `the back rank’s ${part}, ${tone(part).toFixed(3)}, at most the placed armours’ lightest plate, ${high.toFixed(3)}`).toBeLessThanOrEqual(high);
  }
  errors.expectClean();
});

test('35739’s far form keeps its mid form’s tone where one gives way to the other, 12 m off, before it and behind', async ({ page }) => {
  const errors = watchErrors(page);
  // Cameras at eye height 11.6 m and 12.4 m from its far form's box, as the near set measures, either side of the hand-over at 12 m, all on the box's
  // middle: the peytral from before it, the crupper from behind.
  const pair = async (mid: string, far: string, midBox: Box, farBox: Box, drawn: readonly number[]): Promise<number> => {
    const target = '70.696,5.61,-80.368';
    const m = await open(page, `shot=1&noui=1&cam=${mid},${target}`);
    const midTone = (await read(page, { part: midBox }))('part').y;
    const f = await open(page, `shot=1&noui=1&cam=${far},${target}`);
    const farTone = (await read(page, { part: farBox }))('part').y;
    const counts = [m.detail.drawn, m.detail.mid, f.detail.drawn, f.detail.mid];
    expect(counts, 'the armours the detail layer draws from either camera, and those in their mid forms: 35739 mid, then far').toEqual(drawn);
    return farTone / midTone;
  };
  near(await pair('58.54,5.71,-84.765', '57.787,5.71,-85.037', [640, 347, 665, 372], [640, 348, 664, 371], [1, 1, 0, 0]), 1.002, 0.1, 'the peytral, far over mid');
  near(await pair('82.852,5.71,-84.765', '83.604,5.71,-85.037', [617, 339, 643, 366], [618, 340, 643, 366], [3, 3, 1, 1]), 1.004, 0.1, 'the crupper, far over mid');
  errors.expectClean();
});

test('22973’s steel seen from above at close range keeps its tone against the wall, where its plates mirror the floor', async ({ page }) => {
  const errors = watchErrors(page);
  // The gallery's near1 view as an orbit camera: the walker's eye 1.2 m before 22973, looking 38 degrees down at it. From above the breastplate
  // mirrors the floor before it, where the cameras above, at the floor's height, see plates that mirror the walls. Its box lies on the breastplate's
  // etched bands and the plain strips between them, all of it steel in the render that drew the steel in a flat colour.
  await page.setViewportSize({ width: 1600, height: 900 });
  const above = await open(page, 'shot=1&noui=1&cam=79.4,6.03,-81.4,79.4,5.1,-82.6');
  expect([above.detail.drawn, above.detail.mid], 'the armours drawn by the detail layer, and those in their mid forms: 22973 in detail').toEqual([3, 2]);
  const t = await read(page, { wall: [40, 20, 300, 140], breast: [720, 260, 880, 420] });
  near(t('breast').y / t('wall').y, 0.155, 0.15, '22973’s breastplate from above against the wall');
  errors.expectClean();
});
