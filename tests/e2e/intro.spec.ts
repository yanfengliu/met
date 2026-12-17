/**
 * The title block and the page's name (docs/design/spec.md, First load: Title block), through real input at 1280x720 and 390x844, and by touch at
 * 390x844. On a load that names no place, the block shows the page's name, a sentence saying the page is an unofficial procedural 3D model made
 * independently of the museum, and a line on what to do, faded in, or drawn still under shot=1, inside the viewport and over no control; noui=1 draws
 * neither it nor the name. A load with view=, cam=, floor= or walk=1 shows the name alone. The block goes for good at a real mouse drag that starts on
 * it, which turns the view, as a finger's drag does; at a preset chosen in the View menu, a floor chosen in the picker, the Walk toggle and Esc; it steps
 * aside while the View panel is open and comes back when it closes with nothing chosen. The name then stands at the top left, clear of every control,
 * in the orbit view and walking, by mouse and by touch, and yields its corner to the walk status line while that shows.
 * Red proofs (work unit 31, landing 1): docs/learning/gate-proofs.md, `tests/e2e/intro.spec.ts`.
 * Bound: places are compared as layout rectangles, so what the block covers of the building is judged on renders (`npm run shots`, `ui-*`); "a control"
 * is any visible button, input, select or link with a data-testid, and the crosshair; the words are checked for what they must say, not word for word.
 */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import { cameraGap, facts, noPointerLock, open, openMenu, press, settledCamera, watchErrors } from './helpers.js';

const VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
] as const;

