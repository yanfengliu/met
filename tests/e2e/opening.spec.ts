/**
 * How the page opens (docs/design/spec.md, First load: Starting up, Loading line). Until the first picture a line says what the page is doing, in the title block's
 * place; the first picture waits only for the programs of what it shows (src/viewer/opening.ts), and the rest comes in after it (src/viewer/arrivals.ts). So the
 * driver here withholds every program linked after the first picture until it is told to go on: the picture before and the picture once everything is there must be
 * one, pixel for pixel, the shadows of what waits included. The museum's time stands still for it, and it has no visitors, who come later than the picture.
 */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import { settle, throttleRate, watchErrors } from './helpers.js';

type Held = Window & { __hold?: boolean };

const COMPLETION_STATUS_KHR = 0x91b1;

/** The drawing buffer, as bytes. */
const picture = async (page: Page): Promise<Buffer> => Buffer.from(await page.evaluate(() => {
  const gl = document.querySelector('canvas')?.getContext('webgl2');
  if (!gl) throw new Error('The page has no WebGL 2 canvas.');
  const { drawingBufferWidth: w, drawingBufferHeight: h } = gl;
  const px = new Uint8Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  let text = '';
  for (let i = 0; i < px.length; i += 32_768) text += String.fromCharCode(...px.subarray(i, i + 32_768));
  return btoa(text);
}), 'base64');

test.describe('the opening', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the first picture lacks nothing: what comes after it changes not one pixel', async ({ page }) => {
    test.setTimeout(90_000 * throttleRate());
    const errors = watchErrors(page);
    await page.addInitScript((completion) => {
      const late = new WeakSet<WebGLProgram>();
      (window as Held).__hold = true;
      const gl = WebGL2RenderingContext.prototype;
      const link: unknown = Reflect.get(gl, 'linkProgram');
      const ask: unknown = Reflect.get(gl, 'getProgramParameter');
      gl.linkProgram = function (this: WebGL2RenderingContext, program: WebGLProgram): void {
        if (performance.getEntriesByName('met:ready').length > 0) late.add(program);
        Reflect.apply(link as () => unknown, this, [program]);
      };
      gl.getProgramParameter = function (this: WebGL2RenderingContext, program: WebGLProgram, what: number): unknown {
        return what === completion && late.has(program) && (window as Held).__hold === true ? false : Reflect.apply(ask as () => unknown, this, [program, what]);
      };
    }, COMPLETION_STATUS_KHR);
    await page.goto('/?life=0');
    await page.waitForFunction(() => (window.__met?.perf.readyMs ?? 0) > 0 && window.__met?.sky.whole === true && window.__met.eye.still, undefined, { timeout: 40_000 * throttleRate() });
    expect(await page.evaluate(() => window.__met?.time.held), 'the museum\'s time').toBe(true);
    await settle(page);
    const first = await picture(page);
    expect(await page.evaluate(() => window.__shotReady === true), 'whether all is there while the driver withholds programs').toBe(false);
    // An early visit must never show a black void and floating objects in place of the temple.
    await page.getByTestId('view-menu-button').click();
    await page.getByTestId('preset-int-dendur-se').click();
    await expect(page.getByTestId('walk-status')).toContainText('Preparing this view');
    expect(await page.evaluate(() => window.__met?.view)).toBe('entrance');
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('walk-status')).toBeHidden();
    await page.evaluate(() => { (window as Held).__hold = false; });
    await page.waitForFunction(() => window.__shotReady === true, undefined, { timeout: 40_000 * throttleRate() });
    await settle(page);
    const last = await picture(page);
    let changed = 0;
    for (let i = 0; i < first.length; i += 4) if (first.readUInt32LE(i) !== last.readUInt32LE(i)) changed += 1;
    expect(first.length).toBe(last.length);
    expect(changed, 'pixels that changed').toBe(0);
    errors.expectClean();
  });
});

test('a line says what the page is doing until the first picture, where the title block then stands', async ({ page }) => {
  const errors = watchErrors(page);
  // Keep the first module in transit while reading the initial HTML. A busy test runner can otherwise find the line,
  // read its words, and miss its role because the first picture has replaced it between the two calls.
  let release: () => void = () => undefined;
  const moduleReady = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/src/main.ts*', async (route) => { await moduleReady; await route.continue(); }, { times: 1 });
  const line = page.locator('#met-loading');
  let place: Awaited<ReturnType<typeof line.boundingBox>>;
  try {
    await page.goto('/?life=0', { waitUntil: 'commit' });
    await expect(line).toBeVisible();
    await expect(line).toHaveText(/The Met Fifth Avenue\s*Building the museum/);
    await expect(line).toHaveAttribute('role', 'status');
    place = await line.boundingBox();
  } finally {
    release();
  }
  await page.waitForFunction(() => window.__met !== undefined);
  await expect(line).toHaveCount(0, { timeout: 40_000 * throttleRate() });
  const block = await page.getByTestId('intro').boundingBox();
  expect([block?.x, block?.y, block?.width], 'the title block\'s left, top and width').toEqual([place?.x, place?.y, place?.width]);
  await expect(page.getByTestId('intro').getByRole('heading', { level: 1 })).toHaveText('The Met Fifth Avenue');
  await expect(page.getByTestId('walk-toggle')).toBeVisible();
  errors.expectClean();
});
