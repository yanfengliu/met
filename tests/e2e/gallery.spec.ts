/** Visit a painting and the Boscoreale bedroom from the public controls and a link. A blank or uniformly
 * tinted painting can still be picked. Check detail within the canvas, well inside its gilt frame. */
import { expect, test } from '@playwright/test';

import { facts, noPointerLock, open, openMenu, watchErrors } from './helpers.js';

test('a gallery chosen from a cut floor shows its painting, card and walk from the same eye', async ({ page }) => {
  const errors = watchErrors(page);
  await noPointerLock(page);
  await open(page, 'floor=main');
  await openMenu(page, 'view-menu');
  const picker = page.getByTestId('gallery-picker');
  expect(await picker.locator('option').count()).toBeGreaterThan(350);
  await picker.selectOption('gallery-822');
  await expect(page.getByTestId('view-menu')).toBeHidden();
  const view = await facts(page);
  expect(view.view).toBe('gallery-822');
  expect(view.floor.id).toBe('all');
  expect(view.cut.enabled).toBe(false);
  const canvas = page.locator('canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('No canvas');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByTestId('art-title')).toHaveText('Wheat Field with Cypresses');
  await expect(page.getByTestId('art-gallery')).toHaveText('Gallery 822');
  await expect(page.getByTestId('art-link')).toHaveAttribute('href', 'https://www.metmuseum.org/art/collection/search/436535');
  const colours = await canvas.evaluate((c: HTMLCanvasElement) => {
    const probe = document.createElement('canvas');
    probe.width = probe.height = 64;
    const ctx = probe.getContext('2d');
    if (!ctx) throw new Error('No colour probe');
    const size = c.height * 0.14;
    ctx.drawImage(c, (c.width - size) / 2, (c.height - size) / 2, size, size, 0, 0, 64, 64);
    const bytes = ctx.getImageData(0, 0, 64, 64).data;
    return new Set(new Uint32Array(bytes.buffer)).size;
  });
  expect(colours).toBeGreaterThan(200);
  await page.keyboard.press('f');
  await expect.poll(async () => (await facts(page)).walk.spawn).toBe('gallery-822');
  await expect.poll(async () => (await facts(page)).label?.id).toBe('436535');
  const walk = (await facts(page)).walk;
  expect(walk.onGround).toBe(true);
  expect(walk.eye).toEqual(view.camera.position.map((p) => expect.closeTo(p, 3)));
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await facts(page)).walk.mode).toBe('orbit');
  errors.expectClean();
});

test('a direct gallery link can begin a walk in the Boscoreale room', async ({ page }) => {
  const errors = watchErrors(page);
  const entry = await open(page, 'view=gallery-165&walk=1&shot=1');
  expect(entry.walk.spawn).toBe('gallery-165');
  expect(entry.warnings).toEqual([]);
  await expect(page.getByTestId('art-gallery')).toHaveText('Gallery 165');
  await expect(page.getByTestId('art-title')).toContainText('Boscoreale');
  errors.expectClean();
});

test('an isolated chapter omits the displays whose floors and walls it lacks', async ({ page }) => {
  const errors = watchErrors(page);
  const view = await open(page, 'solo=koch-plaza-2014&shot=1');
  expect(view.warnings).toEqual([]);
  expect(view.steps.some((s) => s.chapter === 'koch-plaza-2014')).toBe(true);
  expect(view.steps.map((s) => s.id)).not.toContain('galleries-objects-on-view');
  await expect(page.getByTestId('gallery-picker')).toHaveCount(0);
  errors.expectClean();
});
