/**
 * Bound: `metPort` is checked on injected environments only; whether the port is free is the server's job, not this module's.
 * The cache folder is checked as `vite.config.ts` resolves it, through Vite's own `resolveConfig`; that the running dev server serves its optimized
 * dependencies from it is `tests/e2e/network.spec.ts`'s. Red proofs: docs/learning/gate-proofs.md.
 */
import { join, resolve, sep } from 'node:path';

import { resolveConfig } from 'vite';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DEFAULT_MET_PORT, metCacheDir, metPort } from './met-port.js';

const ROOT = resolve(import.meta.dirname, '..');

describe('metPort', () => {
  it('defaults to 5310 when MET_PORT is unset, empty or blank', () => {
    expect(DEFAULT_MET_PORT).toBe(5310);
    expect(metPort({})).toBe(5310);
    expect(metPort({ MET_PORT: '' })).toBe(5310);
    expect(metPort({ MET_PORT: '  ' })).toBe(5310);
  });

  it('reads a whole port number from 1024 to 65535', () => {
    expect(metPort({ MET_PORT: '5311' })).toBe(5311);
    expect(metPort({ MET_PORT: ' 5314 ' })).toBe(5314);
    expect(metPort({ MET_PORT: '1024' })).toBe(1024);
    expect(metPort({ MET_PORT: '65535' })).toBe(65535);
  });

  it.each(['abc', '5310.5', '-1', '80', '1023', '65536', '0x1F90', '1e4', '53 10'])(
    'rejects %s and names the input and the accepted range',
    (value) => {
      expect(() => metPort({ MET_PORT: value })).toThrow(
        new RegExp(`MET_PORT must be a whole number from 1024 to 65535.*got "${value}"`),
      );
    },
  );
});

describe('metCacheDir', () => {
  it('gives each port a folder of its own under node_modules, outside the folder every Vite server shares by default', () => {
    const root = resolve('some', 'checkout');
    const shared = join(root, 'node_modules', '.vite');
    expect(metCacheDir(root, 5310)).toBe(join(root, 'node_modules', '.vite-met', '5310'));
    const ports = [1024, 5310, 5346, 5347, 65535];
    const folders = ports.map((port) => metCacheDir(root, port));
    expect(new Set(folders).size).toBe(ports.length);
    for (const folder of folders) {
      expect(folder.startsWith(join(root, 'node_modules') + sep), folder).toBe(true);
      // Another server's optimizer replaces `node_modules/.vite/deps` whole: neither that folder nor anything inside it.
      expect(folder === shared || folder.startsWith(shared + sep), folder).toBe(false);
    }
  });
});

describe('the repo’s Vite config', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([5310, 5399])('keeps the cache of the server on port %i in that port’s own folder', async (port) => {
    vi.stubEnv('MET_PORT', String(port));
    const config = await resolveConfig({ root: ROOT, configFile: join(ROOT, 'vite.config.ts'), logLevel: 'silent' }, 'serve');
    expect(config.server.port).toBe(port);
    expect(resolve(config.cacheDir)).toBe(metCacheDir(ROOT, port));
  });
});
