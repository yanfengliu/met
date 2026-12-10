/**
 * The collection catalogue (docs/research/collection.md, Regenerating), run by hand with Node's own TypeScript support, never in CI or the build:
 *   npm run met-catalogue                 every entry: the placeholders' and the fit-out pieces'
 *   npm run met-catalogue -- --fit-out    the fit-out pieces' records alone; the placeholders' entries stay as the committed catalogue has them
 * It reads the picks (src/model/collection/picks.ts), fetches each object's record from The Met's Collection API and, for a public-domain record with an
 * image, that image, at most one request a second, through a cache under research/cache/met-api/ (ignored: a rerun asks the network only for what it
 * has not seen); it decodes each image in the system Chrome (createImageBitmap and canvas getImageData, no image library) into 64 × 64 bins, builds one
 * entry per object by the rules of scripts/met-catalogue-rules.ts, and writes src/model/collection/catalogue.ts at once, through a temporary file: a block,
 * a malformed record, a gallery mismatch or a missing size stops the run before the file is touched, so the previous catalogue stands.
 * A fit-out piece that is itself an object of the collection (picks.ts `fitOut`) gets its record alone: no image is fetched or sampled for it. With
 * `--fit-out` the run asks only for those records, starts no browser, and writes each placeholder's entry again as the committed file has it, so adding
 * a fit-out piece changes no placeholder, whatever The Met has changed in the placeholders' records since they were fetched.
 * It writes all or nothing, and exits 0 written, 1 listing every problem with a record or pick, 2 on a block by the API (HTTP 403 or 429), the message
 * saying when to retry and with which command, a fit-out run's keeping its flag (docs/research/collection.md).
 * Bound: the API's answer is taken as given; the script checks a record's shape and its gallery, not that the object is on view today.
 */
import { renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { chromium } from '@playwright/test';
import type { Browser, Page } from '@playwright/test';

import type * as IoModule from './met-api-io.js';
import type * as RulesModule from './met-catalogue-rules.js';
import type { Bins } from './met-catalogue-rules.js';
import type * as RunModule from './met-catalogue-run.js';
import type { Run, Store } from './met-catalogue-run.js';
import type { CatalogueEntry, CatalogueSource, SpacePicks } from '../src/model/collection/types.js';

const ROOT = resolve(import.meta.dirname, '..');
const CACHE = join(ROOT, 'research', 'cache', 'met-api');
const OUTPUT = join(ROOT, 'src', 'model', 'collection', 'catalogue.ts');
const SAMPLER = 'met-catalogue sampler 1: each image decoded by the system Chrome (createImageBitmap, canvas 2D getImageData, sRGB) into 64 × 64 bins of summed pixels';
const USER_AGENT = 'met-model-catalogue/1 (a procedural model of The Met; one request a second)';
/** The survey of 2026-10-25 ran 572 requests at one a second without a block, and was blocked at about four a second. */
const GAP_MS = 1000;

const load = async <T>(path: string): Promise<T> => (await import(new URL(path, import.meta.url).href)) as T;
const rules = await load<typeof RulesModule>('./met-catalogue-rules.ts');
const runner = await load<typeof RunModule>('./met-catalogue-run.ts');

const io = await load<typeof IoModule>('./met-api-io.ts');
const diskStore: Store = io.diskStore(CACHE);
const sample = (page: Page, body: Uint8Array, type: string): Promise<Bins> => io.sampleImage(page, body, type, rules.SAMPLER_BINS);

/** Writes the catalogue through a temporary file renamed over it, so a failed write leaves the old file whole. */
function writeAtomically(text: string): void {
  const temporary = `${OUTPUT}.tmp`;
  writeFileSync(temporary, text);
  renameSync(temporary, OUTPUT);
}

async function main(args: readonly string[]): Promise<number> {
  // The run's kind and the command that starts it again (scripts/met-catalogue-run.ts `modeOf`), which a block's message names.
  const mode = runner.modeOf(args);
  if ('problem' in mode) {
    console.error(mode.problem);
    return 1;
  }
  const { fitOutOnly } = mode;
  const { SPACES } = await load<{ SPACES: readonly SpacePicks[] }>('../src/model/collection/picks.ts');
  const fetcher = new runner.Fetcher({
    fetch: (url, init) => fetch(url, init),
    clock: { now: () => Date.now(), sleep: (ms) => new Promise((done) => setTimeout(done, ms)) },
    store: diskStore,
    gapMs: GAP_MS,
    userAgent: USER_AGENT,
    rerun: mode.rerun,
  });
  let browser: Browser | null = null;
  try {
    const counts = `${String(SPACES.length)} spaces, ${String(SPACES.reduce((n, s) => n + s.picks.length, 0))} objects and ${String(SPACES.reduce((n, s) => n + (s.fitOut?.length ?? 0), 0))} fit-out pieces`;
    console.log(`Picks: ${counts}; cache ${CACHE}${fitOutOnly ? '; the fit-out records alone, the placeholders kept as committed' : ''}`);
    const common = { rules, spaces: SPACES, get: (url: string) => fetcher.get(url), write: writeAtomically, log: (line: string) => { console.log(line); }, today: new Date().toISOString().slice(0, 10) };
    let run: Run;
    if (fitOutOnly) {
      // The committed catalogue, whose placeholders are written again as they are; no image is sampled, so no browser starts.
      const committed = await load<{ CATALOGUE: readonly CatalogueEntry[]; CATALOGUE_SOURCE: CatalogueSource }>('../src/model/collection/catalogue.ts');
      const kept = { entries: committed.CATALOGUE, source: committed.CATALOGUE_SOURCE };
      run = { ...common, sample: () => Promise.reject(new Error(`A run with ${runner.FIT_OUT_FLAG} samples no image.`)), samplerVersion: kept.source.sampler, kept };
    } else {
      browser = await chromium.launch({ channel: 'chrome', headless: true });
      const page = await browser.newPage();
      run = { ...common, sample: (body, type) => sample(page, body, type), samplerVersion: `${SAMPLER}; Chrome ${browser.version()}` };
    }
    const code = await runner.runCatalogue(run);
    console.log(`Network requests: ${String(fetcher.requests)}; cache hits: ${String(fetcher.hits)}.`);
    return code;
  } catch (error) {
    if (error instanceof runner.BlockedError) {
      console.error(error.message);
      console.error(`Network requests: ${String(fetcher.requests)}; cache hits: ${String(fetcher.hits)}.`);
      return 2;
    }
    throw error;
  } finally {
    await browser?.close();
  }
}

if (import.meta.main) {
  main(process.argv.slice(2))
    .then((code) => {
      process.exit(code);
    })
    .catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : error);
      process.exit(1);
    });
}