interface Box {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** The layout box of the element with data-testid `id` when it shows (a box with area, not `visibility: hidden`), or null. */
async function shownBox(page: Page, id: string): Promise<Box | null> {
  return page.evaluate((testid) => {
    const e = document.querySelector<HTMLElement>(`[data-testid="${testid}"]`);
    if (e === null || e.getClientRects().length === 0 || getComputedStyle(e).visibility === 'hidden') return null;
    const r = e.getBoundingClientRect();
    return r.width * r.height > 0 ? { id: testid, x: r.x, y: r.y, w: r.width, h: r.height } : null;
  }, id);
}

/** Every control that shows: a button, input, select or link with a data-testid, and the crosshair. */
async function controls(page: Page): Promise<Box[]> {
  return page.evaluate(() => Array.from(document.querySelectorAll<HTMLElement>('button[data-testid], input[data-testid], select[data-testid], a[data-testid], [data-testid="crosshair"]'))
    .filter((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden')
    .map((e) => {
      const r = e.getBoundingClientRect();
      return { id: e.dataset['testid'] ?? '?', x: r.x, y: r.y, w: r.width, h: r.height };
    })
    .filter((b) => b.w * b.h > 0));
}

const overlaps = (a: Box, b: Box): boolean => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;

/** The element `id` shows inside the viewport and over no control; the controls are counted, so a page that shows none cannot pass. */
async function expectClear(page: Page, id: string, what: string): Promise<void> {
  const viewport = page.viewportSize();
  if (viewport === null) throw new Error('No viewport.');
  const box = await shownBox(page, id);
  if (box === null) throw new Error(`${what}: ${id} does not show.`);
  expect(box.x >= -0.5 && box.y >= -0.5 && box.x + box.w <= viewport.width + 0.5 && box.y + box.h <= viewport.height + 0.5, `${what}: ${id} inside the viewport`).toBe(true);
  const list = await controls(page);
  expect(list.map((c) => c.id), `${what}: the controls in view`).toEqual(expect.arrayContaining(['view-menu-button', 'walk-toggle']));
  expect(list.filter((c) => overlaps(box, c)).map((c) => c.id), `${what}: controls ${id} lies over`).toEqual([]);
}

/** Whether the block has left for good (its `hidden`), not only stepped aside. */
async function blockLeft(page: Page): Promise<boolean> {
  return page.getByTestId('intro').evaluate((e) => e instanceof HTMLElement && e.hidden === true);
}

/** The block once its fade has ended. */
async function faded(page: Page): Promise<void> {
  await expect.poll(() => page.getByTestId('intro').evaluate((e) => getComputedStyle(e).opacity), { message: 'the block faded in' }).toBe('1');
}

/** Waits until walk mode is on and prepared. */
async function walking(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__met?.walk.mode === 'walk' && !window.__met.walk.preparing && window.__met.walk.eye !== null, undefined, { timeout: 15_000 });
}

/** Walking with the hint up, the name yields its corner to the status line; held W walks until the hint goes, and the name then stands clear. */
async function nameAfterHint(page: Page, what: string): Promise<void> {
  await expect(page.getByTestId('walk-status'), `${what}: the walk status line`).toBeVisible();
  expect(await shownBox(page, 'page-name'), `${what}: the name while the status line shows`).toBeNull();
  await page.keyboard.down('KeyW');
  await expect(page.getByTestId('walk-status')).toBeHidden();
  await page.keyboard.up('KeyW');
  await expect(page.getByTestId('page-name')).toBeVisible();
  await expectClear(page, 'page-name', `${what}, the hint gone`);
}

for (const viewport of VIEWPORTS) {
  test.describe(`the title block at ${String(viewport.width)}x${String(viewport.height)}`, () => {
    test.use({ viewport });
    let errors: { expectClean: () => void };
    test.beforeEach(({ page }) => {
      errors = watchErrors(page);
    });
    test.afterEach(() => {
      errors.expectClean();
    });

    test('shows on a plain load, faded in: the name, what the page is and that it is unofficial, what to do; inside the viewport, over no control', async ({ page }) => {
      await open(page);
      const block = page.getByTestId('intro');
      await expect(block).toBeVisible();
      await expect(block.getByRole('heading', { level: 1 })).toHaveText('The Met Fifth Avenue');
      const words = await block.innerText();
      for (const said of [/unofficial/i, /procedural 3D model/i, /Metropolitan Museum of Art/, /independently of the museum/i, /Drag to look around/, /View/, /Walk/]) {
        expect(words, `the block says ${String(said)}`).toMatch(said);
      }
      expect(words, 'no words for one kind of pointer alone').not.toMatch(/click|tap|mouse|finger|scroll|wheel/i);
      expect(await block.evaluate((e) => getComputedStyle(e).animationName), 'faded in').toBe('met-intro-in');
      await faded(page);
      await expect(page.getByTestId('page-name'), 'the small name, while the block shows its own').toBeHidden();
      await expectClear(page, 'intro', 'a plain load');
    });

    test('is drawn still under shot=1, and noui=1 draws neither it nor the name', async ({ page }) => {
      await open(page, 'shot=1');
      await expect(page.getByTestId('intro')).toBeVisible();
      expect(await page.getByTestId('intro').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).opacity]), 'shot=1: no fade').toEqual(['none', '1']);
      await expectClear(page, 'intro', 'shot=1');
      await open(page, 'shot=1&noui=1');
      await expect(page.getByTestId('intro'), 'noui=1: the block').toBeHidden();
      await expect(page.getByTestId('page-name'), 'noui=1: the name').toBeHidden();
    });

    test('a load that names a place, by view=, cam=, floor= or walk=1, shows the name alone, clear of every control', async ({ page }) => {
      for (const query of ['view=aerial-ne', 'cam=36,7,54,-7,13,-2', 'floor=main']) {
        await open(page, query);
        await expect(page.getByTestId('intro'), `${query}: the block`).toBeHidden();
        await expect(page.getByTestId('page-name'), `${query}: the name`).toHaveText('The Met Fifth Avenue');
        await expectClear(page, 'page-name', query);
      }
      await noPointerLock(page);
      await open(page, 'walk=1');
      await walking(page);
      await expect(page.getByTestId('intro'), 'walk=1: the block').toBeHidden();
      await nameAfterHint(page, 'walk=1');
    });

    test('a real mouse drag that starts on the block turns the view and dismisses it; the name stands in its place, clear of every control', async ({ page }) => {
      await open(page);
      await faded(page);
      const before = await settledCamera(page);
      const block = await shownBox(page, 'intro');
      if (block === null) throw new Error('The block does not show.');
      const x = block.x + block.w / 2;
      const y = block.y + block.h / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      for (let k = 1; k <= 10; k += 1) await page.mouse.move(x + k * 8, y + k * 2);
      await page.mouse.up();
      expect(cameraGap(await settledCamera(page), before), 'metres the drag moved the camera').toBeGreaterThan(1);
      expect((await facts(page)).view, 'the preset in view after the drag').toBeNull();
      expect(await blockLeft(page), 'the block after the drag').toBe(true);
      await expect(page.getByTestId('page-name')).toBeVisible();
      await expectClear(page, 'page-name', 'after the drag');
    });

    test('steps aside while the View panel is open, and comes back when it closes with nothing chosen', async ({ page }) => {
      await open(page);
      await openMenu(page, 'view-menu');
      await expect(page.getByTestId('intro'), 'the block under the open panel').toBeHidden();
      expect(await blockLeft(page), 'the block, stepped aside, has not left').toBe(false);
      await press(page, 'view-menu-button');
      await expect(page.getByTestId('view-menu')).toBeHidden();
      await expect(page.getByTestId('intro'), 'the block once the panel closes').toBeVisible();
    });

    test('a preset chosen in the View menu dismisses it for good', async ({ page }) => {
      await open(page);
      await openMenu(page, 'view-menu');
      await press(page, 'preset-front');
      await page.waitForFunction(() => window.__met?.view === 'front');
      expect(await blockLeft(page), 'the block after the preset').toBe(true);
      await press(page, 'view-menu-button');
      await expect(page.getByTestId('view-menu')).toBeHidden();
      await expect(page.getByTestId('intro'), 'the block once the panel closes').toBeHidden();
      await expectClear(page, 'page-name', 'after a preset');
    });

    test('a floor chosen in the picker dismisses it', async ({ page }) => {
      await open(page);
      await press(page, 'floor-main');
      await page.waitForFunction(() => window.__met?.floor.id === 'main');
      expect(await blockLeft(page), 'the block after the floor').toBe(true);
      await expectClear(page, 'page-name', 'after a floor');
    });

    test('the Walk toggle dismisses it for good; walking, the name yields to the status line, then stands clear of every control', async ({ page }) => {
      await noPointerLock(page);
      await open(page);
      await press(page, 'walk-toggle');
      await walking(page);
      expect(await blockLeft(page), 'the block after the Walk toggle').toBe(true);
      await nameAfterHint(page, 'walking');
      await press(page, 'walk-toggle');
      await page.waitForFunction(() => window.__met?.walk.mode === 'orbit');
      await expect(page.getByTestId('intro'), 'the block back in the orbit view').toBeHidden();
      await expectClear(page, 'page-name', 'back in the orbit view');
    });

    test('Esc dismisses it', async ({ page }) => {
      await open(page);
      await page.keyboard.press('Escape');
      expect(await blockLeft(page), 'the block after Esc').toBe(true);
      await expectClear(page, 'page-name', 'after Esc');
    });
  });
}

