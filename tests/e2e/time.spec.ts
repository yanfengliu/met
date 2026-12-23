/**
 * The museum's own time through real keys and the View menu (docs/design/spec.md, Life): held, moved by steps of a sixtieth of a second and started again, beside the
 * Engelhard Court's pool, whose water follows it. The visitor's camera keeps the visitor's time: it moves about a museum that stands still.
 */
import { expect, test } from '@playwright/test';

import { POOL_START } from '../../src/model/roche-north/fountain-flow.js';
import { changedCells, distance, facts, lumaGrid, open, openMenu, press, settle, watchErrors } from './helpers.js';

test.use({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });

const beside = 'cam=65.729,5.036,-113.55,64.934,4.779,-114.10';

test('P holds time, the full stop moves it by a step, R starts it again', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, beside);
  const note = page.getByTestId('time-note');
  await page.waitForFunction(() => (window.__met?.time.step ?? 0) > 30 && window.__met?.detail.wanted === window.__met?.detail.drawn);
  await expect(note).toBeHidden();

  await page.keyboard.press('KeyP');
  await expect(note).toBeVisible();
  await settle(page);
  const held = await facts(page);
  expect(held.time.held).toBe(true);
  const picture = await lumaGrid(page, 80, 45);
  await settle(page);
  expect(await facts(page)).toMatchObject({ time: held.time, water: held.water });
  expect(changedCells(picture, await lumaGrid(page, 80, 45), 0.01)).toHaveLength(0);

  for (let i = 0; i < 30; i += 1) await page.keyboard.press('Period');
  await settle(page);
  const moved = await facts(page);
  expect(moved.time).toEqual({ step: held.time.step + 30, held: true });
  expect((moved.water?.time ?? 0) - (held.water?.time ?? 0)).toBeCloseTo(0.5, 2);
  expect(changedCells(picture, await lumaGrid(page, 80, 45), 1).length).toBeGreaterThan(20);

  await page.keyboard.down('KeyD');
  await page.waitForFunction((x) => Math.abs((window.__met?.camera.position[0] ?? x) - x) > 0.05, moved.camera.position[0]);
  await page.keyboard.up('KeyD');
  await settle(page);
  const aside = await facts(page);
  expect(distance(aside.camera.position, moved.camera.position)).toBeGreaterThan(0.05);
  expect(aside).toMatchObject({ time: moved.time, water: moved.water });

  await page.keyboard.press('KeyR');
  await settle(page);
  const again = await facts(page);
  expect(again.time).toEqual({ step: 0, held: true });
  expect(again.water?.time).toBeCloseTo(POOL_START, 5);

  await page.keyboard.press('KeyP');
  await page.waitForFunction(() => (window.__met?.time.step ?? 0) > 10);
  await expect(note).toBeHidden();
  errors.expectClean();
});

test('the View menu holds time, moves it and starts it again', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, beside);
  await openMenu(page, 'view-menu');
  await press(page, 'time-hold');
  await expect(page.getByTestId('time-hold')).toHaveAttribute('aria-pressed', 'true');
  await settle(page);
  const { step } = (await facts(page)).time;
  await press(page, 'time-step');
  await settle(page);
  expect((await facts(page)).time).toEqual({ step: step + 1, held: true });
  await press(page, 'time-restart');
  await settle(page);
  expect((await facts(page)).time).toEqual({ step: 0, held: true });
  await press(page, 'time-hold');
  await expect(page.getByTestId('time-hold')).toHaveAttribute('aria-pressed', 'false');
  await page.waitForFunction(() => (window.__met?.time.step ?? 0) > 5);
  errors.expectClean();
});
