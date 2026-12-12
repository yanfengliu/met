/**
 * Touch walking through real Chrome touch points, including simultaneous gestures. Read motion from the same walk facts as the real-key routes.
 * One run also models a touch browser without the pointer lock API. A narrow desktop browser alone must keep the keyboard layout (walk-screen.spec).
 */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import { MAIN_FLOOR_Y } from '../../src/model/frame.js';
import { facts, open, watchErrors } from './helpers.js';
import { boxes, overlaps, WALK_CONTROLS } from './labels-helpers.js';
import { rest } from './route-holds.js';
import { doorIs, MIDDLE_DOOR, record, sample, walking } from './route-walk.js';

const phone = { width: 390, height: 844 };
test.use({ hasTouch: true, isMobile: true, viewport: phone });

const keys = ['touch-forward', 'touch-back', 'touch-left', 'touch-right', 'touch-run', 'touch-jump'];
async function layout(page: Page, extra: string): Promise<void> {
  const viewport = page.viewportSize();
  if (viewport === null) throw new Error('No viewport');
  const list = await boxes(page, [...WALK_CONTROLS, ...keys, 'touch-door']);
  expect(list.map((b) => b.id)).toEqual(expect.arrayContaining([...keys, 'view-menu-button', 'walk-toggle', 'crosshair', extra]));
  for (const b of list) {
    expect(b.x >= 0 && b.y >= 0 && b.x + b.w <= viewport.width && b.y + b.h <= viewport.height, b.id).toBe(true);
    if (b.id.startsWith('touch-')) expect(Math.min(b.w, b.h), b.id).toBeGreaterThanOrEqual(44);
    if (b.id !== 'art-card') expect(b.clipped, b.id).toBe(false);
    expect(list.filter((other) => other !== b && overlaps(b, other)), `overlaps ${b.id}`).toEqual([]);
  }
}

interface Finger { id: number; x: number; y: number }

async function finger(page: Page, key: string, id = 1): Promise<Finger> {
  const b = await page.getByTestId(`touch-${key}`).boundingBox();
  if (b === null) throw new Error(`Missing touch control for ${key}`);
  return { id, x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

async function touches(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  return (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', ...touchPoints: Finger[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
}

test('tap Walk without a pointer lock API, hold forward while looking, lift off the pad, then exit', async ({ page }) => {
  const errors = watchErrors(page);
  await page.addInitScript(() => {
    Reflect.deleteProperty(Document.prototype, 'pointerLockElement');
    Reflect.deleteProperty(Element.prototype, 'requestPointerLock');
  });
  await open(page);
  expect(await page.evaluate(() => 'pointerLockElement' in document)).toBe(false);
  await expect(page.getByTestId('touch-walk')).toBeHidden();
  await page.getByTestId('walk-toggle').tap();
  const start = await walking(page);
  await layout(page, 'walk-status');
  await expect(page.getByTestId('walk-status')).toContainText('Drag to look');
  await expect(page.getByTestId('walk-status')).not.toContainText('W A S D');
  const touch = await touches(page);
  const up = await finger(page, 'forward');
  const look = { x: 210, y: 370, id: 2 };
  await touch('touchStart', up);
  await expect(page.getByTestId('touch-forward')).toHaveAttribute('aria-pressed', 'true');
  await touch('touchStart', up, look);
  await touch('touchMove', up, { ...look, x: 340 });
  await page.waitForFunction((z) => (window.__met?.walk.eye?.[2] ?? Infinity) < z - 0.3, start.eye[2]);
  const moving = await sample(page);
  expect(moving.look[0]).toBeGreaterThan(start.look[0] + 0.1);
  await expect(page.getByTestId('walk-status')).toBeHidden();
  await touch('touchMove', { ...up, y: up.y - 150 }, { ...look, x: 340 });
  await touch('touchEnd');
  await expect(page.getByTestId('touch-forward')).toHaveAttribute('aria-pressed', 'false');
  const stopped = await rest(page);
  expect(stopped.look).toEqual(moving.look);
  expect((await facts(page)).walk.pointerLocked).toBe(false);
  await page.getByTestId('walk-toggle').tap();
  await expect(page.getByTestId('touch-walk')).toBeHidden();
  expect((await facts(page)).walk.mode).toBe('orbit');
  errors.expectClean();
});

test('hold two directions, cancel, take a short step, run and jump with another finger, then start a fresh walk', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, 'walk=1&spawn=plaza');
  const start = await walking(page);
  const touch = await touches(page);
  const left = await finger(page, 'left');
  const back = await finger(page, 'back', 2);
  await touch('touchStart', left);
  await touch('touchStart', left, back);
  await page.waitForFunction((z) => (window.__met?.walk.eye?.[2] ?? -Infinity) > z + 0.2, start.eye[2]);
  await touch('touchCancel');
  const stopped = await rest(page);
  expect(stopped.eye[0]).toBeLessThan(start.eye[0] - 0.15);
  expect(stopped.look).toEqual(start.look);
  for (const key of ['left', 'back']) await expect(page.getByTestId(`touch-${key}`)).toHaveAttribute('aria-pressed', 'false');
  await page.getByTestId('touch-right').tap();
  const step = await rest(page);
  expect(step.eye[0]).toBeGreaterThan(stopped.eye[0] + 0.02);
  const run = page.getByTestId('touch-run');
  await run.tap();
  await expect(run).toHaveAttribute('aria-pressed', 'true');
  const right = await finger(page, 'right');
  await touch('touchStart', right);
  await record(page);
  await touch('touchStart', right, await finger(page, 'jump', 2));
  await page.waitForFunction((x) => (window.__met?.walk.eye?.[0] ?? -Infinity) > x + 1, step.eye[0]);
  await touch('touchEnd');
  expect((await record(page)).some((s) => !s.onGround && s.eye[1] > start.eye[1] + 0.05)).toBe(true);
  await page.getByTestId('view-menu-button').tap();
  await page.getByTestId('walk-spawn-great-hall').tap();
  await expect(run).toHaveAttribute('aria-pressed', 'false');
  await rest(page);
  expect((await facts(page)).walk.spawn).toBe('great-hall');
  errors.expectClean();
});

test('a gallery card, crosshair and controls fit through portrait and landscape rotation', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, 'view=gallery-822');
  await page.getByTestId('walk-toggle').tap();
  await expect(page.getByTestId('art-card')).toBeVisible();
  for (const size of [phone, { width: 844, height: 390 }, { width: 320, height: 568 }, { width: 568, height: 320 }]) {
    await page.setViewportSize(size);
    await layout(page, 'art-card');
  }
  errors.expectClean();
});

test('tap to open and close the entrance, with no action offered at a locked door', async ({ page }) => {
  const errors = watchErrors(page);
  // From the entrance steps this ray meets the right leaf both closed and against its jamb.
  await open(page, `walk=1&spawn=0,${String(MAIN_FLOOR_Y)},-0.424,0.5,5.5,-1.724`);
  await layout(page, 'touch-door');
  await page.getByRole('button', { name: 'Open door' }).tap();
  expect((await doorIs(page, MIDDLE_DOOR, 'open')).angle).toBe(90);
  await page.getByRole('button', { name: 'Close door' }).tap();
  expect((await doorIs(page, MIDDLE_DOOR, 'closed')).angle).toBe(0);
  await open(page, 'walk=1&spawn=69,0,-0.9,69.4,1.3,-2.4');
  await expect(page.getByTestId('door-prompt')).toHaveText('Locked');
  await expect(page.getByTestId('touch-door')).toBeHidden();
  errors.expectClean();
});
