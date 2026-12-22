/** The moving, reduced-motion and static installations. Read native
 * pixels of the wet stone and reflected sculpture, with no debug display. */
import { expect, test } from '@playwright/test';

import { changedCells, facts, lumaGrid, open, openMenu, press, settle, watchErrors } from './helpers.js';

test.use({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });

const beside = 'cam=65.729,5.036,-113.55,64.934,4.779,-114.10';

test('the static pool has seven jets and no drift while details arrive', async ({ page }) => {
  const errors = watchErrors(page);
  const met = await open(page, 'shot=1&' + beside);
  expect(met.water).toMatchObject({ time: 7.25, jets: 7, visible: true });
  expect(met.water?.drops).toBeGreaterThan(250);
  const initial = await lumaGrid(page, 80, 45);
  await settle(page);
  await settle(page);
  expect((await facts(page)).water).toEqual(met.water);
  expect(changedCells(initial, await lumaGrid(page, 80, 45), .01)).toHaveLength(0);
  errors.expectClean();
});

test('reduced motion holds the water, running changes its image and the section suspends it', async ({ page }) => {
  const errors = watchErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const met = await open(page, beside);
  expect(met.water).toMatchObject({ time: 7.25, jets: 7, visible: true });
  await page.waitForFunction(() => window.__met?.detail.wanted === window.__met?.detail.drawn);
  const still = await lumaGrid(page, 80, 45);
  await settle(page);
  expect((await facts(page)).water).toEqual(met.water);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForFunction(() => (window.__met?.water?.time ?? 0) >= 7.6);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await settle(page);
  const stopped = await facts(page);
  const moving = await lumaGrid(page, 80, 45);
  const changes = changedCells(still, moving, 2).length;
  console.log('Pool cells changed by more than two levels', changes);
  expect(changes).toBeGreaterThan(90);
  await settle(page);
  expect((await facts(page)).water).toEqual(stopped.water);
  expect(changedCells(moving, await lumaGrid(page, 80, 45), .01)).toHaveLength(0);
  await openMenu(page, 'view-menu');
  await press(page, 'cut-toggle');
  await settle(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await settle(page);
  expect((await facts(page)).water).toEqual({ ...stopped.water, visible: false });
  await openMenu(page, 'view-menu');
  await press(page, 'cut-toggle');
  await page.waitForFunction(t => (window.__met?.water?.time ?? 0) > t, stopped.water?.time ?? 7.6);
  expect((await facts(page)).water?.visible).toBe(true);
  errors.expectClean();
});
