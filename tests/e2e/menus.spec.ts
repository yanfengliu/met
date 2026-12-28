/**
 * The View menu through real input (docs/design/spec.md, Page: View menu): every preset chosen in turn, marking itself and settling on its camera; the
 * presets moving the camera and the canvas; and the section cut (its toggle and its slider, dragged by mouse) changing the canvas and giving it back.
 * Facts come from `window.__met` and preset cameras from src/viewer/presets.ts; nothing names a step or chapter.
 * Bound: canvas checks compare coarse luminance grids, proving the drawing changed, not that the new view is right; a preset's camera is compared by
 * position, target and fov (look), by target, direction and the model's corners in frame (fit), or by position and target with the pose
 * `resolvePreset` gives for the canvas's shape (box, whose framing src/viewer/presets.test.ts holds), read from `window.__met.camera`.
 */
import { expect, test } from '@playwright/test';
import { Box3, Vector3 } from 'three';

import { DEFAULT_FOV, PRESETS, resolvePreset } from '../../src/viewer/presets.js';
import { centreOf, changedCells, cornerCells, cornerReach, distance, facts, lumaGrid, open, openMenu, press, settle, settledCamera, still, watchErrors } from './helpers.js';

test.describe('the View menu', () => {
  let errors: { expectClean: () => void };
  test.beforeEach(({ page }) => {
    errors = watchErrors(page);
  });
  test.afterEach(() => {
    errors.expectClean();
  });

  // Keep each group's real clicks and camera checks together. Start the second at the last outside preset
  // so the transition into the first interior remains covered.
  for (const group of ['exterior', 'interior'] as const) {
    test(`every ${group} preset, chosen through the view menu, marks itself and settles on its camera`, async ({ page }) => {
      const f = await open(page);
      expect(f.presets).toEqual(PRESETS.map(({ id, label, group }) => ({ id, label, group })));
      await openMenu(page, 'view-menu');
      const model = centreOf(f.bounds);
      const problems: string[] = [];
      const entries = f.presets.filter((p) => p.group === group);
      expect(entries.length).toBeGreaterThan(0);
      const lastOutside = f.presets.filter((p) => p.group === 'exterior').at(-1);
      if (group === 'interior' && lastOutside) entries.unshift(lastOutside);
      for (const entry of entries) {
        const preset = PRESETS.find((p) => p.id === entry.id);
        if (preset === undefined) {
          problems.push(`${entry.id}: not in src/viewer/presets.ts`);
          continue;
        }
        await press(page, `preset-${entry.id}`);
        await expect(page.getByTestId(`preset-${entry.id}`)).toHaveAttribute('aria-pressed', 'true');
        const view = await page.evaluate(() => window.__met?.view);
        if (view !== entry.id) problems.push(`${entry.id}: __met.view is ${String(view)}`);
        const cam = await settledCamera(page);
        const c = preset.camera;
        if (c.kind === 'look') {
          // A look preset with an up stands a hair (1e-3 of its distance) beside its axis; see resolvePreset.
          const allowed = (c.up === undefined ? 0 : 1e-3 * distance(c.position, c.target)) + 1e-3;
          if (distance(cam.position, c.position) > allowed) problems.push(`${entry.id}: camera at ${cam.position.join(', ')}, preset ${c.position.join(', ')}`);
          if (distance(cam.target, c.target) > 1e-3) problems.push(`${entry.id}: target at ${cam.target.join(', ')}, preset ${c.target.join(', ')}`);
          if (Math.abs(cam.fov - (c.fov ?? DEFAULT_FOV)) > 1e-9) problems.push(`${entry.id}: fov ${String(cam.fov)}`);
        } else if (c.kind === 'box') {
          const pose = resolvePreset(preset, new Box3(new Vector3(...f.bounds.min), new Vector3(...f.bounds.max)), cam.aspect);
          const gap = Math.max(pose.position.distanceTo(new Vector3(...cam.position)), pose.target.distanceTo(new Vector3(...cam.target)));
          if (gap > 1e-3) problems.push(`${entry.id}: camera ${cam.position.join(', ')} looking at ${cam.target.join(', ')}, ${gap.toFixed(4)} m from the preset framed at the canvas's shape`);
          if (Math.abs(cam.fov - DEFAULT_FOV) > 1e-9) problems.push(`${entry.id}: fov ${String(cam.fov)}`);
        } else {
          const along = [cam.position[0] - cam.target[0], cam.position[1] - cam.target[1], cam.position[2] - cam.target[2]] as const;
          const cos = (along[0] * c.direction[0] + along[1] * c.direction[1] + along[2] * c.direction[2]) / (Math.hypot(...along) * Math.hypot(...c.direction));
          if (distance(cam.target, model) > 1e-3) problems.push(`${entry.id}: target ${cam.target.join(', ')} is not the model's centre ${model.join(', ')}`);
          if (!(cos > 1 - 1e-6)) problems.push(`${entry.id}: camera off the preset's direction (cos ${String(cos)})`);
          const reach = cornerReach(cam, f.bounds);
          if (reach > 1.001) problems.push(`${entry.id}: the model's corners reach |ndc| ${reach.toFixed(3)}`);
        }
      }
      expect(problems).toEqual([]);
    });
  }

  test('view presets move the camera and mark the chosen one', async ({ page }) => {
    const f = await open(page);
    await openMenu(page, 'view-menu');
    for (const preset of f.presets) await expect(page.getByTestId(`preset-${preset.id}`)).toBeVisible();
    const before = await lumaGrid(page);
    await press(page, 'preset-top');
    await expect(page.getByTestId('preset-top')).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => window.__met?.view)).toBe('top');
    const top = await lumaGrid(page);
    expect(changedCells(before, top).length).toBeGreaterThan(8);
    const interior = f.presets.find((p) => p.group === 'interior');
    if (interior !== undefined) {
      await press(page, `preset-${interior.id}`);
      expect(await page.evaluate(() => window.__met?.view)).toBe(interior.id);
      await expect(page.getByTestId('preset-top')).toHaveAttribute('aria-pressed', 'false');
      expect(changedCells(top, await lumaGrid(page)).length).toBeGreaterThan(8);
    }
  });

  test('the section cut toggles, its slider sets the height, and the canvas shows it', async ({ page }) => {
    await open(page);
    await openMenu(page, 'view-menu');
    await press(page, 'preset-front');
    await page.keyboard.press('Escape');
    await still(page);
    const crowd = (): Promise<readonly [number, string]> => page.evaluate(() => {
      const life = window.__met?.life;
      if (!life?.ready || !life.drawn.some((n) => n > 0)) throw new Error('The plaza is empty.');
      return [life.step, life.digest] as const;
    });
    const before = await crowd(), uncut = await lumaGrid(page, 32, 18);
    await openMenu(page, 'view-menu');
    await press(page, 'cut-toggle');
    await expect(page.getByTestId('cut-toggle')).toHaveAttribute('aria-pressed', 'true');
    const first = await facts(page);
    expect(first.cut.enabled).toBe(true);
    await expect(page.getByTestId('cut-value')).toHaveText(`${first.cut.height.toFixed(1)} m`);
    await page.keyboard.press('Escape');
    const cut = await lumaGrid(page, 32, 18);
    const changed = changedCells(uncut, cut);
    expect(changed.length, 'cells changed by the cut').toBeGreaterThan(3);
    // In the front preset the top four rows are sky. Apartment blocks fill both bottom corners
    // until the section hides the city (avenue.ts). Check the museum itself between them.
    expect(changed.filter((i) => cornerCells(32, 4).includes(i)), 'the sky keeps its colour').toEqual([]);
    const corners = cornerCells(32, 18);
    expect(changed.filter((i) => corners.includes(i)), 'the city disappears from both lower corners').toEqual(corners.slice(2));
    expect(changed.filter((i) => i >= 8 * 32 && i < 11 * 32 && i % 32 >= 8 && i % 32 < 24).length, 'the roof and facade change').toBeGreaterThan(3);
    // Drag the slider's thumb left: the cut comes down.
    await openMenu(page, 'view-menu');
    const slider = await page.getByTestId('cut-slider').boundingBox();
    if (slider === null) throw new Error('The cut slider has no box.');
    const fraction = first.cut.height / Number(await page.getByTestId('cut-slider').getAttribute('max'));
    const y = slider.y + slider.height / 2;
    const fromX = slider.x + 8 + (slider.width - 16) * fraction;
    await page.mouse.move(fromX, y);
    await page.mouse.down();
    for (let k = 1; k <= 6; k += 1) await page.mouse.move(fromX - k * 8, y);
    await page.mouse.up();
    await settle(page);
    const lowered = await facts(page);
    expect(lowered.cut.enabled).toBe(true);
    expect(lowered.cut.height).toBeLessThan(first.cut.height);
    await expect(page.getByTestId('cut-value')).toHaveText(`${lowered.cut.height.toFixed(1)} m`);
    await press(page, 'cut-toggle');
    await expect(page.getByTestId('cut-toggle')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByTestId('cut-value')).toHaveText('off');
    await page.keyboard.press('Escape');
    await still(page);
    expect(await crowd(), 'the same people at the same instant after the cut').toEqual(before);
    expect(changedCells(uncut, await lumaGrid(page, 32, 18)), 'with the cut off the canvas is as before').toEqual([]);
  });
});
