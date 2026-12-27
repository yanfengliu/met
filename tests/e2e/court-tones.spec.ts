/**
 * Compare the steel, coat, olive reins and raised shoulder guard with the wall or breastplate in fixed views.
 * The photographs and earlier readings are in docs/work/35_artifacts-and-exhibits/plan.md. Work unit 36 records
 * the comparison after the full light bake. The guard stays too bright relative to the breastplate in our light.
 * Hold the baked readings within 15% and the two handovers within 10% of the same tone at 12 m.
 * Also check 22973 looking down. A nearly black floor reflection once hid the etched bands from that direction.
 * Each box averages the linear colour in the drawing buffer. The coat has two readings after a flat-colour check.
 * Its old box now includes a strip of floor. Keep it to catch movement and also read the leg alone 10 pixels left.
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

test('the court’s steel, coat, olive reins and haute-piece keep the tones its photographs set, against its wall', async ({ page }) => {
  const errors = watchErrors(page);
  // As DP272451, 35739 close from its right front, 3:4: three armours drawn by the detail layer, two of them in their mid forms.
  await page.setViewportSize({ width: 900, height: 1200 });
  const close = await open(page, 'shot=1&noui=1&cam=69.8,5.66,-83.37,71.5,5.96,-80.17');
  expect([close.featured.drawn, close.featured.mid], 'the armours drawn by the detail layer, and those in their mid forms').toEqual([3, 2]);
  const c = await read(page, {
    wall: [640, 60, 880, 240],
    breast: [323, 445, 347, 465],
    peytralLeft: [365, 715, 405, 745],
    peytralRight: [530, 747, 570, 777],
    haute: [319, 374, 331, 382],
    edge: [347, 950, 371, 990],
    coat: [337, 950, 361, 990],
    rein: [564, 529, 588, 541],
  });
  const wall = c('wall');
  for (const [part, want] of [['breast', 0.332], ['peytralLeft', 0.466], ['peytralRight', 0.236]] as const) near(c(part).y / wall.y, want, 0.15, `35739’s ${part} against the wall`);
  near(c('haute').y / c('breast').y, 0.573, 0.15, 'the haute-piece’s face against the breastplate');
  for (const [part, light, warmth, green] of [
    ['edge', 0.086, 1.645, 1.168],
    // DP272451 for light and reins. For the bay, the geometric mean of the colour ratios in the
    // two photographs (red 1.53 and 3.24, green 1.08 and 1.64). The old edge includes the floor.
    ['coat', 0.056, 2.23, 1.33],
    ['rein', 0.076, 1.9, 1.46],
  ] as const) {
    near(c(part).y / wall.y, light, 0.15, `the ${part}’s light against the wall`);
    near(c(part).rb / wall.rb, warmth, 0.15, `the ${part}’s warmth against the wall`);
    near(c(part).gb / wall.gb, green, 0.15, `the ${part}’s green against the wall`);
  }
  errors.expectClean();
});

// Eye height 11.6 and 12.4 m from the box, on opposite sides of the switch at 12 m. Each pair gets its own
// page and deadline. Keep the two loads in a pair together to check the same approach to the same horse.
for (const [part, mid, far, midBox, farBox, drawn] of [
  ['peytral', '59.74,5.71,-84.535', '58.987,5.71,-84.807', [640, 347, 665, 372], [640, 348, 664, 371], [1, 1, 0, 0]],
  ['crupper', '84.559,5.71,-82.599', '85.344,5.71,-82.752', [632, 340, 650, 364], [632, 341, 649, 364], [3, 3, 2, 2]],
] as const) {
  test(`35739’s ${part} keeps its tone where the mid form gives way to the far form at 12 m`, async ({ page }) => {
    const errors = watchErrors(page);
    const target = '71.896,5.61,-80.138';
    const m = await open(page, `shot=1&noui=1&cam=${mid},${target}`);
    const midTone = (await read(page, { part: midBox }))('part').y;
    const f = await open(page, `shot=1&noui=1&cam=${far},${target}`);
    const farTone = (await read(page, { part: farBox }))('part').y;
    const counts = [m.featured.drawn, m.featured.mid, f.featured.drawn, f.featured.mid];
    expect(counts, 'the armours the detail layer draws from either camera, and those in their mid forms: 35739 mid, then far').toEqual(drawn);
    near(farTone / midTone, 1, 0.1, `the ${part}, far over mid`);
    errors.expectClean();
  });
}

test('22973’s steel seen from above at close range keeps its tone against the wall, where its plates mirror the floor', async ({ page }) => {
  const errors = watchErrors(page);
  // The gallery's near1 view as an orbit camera: the walker's eye 1.2 m before 22973, looking 38 degrees down at it. From above the breastplate
  // mirrors the floor before it, where the cameras above, at the floor's height, see plates that mirror the walls. Its box lies on the breastplate's
  // etched bands and the plain strips between them, all of it steel in the render that drew the steel in a flat colour.
  await page.setViewportSize({ width: 1600, height: 900 });
  const above = await open(page, 'shot=1&noui=1&cam=79.4,6.03,-81.4,79.4,5.1,-82.6');
  expect([above.featured.drawn, above.featured.mid], 'the armours drawn by the detail layer, and those in their mid forms: 22973 in detail').toEqual([3, 2]);
  const t = await read(page, { wall: [40, 20, 300, 140], breast: [720, 260, 880, 420] });
  near(t('breast').y / t('wall').y, 0.112, 0.15, '22973’s breastplate from above against the wall');
  errors.expectClean();
});