test.describe('the title block by touch at 390x844', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('a finger’s drag that starts on the block turns the view and dismisses it; walking by touch, the name stands clear of every touch control once the hint goes', async ({ page }) => {
    const errors = watchErrors(page);
    await noPointerLock(page);
    await open(page);
    await faded(page);
    await expectClear(page, 'intro', 'by touch');
    const block = await shownBox(page, 'intro');
    if (block === null) throw new Error('The block does not show.');
    const before = await settledCamera(page);
    const cdp = await page.context().newCDPSession(page);
    const at = (k: number): { x: number; y: number; id: number } => ({ x: block.x + block.w / 2 + k * 8, y: block.y + block.h / 2 + k * 2, id: 1 });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at(0)] });
    for (let k = 1; k <= 10; k += 1) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [at(k)] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    expect(cameraGap(await settledCamera(page), before), 'metres the finger’s drag moved the camera').toBeGreaterThan(1);
    expect(await blockLeft(page), 'the block after the finger’s drag').toBe(true);
    await expectClear(page, 'page-name', 'after the finger’s drag');
    await page.getByTestId('walk-toggle').tap();
    await walking(page);
    await expect(page.getByTestId('touch-forward')).toBeVisible();
    await expect(page.getByTestId('walk-status')).toBeVisible();
    expect(await shownBox(page, 'page-name'), 'the name while the status line shows').toBeNull();
    const forward = await page.getByTestId('touch-forward').boundingBox();
    if (forward === null) throw new Error('No forward key.');
    const finger = { x: forward.x + forward.width / 2, y: forward.y + forward.height / 2, id: 2 };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] });
    await expect(page.getByTestId('walk-status')).toBeHidden();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.getByTestId('page-name')).toBeVisible();
    await expectClear(page, 'page-name', 'walking by touch, the hint gone');
    expect((await controls(page)).map((c) => c.id), 'the touch controls in view').toEqual(expect.arrayContaining(['touch-forward', 'touch-back', 'touch-left', 'touch-right', 'touch-jump']));
    errors.expectClean();
  });
});
