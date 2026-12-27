/** Visit a painting and the Boscoreale bedroom from the public controls and a link. A blank or uniformly
 * tinted painting can still be picked. Check detail within the canvas, well inside its gilt frame. */
import { expect, test } from '@playwright/test';

import { facts, noPointerLock, open, openMenu, watchErrors } from './helpers.js';

// A close-up of a single stone face still gave the right card in 102 and 127. Their full-image
// brightness ranges were 13 and 6 out of 255. Read each room's canvas without the controls or card.
test('each numbered visit draws more than a nearly uniform surface', async ({ page }) => {
  test.setTimeout(150_000); // Over 350 real menu selections and canvas readbacks.
  const errors = watchErrors(page);
  await open(page);
  const picker = page.getByTestId('gallery-picker');
  const ids = await picker.locator('option').evaluateAll((items) => items.map((e) => (e as HTMLOptionElement).value).filter(Boolean));
  expect(new Set(ids).size).toBeGreaterThan(350);
  const flat: string[] = [];
  for (const id of ids) {
    await page.getByTestId('view-menu-button').click();
    await picker.selectOption(id);
    await page.waitForFunction((name) => window.__met?.view === name, id);
    const range = await page.evaluate(async () => {
      await new Promise<void>((resolve) => requestAnimationFrame(() => { requestAnimationFrame(() => { resolve(); }); }));
      const canvas = document.querySelector('canvas');
      const probe = document.createElement('canvas');
      probe.width = 128;
      probe.height = 72;
      const ctx = probe.getContext('2d');
      if (!canvas || !ctx) throw new Error('Missing gallery canvas.');
      ctx.drawImage(canvas, 0, 0, probe.width, probe.height);
      const bytes = ctx.getImageData(0, 0, probe.width, probe.height).data;
      let min = 255, max = 0;
      for (let i = 0; i < bytes.length; i += 4) {
        const y = 0.3 * (bytes[i] ?? NaN) + 0.59 * (bytes[i + 1] ?? NaN) + 0.11 * (bytes[i + 2] ?? NaN);
        min = Math.min(min, y);
        max = Math.max(max, y);
      }
      return max - min;
    });
    if (!(range > 20)) flat.push(id + ' range ' + String(range));
  }
  expect(flat).toEqual([]);
  errors.expectClean();
});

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

test('the sculpture visits face the labelled work at walking height in both wings', async ({ page }) => {
  const errors = watchErrors(page);
  await noPointerLock(page);
  await open(page);
  for (const [number, id] of [['700', '11952'], ['153', '253373']] as const) {
    const visit = 'gallery-' + number;
    await openMenu(page, 'view-menu');
    await page.getByTestId('gallery-picker').selectOption(visit);
    await expect(page.getByTestId('view-menu')).toBeHidden();
    const view = await facts(page);
    expect(view.view).toBe(visit);
    expect(view.walk.mode).toBe('orbit');
    await page.keyboard.press('f');
    await expect.poll(async () => (await facts(page)).walk.spawn).toBe(visit);
    await expect.poll(async () => (await facts(page)).label?.id).toBe(id);
    await expect(page.getByTestId('art-gallery')).toHaveText('Gallery ' + number);
    await expect.poll(async () => (await facts(page)).featured.drawn).toBe(1);
    // Eirene is nearer than the Amazon, but behind the camera. Check that
    // the detailed work and the labelled work coincide in the same frame.
    if (id === '253373') await expect.poll(async () => (await facts(page)).featured.triangles).toBeGreaterThan(210_000);
    expect((await facts(page)).detail.failed).toBe(0);
    const walk = (await facts(page)).walk;
    expect(walk.onGround).toBe(true);
    expect(walk.eye).toEqual(view.camera.position.map((p) => expect.closeTo(p, 3)));
  }
  errors.expectClean();
});

test('in Engelhard Court turning in place gives the detailed form to the work in front', async ({ page }) => {
  const errors = watchErrors(page);
  await noPointerLock(page);
  const start = await open(page, 'walk=1&spawn=76.98,4.11,-121.61,75.8,5.55,-125.89');
  if (!start.walk.eye) throw new Error('The court walk did not start');
  // Barnard is farther than Bacchante at these feet. Each fits, the two
  // together exceed the budget. Two 794 px drags at .0013 radians per px
  // turn the gaze just over 118 degrees from one figure to the other.
  const look = async (right: boolean): Promise<void> => {
    for (let i = 0; i < 2; i++) {
      await page.mouse.move(right ? 224 : 1018, 345);
      await page.mouse.down();
      await page.mouse.move(right ? 1018 : 224, 345, { steps: 4 });
      await page.mouse.up();
    }
  };
  const triangles = async () => (await facts(page)).featured.triangles;
  expect(start.featured.triangles).toBeGreaterThan(185_000);
  await look(true);
  await expect.poll(async () => {
    const cost = await triangles();
    return cost > 145_000 && cost <= 171_000;
  }).toBe(true);
  await look(false);
  await expect.poll(triangles).toBe(start.featured.triangles);
  const returned = await facts(page);
  // Grounding on the same paving triangle can shift Y by two ulps.
  expect(returned.walk.eye).toEqual([start.walk.eye[0], expect.closeTo(start.walk.eye[1], 9), start.walk.eye[2]]);
  expect(returned.detail.failed).toBe(0);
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
