/**
 * When the page asks the driver for its shader programs (docs/design/spec.md, Page: First load). The model's are asked for as its steps are built
 * (src/viewer/early-links.ts), on stand-ins that must match what three.js will draw: where one does not, nothing looks wrong, and the first frame quietly
 * waits for the driver again. So this counts them. A page that opens on its own view asks for what that does not show after its first picture
 * (src/viewer/arrivals.ts). A program is known by its two sources. The first section cut must reuse
 * these programs too. Linking another set on that click once stopped drawing for over a minute.
 */
import { expect, test } from '@playwright/test';

import { open, openMenu, press, settle, watchErrors } from './helpers.js';

interface Linked { name: string; at: number; key: string }
type Watched = Window & { __linked?: Linked[] };

test.use({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });

test('the first frame finds its programs asked for while the model was built, each once', async ({ page }) => {
  const errors = watchErrors(page);
  await page.addInitScript(() => {
    const linked: Linked[] = [];
    (window as Watched).__linked = linked;
    const sources = new WeakMap<WebGLShader, string>();
    const programs = new WeakMap<WebGLProgram, string[]>();
    const gl = WebGL2RenderingContext.prototype;
    const before = (name: 'shaderSource' | 'attachShader' | 'linkProgram', note: (...args: never[]) => void): void => {
      const native = Reflect.get(gl, name) as (...args: unknown[]) => void;
      Reflect.set(gl, name, function (this: WebGL2RenderingContext, ...args: never[]): void { note(...args); Reflect.apply(native, this, args); });
    };
    before('shaderSource', (shader: WebGLShader, source: string) => { sources.set(shader, source); });
    before('attachShader', (program: WebGLProgram, shader: WebGLShader) => { programs.set(program, [...(programs.get(program) ?? []), sources.get(shader) ?? '']); });
    before('linkProgram', (program: WebGLProgram) => {
      const parts = programs.get(program) ?? [];
      linked.push({ name: /#define SHADER_NAME (\S+)/.exec(parts.join('\n'))?.[1] ?? 'unnamed', at: performance.now(), key: parts.join('\n---\n') });
    });
  });
  await open(page);
  const { linked, built, ready } = await page.evaluate(() => {
    const at = (mark: string): number => performance.getEntriesByName(mark)[0]?.startTime ?? Number.NaN;
    return { linked: (window as Watched).__linked ?? [], built: at('met:build-end'), ready: at('met:ready') };
  });
  expect(Number.isFinite(built), 'met:build-end').toBe(true);
  expect(Number.isFinite(ready), 'met:ready').toBe(true);
  expect(ready, 'the model must be built before the first picture').toBeGreaterThan(built);
  expect(linked.length, 'the programs the page linked').toBeGreaterThan(40);
  const twice = linked.filter(({ key }, i) => linked.findIndex((other) => other.key === key) < i).map(({ name }) => name);
  expect(twice, 'programs linked again though they were there').toEqual([]);
  const late = linked.filter(({ at }) => at > built && at < ready).map(({ name }) => name);
  expect(late, 'programs asked for between the build and the first picture').toEqual([]);
  expect(linked.filter(({ at }) => at >= ready).length, 'programs asked for once the first picture was there').toBeGreaterThan(30);
  await openMenu(page, 'view-menu');
  const count = await page.evaluate(() => (window as Watched).__linked?.length ?? 0);
  expect(count).toBeGreaterThanOrEqual(linked.length);
  for (const enabled of [true, false, true]) {
    await openMenu(page, 'view-menu');
    await press(page, 'cut-toggle');
    await settle(page);
    expect(await page.evaluate(() => window.__met?.cut.enabled)).toBe(enabled);
    const added = await page.evaluate((from) => (window as Watched).__linked?.slice(from).map(({ name }) => name), count);
    expect(added, 'only the cap material may need a program on the first cut').toBeDefined();
    expect(added?.length, added?.join(', ')).toBeLessThanOrEqual(1);
  }
  errors.expectClean();
});
