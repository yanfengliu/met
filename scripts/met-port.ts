/**
 * The dev-server port of this worktree, and where the server on it keeps its cache.
 *
 * Each worktree runs its own server on its own `MET_PORT` (default 5310), and a server is never reused across worktrees (AGENTS.md, Gates).
 * `vite.config.ts`, `playwright.config.ts` and any capture script read the port through this module, so the server and the client that drives it cannot disagree.
 * Bound: it validates the value and nothing else; it does not check that the port is free (the strict-port dev server and Playwright's `reuseExistingServer: false` do).
 */
import { join } from 'node:path';

export const DEFAULT_MET_PORT = 5310;

const FIRST_PORT = 1024;
const LAST_PORT = 65535;

/** Reads `MET_PORT` from `env`. Unset or blank gives the default; anything but a whole number from 1024 to 65535 throws. */
export function metPort(env: NodeJS.ProcessEnv = process.env): number {
  const text = (env['MET_PORT'] ?? '').trim();
  if (text === '') return DEFAULT_MET_PORT;
  const port = /^\d+$/.test(text) ? Number(text) : Number.NaN;
  if (!(port >= FIRST_PORT && port <= LAST_PORT)) {
    throw new Error(
      `MET_PORT must be a whole number from ${String(FIRST_PORT)} to ${String(LAST_PORT)} (the dev-server port of this worktree); got "${text}". Unset it to use ${String(DEFAULT_MET_PORT)}.`,
    );
  }
  return port;
}

/** The folder under `node_modules/` that holds the Vite cache of each port's server, one folder a port. */
export const MET_CACHE_FOLDER = '.vite-met';

/**
 * Where the Vite server on `port` keeps its cache, its optimized dependencies above all: `node_modules/.vite-met/<port>` under `root`, which
 * `vite.config.ts` sets as its `cacheDir`.
 * Vite's default, `node_modules/.vite`, is shared by every Vite server started anywhere in the checkout, and one with other dependencies
 * replaces that folder whole. A server that had not yet served one of its own then answers 504 (Outdated Optimize Dep) for it: on 2026-12-17 a
 * studio tool's server did that to two e2e runs, five minutes in, at the parts page's first load (docs/learning/gate-proofs.md).
 * A port has one server (the strict port), so its folder has one writer.
 */
export function metCacheDir(root: string, port: number): string {
  return join(root, 'node_modules', MET_CACHE_FOLDER, String(port));
}
