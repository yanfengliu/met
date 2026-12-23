/**
 * The work of gallery 131 that one of the page's helpers can do (./dendur-work.ts): nothing it imports loads three.js, which a helper has not; it gives the same bytes
 * every time; and the page draws a helper's stones as they came, bounded as three.js would bound them.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { expect, it } from 'vitest';

import { prepare } from '../prepared.js';
import { stonesOf } from './dendur-laid.js';
import { dendurWork, doDendurWork } from './dendur-work.js';

it('imports no three.js, nothing that does and no other package', () => {
  const seen = new Set<string>();
  const packages: string[] = [];
  const visit = (file: string): void => {
    if (seen.has(file)) return;
    seen.add(file);
    // Every import but a type's, which the build erases, as src/viewer/detail-builds.test.ts reads the whole helper's.
    for (const [, specifier = ''] of readFileSync(file, 'utf8').matchAll(/^import\s+(?!type\b)(?:[^'";]*?\sfrom\s+)?'([^']+)';/gm)) {
      if (specifier.startsWith('.')) visit(resolve(dirname(file), specifier.replace(/\.js$/, '.ts')));
      else packages.push(`${specifier} (${file})`);
    }
  };
  visit(resolve(dirname(fileURLToPath(import.meta.url)), 'dendur-work.ts'));
  expect(seen.size, 'it has followed the imports').toBeGreaterThan(12);
  expect(packages).toEqual([]);
});

it('gives the same bytes every time', () => {
  // The relief is not among them here: Node has nothing to draw on.
  expect(dendurWork()).toEqual(['dendur-temple', 'dendur-gate', 'dendur-plinths', 'dendur-grain', 'dendur-bank']);
  for (const work of dendurWork()) expect(Buffer.compare(doDendurWork(work), doDendurWork(work)), work).toBe(0);
});

it('draws a helper’s stones as they came, in bounds that are three.js’s own', () => {
  const bytes = doDendurWork('dendur-bank');
  prepare('dendur-bank', bytes);
  const bank = stonesOf('dendur-bank');
  for (const name of ['position', 'normal', 'uv', 'color']) expect(bank.getAttribute(name).array.buffer, name).toBe(bytes.buffer);
  expect(bank.index?.count).toBeGreaterThan(3 * 5000);
  const own = bank.clone();
  own.computeBoundingBox();
  own.computeBoundingSphere();
  expect(bank.boundingBox).toEqual(own.boundingBox);
  expect(bank.boundingSphere?.center.distanceTo(own.boundingSphere?.center ?? bank.boundingSphere.center)).toBeLessThan(1e-9);
  expect(bank.boundingSphere?.radius).toBeCloseTo(own.boundingSphere?.radius ?? 0, 9);
});
